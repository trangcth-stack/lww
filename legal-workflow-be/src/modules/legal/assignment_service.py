"""AssignmentService — ARL (AssignmentRule) matching logic for LF410."""

import re
import json
from uuid import uuid4
from typing import Optional
from datetime import datetime

from pydantic import BaseModel, Field
from src.modules.arl.model import ARL
from src.modules.arl.repository import arl_repository
from src.modules.tsi.model import TSI, LegalType
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository


# --- Legal Type to ARL Group Mapping ---
LEGAL_TYPE_TO_ARL_GROUP = {
    LegalType.A_ASSET: "LF1xx",
    LegalType.E_ENTITY: "LF2xx",
    LegalType.L_LABOR: "LF3xx",
}


class AssignmentSuggestion(BaseModel):
    """Result of ARL matching — suggests a PIC and SLA."""
    pic_id: str
    default_backup_id: Optional[str] = None
    sla_hours: Optional[int] = None
    matched_rule_code: str  # e.g., "R02", "R03"
    confidence: str = "AUTO"  # "AUTO" or "FALLBACK"


class AssignmentService:
    """
    ARL matching service: Given a TSI, find the best-matching assignment rule
    and suggest a PIC (Người chủ trì) and SLA.

    Matching algorithm per CLAUDE.md §2.3:
    1. Load OVERRIDE rules (arl_group = "OVERRIDE"), sorted by priority_order ASC
    2. Load LF-group rules (arl_group = tsi legal_type mapping), sorted by priority_order ASC
    3. Combine: OVERRIDE rules first, then LF-group rules
    4. For each rule:
       a. Check country_scope: rule.country_scope IS NULL or == tsi_country
       b. Check keyword_match: rule.keyword_match IS NULL or regex match against tsi.title
       c. Check legal_type_match: rule.legal_type_match IS NULL/ANY or == tsi.legal_type
       d. Check tst_id_match: rule.tst_id_match IS NULL or == tsi.tst_id
       e. Check complexity_scope: rule.complexity_scope IS NULL or tsi.complexity_level in scope
       d. If all match → return AssignmentSuggestion(rule.default_pic_id, ..., rule.arl_code)
    5. If no rule matches → fallback to R03 catch-all
    """

    def suggest_assignment(self, tsi: TSI, country: Optional[str] = None) -> AssignmentSuggestion:
        """
        Match a TSI against ARL rules and return an assignment suggestion.

        Args:
            tsi: TaskInstance to match
            country: Country code (e.g., "VN", "US", "SG"). If None, extracted from tsi.metadata.

        Returns:
            AssignmentSuggestion with matched PIC and SLA.
        """
        # Extract country from parameter or TSI metadata
        if country is None:
            country = self._extract_country_from_tsi(tsi)

        # Determine ARL group from legal_type
        arl_group = None
        if tsi.legal_type:
            arl_group = LEGAL_TYPE_TO_ARL_GROUP.get(tsi.legal_type)

        # Load rules: OVERRIDE first, then LF-group rules
        override_rules = arl_repository.get_overrides()
        lfgroup_rules = arl_repository.get_by_group(arl_group) if arl_group else []
        combined_rules = override_rules + lfgroup_rules

        # Try to match each rule
        for rule in combined_rules:
            if self._rule_matches(rule, tsi, country):
                return AssignmentSuggestion(
                    pic_id=rule.default_pic_id or "",
                    default_backup_id=rule.default_backup_id,
                    sla_hours=rule.sla_hours,
                    matched_rule_code=rule.arl_code,
                    confidence="AUTO",
                )

        # Fallback to R03 catch-all rule
        fallback_rule = arl_repository.get_by_code("R03")
        if fallback_rule:
            return AssignmentSuggestion(
                pic_id=fallback_rule.default_pic_id or "",
                default_backup_id=fallback_rule.default_backup_id,
                sla_hours=fallback_rule.sla_hours,
                matched_rule_code=fallback_rule.arl_code,
                confidence="FALLBACK",
            )

        # Final fallback if R03 not found (should not happen with proper seed)
        return AssignmentSuggestion(
            pic_id="EMP-001",  # Default to Legal Manager
            default_backup_id=None,
            sla_hours=None,
            matched_rule_code="DEFAULT",
            confidence="FALLBACK",
        )

    def apply_assignment(
        self,
        tsi_id: str,
        pic_id: str,
        sla_hours: Optional[int] = None,
        assigned_by: str = "SYSTEM",
    ) -> TSI:
        """
        Apply an assignment to a TSI: update assigned_to and create TSEV event.

        Args:
            tsi_id: TSI ID to assign
            pic_id: Employee ID to assign
            sla_hours: SLA hours (optional)
            assigned_by: Employee who assigned (default "SYSTEM")

        Returns:
            Updated TSI
        """
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            raise ValueError(f"TSI {tsi_id} not found")

        # Update TSI assigned_to
        tsi_repository.update(tsi_id, {"assigned_to": pic_id})

        # Create TSEV ASSIGNMENT_SET event with SLA metadata
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi_id,
            event_type=TSEVEventType.ASSIGNMENT_SET,
            emp_id=assigned_by,
            event_data=json.dumps({"pic_id": pic_id, "sla_hours": sla_hours}),
        )
        tsev_repository.create(tsev)

        # Return updated TSI
        updated = tsi_repository.get_by_id(tsi_id)
        return updated

    def auto_assign(
        self,
        tsi_id: str,
        country: Optional[str] = None,
        assigned_by: str = "SYSTEM",
    ) -> TSI:
        """
        Auto-assign a TSI: suggest + apply in one call.

        Args:
            tsi_id: TSI ID to assign
            country: Country code (optional)
            assigned_by: Employee who triggered auto-assign (default "SYSTEM")

        Returns:
            Updated TSI
        """
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            raise ValueError(f"TSI {tsi_id} not found")

        # Suggest assignment
        suggestion = self.suggest_assignment(tsi, country)

        # Create AUTO_ASSIGNED event
        tsev_auto = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi_id,
            event_type=TSEVEventType.AUTO_ASSIGNED,
            emp_id=assigned_by,
            event_data=json.dumps({
                "matched_rule": suggestion.matched_rule_code,
                "confidence": suggestion.confidence,
                "pic_id": suggestion.pic_id,
                "sla_hours": suggestion.sla_hours,
            }),
        )
        tsev_repository.create(tsev_auto)

        # Apply assignment
        return self.apply_assignment(
            tsi_id=tsi_id,
            pic_id=suggestion.pic_id,
            sla_hours=suggestion.sla_hours,
            assigned_by=assigned_by,
        )

    # --- Private Helpers ---

    def _extract_country_from_tsi(self, tsi: TSI) -> Optional[str]:
        """Extract country code from TSI.metadata JSON."""
        if not tsi.metadata:
            return None
        try:
            meta = json.loads(tsi.metadata)
            return meta.get("country")
        except (json.JSONDecodeError, AttributeError):
            return None

    def _rule_matches(self, rule: ARL, tsi: TSI, country: Optional[str]) -> bool:
        """Check if a rule matches the TSI."""
        # Check country_scope
        if rule.country_scope is not None and country is not None:
            if rule.country_scope != country and rule.country_scope != "ANY":
                return False

        # Check keyword_match
        if rule.keyword_match is not None:
            patterns = [p.strip() for p in rule.keyword_match.split("|")]
            matched = False
            for pattern in patterns:
                if re.search(pattern, tsi.title, re.IGNORECASE):
                    matched = True
                    break
            if not matched:
                return False

        # Check legal_type_match (AP §1.4.1: renamed from legal_type, supports ANY)
        if rule.legal_type_match is not None and rule.legal_type_match != "ANY":
            if rule.legal_type_match != tsi.legal_type:
                return False

        # Check tst_id_match (AP §1.4.1: filter by TaskType)
        if rule.tst_id_match is not None:
            if rule.tst_id_match != tsi.tst_id:
                return False

        # Check complexity_scope (AP §1.4.1: L1/L2 vs L3/L4 scoping)
        if rule.complexity_scope is not None and hasattr(tsi, 'complexity_level') and tsi.complexity_level:
            allowed = [s.strip() for s in rule.complexity_scope.split(",")]
            tsi_complexity = tsi.complexity_level.value if hasattr(tsi.complexity_level, 'value') else str(tsi.complexity_level)
            if tsi_complexity not in allowed:
                return False

        return True


# Singleton instance
assignment_service = AssignmentService()

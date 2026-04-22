"""ARL service — business logic layer with TSEV audit trail (AP §1.4.1)."""

import csv
import json
from io import StringIO
from uuid import uuid4
from datetime import datetime
from src.modules.arl.model import ARL
from src.modules.arl.repository import arl_repository
from src.modules.arl.schema import ARLCreateRequest, ARLUpdateRequest


def _create_arl_audit_event(action: str, arl_data: dict, emp_id: str = "SYSTEM"):
    """Create TSEV event for ARL changes — AP §1.4.1 ARL Governance."""
    try:
        from src.modules.tsev.model import TSEV, TSEVEventType
        from src.modules.tsev.repository import tsev_repository

        event_data = json.dumps({
            "arl_change": {
                "action": action,
                "arl_code": arl_data.get("arl_code", ""),
                "arl_id": arl_data.get("arl_id", ""),
                "changes": arl_data,
            }
        })
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id="SYSTEM",
            event_type=TSEVEventType.UPDATE,
            emp_id=emp_id,
            event_data=event_data,
        )
        tsev_repository.create(tsev)
    except Exception:
        pass  # Graceful — audit trail should not break ARL operations


class ARLService:
    """Service layer for ARL operations."""

    def __init__(self):
        self.repo = arl_repository

    def list_all(self) -> list[ARL]:
        """Get all active ARL rules."""
        return self.repo.get_all()

    def get_by_id(self, arl_id: str) -> ARL:
        """Get ARL by ID."""
        return self.repo.get_by_id(arl_id)

    def get_by_group(self, arl_group: str) -> list[ARL]:
        """Get all active rules for a group, sorted by priority_order."""
        return self.repo.get_by_group(arl_group)

    def get_overrides(self) -> list[ARL]:
        """Get all OVERRIDE rules."""
        return self.repo.get_overrides()

    def create(self, req: ARLCreateRequest, emp_id: str = "SYSTEM") -> ARL:
        """Create a new ARL rule. Validates code uniqueness. Writes TSEV audit."""
        existing = self.repo.get_by_code(req.arl_code)
        if existing:
            raise ValueError(f"ARL code '{req.arl_code}' already exists")

        arl_id = f"ARL-{uuid4().hex[:8]}"
        arl = ARL(
            arl_id=arl_id,
            arl_code=req.arl_code,
            arl_group=req.arl_group,
            arl_name=req.arl_name,
            priority_order=req.priority_order,
            country_scope=req.country_scope,
            keyword_match=req.keyword_match,
            legal_type_match=req.legal_type_match,
            tst_id_match=req.tst_id_match,
            complexity_scope=req.complexity_scope,
            default_pic_id=req.default_pic_id,
            default_backup_id=req.default_backup_id,
            sla_hours=req.sla_hours,
            sla_days_suffix=req.sla_days_suffix,
            description=req.description,
            example_tasks=req.example_tasks,
        )
        result = self.repo.create(arl)
        _create_arl_audit_event("CREATE", result.model_dump(mode="json"), emp_id)
        return result

    def update(self, arl_id: str, req: ARLUpdateRequest, emp_id: str = "SYSTEM") -> ARL:
        """Update an ARL rule. Writes TSEV audit."""
        updates = {k: v for k, v in req.model_dump().items() if v is not None}
        if not updates:
            return self.repo.get_by_id(arl_id)
        result = self.repo.update(arl_id, updates)
        if result:
            _create_arl_audit_event("UPDATE", {"arl_id": arl_id, **updates}, emp_id)
        return result

    def delete(self, arl_id: str, emp_id: str = "SYSTEM") -> bool:
        """Soft delete an ARL rule. Writes TSEV audit."""
        success = self.repo.delete(arl_id)
        if success:
            _create_arl_audit_event("DELETE", {"arl_id": arl_id}, emp_id)
        return success

    def import_from_csv(self, csv_text: str, emp_id: str = "SYSTEM") -> list[ARL]:
        """Import ARL rules from CSV text."""
        try:
            reader = csv.DictReader(StringIO(csv_text.strip()))
            if not reader.fieldnames:
                raise ValueError("CSV is empty or has no header")

            required_fields = {"arl_code", "arl_group", "arl_name", "priority_order"}
            if not required_fields.issubset(set(reader.fieldnames)):
                raise ValueError(f"CSV missing required fields: {required_fields}")

            rules = []
            for row_num, row in enumerate(reader, start=2):
                try:
                    priority_order = int(row.get("priority_order", 0) or 0)
                    sla_hours_str = row.get("sla_hours", "").strip()
                    sla_hours = int(sla_hours_str) if sla_hours_str else None

                    req = ARLCreateRequest(
                        arl_code=row.get("arl_code", "").strip(),
                        arl_group=row.get("arl_group", "").strip(),
                        arl_name=row.get("arl_name", "").strip(),
                        priority_order=priority_order,
                        country_scope=row.get("country_scope", "").strip() or None,
                        keyword_match=row.get("keyword_match", "").strip() or None,
                        legal_type_match=row.get("legal_type_match", "").strip() or None,
                        tst_id_match=row.get("tst_id_match", "").strip() or None,
                        complexity_scope=row.get("complexity_scope", "").strip() or None,
                        default_pic_id=row.get("default_pic_id", "").strip() or None,
                        default_backup_id=row.get("default_backup_id", "").strip() or None,
                        sla_hours=sla_hours,
                        sla_days_suffix=row.get("sla_days_suffix", "").strip() or None,
                        description=row.get("description", "").strip() or None,
                        example_tasks=row.get("example_tasks", "").strip() or None,
                    )
                    arl = self.create(req, emp_id)
                    rules.append(arl)
                except ValueError as e:
                    raise ValueError(f"Row {row_num}: {str(e)}")

            return rules
        except csv.Error as e:
            raise ValueError(f"CSV parsing error: {str(e)}")


arl_service = ARLService()

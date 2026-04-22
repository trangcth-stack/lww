"""WeeklyReportService — auto-population of WRP (WeeklyReport) sections A-E for LF410."""

import json
from uuid import uuid4
from typing import Optional, Dict, List
from datetime import datetime, timedelta

from src.modules.tsi.model import TSI, TSIStatus, UrgencyLevel, ComplexityLevel, LegalType
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository
from src.modules.wrp.model import WRP, WRPStatus
from src.modules.wrp.repository import wrp_repository


def _parse_date(date_str: Optional[str]) -> Optional[datetime]:
    """Parse ISO date string (YYYY-MM-DD) to datetime. Returns None if invalid."""
    if not date_str:
        return None
    try:
        return datetime.fromisoformat(date_str)
    except (ValueError, TypeError):
        return None


def _get_iso_week_start(reference_date: datetime) -> datetime:
    """Get the Monday (week start) of the ISO week containing reference_date."""
    # ISO week 1 is the week with the first Thursday of the year
    # Monday = day 0 in ISO weekday (1 = Monday, 7 = Sunday)
    # We want to get the Monday of the week
    iso_calendar = reference_date.isocalendar()
    # Reconstruct the Monday of this ISO week
    year = iso_calendar.year
    week = iso_calendar.week
    # January 4 is always in week 1, so we start from there
    jan4 = datetime(year, 1, 4)
    week_one_monday = jan4 - timedelta(days=jan4.weekday())  # weekday(): 0=Monday
    target_monday = week_one_monday + timedelta(weeks=week - 1)
    return target_monday


def _get_iso_week_end(week_start: datetime) -> datetime:
    """Get the Sunday (week end) from a Monday week start."""
    return week_start + timedelta(days=6)


class WeeklyReportService:
    """
    Auto-populate WRP (WeeklyReport) sections A-E from live TSI data.

    Sections:
    - A: Task counts by legal_type × urgency_level (JSON)
    - B: UT1 + L1/L2 tasks (JSON list)
    - C: Tasks with deadline within 7 days (JSON list)
    - D: Completed tasks this week (JSON list)
    - E: Issues requiring manager decision (blockers/escalations, JSON list)
    """

    def generate_draft(self, emp_id: str, week_date: Optional[str] = None) -> WRP:
        """
        Auto-populate all 5 sections and create a DRAFT WRP.

        Args:
            emp_id: Employee ID who owns this weekly report
            week_date: ISO date string (YYYY-MM-DD), defaults to today

        Returns:
            Created WRP instance with all sections populated

        Raises:
            ValueError: If employee not found or invalid date
        """
        # Parse reference date or use today
        if week_date:
            try:
                reference_dt = datetime.fromisoformat(week_date)
            except ValueError:
                raise ValueError(f"Invalid date format: {week_date}. Expected YYYY-MM-DD")
        else:
            reference_dt = datetime.utcnow()

        # Get week boundaries
        week_start_dt = _get_iso_week_start(reference_dt)
        week_end_dt = _get_iso_week_end(week_start_dt)
        week_start_str = week_start_dt.strftime("%Y-%m-%d")
        week_end_str = week_end_dt.strftime("%Y-%m-%d")

        # Build all sections
        section_a = self._build_section_a()
        section_b = self._build_section_b()
        section_c = self._build_section_c(week_start_str)
        section_d = self._build_section_d(week_start_str, week_end_str)
        section_e = self._build_section_e()

        # Create WRP
        wrp_id = f"WRP-{uuid4().hex[:8]}"
        wrp = WRP(
            wrp_id=wrp_id,
            emp_id=emp_id,
            week_start=week_start_str,
            section_a_data=section_a,
            section_b_data=section_b,
            section_c_data=section_c,
            section_d_data=section_d,
            section_e_data=section_e,
            status=WRPStatus.DRAFT,
        )
        wrp_repository.create(wrp)
        return wrp

    def _build_section_a(self) -> str:
        """
        Build Section A: Task counts by legal_type × urgency_level.

        Format:
        {
            "A_ASSET": {"UT1": 3, "UT2": 5, "UT3": 1},
            "E_ENTITY": {"UT1": 2, "UT2": 4, "UT3": 0},
            "L_LABOR": {"UT1": 1, "UT2": 2, "UT3": 3}
        }
        """
        all_tsis = tsi_repository.get_all()

        # Initialize counts
        counts: Dict[str, Dict[str, int]] = {}
        for lt in LegalType:
            counts[lt.value] = {ul.value: 0 for ul in UrgencyLevel}

        # Count tasks by legal_type and urgency_level
        for tsi in all_tsis:
            if tsi.legal_type and tsi.urgency_level:
                lt = tsi.legal_type.value
                ul = tsi.urgency_level.value
                if lt in counts and ul in counts[lt]:
                    counts[lt][ul] += 1

        return json.dumps(counts, ensure_ascii=False)

    def _build_section_b(self) -> str:
        """
        Build Section B: UT1 + L1/L2 tasks (high-priority/complex).

        Returns JSON list of tasks where:
        - urgency_level = UT1, OR
        - complexity_level IN (L1, L2)

        Format:
        [
            {
                "tsi_id": "TSI-...",
                "title": "...",
                "legal_type": "A_ASSET",
                "urgency_level": "UT1",
                "complexity_level": "L1",
                "assigned_to": "emp-123",
                "status": "IN_PROGRESS"
            },
            ...
        ]
        """
        all_tsis = tsi_repository.get_all()

        filtered = [
            tsi for tsi in all_tsis
            if (tsi.urgency_level == UrgencyLevel.UT1) or
               (tsi.complexity_level in (ComplexityLevel.L1, ComplexityLevel.L2))
        ]

        result = [
            {
                "tsi_id": tsi.tsi_id,
                "task_code_display": tsi.task_code_display,
                "title": tsi.title,
                "legal_type": tsi.legal_type.value if tsi.legal_type else None,
                "urgency_level": tsi.urgency_level.value if tsi.urgency_level else None,
                "complexity_level": tsi.complexity_level.value if tsi.complexity_level else None,
                "assigned_to": tsi.assigned_to,
                "status": tsi.status.value,
            }
            for tsi in filtered
        ]

        return json.dumps(result, ensure_ascii=False)

    def _build_section_c(self, reference_date: str) -> str:
        """
        Build Section C: Tasks with due_date within next 7 days from reference date.

        reference_date: ISO date string (YYYY-MM-DD)

        Format:
        [
            {
                "tsi_id": "TSI-...",
                "title": "...",
                "due_date": "2026-04-20",
                "assigned_to": "emp-123",
                "status": "IN_PROGRESS",
                "days_remaining": 3
            },
            ...
        ]
        """
        all_tsis = tsi_repository.get_all()

        try:
            ref_dt = datetime.fromisoformat(reference_date)
        except ValueError:
            ref_dt = datetime.utcnow()

        # Calculate 7-day window
        threshold = ref_dt + timedelta(days=7)

        result = []
        for tsi in all_tsis:
            if not tsi.due_date:
                continue

            due_dt = _parse_date(tsi.due_date)
            if not due_dt:
                continue

            # Include tasks with due_date within 7 days from reference_date
            if ref_dt <= due_dt <= threshold:
                days_remaining = (due_dt - ref_dt).days
                result.append({
                    "tsi_id": tsi.tsi_id,
                    "task_code_display": tsi.task_code_display,
                    "title": tsi.title,
                    "due_date": tsi.due_date,
                    "assigned_to": tsi.assigned_to,
                    "status": tsi.status.value,
                    "days_remaining": days_remaining,
                })

        # Sort by due_date ascending
        result.sort(key=lambda x: x["due_date"])

        return json.dumps(result, ensure_ascii=False)

    def _build_section_d(self, week_start: str, week_end: str) -> str:
        """
        Build Section D: Tasks completed this week.

        Uses actual_completion_date within the ISO week.

        Format:
        [
            {
                "tsi_id": "TSI-...",
                "title": "...",
                "legal_type": "A_ASSET",
                "completed_at": "2026-04-18"
            },
            ...
        ]
        """
        all_tsis = tsi_repository.get_all()

        try:
            week_start_dt = datetime.fromisoformat(week_start)
            week_end_dt = datetime.fromisoformat(week_end)
        except ValueError:
            return json.dumps([])

        result = []
        for tsi in all_tsis:
            if tsi.status != TSIStatus.COMPLETED:
                continue

            if not tsi.actual_completion_date:
                continue

            completed_dt = _parse_date(tsi.actual_completion_date)
            if not completed_dt:
                continue

            # Include if actual_completion_date is within the week
            if week_start_dt <= completed_dt <= week_end_dt:
                result.append({
                    "tsi_id": tsi.tsi_id,
                    "task_code_display": tsi.task_code_display,
                    "title": tsi.title,
                    "legal_type": tsi.legal_type.value if tsi.legal_type else None,
                    "completed_at": tsi.actual_completion_date,
                })

        # Sort by completed_at ascending
        result.sort(key=lambda x: x["completed_at"])

        return json.dumps(result, ensure_ascii=False)

    def _build_section_e(self) -> str:
        """
        Build Section E: Issues requiring manager decision.

        Includes tasks with recent BLOCKER_REPORTED or ESCALATION_BOD events.

        Format:
        [
            {
                "tsi_id": "TSI-...",
                "title": "...",
                "description": "...",
                "reported_by": "emp-123",
                "reported_at": "2026-04-14T10:30:00",
                "event_type": "BLOCKER_REPORTED"
            },
            ...
        ]
        """
        all_tsis = tsi_repository.get_all()
        all_events = tsev_repository.get_by_tsi_ids([tsi.tsi_id for tsi in all_tsis])

        # Filter events: BLOCKER_REPORTED or ESCALATION_BOD
        relevant_events = [
            e for e in all_events
            if e.event_type in (TSEVEventType.BLOCKER_REPORTED, TSEVEventType.ESCALATION_BOD)
        ]

        # Group by tsi_id and get latest
        tsi_map = {tsi.tsi_id: tsi for tsi in all_tsis}
        latest_by_tsi = {}

        for event in relevant_events:
            if event.tsi_id not in latest_by_tsi:
                latest_by_tsi[event.tsi_id] = event
            elif event.created_at > latest_by_tsi[event.tsi_id].created_at:
                latest_by_tsi[event.tsi_id] = event

        result = []
        for tsi_id, event in latest_by_tsi.items():
            tsi = tsi_map.get(tsi_id)
            if not tsi:
                continue

            # Parse event_data for description
            description = ""
            if event.event_data:
                try:
                    data = json.loads(event.event_data)
                    description = data.get("description", "")
                except json.JSONDecodeError:
                    description = ""

            result.append({
                "tsi_id": tsi_id,
                "title": tsi.title,
                "description": description,
                "reported_by": event.emp_id,
                "reported_at": event.created_at.isoformat(),
                "event_type": event.event_type.value,
            })

        # Sort by reported_at descending (most recent first)
        result.sort(key=lambda x: x["reported_at"], reverse=True)

        return json.dumps(result, ensure_ascii=False)


# Singleton instance
weekly_report_service = WeeklyReportService()

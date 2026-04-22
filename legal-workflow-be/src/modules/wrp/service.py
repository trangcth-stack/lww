"""WRP service — business logic for weekly reports."""

from uuid import uuid4
from datetime import datetime, timedelta
from src.modules.wrp.model import WRP, WRPStatus
from src.modules.wrp.repository import wrp_repository
from src.modules.wrp.schema import WRPCreateRequest, WRPUpdateRequest, WRPSubmitRequest


def _generate_wrp_id() -> str:
    """Generate WRP ID in format WRP-XXXXXXXX."""
    return f"WRP-{uuid4().hex[:8]}"


def _get_iso_week_start(date_str: str) -> str:
    """
    Get ISO week start date (Monday) for a given date string.
    E.g. '2026-04-16' (Wednesday) → '2026-04-13' (Monday of that week).
    """
    try:
        dt = datetime.fromisoformat(date_str)
        # weekday(): Monday=0, Sunday=6
        monday = dt - timedelta(days=dt.weekday())
        return monday.strftime("%Y-%m-%d")
    except Exception:
        return date_str


class WRPService:
    """Service for WRP (WeeklyReport) operations."""

    def list_all(self, emp_id: str = None, week_start: str = None) -> list[WRP]:
        """List all WRP records, optionally filtered."""
        return wrp_repository.get_all(emp_id=emp_id, week_start=week_start)

    def get_by_id(self, wrp_id: str) -> WRP:
        """Get WRP by ID. Raises ValueError if not found."""
        wrp = wrp_repository.get_by_id(wrp_id)
        if wrp is None:
            raise ValueError(f"WRP '{wrp_id}' not found")
        return wrp

    def create(self, req: WRPCreateRequest) -> WRP:
        """Create a new WRP draft report."""
        wrp_id = _generate_wrp_id()
        now = datetime.utcnow()

        # Normalize week_start to ISO week start (Monday)
        week_start = _get_iso_week_start(req.week_start)

        wrp = WRP(
            wrp_id=wrp_id,
            emp_id=req.emp_id,
            week_start=week_start,
            section_a_data=req.section_a_data,
            section_b_data=req.section_b_data,
            section_c_data=req.section_c_data,
            section_d_data=req.section_d_data,
            section_e_data=req.section_e_data,
            status=WRPStatus.DRAFT,
            notes=req.notes,
            created_at=now,
            updated_at=now,
        )
        return wrp_repository.create(wrp)

    def update(self, wrp_id: str, req: WRPUpdateRequest) -> WRP:
        """Update a WRP draft (only if status is DRAFT)."""
        wrp = self.get_by_id(wrp_id)

        if wrp.status != WRPStatus.DRAFT:
            raise ValueError(f"Cannot update WRP '{wrp_id}' with status '{wrp.status}' (only DRAFT can be updated)")

        # Update fields
        if req.section_a_data is not None:
            wrp.section_a_data = req.section_a_data
        if req.section_b_data is not None:
            wrp.section_b_data = req.section_b_data
        if req.section_c_data is not None:
            wrp.section_c_data = req.section_c_data
        if req.section_d_data is not None:
            wrp.section_d_data = req.section_d_data
        if req.section_e_data is not None:
            wrp.section_e_data = req.section_e_data
        if req.notes is not None:
            wrp.notes = req.notes

        wrp.updated_at = datetime.utcnow()
        return wrp_repository.update(wrp)

    def submit(self, wrp_id: str, req: WRPSubmitRequest = None) -> WRP:
        """Submit a WRP (changes status from DRAFT to SUBMITTED)."""
        wrp = self.get_by_id(wrp_id)

        if wrp.status != WRPStatus.DRAFT:
            raise ValueError(f"Cannot submit WRP '{wrp_id}' with status '{wrp.status}' (only DRAFT can be submitted)")

        # Validate that at least some section has data
        has_data = any([
            wrp.section_a_data,
            wrp.section_b_data,
            wrp.section_c_data,
            wrp.section_d_data,
            wrp.section_e_data,
        ])
        if not has_data:
            raise ValueError(f"Cannot submit empty WRP '{wrp_id}' (at least one section must have data)")

        wrp.status = WRPStatus.SUBMITTED
        wrp.submitted_at = datetime.utcnow()
        wrp.updated_at = datetime.utcnow()
        if req and req.notes:
            wrp.notes = req.notes

        return wrp_repository.update(wrp)

    def get_current_for_emp(self, emp_id: str, reference_date: str = None) -> WRP:
        """
        Get WRP for current ISO week for a given employee.
        reference_date defaults to today if not provided.
        Raises ValueError if not found.
        """
        if reference_date is None:
            reference_date = datetime.utcnow().strftime("%Y-%m-%d")

        week_start = _get_iso_week_start(reference_date)
        wrp = wrp_repository.get_by_emp_and_week(emp_id, week_start)

        if wrp is None:
            raise ValueError(f"No WRP found for employee '{emp_id}' for week starting {week_start}")
        return wrp


wrp_service = WRPService()

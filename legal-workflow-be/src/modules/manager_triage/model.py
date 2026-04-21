"""VGT-01 Manager Triage — Pydantic models."""

from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import date


class TriageCard(BaseModel):
    """A task card rendered in the COO triage queue."""
    tsi_id: str
    tsi_code: str
    title: str
    urgency_level: Optional[str] = None
    status: str
    due_date: Optional[str] = None
    assigned_to: Optional[str] = None
    pic_name: Optional[str] = None
    days_remaining: Optional[int] = None
    country: Optional[str] = None
    task_code: Optional[str] = None
    # Rendered from manager_context template
    triage_title: Optional[str] = None
    urgency_note: Optional[str] = None
    stakes_summary: Optional[str] = None
    awaiting_approval_since: Optional[str] = None


class BatchApproveRequest(BaseModel):
    """Batch-approve multiple WAITING_APPROVAL tasks."""
    tsi_ids: list[str] = Field(..., min_length=1)
    notes: Optional[str] = None

    @field_validator("tsi_ids")
    @classmethod
    def check_max_size(cls, v: list[str]) -> list[str]:
        from src.constants.escalation import MAX_BATCH_SIZE
        if len(v) > MAX_BATCH_SIZE:
            raise ValueError(f"Batch size exceeds maximum of {MAX_BATCH_SIZE}")
        return v


class BatchApproveResult(BaseModel):
    """Result of a batch-approve operation (207 Multi-Status)."""
    approved: list[str] = []
    skipped: list[dict] = []  # {tsi_id, reason}
    failed: list[dict] = []   # {tsi_id, error}


class DelegateApproveRequest(BaseModel):
    """COO delegates approval authority to Legal Manager for one task."""
    delegate_to: str  # emp_id of the delegate (default: default_delegate_emp_id from config)
    notes: Optional[str] = None


class ExtendDeadlineRequest(BaseModel):
    """Extend a task deadline (requires Stage 2+ bottleneck OR COO role)."""
    new_due_date: str  # ISO date string YYYY-MM-DD
    reason: str

    @field_validator("new_due_date")
    @classmethod
    def validate_future_date(cls, v: str) -> str:
        try:
            d = date.fromisoformat(v)
            if d <= date.today():
                raise ValueError("new_due_date must be in the future")
        except ValueError as e:
            raise e
        return v


class VacationModeRequest(BaseModel):
    """Set or clear COO vacation mode."""
    until: Optional[str] = None  # ISO date or None to clear

    @field_validator("until")
    @classmethod
    def validate_until(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        from src.constants.escalation import VACATION_MODE_MAX_DAYS
        try:
            d = date.fromisoformat(v)
            if d <= date.today():
                raise ValueError("vacation_mode until must be a future date")
            delta = (d - date.today()).days
            if delta > VACATION_MODE_MAX_DAYS:
                raise ValueError(f"vacation_mode cannot exceed {VACATION_MODE_MAX_DAYS} days")
        except ValueError as e:
            raise e
        return v


class VacationModeStatus(BaseModel):
    """Current vacation mode state."""
    active: bool
    until: Optional[str] = None
    default_delegate_emp_id: Optional[str] = None

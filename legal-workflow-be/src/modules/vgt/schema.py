"""VGT request/response schemas — AP §1.4.4."""

from pydantic import BaseModel, Field
from typing import Optional


class VGTCreateRequest(BaseModel):
    """Schema for creating a new VGT — AP §1.4.4."""
    vgt_code: Optional[str] = None
    period_type: str  # MONTHLY or QUARTERLY
    period_value: str  # e.g. "2026-Q2"
    legal_group: str  # e.g. LF1xx_PN
    goal_count: int = 0
    actual_count: int = 0
    created_by: Optional[str] = None
    notes: Optional[str] = None


class VGTUpdateRequest(BaseModel):
    """Schema for updating an existing VGT — AP §1.4.4."""
    vgt_code: Optional[str] = None
    period_type: Optional[str] = None
    period_value: Optional[str] = None
    legal_group: Optional[str] = None
    goal_count: Optional[int] = None
    actual_count: Optional[int] = None
    alignment_score: Optional[float] = None
    created_by: Optional[str] = None
    status: Optional[str] = None  # ACTIVE, COMPLETED, DEFERRED, CANCELLED
    notes: Optional[str] = None


class VGTResponse(BaseModel):
    """Schema for VGT response — AP §1.4.4."""
    vgt_id: str
    vgt_code: Optional[str] = None
    period_type: str
    period_value: str
    legal_group: str
    goal_count: int
    actual_count: int
    alignment_score: float
    created_by: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: str
    updated_at: str

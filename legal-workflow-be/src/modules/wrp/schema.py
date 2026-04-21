"""WRP API request/response schemas — AP §1.4.2."""

from pydantic import BaseModel
from typing import Optional


class WRPCreateRequest(BaseModel):
    """Request to create a new WRP draft."""
    emp_id: str
    week_start: str  # ISO week start (YYYY-MM-DD format)
    section_a_data: Optional[str] = None
    section_b_data: Optional[str] = None
    section_c_data: Optional[str] = None
    section_d_data: Optional[str] = None
    section_e_data: Optional[str] = None
    notes: Optional[str] = None


class WRPUpdateRequest(BaseModel):
    """Request to update a WRP draft (only if status is DRAFT)."""
    section_a_data: Optional[str] = None
    section_b_data: Optional[str] = None
    section_c_data: Optional[str] = None
    section_d_data: Optional[str] = None
    section_e_data: Optional[str] = None
    notes: Optional[str] = None


class WRPSubmitRequest(BaseModel):
    """Request to submit a WRP (changes status to SUBMITTED)."""
    notes: Optional[str] = None


class WRPResponse(BaseModel):
    """WRP response schema — AP §1.4.2."""
    wrp_id: str
    wrp_code: Optional[str] = None
    emp_id: str
    week_start: str
    week_end: Optional[str] = None
    section_a_data: Optional[str] = None
    section_b_data: Optional[str] = None
    section_c_data: Optional[str] = None
    section_d_data: Optional[str] = None
    section_e_data: Optional[str] = None
    status: str
    submitted_at: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[str] = None
    notes: Optional[str] = None
    created_at: str
    updated_at: str

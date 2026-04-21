"""PLG request/response schemas."""

from pydantic import BaseModel, Field
from typing import Optional


class PLGCreateRequest(BaseModel):
    """Schema for creating a new PLG."""
    urgency_code: str = Field(..., min_length=1)
    urgency_name: str = Field(..., min_length=1)
    color: Optional[str] = None
    review_frequency: Optional[str] = None
    description: Optional[str] = None
    sort_order: int = 0


class PLGUpdateRequest(BaseModel):
    """Schema for updating an existing PLG."""
    urgency_name: Optional[str] = None
    color: Optional[str] = None
    review_frequency: Optional[str] = None
    description: Optional[str] = None
    sort_order: Optional[int] = None

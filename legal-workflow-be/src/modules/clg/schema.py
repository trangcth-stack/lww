"""CLG request/response schemas."""

from pydantic import BaseModel, Field
from typing import Optional


class CLGCreateRequest(BaseModel):
    """Schema for creating a new CLG."""
    complexity_code: str = Field(..., min_length=1)
    complexity_name: str = Field(..., min_length=1)
    description: Optional[str] = None
    sort_order: int = 0


class CLGUpdateRequest(BaseModel):
    """Schema for updating an existing CLG."""
    complexity_name: Optional[str] = None
    description: Optional[str] = None
    sort_order: Optional[int] = None

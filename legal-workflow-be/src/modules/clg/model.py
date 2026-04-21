"""CLG (ComplexityLevelGrid) entity model."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class CLG(BaseModel):
    """ComplexityLevelGrid entity — defines complexity levels."""
    clg_id: str
    complexity_code: str
    complexity_name: str
    description: Optional[str] = None
    sort_order: int = 0
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

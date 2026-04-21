"""PLG (PriorityLevelGrid) entity model."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class PLG(BaseModel):
    """PriorityLevelGrid entity — defines urgency levels."""
    plg_id: str
    urgency_code: str
    urgency_name: str
    color: Optional[str] = None
    review_frequency: Optional[str] = None
    description: Optional[str] = None
    sort_order: int = 0
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

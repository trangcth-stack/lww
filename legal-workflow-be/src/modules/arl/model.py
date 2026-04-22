"""ARL (AssignmentRule) entity model — AP §1.4.1."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class ARL(BaseModel):
    """AssignmentRule entity — defines task assignment rules by group, priority, and conditions."""
    arl_id: str
    arl_code: str
    arl_group: str
    arl_name: str
    priority_order: int = 0
    country_scope: Optional[str] = None
    keyword_match: Optional[str] = None
    legal_type_match: Optional[str] = None  # AP §1.4.1: renamed from legal_type, supports ANY
    tst_id_match: Optional[str] = None  # AP §1.4.1: filter by TaskType
    complexity_scope: Optional[str] = None  # AP §1.4.1: L1/L2 vs L3/L4 scoping
    default_pic_id: Optional[str] = None
    default_backup_id: Optional[str] = None  # AP §1.4.1: renamed from backup_pic_id
    sla_hours: Optional[int] = None
    sla_days_suffix: Optional[str] = None  # AP §1.4.1: display suffix e.g. "business days"
    description: Optional[str] = None
    example_tasks: Optional[str] = None  # AP §1.4.1: example task descriptions
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

"""WRP (WeeklyReport) entity model — AP §1.4.2."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, timedelta
from enum import Enum


class WRPStatus(str, Enum):
    """WRP status enum."""
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    REVIEWED = "REVIEWED"


class WRP(BaseModel):
    """WeeklyReport entity — AP §1.4.2."""
    wrp_id: str
    wrp_code: Optional[str] = None  # AP §1.4.2: business code, format WRP-2026W15-EMP002
    emp_id: str
    week_start: str  # ISO week start (YYYY-MM-DD format)
    week_end: Optional[str] = None  # AP §1.4.2: Sunday of week = week_start + 6 days
    section_a_data: Optional[str] = None  # JSON string: task counts by legal_type × urgency
    section_b_data: Optional[str] = None  # JSON string: UT1 + L1/L2 tasks
    section_c_data: Optional[str] = None  # JSON string: tasks with deadline within 7 days
    section_d_data: Optional[str] = None  # JSON string: completed tasks this week
    section_e_data: Optional[str] = None  # JSON string: issues requiring manager decision
    status: WRPStatus = WRPStatus.DRAFT
    submitted_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None  # emp_id of reviewer
    reviewed_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    @staticmethod
    def generate_wrp_code(emp_id: str, week_start: str) -> str:
        """Generate WRP business code: WRP-{year}W{week}-{emp_id}."""
        try:
            dt = datetime.fromisoformat(week_start)
            year = dt.year
            week_num = dt.isocalendar()[1]
            return f"WRP-{year}W{week_num:02d}-{emp_id}"
        except (ValueError, TypeError):
            return f"WRP-UNKNOWN-{emp_id}"

    @staticmethod
    def compute_week_end(week_start: str) -> str:
        """Compute week_end = week_start + 6 days (Sunday)."""
        try:
            dt = datetime.fromisoformat(week_start)
            end = dt + timedelta(days=6)
            return end.strftime("%Y-%m-%d")
        except (ValueError, TypeError):
            return ""

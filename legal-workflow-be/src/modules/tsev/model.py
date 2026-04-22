"""TSEV (TaskEvent) entity model."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class TSEVEventType(str, Enum):
    # v7 original (8)
    CREATE = "CREATE"
    UPLOAD = "UPLOAD"
    VIEW = "VIEW"
    UPDATE = "UPDATE"
    COMMENT = "COMMENT"
    APPROVE = "APPROVE"
    REJECT = "REJECT"
    REASSIGN = "REASSIGN"
    # LF410 Phase 1 (+14)
    REQUEST_RECEIVED = "REQUEST_RECEIVED"
    TASK_INGESTED = "TASK_INGESTED"
    AUTO_ASSIGNED = "AUTO_ASSIGNED"
    MANAGER_REVIEWED = "MANAGER_REVIEWED"
    ASSIGNMENT_SET = "ASSIGNMENT_SET"
    STATUS_UPDATE = "STATUS_UPDATE"
    BLOCKER_REPORTED = "BLOCKER_REPORTED"
    ESCALATION_BOD = "ESCALATION_BOD"
    DAILY_REVIEW = "DAILY_REVIEW"
    COORDINATION_ACTION = "COORDINATION_ACTION"
    WEEKLY_REPORT_SUBMITTED = "WEEKLY_REPORT_SUBMITTED"
    DONE_CHECKLIST_PASS = "DONE_CHECKLIST_PASS"
    MONTHLY_REVIEW = "MONTHLY_REVIEW"
    QUARTERLY_ALIGNMENT = "QUARTERLY_ALIGNMENT"


class TSEV(BaseModel):
    """TaskEvent entity — logs events on task instances."""
    tsev_id: str
    tsi_id: str
    event_type: TSEVEventType
    emp_id: str
    event_data: Optional[str] = None  # JSON string
    tdi_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

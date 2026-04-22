"""TSI (TaskInstance) entity model."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class TSIStatus(str, Enum):
    DRAFT = "DRAFT"
    NOT_START = "NOT_START"  # LF410: task chưa bắt đầu
    IN_PROGRESS = "IN_PROGRESS"
    WAITING_APPROVAL = "WAITING_APPROVAL"  # VGT-03: blocked on COO approval
    PENDING_REVIEW = "PENDING_REVIEW"
    PENDING = "PENDING"
    SUBMITTED = "SUBMITTED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class TSIPriority(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    URGENT = "URGENT"


# --- LF410 Enums ---

class UrgencyLevel(str, Enum):
    """Priority/Urgency levels from PLG grid."""
    UT1 = "UT1"  # Khẩn cấp
    UT2 = "UT2"  # Bình thường
    UT3 = "UT3"  # Không gấp


class ComplexityLevel(str, Enum):
    """Complexity levels from CLG grid. L1=Chaotic (most complex)."""
    L1 = "L1"  # Chaotic
    L2 = "L2"  # Complex
    L3 = "L3"  # Complicated
    L4 = "L4"  # Simple


class LegalType(str, Enum):
    """Legal domain classification."""
    A_ASSET = "A_ASSET"
    E_ENTITY = "E_ENTITY"
    L_LABOR = "L_LABOR"


class RequestChannel(str, Enum):
    """How the task was received."""
    DISCORD = "DISCORD"
    ZALO = "ZALO"
    EMAIL = "EMAIL"
    MEETING = "MEETING"
    IN_PERSON = "IN_PERSON"
    AUTO = "AUTO"
    BOT_DISCORD = "BOT_DISCORD"


class TSI(BaseModel):
    """TaskInstance entity — a concrete task instance."""
    tsi_id: str
    tsi_code: str
    tst_id: str  # FK -> TST
    my_parent_task: Optional[str] = None  # FK -> TSI
    title: str
    description: Optional[str] = None
    status: TSIStatus = TSIStatus.DRAFT
    priority: Optional[TSIPriority] = None
    requested_by: Optional[str] = None  # FK -> EMP
    assigned_to: Optional[str] = None  # FK -> EMP
    due_date: Optional[str] = None
    actual_completion_date: Optional[str] = None
    current_tst_level: Optional[int] = None
    current_tst_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    metadata: Optional[str] = None  # JSON string for additional fields
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    # --- LF410 Phase 1: +10 fields ---
    urgency_level: Optional[UrgencyLevel] = None
    complexity_level: Optional[ComplexityLevel] = None
    legal_type: Optional[LegalType] = None
    request_channel: Optional[RequestChannel] = None
    requested_by_external: Optional[str] = None  # External requester name
    main_supporter_id: Optional[str] = None  # FK -> EMP
    drive_link: Optional[str] = None  # Google Drive link
    vendor_used: Optional[str] = None  # FK -> fps_ven
    cancel_reason: Optional[str] = None
    task_code_display: Optional[str] = None  # Auto-gen [A004] format
    # VGT-03: COO bottleneck tracking
    waiting_for_role: Optional[str] = None  # "COO" when blocked on approval
    awaiting_approval_since: Optional[str] = None  # ISO datetime string

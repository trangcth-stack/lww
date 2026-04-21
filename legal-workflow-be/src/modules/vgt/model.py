"""VGT (Voi Tổng — Strategic Alignment) entity model — AP §1.4.4."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class VGTStatus(str, Enum):
    """VGT goal status — AP §1.4.4."""
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    DEFERRED = "DEFERRED"
    CANCELLED = "CANCELLED"


class VGTPeriodType(str, Enum):
    """Period type — AP §1.4.4."""
    MONTHLY = "MONTHLY"
    QUARTERLY = "QUARTERLY"


class VGT(BaseModel):
    """VGT (Voi Tổng) entity — strategic alignment goals per AP §1.4.4.

    Fields:
        vgt_code: Unique business code
        period_type: MONTHLY or QUARTERLY
        period_value: e.g. "2026-Q2" or "2026-04"
        legal_group: e.g. LF1xx_PN, LF2xx_ENTITY
        goal_count: Target count (INT)
        actual_count: Actual achieved count (INT)
        alignment_score: FLOAT 0-100, computed as min(100, actual/goal × 100)
        created_by: FK → EMP who created
        status: ACTIVE/COMPLETED/DEFERRED/CANCELLED
    """
    vgt_id: str
    vgt_code: Optional[str] = None  # UNIQUE business code
    period_type: VGTPeriodType  # MONTHLY or QUARTERLY
    period_value: str  # e.g. "2026-Q2"
    legal_group: str  # e.g. LF1xx_PN
    goal_count: int = 0
    actual_count: int = 0
    alignment_score: float = 0.0  # min(100, actual/goal × 100)
    created_by: Optional[str] = None  # FK → EMP
    status: VGTStatus = VGTStatus.ACTIVE
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    def compute_alignment_score(self) -> float:
        """Compute alignment_score = min(100, actual_count / goal_count × 100)."""
        if self.goal_count <= 0:
            return 0.0
        return min(100.0, (self.actual_count / self.goal_count) * 100)

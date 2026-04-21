"""VGT service — business logic layer — AP §1.4.4."""

from uuid import uuid4
from typing import List, Optional
from src.modules.vgt.model import VGT, VGTStatus, VGTPeriodType
from src.modules.vgt.repository import vgt_repository
from src.modules.vgt.schema import VGTCreateRequest, VGTUpdateRequest


class VGTService:
    """Service layer for VGT operations — AP §1.4.4."""

    def __init__(self):
        self.repo = vgt_repository

    def list_all(self) -> List[VGT]:
        """Get all active VGT goals."""
        return self.repo.get_all()

    def get_by_id(self, vgt_id: str) -> VGT:
        """Get a VGT by ID."""
        vgt = self.repo.get_by_id(vgt_id)
        if not vgt:
            raise ValueError(f"VGT '{vgt_id}' not found")
        return vgt

    def get_by_period(self, period_type: str, period_value: Optional[str] = None) -> List[VGT]:
        """Get VGT goals by period type and optionally period value."""
        return self.repo.get_by_period(period_type, period_value)

    def get_by_legal_group(self, legal_group: str) -> List[VGT]:
        """Get all VGT goals for a legal group."""
        return self.repo.get_by_legal_group(legal_group)

    def create(self, req: VGTCreateRequest) -> VGT:
        """Create a new VGT goal."""
        valid_types = {e.value for e in VGTPeriodType}
        if req.period_type not in valid_types:
            raise ValueError(f"Invalid period_type '{req.period_type}'. Must be one of: {valid_types}")

        vgt_id = f"VGT-{uuid4().hex[:8]}"
        vgt_code = req.vgt_code or f"VGT-{vgt_id[-8:]}"

        vgt = VGT(
            vgt_id=vgt_id,
            vgt_code=vgt_code,
            period_type=VGTPeriodType(req.period_type),
            period_value=req.period_value,
            legal_group=req.legal_group,
            goal_count=req.goal_count,
            actual_count=req.actual_count,
            created_by=req.created_by,
        )
        # Auto-compute alignment score
        vgt.alignment_score = vgt.compute_alignment_score()
        return self.repo.create(vgt)

    def update(self, vgt_id: str, req: VGTUpdateRequest) -> VGT:
        """Update a VGT goal. Auto-recomputes alignment_score."""
        updates = req.model_dump(exclude_unset=True)

        if "period_type" in updates:
            valid_types = {e.value for e in VGTPeriodType}
            if updates["period_type"] not in valid_types:
                raise ValueError(f"Invalid period_type '{updates['period_type']}'")

        vgt = self.repo.update(vgt_id, updates)
        if not vgt:
            raise ValueError(f"VGT '{vgt_id}' not found")
        return vgt

    def delete(self, vgt_id: str) -> bool:
        """Delete a VGT goal (soft delete)."""
        return self.repo.delete(vgt_id)

    def mark_completed(self, vgt_id: str, actual_count: Optional[int] = None) -> VGT:
        """Mark a VGT goal as completed."""
        updates = {"status": VGTStatus.COMPLETED}
        if actual_count is not None:
            updates["actual_count"] = actual_count
        return self.update(vgt_id, VGTUpdateRequest(**updates))


vgt_service = VGTService()

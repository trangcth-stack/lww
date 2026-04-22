"""PLG service — business logic layer."""

from uuid import uuid4
from src.modules.plg.model import PLG
from src.modules.plg.repository import plg_repository
from src.modules.plg.schema import PLGCreateRequest, PLGUpdateRequest


class PLGService:
    """Service layer for PLG operations."""

    def __init__(self):
        self.repo = plg_repository

    def list_all(self):
        """Get all PLGs."""
        return self.repo.get_all()

    def get_by_id(self, plg_id: str) -> PLG:
        """Get a PLG by ID."""
        plg = self.repo.get_by_id(plg_id)
        if not plg:
            raise ValueError(f"PLG '{plg_id}' not found")
        return plg

    def get_by_code(self, urgency_code: str) -> PLG:
        """Get a PLG by urgency code."""
        plg = self.repo.get_by_code(urgency_code)
        if not plg:
            raise ValueError(f"PLG with code '{urgency_code}' not found")
        return plg

    def create(self, req: PLGCreateRequest) -> PLG:
        """Create a new PLG."""
        plg_id = f"PLG-{uuid4().hex[:8]}"
        plg = PLG(
            plg_id=plg_id,
            urgency_code=req.urgency_code,
            urgency_name=req.urgency_name,
            color=req.color,
            review_frequency=req.review_frequency,
            description=req.description,
            sort_order=req.sort_order,
        )
        return self.repo.create(plg)

    def update(self, plg_id: str, req: PLGUpdateRequest) -> PLG:
        """Update a PLG."""
        updates = req.model_dump(exclude_unset=True)
        plg = self.repo.update(plg_id, updates)
        if not plg:
            raise ValueError(f"PLG '{plg_id}' not found")
        return plg

    def delete(self, plg_id: str) -> bool:
        """Delete a PLG (soft delete)."""
        return self.repo.delete(plg_id)


plg_service = PLGService()

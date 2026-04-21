"""CLG service — business logic layer."""

from uuid import uuid4
from src.modules.clg.model import CLG
from src.modules.clg.repository import clg_repository
from src.modules.clg.schema import CLGCreateRequest, CLGUpdateRequest


class CLGService:
    """Service layer for CLG operations."""

    def __init__(self):
        self.repo = clg_repository

    def list_all(self):
        """Get all CLGs."""
        return self.repo.get_all()

    def get_by_id(self, clg_id: str) -> CLG:
        """Get a CLG by ID."""
        clg = self.repo.get_by_id(clg_id)
        if not clg:
            raise ValueError(f"CLG '{clg_id}' not found")
        return clg

    def get_by_code(self, complexity_code: str) -> CLG:
        """Get a CLG by complexity code."""
        clg = self.repo.get_by_code(complexity_code)
        if not clg:
            raise ValueError(f"CLG with code '{complexity_code}' not found")
        return clg

    def create(self, req: CLGCreateRequest) -> CLG:
        """Create a new CLG."""
        clg_id = f"CLG-{uuid4().hex[:8]}"
        clg = CLG(
            clg_id=clg_id,
            complexity_code=req.complexity_code,
            complexity_name=req.complexity_name,
            description=req.description,
            sort_order=req.sort_order,
        )
        return self.repo.create(clg)

    def update(self, clg_id: str, req: CLGUpdateRequest) -> CLG:
        """Update a CLG."""
        updates = req.model_dump(exclude_unset=True)
        clg = self.repo.update(clg_id, updates)
        if not clg:
            raise ValueError(f"CLG '{clg_id}' not found")
        return clg

    def delete(self, clg_id: str) -> bool:
        """Delete a CLG (soft delete)."""
        return self.repo.delete(clg_id)


clg_service = CLGService()

"""Seed CLG data from AP."""

from src.modules.clg.model import CLG
from src.modules.clg.repository import clg_repository


CLG_SEED = [
    CLG(
        clg_id="CLG-L1",
        complexity_code="L1",
        complexity_name="Chaotic",
        description="Chưa có tiền lệ, cần sếp quyết định",
        sort_order=1,
    ),
    CLG(
        clg_id="CLG-L2",
        complexity_code="L2",
        complexity_name="Complex",
        description="Nhiều bên liên quan, cần phối hợp",
        sort_order=2,
    ),
    CLG(
        clg_id="CLG-L3",
        complexity_code="L3",
        complexity_name="Complicated",
        description="Có quy trình nhưng cần chuyên môn",
        sort_order=3,
    ),
    CLG(
        clg_id="CLG-L4",
        complexity_code="L4",
        complexity_name="Simple",
        description="Quy trình rõ ràng, làm theo checklist",
        sort_order=4,
    ),
]


def seed_all():
    """Seed all CLG data."""
    clg_repository.seed(CLG_SEED)

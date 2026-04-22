"""Seed PLG data — AP §1.4.3."""

from src.modules.plg.model import PLG
from src.modules.plg.repository import plg_repository


PLG_SEED = [
    PLG(
        plg_id="PLG-UT1",
        urgency_code="UT1",
        urgency_name="Khẩn cấp",
        color="#FF0000",
        review_frequency="Hàng ngày (continuous)",  # AP §1.4.3
        sort_order=1,
    ),
    PLG(
        plg_id="PLG-UT2",
        urgency_code="UT2",
        urgency_name="Bình thường",
        color="#FFC107",
        review_frequency="2 lần/tuần",  # AP §1.4.3
        sort_order=2,
    ),
    PLG(
        plg_id="PLG-UT3",
        urgency_code="UT3",
        urgency_name="Không gấp",
        color="#4CAF50",
        review_frequency="Theo lịch định kỳ",  # AP §1.4.3
        sort_order=3,
    ),
]


def seed_all():
    """Seed all PLG data."""
    plg_repository.seed(PLG_SEED)

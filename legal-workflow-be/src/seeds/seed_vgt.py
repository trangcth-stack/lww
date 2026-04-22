"""Seed VGT (Voi Tổng) data for LF410 Phase 4 — AP §1.4.4."""

from src.modules.vgt.model import VGT, VGTPeriodType, VGTStatus
from src.modules.vgt.repository import vgt_repository


VGT_SEED = [
    VGT(
        vgt_id="VGT-001",
        vgt_code="VGT-2026Q2-LF1xx",
        period_type=VGTPeriodType.QUARTERLY,
        period_value="2026-Q2",
        legal_group="LF1xx_PN",
        goal_count=50,
        actual_count=38,
        alignment_score=76.0,
        created_by="EMP-001",
        status=VGTStatus.ACTIVE,
        notes="SLA compliance target cho Asset group Q2 2026",
    ),
    VGT(
        vgt_id="VGT-002",
        vgt_code="VGT-2026Q2-LF2xx",
        period_type=VGTPeriodType.QUARTERLY,
        period_value="2026-Q2",
        legal_group="LF2xx_ENTITY",
        goal_count=30,
        actual_count=12,
        alignment_score=40.0,
        created_by="EMP-001",
        status=VGTStatus.ACTIVE,
        notes="Entity migration target Q2 2026",
    ),
    VGT(
        vgt_id="VGT-003",
        vgt_code="VGT-2026Q2-LF3xx",
        period_type=VGTPeriodType.QUARTERLY,
        period_value="2026-Q2",
        legal_group="LF3xx_LABOR",
        goal_count=40,
        actual_count=35,
        alignment_score=87.5,
        created_by="EMP-002",
        status=VGTStatus.ACTIVE,
        notes="Labor processing optimization Q2 2026",
    ),
    VGT(
        vgt_id="VGT-004",
        vgt_code="VGT-2026M04-KB",
        period_type=VGTPeriodType.MONTHLY,
        period_value="2026-04",
        legal_group="KNOWLEDGE_BASE",
        goal_count=40,
        actual_count=12,
        alignment_score=30.0,
        created_by="EMP-003",
        status=VGTStatus.ACTIVE,
        notes="Knowledge base articles target April 2026",
    ),
]


def seed_all():
    """Seed all VGT data."""
    vgt_repository.seed(VGT_SEED)

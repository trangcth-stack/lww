"""VGT repository tests — AP §1.4.4."""

import pytest
from datetime import datetime
from src.config.database import reset_db
from src.modules.vgt.model import VGT, VGTStatus, VGTPeriodType
from src.modules.vgt.repository import vgt_repository


@pytest.fixture(autouse=True)
def setup_db():
    """Reset database before each test."""
    reset_db()
    vgt_repository.clear()
    yield
    vgt_repository.clear()


class TestVGTRepository:
    """Test VGT repository CRUD operations."""

    def test_create_vgt(self):
        """Test creating a VGT."""
        vgt = VGT(
            vgt_id="VGT-001",
            vgt_code="VGT-Q2-LF1xx",
            period_type=VGTPeriodType.QUARTERLY,
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            created_by="EMP-001",
        )
        result = vgt_repository.create(vgt)
        assert result.vgt_id == "VGT-001"
        assert result.legal_group == "LF1xx_PN"

    def test_get_by_id(self):
        """Test retrieving a VGT by ID."""
        vgt = VGT(
            vgt_id="VGT-002",
            period_type=VGTPeriodType.MONTHLY,
            period_value="2026-04",
            legal_group="LF2xx_Asset",
            goal_count=5,
        )
        vgt_repository.create(vgt)

        retrieved = vgt_repository.get_by_id("VGT-002")
        assert retrieved is not None
        assert retrieved.legal_group == "LF2xx_Asset"
        assert retrieved.goal_count == 5

    def test_get_by_id_not_found(self):
        """Test retrieving non-existent VGT returns None."""
        result = vgt_repository.get_by_id("VGT-NONEXIST")
        assert result is None

    def test_get_all(self):
        """Test retrieving all VGTs."""
        vgt1 = VGT(vgt_id="VGT-001", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN", goal_count=10)
        vgt2 = VGT(vgt_id="VGT-002", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF2xx_Asset", goal_count=15)
        vgt_repository.create(vgt1)
        vgt_repository.create(vgt2)

        all_vgts = vgt_repository.get_all()
        assert len(all_vgts) == 2
        ids = {v.vgt_id for v in all_vgts}
        assert "VGT-001" in ids
        assert "VGT-002" in ids

    def test_get_by_period(self):
        """Test retrieving VGTs by period type and value."""
        vgt1 = VGT(vgt_id="VGT-001", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN")
        vgt2 = VGT(vgt_id="VGT-002", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF2xx_Asset")
        vgt3 = VGT(vgt_id="VGT-003", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q3", legal_group="LF3xx_Labor")
        vgt_repository.create(vgt1)
        vgt_repository.create(vgt2)
        vgt_repository.create(vgt3)

        q2_goals = vgt_repository.get_by_period("QUARTERLY", "2026-Q2")
        assert len(q2_goals) == 2
        groups = {v.legal_group for v in q2_goals}
        assert "LF1xx_PN" in groups
        assert "LF2xx_Asset" in groups

    def test_get_by_legal_group(self):
        """Test retrieving VGTs by legal group."""
        vgt1 = VGT(vgt_id="VGT-001", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN", created_by="EMP-001")
        vgt2 = VGT(vgt_id="VGT-002", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF2xx_Asset", created_by="EMP-002")
        vgt3 = VGT(vgt_id="VGT-003", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN", created_by="EMP-001")
        vgt_repository.create(vgt1)
        vgt_repository.create(vgt2)
        vgt_repository.create(vgt3)

        lf1_goals = vgt_repository.get_by_legal_group("LF1xx_PN")
        assert len(lf1_goals) == 2

    def test_update_vgt(self):
        """Test updating a VGT."""
        vgt = VGT(vgt_id="VGT-001", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN", goal_count=10, actual_count=5)
        vgt_repository.create(vgt)

        updates = {"actual_count": 8, "status": VGTStatus.COMPLETED.value}
        updated = vgt_repository.update("VGT-001", updates)
        assert updated is not None
        assert updated.actual_count == 8
        assert updated.status == VGTStatus.COMPLETED
        # alignment_score auto-computed: 8/10 = 80%
        assert updated.alignment_score == 80.0

    def test_update_nonexistent(self):
        """Test updating non-existent VGT returns None."""
        result = vgt_repository.update("VGT-NONEXIST", {"actual_count": 5})
        assert result is None

    def test_delete_vgt(self):
        """Test deleting a VGT (soft delete)."""
        vgt = VGT(vgt_id="VGT-001", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN")
        vgt_repository.create(vgt)

        deleted = vgt_repository.delete("VGT-001")
        assert deleted is True

        # Verify it's marked as CANCELLED (soft delete)
        result = vgt_repository.get_by_id("VGT-001")
        assert result is not None
        assert result.status == VGTStatus.CANCELLED

    def test_delete_nonexistent(self):
        """Test deleting non-existent VGT returns False."""
        result = vgt_repository.delete("VGT-NONEXIST")
        assert result is False

    def test_clear(self):
        """Test clearing all VGT data."""
        vgt1 = VGT(vgt_id="VGT-001", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN")
        vgt2 = VGT(vgt_id="VGT-002", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF2xx_Asset")
        vgt_repository.create(vgt1)
        vgt_repository.create(vgt2)

        vgt_repository.clear()
        all_vgts = vgt_repository.get_all()
        assert len(all_vgts) == 0

    def test_seed(self):
        """Test seeding VGT data."""
        vgt1 = VGT(vgt_id="VGT-001", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q2", legal_group="LF1xx_PN")
        vgt2 = VGT(vgt_id="VGT-002", period_type=VGTPeriodType.QUARTERLY, period_value="2026-Q3", legal_group="LF2xx_Asset")
        vgt_list = [vgt1, vgt2]

        vgt_repository.seed(vgt_list)
        all_vgts = vgt_repository.get_all()
        assert len(all_vgts) == 2

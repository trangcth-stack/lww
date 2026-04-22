"""VGT service tests — AP §1.4.4."""

import pytest
from src.config.database import reset_db
from src.modules.vgt.service import vgt_service
from src.modules.vgt.schema import VGTCreateRequest, VGTUpdateRequest
from src.modules.vgt.repository import vgt_repository


@pytest.fixture(autouse=True)
def setup_db():
    """Reset database before each test."""
    reset_db()
    vgt_repository.clear()
    yield
    vgt_repository.clear()


class TestVGTService:
    """Test VGT service business logic."""

    def test_list_all(self):
        """Test listing all VGTs."""
        req1 = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            created_by="EMP-001",
        )
        req2 = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF2xx_Asset",
            goal_count=15,
        )
        vgt_service.create(req1)
        vgt_service.create(req2)

        all_vgts = vgt_service.list_all()
        assert len(all_vgts) == 2

    def test_get_by_id(self):
        """Test getting a VGT by ID."""
        req = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
        )
        created = vgt_service.create(req)

        retrieved = vgt_service.get_by_id(created.vgt_id)
        assert retrieved.legal_group == "LF1xx_PN"
        assert retrieved.goal_count == 10

    def test_get_by_id_not_found(self):
        """Test getting non-existent VGT raises error."""
        with pytest.raises(ValueError, match="not found"):
            vgt_service.get_by_id("VGT-NONEXIST")

    def test_create_valid_period_type(self):
        """Test creating VGT with valid period_type."""
        req = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q1",
            legal_group="LF1xx_PN",
        )
        vgt = vgt_service.create(req)
        assert vgt.period_type.value == "QUARTERLY"

    def test_create_invalid_period_type(self):
        """Test creating VGT with invalid period_type raises error."""
        req = VGTCreateRequest(
            period_type="YEARLY",
            period_value="2026",
            legal_group="LF1xx_PN",
        )
        with pytest.raises(ValueError, match="Invalid period_type"):
            vgt_service.create(req)

    def test_create_with_all_fields(self):
        """Test creating VGT with all optional fields."""
        req = VGTCreateRequest(
            vgt_code="VGT-Q2-LF1xx-001",
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=8,
            created_by="EMP-001",
            notes="Test notes",
        )
        vgt = vgt_service.create(req)
        assert vgt.legal_group == "LF1xx_PN"
        assert vgt.goal_count == 10
        assert vgt.actual_count == 8
        assert vgt.alignment_score == 80.0  # auto-computed: 8/10 × 100

    def test_update_vgt(self):
        """Test updating a VGT."""
        req = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=5,
        )
        created = vgt_service.create(req)

        update_req = VGTUpdateRequest(
            actual_count=8,
            notes="Progress update",
        )
        updated = vgt_service.update(created.vgt_id, update_req)
        assert updated.actual_count == 8
        assert updated.alignment_score == 80.0  # auto-recomputed

    def test_update_nonexistent(self):
        """Test updating non-existent VGT raises error."""
        update_req = VGTUpdateRequest(actual_count=5)
        with pytest.raises(ValueError, match="not found"):
            vgt_service.update("VGT-NONEXIST", update_req)

    def test_delete_vgt(self):
        """Test deleting a VGT."""
        req = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
        )
        created = vgt_service.create(req)

        deleted = vgt_service.delete(created.vgt_id)
        assert deleted is True

    def test_get_by_period(self):
        """Test getting VGTs by period."""
        req1 = VGTCreateRequest(period_type="QUARTERLY", period_value="2026-Q2", legal_group="LF1xx_PN")
        req2 = VGTCreateRequest(period_type="QUARTERLY", period_value="2026-Q2", legal_group="LF2xx_Asset")
        req3 = VGTCreateRequest(period_type="QUARTERLY", period_value="2026-Q3", legal_group="LF3xx_Labor")
        vgt_service.create(req1)
        vgt_service.create(req2)
        vgt_service.create(req3)

        q2_goals = vgt_service.get_by_period("QUARTERLY", "2026-Q2")
        assert len(q2_goals) == 2
        groups = {v.legal_group for v in q2_goals}
        assert "LF1xx_PN" in groups
        assert "LF2xx_Asset" in groups

    def test_get_by_legal_group(self):
        """Test getting VGTs by legal group."""
        req1 = VGTCreateRequest(period_type="QUARTERLY", period_value="2026-Q2", legal_group="LF1xx_PN", created_by="EMP-001")
        req2 = VGTCreateRequest(period_type="QUARTERLY", period_value="2026-Q2", legal_group="LF2xx_Asset", created_by="EMP-002")
        vgt_service.create(req1)
        vgt_service.create(req2)

        lf1_goals = vgt_service.get_by_legal_group("LF1xx_PN")
        assert len(lf1_goals) == 1
        assert lf1_goals[0].legal_group == "LF1xx_PN"

    def test_mark_completed(self):
        """Test marking a VGT as completed."""
        req = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=5,
        )
        created = vgt_service.create(req)

        completed = vgt_service.mark_completed(created.vgt_id, 10)
        assert completed.status.value == "COMPLETED"
        assert completed.actual_count == 10
        assert completed.alignment_score == 100.0

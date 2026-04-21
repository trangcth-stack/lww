"""VGT model and entity tests — AP §1.4.4."""

import pytest
from datetime import datetime
from src.modules.vgt.model import VGT, VGTStatus, VGTPeriodType


class TestVGTModel:
    """Test VGT model instantiation and validation."""

    def test_vgt_creation_full(self):
        """Test creating a full VGT with all fields."""
        vgt = VGT(
            vgt_id="VGT-001",
            vgt_code="VGT-Q2-LF1xx",
            period_type=VGTPeriodType.QUARTERLY,
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=8,
            alignment_score=80.0,
            created_by="EMP-001",
            status=VGTStatus.ACTIVE,
            notes="Test notes",
        )
        assert vgt.vgt_id == "VGT-001"
        assert vgt.vgt_code == "VGT-Q2-LF1xx"
        assert vgt.period_type == VGTPeriodType.QUARTERLY
        assert vgt.period_value == "2026-Q2"
        assert vgt.legal_group == "LF1xx_PN"
        assert vgt.status == VGTStatus.ACTIVE
        assert vgt.goal_count == 10
        assert vgt.actual_count == 8

    def test_vgt_creation_minimal(self):
        """Test creating a minimal VGT with required fields."""
        vgt = VGT(
            vgt_id="VGT-002",
            period_type=VGTPeriodType.MONTHLY,
            period_value="2026-04",
            legal_group="LF2xx_Asset",
        )
        assert vgt.vgt_id == "VGT-002"
        assert vgt.period_type == VGTPeriodType.MONTHLY
        assert vgt.status == VGTStatus.ACTIVE  # Default
        assert vgt.goal_count == 0  # Default
        assert vgt.actual_count == 0  # Default

    def test_vgt_status_enum(self):
        """Test VGT status enum values."""
        assert VGTStatus.ACTIVE.value == "ACTIVE"
        assert VGTStatus.COMPLETED.value == "COMPLETED"
        assert VGTStatus.DEFERRED.value == "DEFERRED"
        assert VGTStatus.CANCELLED.value == "CANCELLED"

    def test_vgt_period_type_enum(self):
        """Test VGT period type enum values."""
        assert VGTPeriodType.MONTHLY.value == "MONTHLY"
        assert VGTPeriodType.QUARTERLY.value == "QUARTERLY"

    def test_vgt_default_timestamps(self):
        """Test that created_at and updated_at are set by default."""
        vgt = VGT(
            vgt_id="VGT-003",
            period_type=VGTPeriodType.QUARTERLY,
            period_value="2026-Q3",
            legal_group="LF3xx_Labor",
        )
        assert isinstance(vgt.created_at, datetime)
        assert isinstance(vgt.updated_at, datetime)

    def test_vgt_compute_alignment_score(self):
        """Test compute_alignment_score method."""
        vgt = VGT(
            vgt_id="VGT-004",
            period_type=VGTPeriodType.QUARTERLY,
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=8,
        )
        score = vgt.compute_alignment_score()
        assert score == 80.0

    def test_vgt_compute_alignment_score_zero_goal(self):
        """Test compute_alignment_score with zero goal_count."""
        vgt = VGT(
            vgt_id="VGT-005",
            period_type=VGTPeriodType.QUARTERLY,
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=0,
            actual_count=5,
        )
        assert vgt.compute_alignment_score() == 0.0

    def test_vgt_compute_alignment_score_capped_at_100(self):
        """Test alignment score caps at 100%."""
        vgt = VGT(
            vgt_id="VGT-006",
            period_type=VGTPeriodType.QUARTERLY,
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=15,
        )
        assert vgt.compute_alignment_score() == 100.0

    def test_vgt_model_dump(self):
        """Test model_dump serialization."""
        vgt = VGT(
            vgt_id="VGT-007",
            vgt_code="VGT-Q4-LF2xx",
            period_type=VGTPeriodType.QUARTERLY,
            period_value="2026-Q4",
            legal_group="LF2xx_Asset",
            created_by="EMP-002",
        )
        dumped = vgt.model_dump(mode="json")
        assert dumped["vgt_id"] == "VGT-007"
        assert dumped["vgt_code"] == "VGT-Q4-LF2xx"
        assert dumped["period_type"] == "QUARTERLY"
        assert dumped["period_value"] == "2026-Q4"
        assert dumped["legal_group"] == "LF2xx_Asset"

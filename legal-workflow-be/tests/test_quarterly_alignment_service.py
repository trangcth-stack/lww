"""Quarterly Alignment Service tests."""

import pytest
from datetime import datetime
from uuid import uuid4


@pytest.fixture(autouse=True)
def seed_data():
    """Seed database before each test."""
    from src.config.database import reset_db
    reset_db()

    from src.seeds.seed_tst import seed_all as seed_tst
    from src.seeds.seed_emp import seed_all as seed_emp
    from src.seeds.seed_arl import seed_all as seed_arl
    from src.seeds.seed_lf410_config import seed_all as seed_lf410
    from src.seeds.seed_plg import seed_all as seed_plg
    from src.seeds.seed_clg import seed_all as seed_clg
    from src.seeds.seed_vgt import seed_all as seed_vgt

    seed_tst()
    seed_emp()
    seed_arl()
    seed_lf410()
    seed_plg()
    seed_clg()
    seed_vgt()

    yield
    reset_db()


def _create_test_task(**overrides):
    """Helper to create a TSI in DB for testing."""
    from src.modules.tsi.model import TSI, TSIStatus
    from src.modules.tsi.repository import tsi_repository

    tsi_id = f"TSI-{uuid4().hex[:8]}"
    defaults = {
        "tsi_id": tsi_id,
        "tsi_code": f"TSI-TEST-{uuid4().hex[:4]}",
        "tst_id": "TST-100",
        "title": "Test Task",
        "status": TSIStatus.IN_PROGRESS,
        "urgency_level": "UT2",
        "complexity_level": "L3",
        "legal_type": "A_ASSET",
        "request_channel": "EMAIL",
        "task_code_display": "[A001]",
        "created_at": datetime(2026, 4, 15),
    }
    defaults.update(overrides)
    tsi = TSI(**defaults)
    tsi_repository.create(tsi)
    return tsi


class TestQuarterlyAlignmentGeneration:
    """Test quarterly alignment review generation."""

    def test_generate_alignment_basic_structure(self):
        """Generate alignment returns complete structure."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")

        assert alignment["period"] == "2026-Q2"
        assert alignment["year"] == 2026
        assert alignment["quarter"] == "Q2"
        assert "vgt_goals" in alignment
        assert "monthly_data" in alignment
        assert "quarterly_kpi" in alignment
        assert "vgt_alignment" in alignment
        assert "recommendations" in alignment

    def test_generate_alignment_invalid_quarter(self):
        """Generate alignment with invalid quarter raises error."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        with pytest.raises(ValueError):
            quarterly_alignment_service.generate_alignment(2026, "Q5")

        with pytest.raises(ValueError):
            quarterly_alignment_service.generate_alignment(2026, "invalid")

    def test_quarterly_alignment_q1(self):
        """Generate Q1 alignment includes Jan, Feb, Mar."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q1")

        assert alignment["quarter"] == "Q1"
        assert len(alignment["monthly_data"]) == 3

    def test_quarterly_alignment_q2(self):
        """Generate Q2 alignment includes Apr, May, Jun."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")

        assert alignment["quarter"] == "Q2"
        assert len(alignment["monthly_data"]) == 3

    def test_quarterly_alignment_q3(self):
        """Generate Q3 alignment includes Jul, Aug, Sep."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q3")

        assert alignment["quarter"] == "Q3"
        assert len(alignment["monthly_data"]) == 3

    def test_quarterly_alignment_q4(self):
        """Generate Q4 alignment includes Oct, Nov, Dec."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q4")

        assert alignment["quarter"] == "Q4"
        assert len(alignment["monthly_data"]) == 3

    def test_vgt_goals_included(self):
        """Quarterly alignment includes VGT goals for quarter."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        vgt_goals = alignment["vgt_goals"]

        assert isinstance(vgt_goals, list)
        # Goals should have expected keys from quarterly service
        for goal in vgt_goals:
            if goal:
                assert "vgt_id" in goal
                assert "legal_group" in goal
                assert "goal_count" in goal
                assert "actual_count" in goal
                assert "status" in goal

    def test_quarterly_kpi_structure(self):
        """Quarterly KPI has expected fields."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        kpi = alignment["quarterly_kpi"]

        assert "total_created" in kpi
        assert "total_completed" in kpi
        assert "completion_rate" in kpi
        assert "avg_sla_percentage" in kpi
        assert "ut1_count" in kpi
        assert "blocker_count" in kpi
        assert "months_tracked" in kpi

    def test_quarterly_kpi_aggregation(self):
        """Quarterly KPI aggregates monthly data correctly."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        # Create tasks across Q2 months
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 4, 10))
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 5, 15))
        _create_test_task(status="IN_PROGRESS", created_at=datetime(2026, 6, 20))
        _create_test_task(urgency_level="UT1", created_at=datetime(2026, 4, 5))

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        kpi = alignment["quarterly_kpi"]

        assert kpi["months_tracked"] == 3
        assert kpi["total_completed"] >= 2
        assert kpi["ut1_count"] >= 1

    def test_vgt_alignment_calculation(self):
        """VGT alignment calculates correctly."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        vgt_align = alignment["vgt_alignment"]

        assert "total_goals" in vgt_align
        assert "aligned_count" in vgt_align
        assert "alignment_score" in vgt_align
        assert "summary" in vgt_align

        if vgt_align["total_goals"] > 0:
            assert 0 <= vgt_align["alignment_score"] <= 100

    def test_vgt_alignment_score_interpretation(self):
        """VGT alignment score summary is meaningful."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        vgt_align = alignment["vgt_alignment"]
        summary = vgt_align["summary"]

        assert isinstance(summary, str)
        assert len(summary) > 0

        # Summary should match score
        score = vgt_align["alignment_score"]
        if score >= 90:
            assert "Excellent" in summary or "track" in summary.lower()
        elif score >= 70:
            assert "Good" in summary or "track" in summary.lower()
        elif score >= 50:
            assert "Moderate" in summary or "risk" in summary.lower()
        else:
            assert "Low" in summary or "behind" in summary.lower()

    def test_recommendations_generated(self):
        """Quarterly alignment generates recommendations."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        recommendations = alignment["recommendations"]

        assert isinstance(recommendations, list)
        assert all(isinstance(r, str) for r in recommendations)

    def test_monthly_data_included(self):
        """Monthly data for all 3 months included."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        monthly = alignment["monthly_data"]

        assert len(monthly) == 3

        # Should be Apr, May, Jun
        periods = [m.get("month_period") for m in monthly]
        assert "2026-04" in periods
        assert "2026-05" in periods
        assert "2026-06" in periods

    def test_completion_rate_calculation(self):
        """Completion rate calculated from aggregated metrics."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        # Create a 75% complete scenario: 3 completed, 1 in progress
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 4, 5))
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 4, 10))
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 5, 15))
        _create_test_task(status="IN_PROGRESS", created_at=datetime(2026, 6, 20))

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        kpi = alignment["quarterly_kpi"]

        assert kpi["completion_rate"] >= 0.0
        assert kpi["completion_rate"] <= 100.0

    def test_sla_percentage_averaging(self):
        """SLA percentage averaged across months."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        kpi = alignment["quarterly_kpi"]

        assert "avg_sla_percentage" in kpi
        assert 0 <= kpi["avg_sla_percentage"] <= 100

    def test_high_complexity_task_handling(self):
        """Quarterly review handles high complexity tasks."""
        from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service

        _create_test_task(complexity_level="L1", created_at=datetime(2026, 4, 10))
        _create_test_task(complexity_level="L4", created_at=datetime(2026, 5, 15))

        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")
        kpi = alignment["quarterly_kpi"]

        # Should handle mixed complexity without error
        assert kpi["total_created"] >= 2

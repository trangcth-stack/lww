"""Monthly Review Service tests."""

import pytest
from datetime import datetime, timedelta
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

    seed_tst()
    seed_emp()
    seed_arl()
    seed_lf410()
    seed_plg()
    seed_clg()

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


class TestMonthlyReviewGeneration:
    """Test monthly review generation logic."""

    def test_generate_review_basic(self):
        """Generate review returns basic structure."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        review = monthly_review_service.generate_review(2026, 4)

        assert review["month_period"] == "2026-04"
        assert review["year"] == 2026
        assert review["month"] == 4
        assert "task_metrics" in review
        assert "by_legal_type" in review
        assert "by_urgency" in review
        assert "team_metrics" in review
        assert "sla_metrics" in review
        assert "highlights" in review
        assert "recommendations" in review

    def test_generate_review_invalid_month(self):
        """Generate review with invalid month raises error."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        with pytest.raises(ValueError):
            monthly_review_service.generate_review(2026, 13)

        with pytest.raises(ValueError):
            monthly_review_service.generate_review(2026, 0)

    def test_task_metrics_counting(self):
        """Task metrics correctly counts tasks by status."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        # Create tasks with different statuses
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 4, 10))
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 4, 15))
        _create_test_task(status="IN_PROGRESS", created_at=datetime(2026, 4, 12))
        _create_test_task(status="CANCELLED", created_at=datetime(2026, 4, 20))

        review = monthly_review_service.generate_review(2026, 4)
        metrics = review["task_metrics"]

        assert metrics["created"] >= 4
        assert metrics["completed"] >= 2
        assert metrics["in_progress"] >= 1
        assert metrics["cancelled"] >= 1

    def test_breakdown_by_legal_type(self):
        """Breakdown by legal_type is correct."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        _create_test_task(legal_type="A_ASSET", created_at=datetime(2026, 4, 10))
        _create_test_task(legal_type="A_ASSET", created_at=datetime(2026, 4, 15))
        _create_test_task(legal_type="E_ENTITY", created_at=datetime(2026, 4, 12))
        _create_test_task(legal_type="L_LABOR", created_at=datetime(2026, 4, 20))

        review = monthly_review_service.generate_review(2026, 4)
        breakdown = review["by_legal_type"]

        assert breakdown.get("A_ASSET", 0) >= 2
        assert breakdown.get("E_ENTITY", 0) >= 1
        assert breakdown.get("L_LABOR", 0) >= 1

    def test_breakdown_by_urgency(self):
        """Breakdown by urgency_level is correct."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        _create_test_task(urgency_level="UT1", created_at=datetime(2026, 4, 10))
        _create_test_task(urgency_level="UT1", created_at=datetime(2026, 4, 15))
        _create_test_task(urgency_level="UT2", created_at=datetime(2026, 4, 12))
        _create_test_task(urgency_level="UT3", created_at=datetime(2026, 4, 20))

        review = monthly_review_service.generate_review(2026, 4)
        breakdown = review["by_urgency"]

        assert breakdown.get("UT1", 0) >= 2
        assert breakdown.get("UT2", 0) >= 1
        assert breakdown.get("UT3", 0) >= 1

    def test_breakdown_by_complexity(self):
        """Breakdown by complexity_level is correct."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        _create_test_task(complexity_level="L1", created_at=datetime(2026, 4, 10))
        _create_test_task(complexity_level="L2", created_at=datetime(2026, 4, 15))
        _create_test_task(complexity_level="L3", created_at=datetime(2026, 4, 12))
        _create_test_task(complexity_level="L4", created_at=datetime(2026, 4, 20))

        review = monthly_review_service.generate_review(2026, 4)
        breakdown = review["by_complexity"]

        assert breakdown.get("L1", 0) >= 1
        assert breakdown.get("L2", 0) >= 1
        assert breakdown.get("L3", 0) >= 1
        assert breakdown.get("L4", 0) >= 1

    def test_team_metrics_by_employee(self):
        """Team metrics aggregates by assigned employee."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        _create_test_task(assigned_to="EMP-001", status="COMPLETED", created_at=datetime(2026, 4, 10))
        _create_test_task(assigned_to="EMP-001", status="IN_PROGRESS", created_at=datetime(2026, 4, 15))
        _create_test_task(assigned_to="EMP-002", status="COMPLETED", created_at=datetime(2026, 4, 12))

        review = monthly_review_service.generate_review(2026, 4)
        team = review["team_metrics"]

        emp1 = next((t for t in team if t["emp_id"] == "EMP-001"), None)
        emp2 = next((t for t in team if t["emp_id"] == "EMP-002"), None)

        assert emp1 is not None
        assert emp1["total"] >= 2
        assert emp1["completed"] >= 1
        assert emp1["in_progress"] >= 1

        assert emp2 is not None
        assert emp2["total"] >= 1
        assert emp2["completed"] >= 1

    def test_blocker_metrics_count(self):
        """Blocker metrics counts escalated tasks."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        _create_test_task(created_at=datetime(2026, 4, 10))
        _create_test_task(created_at=datetime(2026, 4, 15))

        review = monthly_review_service.generate_review(2026, 4)
        blockers = review["blocker_metrics"]

        assert "count" in blockers
        assert "examples" in blockers
        assert isinstance(blockers["count"], int)
        assert isinstance(blockers["examples"], list)

    def test_sla_metrics_calculation(self):
        """SLA metrics calculates on-time and overdue."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        # On-time: completed before due date
        _create_test_task(
            status="COMPLETED",
            due_date="2026-04-20",
            created_at=datetime(2026, 4, 10),
            updated_at=datetime(2026, 4, 18),
        )

        # Overdue: completed after due date
        _create_test_task(
            status="COMPLETED",
            due_date="2026-04-15",
            created_at=datetime(2026, 4, 10),
            updated_at=datetime(2026, 4, 20),
        )

        review = monthly_review_service.generate_review(2026, 4)
        sla = review["sla_metrics"]

        assert "on_time" in sla
        assert "overdue" in sla
        assert "percentage" in sla
        assert 0 <= sla["percentage"] <= 100

    def test_highlights_generated(self):
        """Highlights are auto-generated from metrics."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        _create_test_task(created_at=datetime(2026, 4, 10))
        _create_test_task(created_at=datetime(2026, 4, 15))

        review = monthly_review_service.generate_review(2026, 4)
        highlights = review["highlights"]

        assert isinstance(highlights, list)
        assert len(highlights) > 0
        assert all(isinstance(h, str) for h in highlights)

    def test_recommendations_generated(self):
        """Recommendations are auto-generated from metrics."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        _create_test_task(created_at=datetime(2026, 4, 10))
        _create_test_task(created_at=datetime(2026, 4, 15))

        review = monthly_review_service.generate_review(2026, 4)
        recommendations = review["recommendations"]

        assert isinstance(recommendations, list)
        assert all(isinstance(r, str) for r in recommendations)

    def test_empty_month_returns_zeros(self):
        """Review for month with no tasks returns zero metrics."""
        from src.modules.legal.monthly_review_service import monthly_review_service

        review = monthly_review_service.generate_review(2026, 5)  # May (no tasks created yet)

        assert review["task_metrics"]["created"] == 0
        assert review["task_metrics"]["completed"] == 0
        assert len(review["by_legal_type"]) == 0
        assert len(review["by_urgency"]) == 0

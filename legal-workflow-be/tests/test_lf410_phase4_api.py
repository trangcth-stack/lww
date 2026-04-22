"""LF410 Phase 4 — Monthly & Quarterly Review API tests."""

import pytest
from datetime import datetime, timedelta
from tests.helpers import make_token, auth_header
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


class TestMonthlyReviewAPI:
    """Test GET /api/legal/review/monthly."""

    @pytest.mark.asyncio
    async def test_monthly_review_returns_data(self, client):
        """GET monthly review returns monthly KPI data."""
        # Create test tasks
        _create_test_task(urgency_level="UT1", status="COMPLETED", created_at=datetime(2026, 4, 10))
        _create_test_task(urgency_level="UT2", status="IN_PROGRESS", created_at=datetime(2026, 4, 15))

        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/monthly?year=2026&month=4",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "data" in data
        review = data["data"]

        # Check structure
        assert "month_period" in review
        assert "task_metrics" in review
        assert "by_legal_type" in review
        assert "by_urgency" in review
        assert "team_metrics" in review
        assert "sla_metrics" in review
        assert "highlights" in review
        assert "recommendations" in review

    @pytest.mark.asyncio
    async def test_monthly_review_with_valid_params(self, client):
        """Monthly review accepts year and month parameters."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/monthly?year=2026&month=4",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["month_period"] == "2026-04"

    @pytest.mark.asyncio
    async def test_monthly_review_invalid_month(self, client):
        """Monthly review with invalid month returns 400."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/monthly?year=2026&month=13",
            headers=auth_header(token),
        )
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_monthly_review_missing_params_returns_422(self, client):
        """Monthly review without year or month returns 422 (validation)."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/monthly",
            headers=auth_header(token),
        )
        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_monthly_review_requires_manager_role(self, client):
        """Monthly review requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="LEGAL_STAFF")
        response = await client.get(
            "/api/legal/review/monthly?year=2026&month=4",
            headers=auth_header(token),
        )
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_monthly_review_admin_allowed(self, client):
        """ADMIN role can access monthly review."""
        token = make_token(role="ADMIN")
        response = await client.get(
            "/api/legal/review/monthly?year=2026&month=4",
            headers=auth_header(token),
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_monthly_review_requires_auth(self, client):
        """Monthly review requires authentication."""
        response = await client.get("/api/legal/review/monthly?year=2026&month=4")
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_monthly_review_includes_metrics(self, client):
        """Monthly review includes all metric sections."""
        _create_test_task(created_at=datetime(2026, 4, 10))

        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/monthly?year=2026&month=4",
            headers=auth_header(token),
        )
        review = response.json()["data"]

        # Verify all sections
        assert "created" in review["task_metrics"]
        assert "completed" in review["task_metrics"]
        assert isinstance(review["team_metrics"], list)
        assert isinstance(review["highlights"], list)
        assert isinstance(review["recommendations"], list)


class TestQuarterlyReviewAPI:
    """Test GET /api/legal/review/quarterly."""

    @pytest.mark.asyncio
    async def test_quarterly_review_returns_data(self, client):
        """GET quarterly review returns quarterly alignment data."""
        # Create test tasks across Q2
        _create_test_task(urgency_level="UT1", created_at=datetime(2026, 4, 10))
        _create_test_task(status="COMPLETED", created_at=datetime(2026, 5, 15))
        _create_test_task(created_at=datetime(2026, 6, 20))

        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q2",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "data" in data
        review = data["data"]

        # Check structure
        assert "period" in review
        assert "vgt_goals" in review
        assert "monthly_data" in review
        assert "quarterly_kpi" in review
        assert "vgt_alignment" in review
        assert "recommendations" in review

    @pytest.mark.asyncio
    async def test_quarterly_review_q1(self, client):
        """Quarterly review for Q1."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q1",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["quarter"] == "Q1"
        assert data["period"] == "2026-Q1"

    @pytest.mark.asyncio
    async def test_quarterly_review_q2(self, client):
        """Quarterly review for Q2."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q2",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["quarter"] == "Q2"

    @pytest.mark.asyncio
    async def test_quarterly_review_q3(self, client):
        """Quarterly review for Q3."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q3",
            headers=auth_header(token),
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_quarterly_review_q4(self, client):
        """Quarterly review for Q4."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q4",
            headers=auth_header(token),
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_quarterly_review_invalid_quarter(self, client):
        """Quarterly review with invalid quarter returns 400."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q5",
            headers=auth_header(token),
        )
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_quarterly_review_missing_params(self, client):
        """Quarterly review without year or quarter returns 422 (validation)."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly",
            headers=auth_header(token),
        )
        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_quarterly_review_requires_manager_role(self, client):
        """Quarterly review requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="LEGAL_STAFF")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q2",
            headers=auth_header(token),
        )
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_quarterly_review_requires_auth(self, client):
        """Quarterly review requires authentication."""
        response = await client.get("/api/legal/review/quarterly?year=2026&quarter=Q2")
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_quarterly_review_includes_vgt_goals(self, client):
        """Quarterly review includes VGT goals."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q2",
            headers=auth_header(token),
        )
        review = response.json()["data"]

        assert "vgt_goals" in review
        assert isinstance(review["vgt_goals"], list)

    @pytest.mark.asyncio
    async def test_quarterly_review_includes_monthly_breakdown(self, client):
        """Quarterly review includes monthly data breakdown."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q2",
            headers=auth_header(token),
        )
        review = response.json()["data"]

        assert "monthly_data" in review
        assert len(review["monthly_data"]) == 3

    @pytest.mark.asyncio
    async def test_quarterly_review_includes_kpi(self, client):
        """Quarterly review includes quarterly KPI."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q2",
            headers=auth_header(token),
        )
        review = response.json()["data"]

        kpi = review["quarterly_kpi"]
        assert "total_created" in kpi
        assert "total_completed" in kpi
        assert "completion_rate" in kpi
        assert "avg_sla_percentage" in kpi

    @pytest.mark.asyncio
    async def test_quarterly_review_includes_alignment(self, client):
        """Quarterly review includes VGT alignment score."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/quarterly?year=2026&quarter=Q2",
            headers=auth_header(token),
        )
        review = response.json()["data"]

        alignment = review["vgt_alignment"]
        assert "alignment_score" in alignment
        assert "summary" in alignment
        assert 0 <= alignment["alignment_score"] <= 100

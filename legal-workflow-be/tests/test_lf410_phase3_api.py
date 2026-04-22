"""LF410 Phase 3 — Management Layer API tests."""

import json
import pytest
from tests.helpers import make_token, auth_header
from datetime import datetime, timedelta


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


def _create_test_task(client_sync=None, **overrides):
    """Helper to create a TSI directly in DB for testing."""
    from uuid import uuid4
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
    }
    defaults.update(overrides)
    tsi = TSI(**defaults)
    tsi_repository.create(tsi)
    return tsi


class TestWeeklyDraftAPI:
    """Test GET /api/legal/weekly/draft."""

    @pytest.mark.asyncio
    async def test_weekly_draft_creates_wrp(self, client):
        """Weekly draft endpoint creates a WRP with auto-populated sections."""
        # Create some test tasks first
        _create_test_task(urgency_level="UT1", legal_type="A_ASSET", status="IN_PROGRESS")
        _create_test_task(urgency_level="UT2", legal_type="E_ENTITY", status="NOT_START")

        token = make_token()
        response = await client.get(
            "/api/legal/weekly/draft",
            headers=auth_header(token),
        )
        assert response.status_code == 201
        data = response.json()
        assert data["success"] is True
        assert data["data"]["status"] == "DRAFT"
        assert data["data"]["section_a_data"] is not None

    @pytest.mark.asyncio
    async def test_weekly_draft_with_week_param(self, client):
        """Weekly draft accepts optional week parameter."""
        token = make_token()
        response = await client.get(
            "/api/legal/weekly/draft?week=2026-04-14",
            headers=auth_header(token),
        )
        assert response.status_code == 201
        data = response.json()
        assert data["data"]["week_start"] == "2026-04-13"  # Monday of that week

    @pytest.mark.asyncio
    async def test_weekly_draft_requires_auth(self, client):
        """Weekly draft requires authentication."""
        response = await client.get("/api/legal/weekly/draft")
        assert response.status_code == 401


class TestWeeklySubmitAPI:
    """Test POST /api/legal/weekly/{wrp_id}/submit."""

    @pytest.mark.asyncio
    async def test_submit_weekly_report(self, client):
        """Submit moves WRP from DRAFT to SUBMITTED."""
        # First generate a draft
        _create_test_task(urgency_level="UT1", legal_type="A_ASSET")

        token = make_token()
        draft_resp = await client.get(
            "/api/legal/weekly/draft",
            headers=auth_header(token),
        )
        wrp_id = draft_resp.json()["data"]["wrp_id"]

        # Submit it
        response = await client.post(
            f"/api/legal/weekly/{wrp_id}/submit",
            headers=auth_header(token),
            json={"notes": "All good this week"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["data"]["status"] == "SUBMITTED"

    @pytest.mark.asyncio
    async def test_submit_nonexistent_wrp_returns_400(self, client):
        """Submit non-existent WRP returns error."""
        token = make_token()
        response = await client.post(
            "/api/legal/weekly/WRP-NONEXIST/submit",
            headers=auth_header(token),
            json={},
        )
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_submit_already_submitted_returns_400(self, client):
        """Cannot submit an already-submitted WRP."""
        _create_test_task(urgency_level="UT1", legal_type="A_ASSET")

        token = make_token()
        draft_resp = await client.get(
            "/api/legal/weekly/draft",
            headers=auth_header(token),
        )
        wrp_id = draft_resp.json()["data"]["wrp_id"]

        # Submit once
        await client.post(
            f"/api/legal/weekly/{wrp_id}/submit",
            headers=auth_header(token),
            json={},
        )

        # Submit again — should fail
        response = await client.post(
            f"/api/legal/weekly/{wrp_id}/submit",
            headers=auth_header(token),
            json={},
        )
        assert response.status_code == 400


class TestDailyReviewAPI:
    """Test GET /api/legal/review/daily."""

    @pytest.mark.asyncio
    async def test_daily_review_returns_data(self, client):
        """Daily review returns aggregated data."""
        # Create tasks of various types
        _create_test_task(urgency_level="UT1", status="IN_PROGRESS", assigned_to="EMP-002")
        _create_test_task(
            urgency_level="UT2",
            status="IN_PROGRESS",
            assigned_to="EMP-003",
            due_date=(datetime.utcnow() + timedelta(days=2)).strftime("%Y-%m-%d"),
        )
        _create_test_task(status="NOT_START")

        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/review/daily",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert "urgent_tasks" in data
        assert "approaching_deadline" in data
        assert "workload_by_employee" in data
        assert "not_started_tasks" in data
        assert "summary" in data

    @pytest.mark.asyncio
    async def test_daily_review_requires_manager_role(self, client):
        """Daily review requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="LEGAL_STAFF")
        response = await client.get(
            "/api/legal/review/daily",
            headers=auth_header(token),
        )
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_daily_review_admin_allowed(self, client):
        """ADMIN role can access daily review."""
        token = make_token(role="ADMIN")
        response = await client.get(
            "/api/legal/review/daily",
            headers=auth_header(token),
        )
        assert response.status_code == 200


class TestCoordinateAPI:
    """Test POST /api/legal/review/coordinate."""

    @pytest.mark.asyncio
    async def test_coordinate_change_pic(self, client):
        """Coordinate action: change PIC."""
        tsi = _create_test_task(assigned_to="EMP-002")

        token = make_token(role="LEGAL_MANAGER")
        response = await client.post(
            "/api/legal/review/coordinate",
            headers=auth_header(token),
            json={
                "tsi_id": tsi.tsi_id,
                "action": "change_pic",
                "params": {"new_pic_id": "EMP-003"},
            },
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["success"] is True
        assert data["updated_fields"]["assigned_to"] == "EMP-003"

    @pytest.mark.asyncio
    async def test_coordinate_extend_deadline(self, client):
        """Coordinate action: extend deadline."""
        tsi = _create_test_task(due_date="2026-04-20")

        token = make_token(role="LEGAL_MANAGER")
        response = await client.post(
            "/api/legal/review/coordinate",
            headers=auth_header(token),
            json={
                "tsi_id": tsi.tsi_id,
                "action": "extend_deadline",
                "params": {"new_due_date": "2026-05-01"},
            },
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["success"] is True
        assert data["updated_fields"]["due_date"] == "2026-05-01"

    @pytest.mark.asyncio
    async def test_coordinate_add_supporter(self, client):
        """Coordinate action: add supporter."""
        tsi = _create_test_task()

        token = make_token(role="LEGAL_MANAGER")
        response = await client.post(
            "/api/legal/review/coordinate",
            headers=auth_header(token),
            json={
                "tsi_id": tsi.tsi_id,
                "action": "add_supporter",
                "params": {"supporter_id": "EMP-004"},
            },
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["success"] is True
        assert data["updated_fields"]["main_supporter_id"] == "EMP-004"

    @pytest.mark.asyncio
    async def test_coordinate_invalid_action_returns_400(self, client):
        """Invalid coordinate action returns 400."""
        tsi = _create_test_task()

        token = make_token(role="LEGAL_MANAGER")
        response = await client.post(
            "/api/legal/review/coordinate",
            headers=auth_header(token),
            json={
                "tsi_id": tsi.tsi_id,
                "action": "invalid_action",
                "params": {},
            },
        )
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_coordinate_nonexistent_tsi_returns_400(self, client):
        """Coordinate on non-existent TSI returns 400."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.post(
            "/api/legal/review/coordinate",
            headers=auth_header(token),
            json={
                "tsi_id": "TSI-NONEXIST",
                "action": "change_pic",
                "params": {"pic_id": "EMP-002"},
            },
        )
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_coordinate_requires_manager_role(self, client):
        """Coordinate requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="LEGAL_STAFF")
        response = await client.post(
            "/api/legal/review/coordinate",
            headers=auth_header(token),
            json={
                "tsi_id": "TSI-TEST",
                "action": "change_pic",
                "params": {"pic_id": "EMP-002"},
            },
        )
        assert response.status_code == 403

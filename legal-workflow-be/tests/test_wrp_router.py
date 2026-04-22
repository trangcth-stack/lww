"""WRP router API tests — follows project test patterns."""

import pytest
from tests.helpers import make_token, auth_header


@pytest.fixture(autouse=True)
def seed_data():
    from src.config.database import reset_db
    reset_db()
    from src.modules.wrp.repository import wrp_repository
    wrp_repository.clear()
    yield
    wrp_repository.clear()


class TestWRPListAPI:
    """Test GET /api/legal/weekly."""

    @pytest.mark.asyncio
    async def test_list_empty(self, client):
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get("/api/legal/weekly", headers=auth_header(token))
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"] == []

    @pytest.mark.asyncio
    async def test_list_with_data(self, client):
        token = make_token(role="LEGAL_MANAGER")
        # Create a report first
        await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-001", "week_start": "2026-04-13",
            "section_a_data": '{"count": 5}',
        })
        response = await client.get("/api/legal/weekly", headers=auth_header(token))
        assert response.status_code == 200
        assert len(response.json()["data"]) >= 1


class TestWRPCreateAPI:
    """Test POST /api/legal/weekly."""

    @pytest.mark.asyncio
    async def test_create_draft(self, client):
        token = make_token(role="LEGAL_MANAGER")
        response = await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-001", "week_start": "2026-04-13",
            "section_a_data": '{"total": 72}',
        })
        assert response.status_code == 201
        data = response.json()["data"]
        assert data["wrp_id"].startswith("WRP-")
        assert data["status"] == "DRAFT"

    @pytest.mark.asyncio
    async def test_create_minimal(self, client):
        token = make_token(role="LEGAL_MANAGER")
        response = await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-002", "week_start": "2026-04-13",
        })
        assert response.status_code == 201


class TestWRPDetailAPI:
    """Test GET /api/legal/weekly/{wrp_id}."""

    @pytest.mark.asyncio
    async def test_get_by_id(self, client):
        token = make_token(role="LEGAL_MANAGER")
        create_resp = await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-001", "week_start": "2026-04-13",
            "section_a_data": '{"count": 5}',
        })
        wrp_id = create_resp.json()["data"]["wrp_id"]
        response = await client.get(f"/api/legal/weekly/{wrp_id}", headers=auth_header(token))
        assert response.status_code == 200
        assert response.json()["data"]["wrp_id"] == wrp_id

    @pytest.mark.asyncio
    async def test_get_not_found(self, client):
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get("/api/legal/weekly/WRP-nonexist", headers=auth_header(token))
        assert response.status_code == 404


class TestWRPSubmitAPI:
    """Test POST /api/legal/weekly/{wrp_id}/submit."""

    @pytest.mark.asyncio
    async def test_submit_with_data(self, client):
        token = make_token(role="LEGAL_MANAGER")
        create_resp = await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-001", "week_start": "2026-04-13",
            "section_a_data": '{"count": 5}',
        })
        wrp_id = create_resp.json()["data"]["wrp_id"]
        response = await client.post(
            f"/api/legal/weekly/{wrp_id}/submit",
            headers=auth_header(token), json={},
        )
        assert response.status_code == 200
        assert response.json()["data"]["status"] == "SUBMITTED"

    @pytest.mark.asyncio
    async def test_submit_empty_fails(self, client):
        token = make_token(role="LEGAL_MANAGER")
        create_resp = await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-001", "week_start": "2026-04-13",
        })
        wrp_id = create_resp.json()["data"]["wrp_id"]
        response = await client.post(
            f"/api/legal/weekly/{wrp_id}/submit",
            headers=auth_header(token), json={},
        )
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_submit_already_submitted_fails(self, client):
        token = make_token(role="LEGAL_MANAGER")
        create_resp = await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-001", "week_start": "2026-04-13",
            "section_a_data": '{"count": 5}',
        })
        wrp_id = create_resp.json()["data"]["wrp_id"]
        await client.post(f"/api/legal/weekly/{wrp_id}/submit", headers=auth_header(token), json={})
        response = await client.post(f"/api/legal/weekly/{wrp_id}/submit", headers=auth_header(token), json={})
        assert response.status_code == 400


class TestWRPUpdateAPI:
    """Test PUT /api/legal/weekly/{wrp_id}."""

    @pytest.mark.asyncio
    async def test_update_draft(self, client):
        token = make_token(role="LEGAL_MANAGER")
        create_resp = await client.post("/api/legal/weekly", headers=auth_header(token), json={
            "emp_id": "EMP-001", "week_start": "2026-04-13",
        })
        wrp_id = create_resp.json()["data"]["wrp_id"]
        response = await client.put(f"/api/legal/weekly/{wrp_id}", headers=auth_header(token), json={
            "section_a_data": '{"updated": true}',
        })
        assert response.status_code == 200
        assert response.json()["data"]["section_a_data"] == '{"updated": true}'

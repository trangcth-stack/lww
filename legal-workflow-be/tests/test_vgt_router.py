"""VGT router API tests — AP §1.4.4 schema."""

import pytest
from tests.helpers import make_token, auth_header
from src.config.database import reset_db
from src.modules.vgt.repository import vgt_repository


@pytest.fixture(autouse=True)
def setup_db():
    """Reset database before each test."""
    reset_db()
    vgt_repository.clear()
    yield
    vgt_repository.clear()


class TestVGTListAPI:
    """Test GET /api/legal/config/vgt."""

    @pytest.mark.asyncio
    async def test_list_empty(self, client):
        """Test listing VGTs when none exist."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get("/api/legal/config/vgt", headers=auth_header(token))
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"] == []

    @pytest.mark.asyncio
    async def test_list_with_data(self, client):
        """Test listing VGTs with seed data."""
        token = make_token(role="LEGAL_MANAGER")
        # Create a VGT first
        await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={
                "period_type": "QUARTERLY",
                "period_value": "2026-Q2",
                "legal_group": "LF1xx_PN",
                "goal_count": 10,
                "created_by": "EMP-001",
            },
        )
        response = await client.get("/api/legal/config/vgt", headers=auth_header(token))
        assert response.status_code == 200
        data = response.json()
        assert len(data["data"]) >= 1


class TestVGTCreateAPI:
    """Test POST /api/legal/config/vgt."""

    @pytest.mark.asyncio
    async def test_create_full(self, client):
        """Test creating a VGT with all fields."""
        token = make_token(role="ADMIN")
        response = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={
                "vgt_code": "VGT-Q2-LF1xx-001",
                "period_type": "QUARTERLY",
                "period_value": "2026-Q2",
                "legal_group": "LF1xx_PN",
                "goal_count": 10,
                "actual_count": 8,
                "created_by": "EMP-001",
                "notes": "Test notes",
            },
        )
        assert response.status_code == 201
        data = response.json()["data"]
        assert data["vgt_id"].startswith("VGT-")
        assert data["legal_group"] == "LF1xx_PN"
        assert data["period_type"] == "QUARTERLY"
        assert data["alignment_score"] == 80.0  # 8/10 × 100

    @pytest.mark.asyncio
    async def test_create_minimal(self, client):
        """Test creating a VGT with minimal fields."""
        token = make_token(role="ADMIN")
        response = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={
                "period_type": "MONTHLY",
                "period_value": "2026-04",
                "legal_group": "LF2xx_Asset",
            },
        )
        assert response.status_code == 201
        data = response.json()["data"]
        assert data["legal_group"] == "LF2xx_Asset"

    @pytest.mark.asyncio
    async def test_create_invalid_period_type(self, client):
        """Test creating VGT with invalid period_type."""
        token = make_token(role="ADMIN")
        response = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={
                "period_type": "YEARLY",
                "period_value": "2026",
                "legal_group": "LF1xx_PN",
            },
        )
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_create_requires_admin(self, client):
        """Test that creating VGT requires admin or manager role."""
        token = make_token(role="USER")
        response = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={
                "period_type": "QUARTERLY",
                "period_value": "2026-Q2",
                "legal_group": "LF1xx_PN",
            },
        )
        assert response.status_code == 403


class TestVGTDetailAPI:
    """Test GET /api/legal/config/vgt/{vgt_id}."""

    @pytest.mark.asyncio
    async def test_get_by_id(self, client):
        """Test getting a VGT by ID."""
        token = make_token(role="LEGAL_MANAGER")
        # Create a VGT first
        create_resp = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "QUARTERLY", "period_value": "2026-Q2", "legal_group": "LF1xx_PN"},
        )
        vgt_id = create_resp.json()["data"]["vgt_id"]

        response = await client.get(
            f"/api/legal/config/vgt/{vgt_id}", headers=auth_header(token)
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["vgt_id"] == vgt_id
        assert data["legal_group"] == "LF1xx_PN"

    @pytest.mark.asyncio
    async def test_get_not_found(self, client):
        """Test getting non-existent VGT."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/config/vgt/VGT-NONEXIST", headers=auth_header(token)
        )
        assert response.status_code == 404


class TestVGTByPeriodAPI:
    """Test GET /api/legal/config/vgt/period/{period_type}."""

    @pytest.mark.asyncio
    async def test_get_by_period(self, client):
        """Test getting VGTs by period type."""
        token = make_token(role="LEGAL_MANAGER")
        # Create goals in Q2 and Q3
        await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "QUARTERLY", "period_value": "2026-Q2", "legal_group": "LF1xx_PN"},
        )
        await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "QUARTERLY", "period_value": "2026-Q2", "legal_group": "LF2xx_Asset"},
        )
        await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "QUARTERLY", "period_value": "2026-Q3", "legal_group": "LF3xx_Labor"},
        )

        response = await client.get(
            "/api/legal/config/vgt/period/QUARTERLY?period_value=2026-Q2", headers=auth_header(token)
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert len(data) == 2
        groups = {d["legal_group"] for d in data}
        assert "LF1xx_PN" in groups
        assert "LF2xx_Asset" in groups

    @pytest.mark.asyncio
    async def test_get_by_period_no_filter(self, client):
        """Test getting VGTs by period type without period_value filter."""
        token = make_token(role="LEGAL_MANAGER")
        await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "QUARTERLY", "period_value": "2026-Q2", "legal_group": "LF1xx_PN"},
        )
        await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "MONTHLY", "period_value": "2026-04", "legal_group": "LF2xx_Asset"},
        )

        response = await client.get(
            "/api/legal/config/vgt/period/QUARTERLY", headers=auth_header(token)
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert len(data) == 1
        assert data[0]["period_type"] == "QUARTERLY"


class TestVGTUpdateAPI:
    """Test PUT /api/legal/config/vgt/{vgt_id}."""

    @pytest.mark.asyncio
    async def test_update_vgt(self, client):
        """Test updating a VGT."""
        token = make_token(role="ADMIN")
        # Create a VGT first
        create_resp = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "QUARTERLY", "period_value": "2026-Q2", "legal_group": "LF1xx_PN", "goal_count": 10},
        )
        vgt_id = create_resp.json()["data"]["vgt_id"]

        # Update it
        response = await client.put(
            f"/api/legal/config/vgt/{vgt_id}",
            headers=auth_header(token),
            json={"actual_count": 8, "notes": "Good progress"},
        )
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["actual_count"] == 8
        assert data["alignment_score"] == 80.0

    @pytest.mark.asyncio
    async def test_update_requires_admin(self, client):
        """Test that updating requires admin or manager role."""
        token = make_token(role="USER")
        response = await client.put(
            "/api/legal/config/vgt/VGT-001",
            headers=auth_header(token),
            json={"actual_count": 5},
        )
        assert response.status_code == 403


class TestVGTDeleteAPI:
    """Test DELETE /api/legal/config/vgt/{vgt_id}."""

    @pytest.mark.asyncio
    async def test_delete_vgt(self, client):
        """Test deleting a VGT."""
        token = make_token(role="ADMIN")
        # Create a VGT first
        create_resp = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={"period_type": "QUARTERLY", "period_value": "2026-Q2", "legal_group": "LF1xx_PN"},
        )
        vgt_id = create_resp.json()["data"]["vgt_id"]

        response = await client.delete(
            f"/api/legal/config/vgt/{vgt_id}", headers=auth_header(token)
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_delete_not_found(self, client):
        """Test deleting non-existent VGT."""
        token = make_token(role="ADMIN")
        response = await client.delete(
            "/api/legal/config/vgt/VGT-NONEXIST", headers=auth_header(token)
        )
        assert response.status_code == 404

    @pytest.mark.asyncio
    async def test_delete_requires_admin(self, client):
        """Test that deleting requires admin or manager role."""
        token = make_token(role="USER")
        response = await client.delete(
            "/api/legal/config/vgt/VGT-001", headers=auth_header(token)
        )
        assert response.status_code == 403

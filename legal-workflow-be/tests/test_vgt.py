"""VGT (Voi Tổng) entity tests — AP §1.4.4."""

import pytest
from datetime import datetime
from tests.helpers import make_token, auth_header


@pytest.fixture(autouse=True)
def seed_data():
    """Seed database before each test."""
    from src.config.database import reset_db
    reset_db()

    from src.seeds.seed_emp import seed_all as seed_emp
    from src.seeds.seed_vgt import seed_all as seed_vgt

    seed_emp()
    seed_vgt()

    yield
    reset_db()


class TestVGTListAPI:
    """Test GET /api/legal/config/vgt (list all VGT goals)."""

    @pytest.mark.asyncio
    async def test_list_vgt_returns_goals(self, client):
        """GET /api/legal/config/vgt returns list of VGT goals."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/config/vgt",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "data" in data
        assert isinstance(data["data"], list)

    @pytest.mark.asyncio
    async def test_list_vgt_includes_fields(self, client):
        """List response includes all AP §1.4.4 VGT fields."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/config/vgt",
            headers=auth_header(token),
        )
        data = response.json()
        if data["data"]:
            vgt = data["data"][0]
            assert "vgt_id" in vgt
            assert "period_type" in vgt
            assert "period_value" in vgt
            assert "legal_group" in vgt
            assert "goal_count" in vgt
            assert "actual_count" in vgt
            assert "alignment_score" in vgt
            assert "status" in vgt

    @pytest.mark.asyncio
    async def test_list_vgt_requires_auth(self, client):
        """List VGT requires authentication."""
        response = await client.get("/api/legal/config/vgt")
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_list_vgt_accessible_to_any_auth_user(self, client):
        """List VGT is accessible to any authenticated user (read-only)."""
        token = make_token(role="LEGAL_STAFF")
        response = await client.get(
            "/api/legal/config/vgt",
            headers=auth_header(token),
        )
        assert response.status_code == 200


class TestVGTGetAPI:
    """Test GET /api/legal/config/vgt/{vgt_id}."""

    @pytest.mark.asyncio
    async def test_get_vgt_by_id(self, client):
        """GET /api/legal/config/vgt/{vgt_id} returns VGT detail."""
        from src.modules.vgt.repository import vgt_repository

        all_vgts = vgt_repository.get_all()
        if not all_vgts:
            pytest.skip("No VGT data in test DB")

        vgt_id = all_vgts[0].vgt_id
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            f"/api/legal/config/vgt/{vgt_id}",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["vgt_id"] == vgt_id

    @pytest.mark.asyncio
    async def test_get_nonexistent_vgt_returns_404(self, client):
        """GET non-existent VGT returns 404."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/config/vgt/VGT-NONEXIST",
            headers=auth_header(token),
        )
        assert response.status_code == 404

    @pytest.mark.asyncio
    async def test_get_vgt_requires_auth(self, client):
        """GET VGT requires authentication."""
        response = await client.get("/api/legal/config/vgt/VGT-TEST")
        assert response.status_code == 401


class TestVGTCreateAPI:
    """Test POST /api/legal/config/vgt."""

    @pytest.mark.asyncio
    async def test_create_vgt_valid(self, client):
        """POST creates a new VGT goal with AP §1.4.4 schema."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.post(
            "/api/legal/config/vgt",
            headers=auth_header(token),
            json={
                "period_type": "QUARTERLY",
                "period_value": "2026-Q2",
                "legal_group": "LF1xx_PN",
                "goal_count": 10,
                "actual_count": 5,
                "created_by": "EMP-001",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["success"] is True
        assert data["data"]["legal_group"] == "LF1xx_PN"
        assert data["data"]["period_type"] == "QUARTERLY"
        assert data["data"]["alignment_score"] == 50.0  # 5/10 × 100

    @pytest.mark.asyncio
    async def test_create_vgt_invalid_period_type(self, client):
        """POST with invalid period_type returns 400."""
        token = make_token(role="LEGAL_MANAGER")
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
    async def test_create_vgt_requires_manager_role(self, client):
        """CREATE VGT requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="LEGAL_STAFF")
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


class TestVGTUpdateAPI:
    """Test PUT /api/legal/config/vgt/{vgt_id}."""

    @pytest.mark.asyncio
    async def test_update_vgt(self, client):
        """PUT updates a VGT goal."""
        from src.modules.vgt.repository import vgt_repository

        all_vgts = vgt_repository.get_all()
        if not all_vgts:
            pytest.skip("No VGT data in test DB")

        vgt_id = all_vgts[0].vgt_id
        token = make_token(role="LEGAL_MANAGER")
        response = await client.put(
            f"/api/legal/config/vgt/{vgt_id}",
            headers=auth_header(token),
            json={
                "actual_count": 8,
                "notes": "Good progress this quarter",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["actual_count"] == 8

    @pytest.mark.asyncio
    async def test_update_nonexistent_vgt_returns_404(self, client):
        """PUT non-existent VGT returns 404."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.put(
            "/api/legal/config/vgt/VGT-NONEXIST",
            headers=auth_header(token),
            json={"actual_count": 5},
        )
        assert response.status_code == 404

    @pytest.mark.asyncio
    async def test_update_vgt_requires_manager_role(self, client):
        """UPDATE VGT requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="LEGAL_STAFF")
        response = await client.put(
            "/api/legal/config/vgt/VGT-TEST",
            headers=auth_header(token),
            json={"actual_count": 5},
        )
        assert response.status_code == 403


class TestVGTDeleteAPI:
    """Test DELETE /api/legal/config/vgt/{vgt_id}."""

    @pytest.mark.asyncio
    async def test_delete_vgt(self, client):
        """DELETE marks a VGT goal as cancelled."""
        from src.modules.vgt.repository import vgt_repository

        all_vgts = vgt_repository.get_all()
        if not all_vgts:
            pytest.skip("No VGT data in test DB")

        vgt_id = all_vgts[0].vgt_id
        token = make_token(role="LEGAL_MANAGER")
        response = await client.delete(
            f"/api/legal/config/vgt/{vgt_id}",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True

        # Verify goal is marked as cancelled
        deleted_vgt = vgt_repository.get_by_id(vgt_id)
        assert deleted_vgt is None or deleted_vgt.status.value == "CANCELLED"

    @pytest.mark.asyncio
    async def test_delete_nonexistent_vgt_returns_404(self, client):
        """DELETE non-existent VGT returns 404."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.delete(
            "/api/legal/config/vgt/VGT-NONEXIST",
            headers=auth_header(token),
        )
        assert response.status_code == 404

    @pytest.mark.asyncio
    async def test_delete_vgt_requires_manager_role(self, client):
        """DELETE VGT requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="LEGAL_STAFF")
        response = await client.delete(
            "/api/legal/config/vgt/VGT-TEST",
            headers=auth_header(token),
        )
        assert response.status_code == 403


class TestVGTByPeriodAPI:
    """Test GET /api/legal/config/vgt/period/{period_type}."""

    @pytest.mark.asyncio
    async def test_get_vgt_by_period(self, client):
        """GET /api/legal/config/vgt/period/QUARTERLY returns quarterly goals."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/config/vgt/period/QUARTERLY?period_value=2026-Q2",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)

        # All returned goals should be QUARTERLY type
        for vgt in data["data"]:
            assert vgt["period_type"] == "QUARTERLY"

    @pytest.mark.asyncio
    async def test_get_vgt_by_period_empty_result(self, client):
        """GET period with no goals returns empty list."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.get(
            "/api/legal/config/vgt/period/QUARTERLY?period_value=2099-Q4",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        assert response.json()["data"] == []

"""LF410 Legal Workflow API tests."""

import pytest
from tests.helpers import make_token, auth_header
from datetime import datetime


@pytest.fixture(autouse=True)
def seed_data():
    """Seed database before each test."""
    from src.config.database import reset_db
    reset_db()

    # Seed necessary data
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

    # Cleanup
    reset_db()


class TestIngestAPI:
    """Test POST /api/legal/tsi/ingest."""

    @pytest.mark.asyncio
    async def test_ingest_creates_tsi_with_not_start_status(self, client):
        """Ingest creates TSI with status=NOT_START and task_code_display."""
        token = make_token()
        response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Asset Transfer Agreement",
                "description": "Review and approve asset transfer",
                "urgency_level": "UT1",
                "complexity_level": "L2",
                "legal_type": "A_ASSET",
                "request_channel": "DISCORD",
                "country": "VN",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["success"] is True
        assert data["data"]["status"] == "NOT_START"
        assert data["data"]["urgency_level"] == "UT1"
        assert data["data"]["complexity_level"] == "L2"
        assert data["data"]["legal_type"] == "A_ASSET"
        assert data["data"]["task_code_display"].startswith("[A")  # A_ASSET prefix

    @pytest.mark.asyncio
    async def test_ingest_generates_task_code_display(self, client):
        """Task code display is generated in format [A004]."""
        token = make_token()
        response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Entity Formation",
                "urgency_level": "UT2",
                "complexity_level": "L3",
                "legal_type": "E_ENTITY",
                "request_channel": "EMAIL",
            },
        )
        assert response.status_code == 201
        data = response.json()
        # Task code should be in format [E###]
        assert data["data"]["task_code_display"].startswith("[E")
        assert data["data"]["task_code_display"].endswith("]")

    @pytest.mark.asyncio
    async def test_ingest_creates_request_received_and_ingested_events(self, client):
        """Ingest creates REQUEST_RECEIVED and TASK_INGESTED events."""
        token = make_token()
        response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Employment Contract Review",
                "urgency_level": "UT1",
                "complexity_level": "L1",
                "legal_type": "L_LABOR",
                "request_channel": "MEETING",
            },
        )
        assert response.status_code == 201
        tsi_id = response.json()["data"]["tsi_id"]

        # Verify events were created
        from src.modules.tsev.repository import tsev_repository
        events = tsev_repository.get_by_tsi(tsi_id)
        event_types = [e.event_type.value for e in events]
        assert "REQUEST_RECEIVED" in event_types
        assert "TASK_INGESTED" in event_types

    @pytest.mark.asyncio
    async def test_ingest_with_invalid_enum_returns_400(self, client):
        """Invalid enum values return 400."""
        token = make_token()
        response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Test Task",
                "urgency_level": "INVALID_UT",  # Invalid
                "complexity_level": "L2",
                "legal_type": "A_ASSET",
                "request_channel": "DISCORD",
            },
        )
        assert response.status_code == 400
        assert response.json()["success"] is False


class TestAutoAssignAPI:
    """Test POST /api/legal/tsi/{tsi_id}/auto-assign."""

    @pytest.mark.asyncio
    async def test_auto_assign_matches_arl_rules(self, client):
        """Auto-assign matches ARL rules and sets assigned_to."""
        token = make_token()

        # First, ingest a task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Asset Compliance Check",
                "urgency_level": "UT1",
                "complexity_level": "L2",
                "legal_type": "A_ASSET",
                "request_channel": "DISCORD",
                "country": "VN",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Auto-assign
        response = await client.post(
            f"/api/legal/tsi/{tsi_id}/auto-assign",
            headers=auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["assigned_to"] is not None

    @pytest.mark.asyncio
    async def test_auto_assign_creates_auto_assigned_event(self, client):
        """Auto-assign creates AUTO_ASSIGNED event."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Entity Incorporation",
                "urgency_level": "UT2",
                "complexity_level": "L3",
                "legal_type": "E_ENTITY",
                "request_channel": "EMAIL",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Auto-assign
        await client.post(
            f"/api/legal/tsi/{tsi_id}/auto-assign",
            headers=auth_header(token),
        )

        # Verify AUTO_ASSIGNED event
        from src.modules.tsev.repository import tsev_repository
        events = tsev_repository.get_by_tsi(tsi_id)
        event_types = [e.event_type.value for e in events]
        assert "AUTO_ASSIGNED" in event_types

    @pytest.mark.asyncio
    async def test_auto_assign_nonexistent_task_returns_404(self, client):
        """Auto-assign on nonexistent task returns 404."""
        token = make_token()
        response = await client.post(
            "/api/legal/tsi/TSI-NONEXIST/auto-assign",
            headers=auth_header(token),
        )
        assert response.status_code == 404
        assert response.json()["success"] is False


class TestManualAssignAPI:
    """Test PUT /api/legal/tsi/{tsi_id}/assignment."""

    @pytest.mark.asyncio
    async def test_manual_assign_overrides_assignment(self, client):
        """Manual assign overrides assignment and creates ASSIGNMENT_SET event."""
        token = make_token(role="LEGAL_MANAGER")

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Labor Dispute Resolution",
                "urgency_level": "UT1",
                "complexity_level": "L1",
                "legal_type": "L_LABOR",
                "request_channel": "IN_PERSON",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Manual assign
        response = await client.put(
            f"/api/legal/tsi/{tsi_id}/assignment",
            headers=auth_header(token),
            json={
                "pic_id": "EMP-002",
                "sla_hours": 48,
                "reason": "Escalated case",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["assigned_to"] == "EMP-002"

    @pytest.mark.asyncio
    async def test_manual_assign_requires_legal_manager_role(self, client):
        """Manual assign requires LEGAL_MANAGER or ADMIN role."""
        token = make_token(role="EMPLOYEE")

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Asset Check",
                "urgency_level": "UT2",
                "complexity_level": "L2",
                "legal_type": "A_ASSET",
                "request_channel": "DISCORD",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Try manual assign as EMPLOYEE (should fail)
        response = await client.put(
            f"/api/legal/tsi/{tsi_id}/assignment",
            headers=auth_header(token),
            json={"pic_id": "EMP-003"},
        )
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_manual_assign_nonexistent_task_returns_404(self, client):
        """Manual assign on nonexistent task returns 404."""
        token = make_token(role="LEGAL_MANAGER")
        response = await client.put(
            "/api/legal/tsi/TSI-NONEXIST/assignment",
            headers=auth_header(token),
            json={"pic_id": "EMP-002"},
        )
        assert response.status_code == 404


class TestStatusUpdateAPI:
    """Test POST /api/legal/tsi/{tsi_id}/status-update."""

    @pytest.mark.asyncio
    async def test_status_update_with_valid_text(self, client):
        """Status update with valid text creates event."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Asset Verification",
                "urgency_level": "UT1",
                "complexity_level": "L2",
                "legal_type": "A_ASSET",
                "request_channel": "DISCORD",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Status update
        response = await client.post(
            f"/api/legal/tsi/{tsi_id}/status-update",
            headers=auth_header(token),
            json={
                "text": "Currently reviewing documents and cross-referencing with company records.",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["success"] is True
        assert data["data"]["event_type"] == "STATUS_UPDATE"

    @pytest.mark.asyncio
    async def test_status_update_rejects_short_text(self, client):
        """Status update with text < 10 chars is rejected."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Test Task",
                "urgency_level": "UT1",
                "complexity_level": "L1",
                "legal_type": "A_ASSET",
                "request_channel": "EMAIL",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Try short status text (Pydantic validation catches this and returns 422)
        response = await client.post(
            f"/api/legal/tsi/{tsi_id}/status-update",
            headers=auth_header(token),
            json={"text": "Short"},  # < 10 chars
        )
        # Pydantic validation returns 422 Unprocessable Entity for invalid schema
        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_status_update_with_blocker_creates_two_events(self, client):
        """Status update with blocker creates both STATUS_UPDATE and BLOCKER_REPORTED events."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Entity Check",
                "urgency_level": "UT1",
                "complexity_level": "L1",
                "legal_type": "E_ENTITY",
                "request_channel": "DISCORD",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Status update with blocker
        response = await client.post(
            f"/api/legal/tsi/{tsi_id}/status-update",
            headers=auth_header(token),
            json={
                "text": "Waiting for missing documentation from external party.",
                "blocker": "External party not responding to document requests.",
            },
        )
        assert response.status_code == 201

        # Verify both events created
        from src.modules.tsev.repository import tsev_repository
        events = tsev_repository.get_by_tsi(tsi_id)
        event_types = [e.event_type.value for e in events]
        assert "STATUS_UPDATE" in event_types
        assert "BLOCKER_REPORTED" in event_types


class TestEscalateAPI:
    """Test POST /api/legal/tsi/{tsi_id}/escalate."""

    @pytest.mark.asyncio
    async def test_escalate_creates_escalation_event(self, client):
        """Escalate creates ESCALATION_BOD event."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Critical Asset Issue",
                "urgency_level": "UT1",
                "complexity_level": "L1",
                "legal_type": "A_ASSET",
                "request_channel": "DISCORD",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Escalate
        response = await client.post(
            f"/api/legal/tsi/{tsi_id}/escalate",
            headers=auth_header(token),
            json={
                "description": "Major compliance violation detected requiring immediate board attention.",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["success"] is True
        assert data["data"]["event_type"] == "ESCALATION_BOD"

    @pytest.mark.asyncio
    async def test_escalate_to_specific_person(self, client):
        """Escalate can specify escalation recipient."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Labor Crisis",
                "urgency_level": "UT1",
                "complexity_level": "L1",
                "legal_type": "L_LABOR",
                "request_channel": "IN_PERSON",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Escalate to specific person
        response = await client.post(
            f"/api/legal/tsi/{tsi_id}/escalate",
            headers=auth_header(token),
            json={
                "description": "Employee lawsuit threat",
                "escalate_to": "EMP-003",
            },
        )
        assert response.status_code == 201
        assert response.json()["data"]["escalate_to"] == "EMP-003"


class TestDoneAPI:
    """Test POST /api/legal/tsi/{tsi_id}/done."""

    @pytest.mark.asyncio
    async def test_mark_done_sets_completed_status(self, client):
        """Mark done with checklist_passed=True sets status=COMPLETED."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Simple Document Review",
                "urgency_level": "UT3",
                "complexity_level": "L4",
                "legal_type": "A_ASSET",
                "request_channel": "EMAIL",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Mark done
        response = await client.post(
            f"/api/legal/tsi/{tsi_id}/done",
            headers=auth_header(token),
            json={
                "checklist_passed": True,
                "completion_notes": "All checks passed successfully.",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["status"] == "COMPLETED"
        assert data["data"]["actual_completion_date"] is not None

    @pytest.mark.asyncio
    async def test_mark_done_creates_done_checklist_event(self, client):
        """Mark done creates DONE_CHECKLIST_PASS event."""
        token = make_token()

        # Ingest task
        ingest_response = await client.post(
            "/api/legal/tsi/ingest",
            headers=auth_header(token),
            json={
                "title": "Task to Complete",
                "urgency_level": "UT2",
                "complexity_level": "L3",
                "legal_type": "E_ENTITY",
                "request_channel": "DISCORD",
            },
        )
        tsi_id = ingest_response.json()["data"]["tsi_id"]

        # Mark done
        await client.post(
            f"/api/legal/tsi/{tsi_id}/done",
            headers=auth_header(token),
            json={"checklist_passed": True},
        )

        # Verify event created
        from src.modules.tsev.repository import tsev_repository
        events = tsev_repository.get_by_tsi(tsi_id)
        event_types = [e.event_type.value for e in events]
        assert "DONE_CHECKLIST_PASS" in event_types

    @pytest.mark.asyncio
    async def test_mark_done_nonexistent_task_returns_404(self, client):
        """Mark done on nonexistent task returns 404."""
        token = make_token()
        response = await client.post(
            "/api/legal/tsi/TSI-NONEXIST/done",
            headers=auth_header(token),
            json={"checklist_passed": True},
        )
        assert response.status_code == 404
        assert response.json()["success"] is False

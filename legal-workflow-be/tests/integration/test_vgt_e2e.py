"""VGT COO Triage E2E — COO triage queue, batch-approve, delegate, vacation-mode API flow."""

import json
import pytest
from datetime import datetime, timedelta, date
from httpx import AsyncClient, ASGITransport
from src.app import app
from src.config.database import reset_db, get_db
from tests.helpers import make_token, auth_header


def _reset():
    reset_db()


def _seed_system_config():
    db = get_db()
    now = datetime.utcnow().isoformat()
    for key, value in [
        ("default_delegate_emp_id", "EMP-001"),
        ("vacation_mode_until", None),
        ("last_inactivity_alert_ts", None),
    ]:
        db.execute(
            "INSERT OR IGNORE INTO lww_system_config (key, value, updated_at) VALUES (?, ?, ?)",
            [key, value, now],
        )
    db.commit()


def _insert_waiting_task(tsi_id="TSI-E2E-001", urgency="UT1"):
    db = get_db()
    now = datetime.utcnow().isoformat()
    since = (datetime.utcnow() - timedelta(hours=10)).isoformat()
    due = (date.today() + timedelta(days=3)).isoformat()
    db.execute(
        """INSERT OR IGNORE INTO tsi
           (tsi_id, tsi_code, tst_id, title, status, waiting_for_role, urgency_level,
            due_date, awaiting_approval_since, created_at, updated_at)
           VALUES (?, ?, 'TST-001', 'E2E Triage Task', 'WAITING_APPROVAL', 'COO', ?,
                   ?, ?, ?, ?)""",
        [tsi_id, f"CODE-{tsi_id}", urgency, due, since, now, now],
    )
    db.commit()


@pytest.fixture(autouse=True)
def setup():
    _reset()
    _seed_system_config()
    yield
    _reset()


@pytest.mark.anyio
async def test_triage_queue_returns_waiting_tasks():
    """GET /api/legal/manager/triage returns WAITING_APPROVAL tasks."""
    _insert_waiting_task("TSI-Q1")
    token = make_token(role="COO")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/legal/manager/triage", headers=auth_header(token))
    assert resp.status_code == 200
    data = resp.json()
    assert data["success"] is True
    cards = data["data"]
    assert any(c["tsi_id"] == "TSI-Q1" for c in cards)


@pytest.mark.anyio
async def test_batch_approve_200_flow():
    """POST /api/legal/manager/batch-approve approves eligible tasks, returns 207."""
    _insert_waiting_task("TSI-B1")
    _insert_waiting_task("TSI-B2", urgency="UT2")
    token = make_token(role="COO")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/legal/manager/batch-approve",
            json={"tsi_ids": ["TSI-B1", "TSI-B2"], "notes": "E2E batch approve"},
            headers=auth_header(token),
        )
    assert resp.status_code == 207
    result = resp.json()["data"]
    assert "TSI-B1" in result["approved"]
    assert "TSI-B2" in result["approved"]

    # Verify DB state
    db = get_db()
    row = db.execute("SELECT status FROM tsi WHERE tsi_id = 'TSI-B1'").fetchone()
    status = row[0] if isinstance(row, (list, tuple)) else row["status"]
    assert status == "IN_PROGRESS"


@pytest.mark.anyio
async def test_batch_approve_rejects_oversized_batch():
    """POST /api/legal/manager/batch-approve returns 422 if batch > MAX_BATCH_SIZE."""
    from src.constants.escalation import MAX_BATCH_SIZE
    token = make_token(role="COO")
    big_ids = [f"TSI-{i}" for i in range(MAX_BATCH_SIZE + 1)]
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/legal/manager/batch-approve",
            json={"tsi_ids": big_ids},
            headers=auth_header(token),
        )
    # Pydantic validation error → 422 or service ValueError → 400
    assert resp.status_code in (400, 422)


@pytest.mark.anyio
async def test_delegate_approve_e2e():
    """POST /api/legal/manager/tsi/{id}/delegate-approve delegates approval to Legal Manager."""
    from src.constants.escalation import DELEGATE_NOTE_PREFIX
    _insert_waiting_task("TSI-DEL-E2E")
    token = make_token(role="COO")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/legal/manager/tsi/TSI-DEL-E2E/delegate-approve",
            json={"delegate_to": "EMP-001", "notes": "Delegate from E2E"},
            headers=auth_header(token),
        )
    assert resp.status_code == 200

    # DB: waiting_for_role changed to EMP-001
    db = get_db()
    row = db.execute("SELECT waiting_for_role FROM tsi WHERE tsi_id = 'TSI-DEL-E2E'").fetchone()
    role = row[0] if isinstance(row, (list, tuple)) else row["waiting_for_role"]
    assert role == "EMP-001"

    # TSEV: escalation audit trail with DELEGATE_NOTE_PREFIX
    tsev_rows = db.execute(
        "SELECT event_data FROM tsev WHERE tsi_id = 'TSI-DEL-E2E' AND event_type = 'ESCALATION_BOD'"
    ).fetchall()
    assert len(tsev_rows) >= 1
    data = json.loads(tsev_rows[0][0] if isinstance(tsev_rows[0], (list, tuple)) else tsev_rows[0]["event_data"])
    assert data["notes"].startswith(DELEGATE_NOTE_PREFIX)


@pytest.mark.anyio
async def test_vacation_mode_set_and_get():
    """POST + GET /api/legal/manager/system/vacation-mode round-trip."""
    token = make_token(role="COO")
    future = (date.today() + timedelta(days=7)).isoformat()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Set
        resp = await client.post(
            "/api/legal/manager/system/vacation-mode",
            json={"until": future},
            headers=auth_header(token),
        )
        assert resp.status_code == 200

        # Get — should be active
        resp2 = await client.get(
            "/api/legal/manager/system/vacation-mode",
            headers=auth_header(token),
        )
    assert resp2.status_code == 200
    status = resp2.json()["data"]
    assert status["active"] is True
    assert status["until"] == future


@pytest.mark.anyio
async def test_triage_queue_unauthorized_without_token():
    """GET /api/legal/manager/triage returns 401 without token."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/legal/manager/triage")
    assert resp.status_code == 401

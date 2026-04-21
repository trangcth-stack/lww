"""VGT-01 Manager Triage — unit tests for triage service and router."""

import json
import pytest
from datetime import datetime, timedelta, date
from src.config.database import reset_db, get_db
from src.modules.manager_triage.service import manager_triage_service
from src.modules.manager_triage.model import BatchApproveRequest, VacationModeRequest
from tests.helpers import make_token, auth_header


@pytest.fixture(autouse=True)
def setup_db():
    reset_db()
    yield
    reset_db()


def _insert_tsi(tsi_id="TSI-001", status="WAITING_APPROVAL", waiting_for_role="COO",
                urgency="UT1", due_date=None, assigned_to=None, awaiting_since=None):
    db = get_db()
    now = datetime.utcnow().isoformat()
    due = due_date or (date.today() + timedelta(days=5)).isoformat()
    since = awaiting_since or (datetime.utcnow() - timedelta(hours=10)).isoformat()
    db.execute(
        """INSERT OR IGNORE INTO tsi
           (tsi_id, tsi_code, tst_id, title, status, waiting_for_role, urgency_level,
            due_date, awaiting_approval_since, created_at, updated_at)
           VALUES (?, ?, 'TST-001', 'Test Task', ?, ?, ?, ?, ?, ?, ?)""",
        [tsi_id, f"CODE-{tsi_id}", status, waiting_for_role, urgency, due, since, now, now],
    )
    db.commit()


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


class TestTriageQueue:

    def test_empty_queue(self):
        cards = manager_triage_service.get_triage_queue()
        assert cards == []

    def test_returns_waiting_approval_task(self):
        _insert_tsi()
        cards = manager_triage_service.get_triage_queue()
        assert len(cards) == 1
        assert cards[0]["tsi_id"] == "TSI-001"

    def test_excludes_non_waiting_tasks(self):
        _insert_tsi("TSI-IN", status="IN_PROGRESS", waiting_for_role=None)
        cards = manager_triage_service.get_triage_queue()
        assert cards == []

    def test_triage_card_has_required_fields(self):
        _insert_tsi()
        cards = manager_triage_service.get_triage_queue()
        card = cards[0]
        assert "tsi_id" in card
        assert "urgency_level" in card
        assert "days_remaining" in card


class TestBatchApprove:

    def test_approves_waiting_task(self):
        _insert_tsi("TSI-A")
        result = manager_triage_service.batch_approve(["TSI-A"], "OK", "EMP-001")
        assert "TSI-A" in result["approved"]
        assert result["skipped"] == []
        assert result["failed"] == []

    def test_skips_non_waiting_task(self):
        _insert_tsi("TSI-B", status="IN_PROGRESS", waiting_for_role=None)
        result = manager_triage_service.batch_approve(["TSI-B"], None, "EMP-001")
        assert len(result["skipped"]) == 1
        assert result["skipped"][0]["tsi_id"] == "TSI-B"

    def test_skips_not_found_task(self):
        result = manager_triage_service.batch_approve(["NONEXISTENT"], None, "EMP-001")
        assert len(result["skipped"]) == 1
        assert result["skipped"][0]["reason"] == "not_found"

    def test_rejects_batch_exceeding_max_size(self):
        from src.constants.escalation import MAX_BATCH_SIZE
        big_batch = [f"TSI-{i}" for i in range(MAX_BATCH_SIZE + 1)]
        with pytest.raises(ValueError, match="exceeds maximum"):
            manager_triage_service.batch_approve(big_batch, None, "EMP-001")

    def test_batch_approve_request_validator_rejects_oversized(self):
        from src.constants.escalation import MAX_BATCH_SIZE
        big_ids = [f"TSI-{i}" for i in range(MAX_BATCH_SIZE + 1)]
        with pytest.raises(Exception):
            BatchApproveRequest(tsi_ids=big_ids)

    def test_mixed_batch_207_result(self):
        _insert_tsi("TSI-OK")
        result = manager_triage_service.batch_approve(["TSI-OK", "TSI-MISSING"], None, "EMP-001")
        assert "TSI-OK" in result["approved"]
        assert any(s["tsi_id"] == "TSI-MISSING" for s in result["skipped"])


class TestDelegateApprove:

    def test_delegate_sets_waiting_for_role(self):
        _insert_tsi("TSI-DEL")
        result = manager_triage_service.delegate_approve("TSI-DEL", "EMP-001", "urgent", "EMP-COO")
        assert result["delegate_to"] == "EMP-001"

        db = get_db()
        row = db.execute("SELECT waiting_for_role FROM tsi WHERE tsi_id = ?", ["TSI-DEL"]).fetchone()
        waiting = row[0] if isinstance(row, (list, tuple)) else row["waiting_for_role"]
        assert waiting == "EMP-001"

    def test_delegate_raises_on_wrong_status(self):
        _insert_tsi("TSI-IP", status="IN_PROGRESS", waiting_for_role=None)
        with pytest.raises(ValueError, match="not in WAITING_APPROVAL"):
            manager_triage_service.delegate_approve("TSI-IP", "EMP-001", None, "EMP-COO")

    def test_delegate_writes_tsev_with_delegate_prefix(self):
        from src.constants.escalation import DELEGATE_NOTE_PREFIX
        _insert_tsi("TSI-D2")
        manager_triage_service.delegate_approve("TSI-D2", "EMP-001", None, "EMP-COO")

        db = get_db()
        rows = db.execute(
            "SELECT event_data FROM tsev WHERE tsi_id = ? AND event_type = 'ESCALATION_BOD'",
            ["TSI-D2"],
        ).fetchall()
        assert len(rows) >= 1
        data = json.loads(rows[0][0] if isinstance(rows[0], (list, tuple)) else rows[0]["event_data"])
        assert data["notes"].startswith(DELEGATE_NOTE_PREFIX)


class TestVacationMode:

    def test_set_vacation_mode(self):
        _seed_system_config()
        future = (date.today() + timedelta(days=5)).isoformat()
        result = manager_triage_service.set_vacation_mode(until=future)
        assert result["vacation_mode_until"] == future

    def test_clear_vacation_mode(self):
        _seed_system_config()
        result = manager_triage_service.set_vacation_mode(until=None)
        assert result["vacation_mode_until"] is None

    def test_get_vacation_mode_inactive(self):
        _seed_system_config()
        status = manager_triage_service.get_vacation_mode()
        assert status["active"] is False

    def test_vacation_mode_request_rejects_past_date(self):
        with pytest.raises(Exception):
            VacationModeRequest(until="2020-01-01")

    def test_vacation_mode_request_rejects_too_far_future(self):
        from src.constants.escalation import VACATION_MODE_MAX_DAYS
        from datetime import date
        far_future = (date.today() + timedelta(days=VACATION_MODE_MAX_DAYS + 10)).isoformat()
        with pytest.raises(Exception):
            VacationModeRequest(until=far_future)

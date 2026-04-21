"""VGT-03 COO Bottleneck Escalation — unit tests."""

import json
import pytest
from datetime import datetime, timedelta
from unittest.mock import patch, MagicMock, call
from src.config.database import reset_db
from src.constants.escalation import (
    ESCALATION_THRESHOLDS,
    LOOKBACK_HOURS,
    STAGE_PREFIXES,
    DELEGATE_NOTE_PREFIX,
)


@pytest.fixture(autouse=True)
def setup_db():
    reset_db()
    yield
    reset_db()


def _make_task_row(tsi_id="TSI-001", title="Test Task", urgency="UT1",
                   hours_waiting=5, assigned_to="EMP-002"):
    since = (datetime.utcnow() - timedelta(hours=hours_waiting)).isoformat()
    return [tsi_id, title, urgency, since, assigned_to]


def _make_db_with_tasks(tasks: list, vacation_until=None, tsev_rows=None):
    """Build mock DB that returns tasks from WAITING_APPROVAL query."""
    db = MagicMock()

    def execute_side_effect(sql, params=None):
        mock_cursor = MagicMock()
        if "vacation_mode_until" in sql and "SELECT" in sql:
            mock_cursor.fetchone.return_value = [vacation_until]
        elif "WAITING_APPROVAL" in sql and "waiting_for_role" in sql:
            mock_cursor.fetchall.return_value = tasks
        elif "ESCALATION_BOD" in sql and "SELECT" in sql:
            mock_cursor.fetchall.return_value = tsev_rows or []
        else:
            mock_cursor.fetchone.return_value = None
            mock_cursor.fetchall.return_value = []
        return mock_cursor

    db.execute.side_effect = execute_side_effect
    return db


class TestAlreadyEscalated:
    """Unit tests for the already_escalated() helper."""

    def test_returns_false_when_no_tsev(self):
        from src.modules.legal.scheduler import already_escalated
        db = _make_db_with_tasks([], tsev_rows=[])
        assert already_escalated(db, "TSI-001", 1, 48) is False

    def test_returns_true_for_matching_stage_prefix(self):
        from src.modules.legal.scheduler import already_escalated
        note = f"{STAGE_PREFIXES[2]}Some task (UT1, 16h waiting)"
        tsev_row = [json.dumps({"notes": note})]
        db = _make_db_with_tasks([], tsev_rows=[tsev_row])
        assert already_escalated(db, "TSI-001", 2, 96) is True

    def test_does_not_confuse_delegate_note_with_stage3(self):
        """'Stage 3 delegated: ...' must NOT be treated as Stage 3 escalation."""
        from src.modules.legal.scheduler import already_escalated
        note = f"{DELEGATE_NOTE_PREFIX}Some task (UT1) delegated to EMP-001"
        tsev_row = [json.dumps({"notes": note})]
        db = _make_db_with_tasks([], tsev_rows=[tsev_row])
        # "Stage 3 delegated: " should not count as "Stage 3: "
        assert already_escalated(db, "TSI-001", 3, 48) is False

    def test_returns_false_for_different_stage(self):
        from src.modules.legal.scheduler import already_escalated
        note = f"{STAGE_PREFIXES[1]}Task (UT2, 8h waiting)"
        tsev_row = [json.dumps({"notes": note})]
        db = _make_db_with_tasks([], tsev_rows=[tsev_row])
        # Stage 1 note should not satisfy Stage 2 check
        assert already_escalated(db, "TSI-001", 2, 96) is False


class TestCheckCooBottleneck:

    @patch("src.config.database.get_db")
    def test_suppressed_during_vacation(self, mock_get_db):
        future = (datetime.utcnow() + timedelta(days=2)).isoformat()
        tasks = [_make_task_row(hours_waiting=10)]
        mock_get_db.return_value = _make_db_with_tasks(tasks, vacation_until=future)

        from src.modules.legal.scheduler import check_coo_bottleneck
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_coo_bottleneck()
            mock_notif._send_or_buffer.assert_not_called()

    @patch("src.config.database.get_db")
    def test_ut1_stage1_triggers_at_4h(self, mock_get_db):
        """UT1 Stage 1 threshold is 4h — 5h waiting should trigger."""
        tasks = [_make_task_row(urgency="UT1", hours_waiting=5)]
        mock_get_db.return_value = _make_db_with_tasks(tasks)

        from src.modules.legal.scheduler import check_coo_bottleneck
        with patch("src.modules.legal.scheduler.already_escalated", return_value=False):
            with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
                check_coo_bottleneck()
                mock_notif._send_or_buffer.assert_called_once()
                call_kwargs = mock_notif._send_or_buffer.call_args[1]
                assert "Stage 1" in call_kwargs.get("title", "")

    @patch("src.config.database.get_db")
    def test_ut1_stage3_triggers_at_24h(self, mock_get_db):
        """UT1 Stage 3 threshold is 24h — 25h waiting should trigger Stage 3."""
        tasks = [_make_task_row(urgency="UT1", hours_waiting=25)]
        mock_get_db.return_value = _make_db_with_tasks(tasks)

        from src.modules.legal.scheduler import check_coo_bottleneck
        with patch("src.modules.legal.scheduler.already_escalated", return_value=False):
            with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
                check_coo_bottleneck()
                call_kwargs = mock_notif._send_or_buffer.call_args[1]
                assert "Stage 3" in call_kwargs.get("title", "")

    @patch("src.config.database.get_db")
    def test_ut3_no_trigger_under_24h(self, mock_get_db):
        """UT3 Stage 1 threshold is 24h — 20h waiting should NOT trigger."""
        tasks = [_make_task_row(urgency="UT3", hours_waiting=20)]
        mock_get_db.return_value = _make_db_with_tasks(tasks)

        from src.modules.legal.scheduler import check_coo_bottleneck
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_coo_bottleneck()
            mock_notif._send_or_buffer.assert_not_called()

    @patch("src.config.database.get_db")
    def test_already_escalated_suppresses_alert(self, mock_get_db):
        """No duplicate alert within lookback window."""
        tasks = [_make_task_row(urgency="UT1", hours_waiting=25)]
        mock_get_db.return_value = _make_db_with_tasks(tasks)

        from src.modules.legal.scheduler import check_coo_bottleneck
        with patch("src.modules.legal.scheduler.already_escalated", return_value=True):
            with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
                check_coo_bottleneck()
                mock_notif._send_or_buffer.assert_not_called()

    @patch("src.config.database.get_db")
    def test_tsev_audit_written_on_escalation(self, mock_get_db):
        """ESCALATION_BOD TSEV entry is written when alert fires."""
        tasks = [_make_task_row(urgency="UT2", hours_waiting=20)]
        db = _make_db_with_tasks(tasks)
        mock_get_db.return_value = db

        from src.modules.legal.scheduler import check_coo_bottleneck
        with patch("src.modules.legal.scheduler.already_escalated", return_value=False):
            with patch("src.modules.legal.notification_service.notification_service"):
                check_coo_bottleneck()

        tsev_inserts = [
            c for c in db.execute.call_args_list
            if "ESCALATION_BOD" in str(c) and "INSERT" in str(c)
        ]
        assert len(tsev_inserts) >= 1

    @patch("src.config.database.get_db")
    def test_task_without_waiting_since_is_skipped(self, mock_get_db):
        """Tasks with NULL awaiting_approval_since are silently skipped."""
        bad_row = ["TSI-X", "Task X", "UT1", None, "EMP-002"]
        db = _make_db_with_tasks([bad_row])
        mock_get_db.return_value = db

        from src.modules.legal.scheduler import check_coo_bottleneck
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_coo_bottleneck()
            mock_notif._send_or_buffer.assert_not_called()

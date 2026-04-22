"""VGT-02 System Inactivity Alert — unit tests for check_system_inactivity()."""

import json
import pytest
from datetime import datetime, timedelta
from unittest.mock import patch, MagicMock
from src.config.database import reset_db


@pytest.fixture(autouse=True)
def setup_db():
    reset_db()
    yield
    reset_db()


def _make_db(vacation_until=None, last_activity_iso=None):
    """Build a mock DB object for inactivity tests."""
    db = MagicMock()

    def execute_side_effect(sql, params=None):
        mock_cursor = MagicMock()
        if "vacation_mode_until" in sql and "SELECT" in sql:
            mock_cursor.fetchone.return_value = [vacation_until]
        elif "MAX(created_at)" in sql:
            mock_cursor.fetchone.return_value = [last_activity_iso]
        else:
            mock_cursor.fetchone.return_value = None
        return mock_cursor

    db.execute.side_effect = execute_side_effect
    return db


class TestCheckSystemInactivity:

    @patch("src.config.database.get_db")
    def test_suppressed_when_vacation_active(self, mock_get_db):
        """Alert should not fire when vacation_mode_until is in the future."""
        future = (datetime.utcnow() + timedelta(days=3)).isoformat()
        mock_get_db.return_value = _make_db(vacation_until=future)

        from src.modules.legal.scheduler import check_system_inactivity
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_system_inactivity()
            mock_notif._send_or_buffer.assert_not_called()

    @patch("src.config.database.get_db")
    def test_fires_when_no_activity_at_all(self, mock_get_db):
        """Alert fires when tsev has no rows (MAX = None)."""
        mock_get_db.return_value = _make_db(vacation_until=None, last_activity_iso=None)

        from src.modules.legal.scheduler import check_system_inactivity
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_system_inactivity()
            mock_notif._send_or_buffer.assert_called_once()
            call_kwargs = mock_notif._send_or_buffer.call_args[1]
            assert "Inactivity" in call_kwargs.get("title", "")

    @patch("src.config.database.get_db")
    def test_no_alert_when_activity_within_24h(self, mock_get_db):
        """Alert does NOT fire when last TSEV activity is within the 24h window."""
        recent = (datetime.utcnow() - timedelta(hours=10)).isoformat()
        mock_get_db.return_value = _make_db(vacation_until=None, last_activity_iso=recent)

        from src.modules.legal.scheduler import check_system_inactivity
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_system_inactivity()
            mock_notif._send_or_buffer.assert_not_called()

    @patch("src.config.database.get_db")
    def test_discord_fail_writes_system_log(self, mock_get_db):
        """When Discord send raises, writes INACTIVITY_DISCORD_FAIL to system_log."""
        stale = (datetime.utcnow() - timedelta(hours=30)).isoformat()
        db = _make_db(vacation_until=None, last_activity_iso=stale)
        mock_get_db.return_value = db

        from src.modules.legal.scheduler import check_system_inactivity
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            mock_notif._send_or_buffer.side_effect = RuntimeError("webhook down")
            check_system_inactivity()

        # Should have called db.execute with system_log INSERT
        insert_calls = [
            c for c in db.execute.call_args_list
            if "system_log" in str(c) and "INACTIVITY_DISCORD_FAIL" in str(c)
        ]
        assert len(insert_calls) >= 1

    @patch("src.config.database.get_db")
    def test_expired_vacation_fires_alert(self, mock_get_db):
        """When vacation_mode_until is in the past, alert fires normally."""
        past_vacation = (datetime.utcnow() - timedelta(days=1)).isoformat()
        stale = (datetime.utcnow() - timedelta(hours=30)).isoformat()
        mock_get_db.return_value = _make_db(vacation_until=past_vacation, last_activity_iso=stale)

        from src.modules.legal.scheduler import check_system_inactivity
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_system_inactivity()
            mock_notif._send_or_buffer.assert_called_once()

    @patch("src.config.database.get_db")
    def test_fires_when_stale_exactly_25h(self, mock_get_db):
        """Alert fires when last activity is 25 hours ago (> 24h threshold)."""
        stale = (datetime.utcnow() - timedelta(hours=25)).isoformat()
        mock_get_db.return_value = _make_db(vacation_until=None, last_activity_iso=stale)

        from src.modules.legal.scheduler import check_system_inactivity
        with patch("src.modules.legal.notification_service.notification_service") as mock_notif:
            check_system_inactivity()
            mock_notif._send_or_buffer.assert_called_once()

"""Tests for Discord interactions endpoint."""

import json
import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from src.app import app

client = TestClient(app)

BASE = "/api/discord"


def _make_interaction(command_name: str, options: list, **kwargs) -> dict:
    return {
        "type": 2,
        "token": "test_token_abc",
        "id": "123456789",
        "application_id": "test_app_id",
        "data": {"name": command_name, "options": options},
        "member": {"user": {"username": "trung", "global_name": "Trung Nguyen"}},
        **kwargs,
    }


class TestPing:
    def test_ping_returns_type_1(self):
        """Discord PING verification must return {type: 1}."""
        with patch("src.modules.discord.router._verify_signature", return_value=True):
            resp = client.post(
                f"{BASE}/interactions",
                json={"type": 1},
                headers={"X-Signature-Ed25519": "aa", "X-Signature-Timestamp": "1"},
            )
        assert resp.status_code == 200
        assert resp.json() == {"type": 1}


class TestSignatureVerification:
    def test_invalid_signature_returns_401(self):
        """Requests with invalid signature must be rejected."""
        with patch("src.modules.discord.router._verify_signature", return_value=False):
            resp = client.post(
                f"{BASE}/interactions",
                json={"type": 1},
                headers={"X-Signature-Ed25519": "bad", "X-Signature-Timestamp": "1"},
            )
        assert resp.status_code == 401

    def test_missing_public_key_skips_verification(self):
        """In dev mode (no PUBLIC_KEY set), signature check is skipped."""
        with patch("src.config.settings.settings.DISCORD_APP_PUBLIC_KEY", ""):
            from src.modules.discord.router import _verify_signature
            assert _verify_signature("anysig", "anytime", b"anybody") is True


class TestNhapTaskCommand:
    def test_nhap_task_returns_deferred(self):
        """Valid /nhap-task must immediately return {type: 5} (deferred)."""
        interaction = _make_interaction(
            "nhap-task",
            options=[
                {"name": "title", "value": "Đăng ký nhãn hiệu Apero tại US"},
                {"name": "legal_type", "value": "A_ASSET"},
                {"name": "urgency", "value": "UT2"},
                {"name": "complexity", "value": "L2"},
                {"name": "due_date", "value": "2026-06-01"},
                {"name": "country", "value": "US"},
            ],
        )
        with patch("src.modules.discord.router._verify_signature", return_value=True):
            resp = client.post(
                f"{BASE}/interactions",
                json=interaction,
                headers={"X-Signature-Ed25519": "aa", "X-Signature-Timestamp": "1"},
            )
        assert resp.status_code == 200
        assert resp.json() == {"type": 5}

    def test_unknown_command_returns_type_1(self):
        """Unknown commands return {type: 1} (no-op ACK)."""
        interaction = _make_interaction("unknown-cmd", options=[])
        with patch("src.modules.discord.router._verify_signature", return_value=True):
            resp = client.post(
                f"{BASE}/interactions",
                json=interaction,
                headers={"X-Signature-Ed25519": "aa", "X-Signature-Timestamp": "1"},
            )
        assert resp.status_code == 200
        assert resp.json() == {"type": 1}


class TestHandleNhapTask:
    def test_creates_tsi_and_calls_services(self):
        """_handle_nhap_task creates a TSI and calls notification + sheets services."""
        interaction = _make_interaction(
            "nhap-task",
            options=[
                {"name": "title", "value": "Ký hợp đồng lao động mới"},
                {"name": "legal_type", "value": "L_LABOR"},
                {"name": "urgency", "value": "UT1"},
                {"name": "complexity", "value": "L3"},
                {"name": "country", "value": "VN"},
            ],
        )

        with (
            patch("src.modules.discord.router.settings") as mock_settings,
            patch("src.modules.discord.router._patch_followup") as mock_followup,
            patch("src.modules.tsi.repository.tsi_repository.create") as mock_create,
            patch("src.modules.tsi.repository.tsi_repository.next_counter", return_value=42),
            patch("src.modules.tsev.repository.tsev_repository.create"),
            patch("src.modules.legal.assignment_service.assignment_service.suggest_assignment") as mock_arl,
            patch("src.modules.legal.notification_service.notification_service.notify_task_created") as mock_notify,
            patch("src.modules.legal.sheets_service.sheets_service.sync_task_queue") as mock_sheet,
            patch("src.config.database.get_db", return_value=MagicMock()),
        ):
            mock_settings.DISCORD_APP_ID = "app123"
            mock_settings.DISCORD_APP_PUBLIC_KEY = ""
            mock_arl.return_value = MagicMock(pic_id="LyNT", sla_hours=48, matched_rule_code="R07")

            from src.modules.discord.router import _handle_nhap_task
            _handle_nhap_task(interaction)

            # TSI was created
            mock_create.assert_called_once()
            # Notification sent
            mock_notify.assert_called_once()
            # Sheet synced
            mock_sheet.assert_called_once()
            # Followup embed sent
            mock_followup.assert_called_once()
            args = mock_followup.call_args[0]
            embed = args[2]
            assert "✅" in embed["title"]
            assert "[L042]" in embed["title"]  # task code [L{counter:03d}]

    def test_error_in_handler_sends_error_embed(self):
        """If TSI creation fails, an error embed is sent as followup."""
        interaction = _make_interaction(
            "nhap-task",
            options=[{"name": "title", "value": "Test"}, {"name": "legal_type", "value": "A_ASSET"}, {"name": "urgency", "value": "UT3"}],
        )
        with (
            patch("src.modules.discord.router._patch_followup") as mock_followup,
            patch("src.modules.tsi.repository.tsi_repository.next_counter", return_value=1),
            patch("src.modules.tsi.repository.tsi_repository.create", side_effect=RuntimeError("DB error")),
            patch("src.config.database.get_db", return_value=MagicMock()),
        ):
            from src.modules.discord.router import _handle_nhap_task
            _handle_nhap_task(interaction)

            mock_followup.assert_called_once()
            embed = mock_followup.call_args[0][2]
            assert "❌" in embed["title"]
            assert embed["color"] == 0xE74C3C


class TestRegisterCommands:
    def test_register_without_credentials_returns_error(self):
        """register-commands endpoint returns helpful error when credentials missing."""
        with patch("src.config.settings.settings.DISCORD_APP_ID", ""):
            resp = client.post(f"{BASE}/register-commands")
        assert resp.status_code == 200
        assert "error" in resp.json()

    def test_register_with_credentials_calls_discord_api(self):
        """register-commands calls Discord API with correct payload."""
        import urllib.request as ur

        mock_resp = MagicMock()
        mock_resp.read.return_value = json.dumps([{"name": "nhap-task", "id": "999"}]).encode()

        with (
            patch("src.config.settings.settings.DISCORD_APP_ID", "app123"),
            patch("src.config.settings.settings.DISCORD_BOT_TOKEN", "Bot.token"),
            patch("urllib.request.urlopen", return_value=mock_resp),
        ):
            resp = client.post(f"{BASE}/register-commands")

        data = resp.json()
        assert data.get("ok") is True
        assert data["commands_registered"] == 1
        assert "nhap-task" in data["commands"]

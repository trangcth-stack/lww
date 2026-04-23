"""NotificationService — Discord webhook notifications with rate limiting."""

import json
import logging
import urllib.request
import urllib.error
from datetime import datetime, timedelta
from typing import Optional
from collections import deque

from src.config.settings import settings

logger = logging.getLogger(__name__)


def _webhook_url() -> str:
    return settings.DISCORD_WEBHOOK_URL or ""

# Color codes for Discord embeds
COLOR_BLOCKER = 0xe74c3c  # red
COLOR_ESCALATION = 0xe74c3c  # red
COLOR_DEADLINE = 0xf39c12  # orange
COLOR_ASSIGNMENT = 0x2ecc71  # green
COLOR_DEFAULT = 0x3498db  # blue


class NotificationService:
    """Discord webhook notifications with rate limiting and digest buffering."""

    MAX_PER_HOUR = 10

    def __init__(self):
        """Initialize notification service with rate limiting."""
        self._sent_timestamps: deque = deque()  # Track sent times for rate limiting
        self._pending_digest: list = []  # Buffered messages when rate-limited

    def notify_task_created(
        self, tsi_id: str, title: str, legal_type: str, urgency: str, channel: str
    ):
        """Notify: new task ingested."""
        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; notification skipped")
            return

        message = (
            f"**New Task Created**\n"
            f"Task ID: `{tsi_id}`\n"
            f"Title: {title}\n"
            f"Type: {legal_type}\n"
            f"Urgency: {urgency}\n"
            f"Channel: {channel}"
        )
        self._send_or_buffer(message, "New Task Ingested", COLOR_DEFAULT)

    def notify_assignment(
        self,
        tsi_id: str,
        title: str,
        pic_id: str,
        pic_name: Optional[str] = None,
        rule_code: Optional[str] = None,
    ):
        """Notify: task assigned."""
        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; notification skipped")
            return

        rule_info = f" (via {rule_code})" if rule_code else ""
        pic_display = f"{pic_name} ({pic_id})" if pic_name else pic_id
        message = (
            f"**Task Assigned**\n"
            f"Task ID: `{tsi_id}`\n"
            f"Title: {title}\n"
            f"Assigned To: {pic_display}{rule_info}"
        )
        self._send_or_buffer(message, "Task Assignment", COLOR_ASSIGNMENT)

    def notify_blocker(
        self, tsi_id: str, title: str, description: str, reported_by: str
    ):
        """Notify: blocker reported."""
        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; notification skipped")
            return

        message = (
            f"**Blocker Reported**\n"
            f"Task ID: `{tsi_id}`\n"
            f"Title: {title}\n"
            f"Description: {description}\n"
            f"Reported By: {reported_by}"
        )
        self._send_or_buffer(message, "Task Blocker", COLOR_BLOCKER)

    def notify_escalation(
        self, tsi_id: str, title: str, description: str, escalate_to: str
    ):
        """Notify: task escalated."""
        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; notification skipped")
            return

        message = (
            f"**Task Escalated**\n"
            f"Task ID: `{tsi_id}`\n"
            f"Title: {title}\n"
            f"Description: {description}\n"
            f"Escalated To: `{escalate_to}`"
        )
        self._send_or_buffer(message, "Task Escalation", COLOR_ESCALATION)

    def notify_deadline_approaching(
        self, tsi_id: str, title: str, due_date: str, days_remaining: int
    ):
        """Notify: deadline approaching."""
        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; notification skipped")
            return

        message = (
            f"**Deadline Approaching**\n"
            f"Task ID: `{tsi_id}`\n"
            f"Title: {title}\n"
            f"Due Date: {due_date}\n"
            f"Days Remaining: {days_remaining}"
        )
        self._send_or_buffer(message, "Deadline Alert", COLOR_DEADLINE)

    def notify_task_done(
        self,
        tsi_id: str,
        title: str,
        pic_id: str,
        pic_name: Optional[str] = None,
        task_code: Optional[str] = None,
        legal_type: Optional[str] = None,
        drive_link: Optional[str] = None,
    ):
        """Notify: task completed — sent when Manager approves done checklist."""
        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; notification skipped")
            return

        code_display = task_code or tsi_id
        pic_display = f"{pic_name} ({pic_id})" if pic_name else pic_id
        type_display = {"A_ASSET": "IP / Tài sản", "E_ENTITY": "Pháp nhân", "L_LABOR": "Lao động"}.get(legal_type or "", legal_type or "")
        drive_info = f"\nFile: {drive_link}" if drive_link else ""
        message = (
            f"**Task Hoàn Thành** ✅\n"
            f"Mã: `{code_display}`\n"
            f"Tiêu đề: {title}\n"
            f"Loại: {type_display}\n"
            f"PIC: {pic_display}{drive_info}"
        )
        self._send_or_buffer(message, f"✅ Done: {code_display}", COLOR_ASSIGNMENT)

    def notify_r03_threshold(
        self, r03_count: int, total_count: int, ratio: float
    ):
        """Notify: ARL R03 fallback threshold exceeded (AP §1.4.1 Governance, §8.1 item 2b)."""
        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; notification skipped")
            return

        message = (
            f"**ARL R03 Fallback Alert**\n"
            f"Past 7 days: {r03_count}/{total_count} tasks ({ratio:.1f}%) "
            f"fell to R03 catch-all rule.\n"
            f"Threshold: 20%\n"
            f"Action: Review ARL rules — add specific matching rules to reduce fallback rate."
        )
        self._send_or_buffer(message, "ARL R03 Threshold Exceeded", COLOR_BLOCKER)

    def _send_or_buffer(self, message: str, title: str, color: int = COLOR_DEFAULT):
        """Send webhook or buffer for digest if rate-limited."""
        if self._is_rate_limited():
            logger.info(f"Rate limit exceeded; buffering message: {title}")
            self._pending_digest.append({"title": title, "message": message, "color": color})
        else:
            embed = {
                "title": title,
                "description": message,
                "color": color,
                "timestamp": datetime.utcnow().isoformat() + "Z",
            }
            self._send_discord_webhook(embed)

    def _send_discord_webhook(self, embed: dict) -> bool:
        """
        Actually send Discord webhook. Returns True if sent, False if failed/not configured.
        """
        url = _webhook_url()
        if not url:
            return False

        try:
            payload = json.dumps({"embeds": [embed]}).encode("utf-8")
            req = urllib.request.Request(
                url,
                data=payload,
                headers={
                    "Content-Type": "application/json",
                    "User-Agent": "DiscordBot (https://discord.com, 10)",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5) as response:
                if response.status in (200, 204):
                    logger.info(f"Discord webhook sent: {embed.get('title', 'N/A')}")
                    self._record_send()
                    return True
                else:
                    logger.warning(f"Discord webhook returned {response.status}")
                    return False
        except urllib.error.URLError as e:
            logger.error(f"Discord webhook error: {e}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending Discord webhook: {e}")
            return False

    def _record_send(self):
        """Record the current time as a sent message."""
        self._sent_timestamps.append(datetime.utcnow())

    def _is_rate_limited(self) -> bool:
        """Check if we've exceeded MAX_PER_HOUR."""
        now = datetime.utcnow()
        cutoff = now - timedelta(hours=1)

        # Remove timestamps older than 1 hour
        while self._sent_timestamps and self._sent_timestamps[0] < cutoff:
            self._sent_timestamps.popleft()

        # Check if we've hit the limit
        return len(self._sent_timestamps) >= self.MAX_PER_HOUR

    def flush_digest(self) -> bool:
        """Send buffered digest messages as a single embed. Returns True if sent."""
        if not self._pending_digest:
            logger.info("No pending digest messages")
            return False

        if not _webhook_url():
            logger.warning("DISCORD_WEBHOOK_URL not set; digest skipped")
            return False

        # Build single embed with multiple fields
        fields = []
        for item in self._pending_digest:
            fields.append(
                {
                    "name": item["title"],
                    "value": item["message"],
                    "inline": False,
                }
            )

        embed = {
            "title": f"Notification Digest ({len(self._pending_digest)} items)",
            "description": "Buffered notifications (rate limit exceeded)",
            "fields": fields,
            "color": COLOR_DEFAULT,
            "timestamp": datetime.utcnow().isoformat() + "Z",
        }

        success = self._send_discord_webhook(embed)
        if success:
            self._pending_digest.clear()
            logger.info("Digest sent and buffer cleared")
        return success

    def get_pending_count(self) -> int:
        """Return number of pending buffered messages."""
        return len(self._pending_digest)


# Singleton instance
notification_service = NotificationService()

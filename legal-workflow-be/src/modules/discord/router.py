"""Discord Interactions endpoint — slash commands → LF410 ingest → Sheets sync.

Flow:
  /nhap-task in Discord
    → POST /api/discord/interactions (Ed25519 verified)
    → return {"type": 5}  (deferred — Discord shows "thinking...")
    → background: create TSI, ARL match, sync NOWA200 sheet, PATCH followup
"""

import json
import logging
import urllib.request
from uuid import uuid4
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from fastapi.responses import JSONResponse

from src.config.settings import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/discord", tags=["Discord Integration"])

# --- Discord interaction type constants ---
PING = 1
APPLICATION_COMMAND = 2
MESSAGE_COMPONENT = 3

# --- Urgency → Discord embed color ---
_UT_COLOR = {"UT1": 0xE74C3C, "UT2": 0xF39C12, "UT3": 0x3498DB}
_LEGAL_LABEL = {"A_ASSET": "IP / Tài sản", "E_ENTITY": "Pháp nhân", "L_LABOR": "Lao động"}


# ---------------------------------------------------------------------------
# Ed25519 signature verification
# ---------------------------------------------------------------------------

def _verify_signature(signature_hex: str, timestamp: str, body: bytes) -> bool:
    """Verify Discord request via Ed25519. Skip in dev (no public key set)."""
    if not settings.DISCORD_APP_PUBLIC_KEY:
        logger.warning("[discord] DISCORD_APP_PUBLIC_KEY not set — skipping signature check (dev mode)")
        return True
    try:
        from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
        from cryptography.exceptions import InvalidSignature

        pub = Ed25519PublicKey.from_public_bytes(bytes.fromhex(settings.DISCORD_APP_PUBLIC_KEY))
        pub.verify(bytes.fromhex(signature_hex), timestamp.encode() + body)
        return True
    except Exception:
        return False


# ---------------------------------------------------------------------------
# Discord API helpers
# ---------------------------------------------------------------------------

def _patch_followup(app_id: str, token: str, embed: dict) -> None:
    """PATCH the original deferred interaction message with the final embed."""
    if not app_id or not token:
        return
    url = f"https://discord.com/api/v10/webhooks/{app_id}/{token}/messages/@original"
    payload = json.dumps({"embeds": [embed]}).encode()
    req = urllib.request.Request(url, data=payload, method="PATCH")
    req.add_header("Content-Type", "application/json")
    try:
        urllib.request.urlopen(req, timeout=10)
    except Exception as exc:
        logger.warning("[discord] followup PATCH failed: %s", exc)


# ---------------------------------------------------------------------------
# /nhap-task background handler
# ---------------------------------------------------------------------------

def _handle_nhap_task(interaction: dict) -> None:
    """Create TSI from /nhap-task interaction, sync sheets, send followup embed."""
    token = interaction.get("token", "")
    app_id = settings.DISCORD_APP_ID

    # Extract options from interaction data
    raw_opts = interaction.get("data", {}).get("options", [])
    opts = {o["name"]: o.get("value") for o in raw_opts}

    title: str = opts.get("title", "")
    legal_type: str = opts.get("legal_type", "A_ASSET")
    urgency: str = opts.get("urgency", "UT3")
    complexity: str = opts.get("complexity", "L3")
    description: Optional[str] = opts.get("description")
    due_date: Optional[str] = opts.get("due_date")
    country: str = opts.get("country", "VN")

    # Identify who ran the command
    member = interaction.get("member") or {}
    discord_user = member.get("user") or interaction.get("user") or {}
    requester_name: str = discord_user.get("global_name") or discord_user.get("username", "Discord")

    try:
        from src.config.database import get_db
        from src.modules.tsi.model import (
            TSI, TSIStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel,
        )
        from src.modules.tsi.repository import tsi_repository
        from src.modules.tsev.model import TSEV, TSEVEventType
        from src.modules.tsev.repository import tsev_repository
        from src.modules.legal.assignment_service import assignment_service
        from src.modules.legal.notification_service import notification_service
        from src.modules.legal.sheets_service import sheets_service

        # --- 1. Generate IDs ---
        tsi_id = f"TSI-{uuid4().hex[:8]}"
        counter = tsi_repository.next_counter()
        prefix = {"A_ASSET": "A", "E_ENTITY": "E", "L_LABOR": "L"}.get(legal_type, "X")
        task_code_display = f"[{prefix}{counter:03d}]"
        tsi_code = f"TSI-{datetime.utcnow().strftime('%Y%m%d')}-{counter:03d}"

        # --- 2. Create TSI ---
        tsi = TSI(
            tsi_id=tsi_id,
            tsi_code=tsi_code,
            tst_id="TST-100",
            title=title,
            description=description,
            status=TSIStatus.NOT_START,
            priority=None,
            requested_by="BOT_DISCORD",
            urgency_level=UrgencyLevel(urgency),
            complexity_level=ComplexityLevel(complexity),
            legal_type=LegalType(legal_type),
            request_channel=RequestChannel.DISCORD,
            requested_by_external=requester_name,
            due_date=due_date,
            drive_link=None,
            task_code_display=task_code_display,
            country=country,
        )
        tsi_repository.create(tsi)

        # --- 3. Log events ---
        for etype, edata in [
            (TSEVEventType.REQUEST_RECEIVED, {"channel": "DISCORD", "by": requester_name}),
            (TSEVEventType.TASK_INGESTED, {"legal_type": legal_type, "urgency": urgency, "complexity": complexity}),
        ]:
            tsev_repository.create(TSEV(
                tsev_id=f"TSEV-{uuid4().hex[:8]}",
                tsi_id=tsi_id,
                event_type=etype,
                emp_id="BOT_DISCORD",
                event_data=json.dumps(edata),
            ))

        # --- 4. ARL matching ---
        from src.modules.emp.repository import emp_repository
        suggestion = assignment_service.suggest_assignment(tsi=tsi, country=country)
        if suggestion and suggestion.pic_id:
            pic_emp = emp_repository.get_by_code(suggestion.pic_id)
            pic_display = f"{pic_emp.emp_name} ({suggestion.pic_id})" if pic_emp else suggestion.pic_id
        else:
            pic_display = "Chưa phân công"
        sla_display = f"{suggestion.sla_hours}h" if suggestion and suggestion.sla_hours else "—"
        rule_display = suggestion.matched_rule_code if suggestion else "—"

        # --- 5. Discord notification (outbound webhook) ---
        notification_service.notify_task_created(
            tsi_id=tsi_id,
            title=title,
            legal_type=legal_type,
            urgency=urgency,
            channel="DISCORD",
        )

        # --- 6. Sync Google Sheet NOWA200 ---
        try:
            db = get_db()
            sheets_service.sync_task_queue(db)
            sheet_status = "✅ Đã sync NOWA200"
        except Exception as sheet_err:
            logger.warning("[discord] Sheet sync failed: %s", sheet_err)
            sheet_status = "⚠️ Sheet sync lỗi"

        # --- 7. Send followup embed ---
        embed = {
            "title": f"✅ Task nhập thành công: {task_code_display}",
            "description": f"**{title}**\n{description or ''}",
            "color": _UT_COLOR.get(urgency, 0x3498DB),
            "fields": [
                {"name": "Loại pháp lý", "value": _LEGAL_LABEL.get(legal_type, legal_type), "inline": True},
                {"name": "Urgency", "value": urgency, "inline": True},
                {"name": "Complexity", "value": complexity, "inline": True},
                {"name": "PIC gợi ý", "value": pic_display, "inline": True},
                {"name": "SLA", "value": sla_display, "inline": True},
                {"name": "Rule", "value": rule_display, "inline": True},
                {"name": "Deadline", "value": due_date or "Chưa có", "inline": True},
                {"name": "Country", "value": country, "inline": True},
                {"name": "Google Sheet", "value": sheet_status, "inline": False},
            ],
            "footer": {"text": f"LF410 • by {requester_name} • {datetime.utcnow().strftime('%Y-%m-%d %H:%M')} UTC"},
        }
        _patch_followup(app_id, token, embed)

    except Exception as exc:
        logger.exception("[discord] /nhap-task handler failed: %s", exc)
        _patch_followup(app_id, token, {
            "title": "❌ Lỗi nhập task",
            "description": f"```\n{str(exc)[:1800]}\n```",
            "color": 0xE74C3C,
            "footer": {"text": f"Submitted by {requester_name}"},
        })


# ---------------------------------------------------------------------------
# Interactions endpoint
# ---------------------------------------------------------------------------

@router.post("/interactions", include_in_schema=True)
async def discord_interactions(request: Request, background_tasks: BackgroundTasks):
    """
    Discord interactions webhook.

    Discord POSTs here for every slash command invocation.
    Must respond within 3 seconds — heavy work runs as BackgroundTask.

    Setup:
      1. Fill DISCORD_APP_ID, DISCORD_APP_PUBLIC_KEY, DISCORD_BOT_TOKEN in .env
      2. In Discord Developer Portal → [your app] → General Information:
         Set "Interactions Endpoint URL" to https://lww.mikai.tech/api/discord/interactions
      3. Call POST /api/discord/register-commands once to register /nhap-task
    """
    body = await request.body()
    sig = request.headers.get("X-Signature-Ed25519", "")
    ts = request.headers.get("X-Signature-Timestamp", "")

    if not _verify_signature(sig, ts, body):
        raise HTTPException(status_code=401, detail="Invalid request signature")

    interaction = json.loads(body)
    itype = interaction.get("type")

    # PING — Discord verifies our endpoint is reachable
    if itype == PING:
        return JSONResponse({"type": 1})

    # APPLICATION_COMMAND — user ran a slash command
    if itype == APPLICATION_COMMAND:
        command = interaction.get("data", {}).get("name", "")
        if command == "nhap-task":
            background_tasks.add_task(_handle_nhap_task, interaction)
            # Immediate ACK — avoids PATCH followup (Discord API blocked from VN IP)
            return JSONResponse({
                "type": 4,
                "data": {"content": "⏳ Đang nhập task vào LWW... Bot sẽ gửi thông báo khi xong."},
            })

        logger.warning("[discord] Unknown command: %s", command)

    return JSONResponse({"type": 1})


# ---------------------------------------------------------------------------
# Admin: register slash commands (call once)
# ---------------------------------------------------------------------------

@router.post("/register-commands", summary="Register /nhap-task slash command (admin, call once)")
async def register_commands():
    """
    Register the /nhap-task global slash command with Discord.

    Requires DISCORD_APP_ID and DISCORD_BOT_TOKEN in .env.
    Call this endpoint once after deploying — global commands propagate within ~1 hour.
    """
    if not settings.DISCORD_APP_ID or not settings.DISCORD_BOT_TOKEN:
        return {
            "error": "DISCORD_APP_ID and DISCORD_BOT_TOKEN must be set in .env",
            "docs": "https://discord.com/developers/applications → your app → General Information / Bot",
        }

    commands = [
        {
            "name": "nhap-task",
            "description": "Nhập task pháp lý mới vào LF410 Work Management",
            "options": [
                {
                    "type": 3, "name": "title", "required": True,
                    "description": "Tiêu đề task — mô tả yêu cầu pháp lý (VD: Đăng ký nhãn hiệu cho sản phẩm X)",
                },
                {
                    "type": 3, "name": "legal_type", "required": True,
                    "description": "Loại pháp lý",
                    "choices": [
                        {"name": "🔷 IP / Tài sản trí tuệ", "value": "A_ASSET"},
                        {"name": "🏢 Pháp nhân / Entity", "value": "E_ENTITY"},
                        {"name": "👤 Lao động / Labor", "value": "L_LABOR"},
                    ],
                },
                {
                    "type": 3, "name": "urgency", "required": True,
                    "description": "Mức độ khẩn cấp",
                    "choices": [
                        {"name": "🔴 UT1 — Khẩn cấp (cần xử lý ngay)", "value": "UT1"},
                        {"name": "🟡 UT2 — Ưu tiên cao", "value": "UT2"},
                        {"name": "🟢 UT3 — Bình thường", "value": "UT3"},
                    ],
                },
                {
                    "type": 3, "name": "complexity", "required": False,
                    "description": "Độ phức tạp (mặc định: L3)",
                    "choices": [
                        {"name": "L1 — Chaotic (phức tạp nhất, nhiều ẩn số)", "value": "L1"},
                        {"name": "L2 — Complex (phức tạp, cần nghiên cứu)", "value": "L2"},
                        {"name": "L3 — Complicated (có quy trình, cần chuyên môn)", "value": "L3"},
                        {"name": "L4 — Simple (đơn giản, có tiền lệ)", "value": "L4"},
                    ],
                },
                {
                    "type": 3, "name": "description", "required": False,
                    "description": "Mô tả chi tiết / yêu cầu cụ thể",
                },
                {
                    "type": 3, "name": "due_date", "required": False,
                    "description": "Deadline dự kiến (định dạng YYYY-MM-DD, VD: 2026-05-01)",
                },
                {
                    "type": 3, "name": "country", "required": False,
                    "description": "Jurisdiction / quốc gia liên quan",
                    "choices": [
                        {"name": "🇻🇳 Vietnam", "value": "VN"},
                        {"name": "🇺🇸 United States", "value": "US"},
                        {"name": "🇸🇬 Singapore", "value": "SG"},
                        {"name": "🌐 Cross-border", "value": "CROSS"},
                    ],
                },
            ],
        }
    ]

    url = f"https://discord.com/api/v10/applications/{settings.DISCORD_APP_ID}/commands"
    payload = json.dumps(commands).encode()
    req = urllib.request.Request(url, data=payload, method="PUT")
    req.add_header("Content-Type", "application/json")
    req.add_header("Authorization", f"Bot {settings.DISCORD_BOT_TOKEN}")

    try:
        resp = urllib.request.urlopen(req, timeout=15)
        data = json.loads(resp.read())
        return {
            "ok": True,
            "commands_registered": len(data),
            "commands": [c.get("name") for c in data],
            "note": "Global slash commands propagate to all servers within ~1 hour.",
        }
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        return {"error": f"HTTP {e.code}", "detail": body}
    except Exception as exc:
        return {"error": str(exc)}

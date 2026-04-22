"""Kanban Move endpoint — updates TSI status + Discord notification + Sheets sync."""

import logging
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from src.auth.dependencies import get_current_user
from src.config.database import get_db
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository
from src.modules.legal.notification_service import notification_service, COLOR_DEFAULT, COLOR_ESCALATION
from src.modules.legal.sheets_service import sheets_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/legal/kanban", tags=["kanban"])

# Allowed Kanban transitions (terminal states COMPLETED/CANCELLED have no outgoing moves)
ALLOWED_TRANSITIONS: dict[str, list[str]] = {
    "NOT_START":        ["IN_PROGRESS"],
    "IN_PROGRESS":      ["NOT_START", "COMPLETED", "CANCELLED"],
    "WAITING_APPROVAL": ["IN_PROGRESS"],
}

_STATUS_EMOJI = {
    "NOT_START":        "⏸️",
    "IN_PROGRESS":      "🔄",
    "WAITING_APPROVAL": "⏳",
    "COMPLETED":        "✅",
    "CANCELLED":        "❌",
}

_MOVE_COLOR = {
    "COMPLETED":   0x2ecc71,   # green
    "CANCELLED":   COLOR_ESCALATION,  # red
    "IN_PROGRESS": 0x3498db,   # blue
    "NOT_START":   0x95a5a6,   # grey
}


class KanbanMoveRequest(BaseModel):
    new_status: str
    note: Optional[str] = None


@router.post("/tsi/{tsi_id}/move")
async def kanban_move(
    tsi_id: str,
    req: KanbanMoveRequest,
    current_user: dict = Depends(get_current_user),
):
    """
    Move a task to a new Kanban column.
    1. Validates the transition is allowed.
    2. Updates TSI.status in DB + logs TSEV STATUS_UPDATE event.
    3. Sends Discord webhook (best-effort).
    4. Syncs Google Sheets (best-effort).
    """
    tsi = tsi_repository.get_by_id(tsi_id)
    if not tsi:
        raise HTTPException(status_code=404, detail="Task not found")

    old_status: str = tsi.status.value if hasattr(tsi.status, "value") else str(tsi.status)
    new_status: str = req.new_status

    allowed = ALLOWED_TRANSITIONS.get(old_status, [])
    if new_status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot move {old_status} → {new_status}. Allowed targets: {allowed}",
        )

    # ── 1. Update TSI status ───────────────────────────────────────────────────
    tsi_repository.update(tsi_id, {"status": new_status})

    # ── 2. Log TSEV STATUS_UPDATE ──────────────────────────────────────────────
    emp_id   = current_user.get("emp_id", "SYSTEM")
    emp_name = current_user.get("emp_name", "Unknown")
    note_suffix  = f" | {req.note}" if req.note else ""
    event_data   = f"Kanban: {old_status} → {new_status}{note_suffix}"

    tsev_repository.create(TSEV(
        tsev_id=str(uuid.uuid4()),
        tsi_id=tsi_id,
        event_type=TSEVEventType.STATUS_UPDATE,
        emp_id=emp_id,
        event_data=event_data,
        tdi_id=None,
        created_at=datetime.utcnow(),
    ))

    # ── 3. Discord notification (best-effort) ──────────────────────────────────
    try:
        task_code  = tsi.task_code_display or tsi_id
        old_icon   = _STATUS_EMOJI.get(old_status, "📋")
        new_icon   = _STATUS_EMOJI.get(new_status, "📋")
        note_line  = f"\n> {req.note}" if req.note else ""
        message    = (
            f"**{task_code} — {tsi.title}**\n"
            f"{old_icon} `{old_status}` → {new_icon} `{new_status}`\n"
            f"Moved by: {emp_name}{note_line}"
        )
        color = _MOVE_COLOR.get(new_status, COLOR_DEFAULT)
        notification_service._send_or_buffer(message, "Kanban Move", color)
    except Exception as e:
        logger.warning("Discord notification failed for kanban move %s: %s", tsi_id, e)

    # ── 4. Google Sheets sync (best-effort) ────────────────────────────────────
    try:
        db = get_db()
        sheets_service.sync_task_queue(db)
    except Exception as e:
        logger.warning("Sheets sync failed for kanban move %s: %s", tsi_id, e)

    return {
        "ok":        True,
        "tsi_id":    tsi_id,
        "task_code": tsi.task_code_display,
        "old_status": old_status,
        "new_status": new_status,
    }


@router.get("/transitions")
async def get_allowed_transitions():
    """Return the allowed Kanban transitions map (for FE validation)."""
    return {"data": ALLOWED_TRANSITIONS}

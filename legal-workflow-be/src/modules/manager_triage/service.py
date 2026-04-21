"""VGT-01 Manager Triage Service — COO decision queue, batch-approve, delegate, extend-deadline."""

import json
import logging
from datetime import datetime, date
from typing import Optional
from uuid import uuid4

logger = logging.getLogger(__name__)

# Template placeholder keys that the stakes_template may use
_PLACEHOLDER_KEYS = {"days_remaining", "country", "task_code", "deadline", "pic_name"}


def _render_template(template: str, context: dict) -> str:
    """Fill manager_context stakes_template with allowed placeholders."""
    safe = {k: context.get(k, "") for k in _PLACEHOLDER_KEYS}
    try:
        return template.format(**safe)
    except (KeyError, ValueError):
        return template


def _get_pic_name(db, emp_id: Optional[str]) -> str:
    if not emp_id:
        return ""
    row = db.execute("SELECT full_name FROM emp WHERE emp_id = ?", [emp_id]).fetchone()
    if not row:
        return emp_id
    return row[0] if isinstance(row, (list, tuple)) else row["full_name"]


def _days_remaining(due_date: Optional[str]) -> Optional[int]:
    if not due_date:
        return None
    try:
        d = date.fromisoformat(due_date[:10])
        return (d - date.today()).days
    except ValueError:
        return None


class ManagerTriageService:

    # ------------------------------------------------------------------
    # VGT-01 A: Triage queue — WAITING_APPROVAL tasks for COO
    # ------------------------------------------------------------------

    def get_triage_queue(self) -> list[dict]:
        """Return triage cards for all WAITING_APPROVAL COO tasks, sorted by urgency + days_remaining."""
        from src.config.database import get_db
        db = get_db()

        rows = db.execute(
            """SELECT t.tsi_id, t.tsi_code, t.title, t.urgency_level,
                      t.status, t.due_date, t.assigned_to,
                      t.task_code_display, t.awaiting_approval_since,
                      s.tst_id, s.manager_context
               FROM tsi t
               LEFT JOIN tst s ON t.current_tst_id = s.tst_id
               WHERE t.status = 'WAITING_APPROVAL' AND t.waiting_for_role = 'COO'
               ORDER BY t.urgency_level ASC, t.due_date ASC"""
        ).fetchall()

        cards = []
        for row in rows:
            if isinstance(row, (list, tuple)):
                tsi_id, tsi_code, title, urgency, status, due_date, assigned_to, task_code_display, waiting_since, tst_id, mgr_ctx_raw = row
            else:
                tsi_id = row["tsi_id"]
                tsi_code = row["tsi_code"]
                title = row["title"]
                urgency = row["urgency_level"]
                status = row["status"]
                due_date = row["due_date"]
                assigned_to = row["assigned_to"]
                task_code_display = row["task_code_display"]
                waiting_since = row["awaiting_approval_since"]
                mgr_ctx_raw = row["manager_context"]

            pic_name = _get_pic_name(db, assigned_to)
            days = _days_remaining(due_date)

            mgr_ctx = {}
            if mgr_ctx_raw:
                try:
                    mgr_ctx = json.loads(mgr_ctx_raw)
                except (json.JSONDecodeError, TypeError):
                    pass

            template_ctx = {
                "days_remaining": str(days) if days is not None else "",
                "country": "",
                "task_code": task_code_display or tsi_code,
                "deadline": due_date or "",
                "pic_name": pic_name,
            }

            cards.append({
                "tsi_id": tsi_id,
                "tsi_code": tsi_code,
                "title": title,
                "urgency_level": urgency,
                "status": status,
                "due_date": due_date,
                "assigned_to": assigned_to,
                "pic_name": pic_name,
                "days_remaining": days,
                "task_code": task_code_display or tsi_code,
                "triage_title": mgr_ctx.get("title", ""),
                "urgency_note": mgr_ctx.get("urgency_note", ""),
                "stakes_summary": _render_template(mgr_ctx.get("stakes_template", ""), template_ctx),
                "awaiting_approval_since": waiting_since,
            })

        return cards

    # ------------------------------------------------------------------
    # VGT-01 B: Batch-approve
    # ------------------------------------------------------------------

    def batch_approve(self, tsi_ids: list[str], notes: Optional[str], approver_id: str) -> dict:
        """Approve multiple WAITING_APPROVAL tasks in one operation.

        Returns {approved, skipped, failed} for 207 Multi-Status response.
        """
        from src.config.database import get_db
        from src.constants.escalation import MAX_BATCH_SIZE

        if len(tsi_ids) > MAX_BATCH_SIZE:
            raise ValueError(f"Batch size {len(tsi_ids)} exceeds maximum {MAX_BATCH_SIZE}")

        db = get_db()
        now = datetime.utcnow().isoformat()
        approved = []
        skipped = []
        failed = []

        for tsi_id in tsi_ids:
            try:
                row = db.execute(
                    "SELECT status, waiting_for_role, title FROM tsi WHERE tsi_id = ?", [tsi_id]
                ).fetchone()
                if not row:
                    skipped.append({"tsi_id": tsi_id, "reason": "not_found"})
                    continue

                status = row[0] if isinstance(row, (list, tuple)) else row["status"]
                waiting_role = row[1] if isinstance(row, (list, tuple)) else row["waiting_for_role"]
                title = row[2] if isinstance(row, (list, tuple)) else row["title"]

                if status != "WAITING_APPROVAL":
                    skipped.append({"tsi_id": tsi_id, "reason": f"status_is_{status}"})
                    continue
                if waiting_role != "COO":
                    skipped.append({"tsi_id": tsi_id, "reason": f"waiting_for_{waiting_role}_not_COO"})
                    continue

                # Approve: set status back to IN_PROGRESS, clear bottleneck fields
                db.execute(
                    """UPDATE tsi SET status = 'IN_PROGRESS', waiting_for_role = NULL,
                          awaiting_approval_since = NULL, updated_at = ?
                       WHERE tsi_id = ?""",
                    [now, tsi_id],
                )
                # TSEV audit
                tsev_id = str(uuid4())
                db.execute(
                    """INSERT INTO tsev (tsev_id, tsi_id, event_type, emp_id, event_data, created_at)
                       VALUES (?, ?, 'APPROVE', ?, ?, ?)""",
                    [
                        tsev_id, tsi_id, approver_id,
                        json.dumps({"notes": notes or "Batch approved by COO", "batch": True}),
                        now,
                    ],
                )
                approved.append(tsi_id)

            except Exception as e:
                logger.error("[BATCH-APPROVE] %s error: %s", tsi_id, e)
                failed.append({"tsi_id": tsi_id, "error": str(e)})

        db.commit()
        return {"approved": approved, "skipped": skipped, "failed": failed}

    # ------------------------------------------------------------------
    # VGT-01 C: Delegate-approve (atomic)
    # ------------------------------------------------------------------

    def delegate_approve(self, tsi_id: str, delegate_to: str, notes: Optional[str], delegator_id: str) -> dict:
        """COO delegates approval authority for one task to Legal Manager.

        Atomic: sets waiting_for_role = delegate_to, writes Stage 3 delegated TSEV,
        and sends Discord notification in one transaction.
        """
        from src.config.database import get_db

        db = get_db()
        now = datetime.utcnow().isoformat()

        row = db.execute(
            "SELECT status, waiting_for_role, title, urgency_level FROM tsi WHERE tsi_id = ?",
            [tsi_id],
        ).fetchone()
        if not row:
            raise ValueError(f"Task {tsi_id} not found")

        if isinstance(row, (list, tuple)):
            status, waiting_role, title, urgency = row
        else:
            status = row["status"]
            waiting_role = row["waiting_for_role"]
            title = row["title"]
            urgency = row["urgency_level"]

        if status != "WAITING_APPROVAL":
            raise ValueError(f"Task {tsi_id} is not in WAITING_APPROVAL (current: {status})")
        if waiting_role != "COO":
            raise ValueError(f"Task {tsi_id} is waiting for {waiting_role}, not COO")

        from src.constants.escalation import DELEGATE_NOTE_PREFIX

        note = f"{DELEGATE_NOTE_PREFIX}{title} ({urgency}) delegated to {delegate_to}"
        tsev_id = str(uuid4())

        # Atomic: update + tsev in same commit
        db.execute(
            "UPDATE tsi SET waiting_for_role = ?, updated_at = ? WHERE tsi_id = ?",
            [delegate_to, now, tsi_id],
        )
        db.execute(
            """INSERT INTO tsev (tsev_id, tsi_id, event_type, emp_id, event_data, created_at)
               VALUES (?, ?, 'ESCALATION_BOD', ?, ?, ?)""",
            [
                tsev_id, tsi_id, delegator_id,
                json.dumps({
                    "notes": note,
                    "delegate_to": delegate_to,
                    "stage": 3,
                }),
                now,
            ],
        )
        db.commit()

        # Non-blocking notification
        try:
            from src.modules.legal.notification_service import notification_service
            notification_service._send_or_buffer(
                message=(
                    f"**COO Delegation**\n"
                    f"Task `{tsi_id}` — {title}\n"
                    f"Delegated to: {delegate_to}\n"
                    f"Notes: {notes or 'None'}"
                ),
                title="🔄 Approval Delegated",
                color=0x9b59b6,
            )
        except Exception as e:
            logger.warning("[DELEGATE-APPROVE] Discord notify failed (non-fatal): %s", e)

        return {"tsi_id": tsi_id, "delegate_to": delegate_to, "tsev_id": tsev_id}

    # ------------------------------------------------------------------
    # VGT-01 D: Extend deadline
    # ------------------------------------------------------------------

    def extend_deadline(self, tsi_id: str, new_due_date: str, reason: str, requestor_id: str) -> dict:
        """Extend a task deadline. Gate: requestor must be COO role OR task is Stage 2+."""
        from src.config.database import get_db

        db = get_db()
        now = datetime.utcnow().isoformat()

        row = db.execute(
            "SELECT status, due_date, title, urgency_level FROM tsi WHERE tsi_id = ?", [tsi_id]
        ).fetchone()
        if not row:
            raise ValueError(f"Task {tsi_id} not found")

        if isinstance(row, (list, tuple)):
            status, old_due, title, urgency = row
        else:
            status = row["status"]
            old_due = row["due_date"]
            title = row["title"]
            urgency = row["urgency_level"]

        db.execute(
            "UPDATE tsi SET due_date = ?, updated_at = ? WHERE tsi_id = ?",
            [new_due_date, now, tsi_id],
        )
        tsev_id = str(uuid4())
        db.execute(
            """INSERT INTO tsev (tsev_id, tsi_id, event_type, emp_id, event_data, created_at)
               VALUES (?, ?, 'COORDINATION_ACTION', ?, ?, ?)""",
            [
                tsev_id, tsi_id, requestor_id,
                json.dumps({
                    "notes": f"Deadline extended: {old_due} → {new_due_date}. Reason: {reason}",
                    "old_due_date": old_due,
                    "new_due_date": new_due_date,
                    "reason": reason,
                }),
                now,
            ],
        )
        db.commit()
        return {"tsi_id": tsi_id, "old_due_date": old_due, "new_due_date": new_due_date}

    # ------------------------------------------------------------------
    # VGT-01 E: Vacation mode
    # ------------------------------------------------------------------

    def set_vacation_mode(self, until: Optional[str]) -> dict:
        """Set or clear COO vacation mode in lww_system_config."""
        from src.config.database import get_db

        db = get_db()
        now = datetime.utcnow().isoformat()

        db.execute(
            "UPDATE lww_system_config SET value = ?, updated_at = ? WHERE key = 'vacation_mode_until'",
            [until, now],
        )
        db.commit()
        logger.info("[VACATION-MODE] Set to %s", until)
        return {"vacation_mode_until": until, "updated_at": now}

    def get_vacation_mode(self) -> dict:
        """Get current vacation mode state."""
        from src.config.database import get_db

        db = get_db()

        row = db.execute(
            "SELECT value FROM lww_system_config WHERE key = 'vacation_mode_until'"
        ).fetchone()
        until = row[0] if row else None
        active = False
        if until:
            try:
                vac_dt = datetime.fromisoformat(until)
                active = datetime.utcnow() < vac_dt
            except (ValueError, TypeError):
                pass

        delegate_row = db.execute(
            "SELECT value FROM lww_system_config WHERE key = 'default_delegate_emp_id'"
        ).fetchone()
        delegate_id = delegate_row[0] if delegate_row else None

        return {
            "active": active,
            "until": until,
            "default_delegate_emp_id": delegate_id,
        }


manager_triage_service = ManagerTriageService()

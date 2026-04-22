"""TSI repository — SQLite data access layer."""

from typing import Optional
from datetime import datetime
from src.modules.tsi.model import TSI
from src.config.database import get_db


def _safe_get(row, key, default=None):
    """Safely get a value from a row dict, returning default if key missing."""
    try:
        return row[key]
    except (KeyError, IndexError):
        return default


def _row_to_tsi(row) -> TSI:
    return TSI(
        tsi_id=row["tsi_id"], tsi_code=row["tsi_code"], tst_id=row["tst_id"],
        my_parent_task=row["my_parent_task"], title=row["title"],
        description=row["description"], status=row["status"], priority=row["priority"],
        requested_by=row["requested_by"], assigned_to=row["assigned_to"],
        due_date=row["due_date"], actual_completion_date=row["actual_completion_date"],
        current_tst_level=row["current_tst_level"], current_tst_id=row["current_tst_id"],
        metadata=_safe_get(row, "metadata"),
        created_at=datetime.fromisoformat(row["created_at"]),
        updated_at=datetime.fromisoformat(row["updated_at"]),
        # LF410 +10 fields
        urgency_level=_safe_get(row, "urgency_level"),
        complexity_level=_safe_get(row, "complexity_level"),
        legal_type=_safe_get(row, "legal_type"),
        request_channel=_safe_get(row, "request_channel"),
        requested_by_external=_safe_get(row, "requested_by_external"),
        main_supporter_id=_safe_get(row, "main_supporter_id"),
        drive_link=_safe_get(row, "drive_link"),
        vendor_used=_safe_get(row, "vendor_used"),
        cancel_reason=_safe_get(row, "cancel_reason"),
        task_code_display=_safe_get(row, "task_code_display"),
    )


def _enum_val(v):
    """Extract .value from enum, or return as-is."""
    return v.value if hasattr(v, "value") and v is not None else v


def _tsi_to_params(tsi: TSI) -> dict:
    return {
        "tsi_id": tsi.tsi_id, "tsi_code": tsi.tsi_code, "tst_id": tsi.tst_id,
        "my_parent_task": tsi.my_parent_task, "title": tsi.title,
        "description": tsi.description,
        "status": _enum_val(tsi.status),
        "priority": _enum_val(tsi.priority),
        "requested_by": tsi.requested_by, "assigned_to": tsi.assigned_to,
        "due_date": tsi.due_date, "actual_completion_date": tsi.actual_completion_date,
        "current_tst_level": tsi.current_tst_level, "current_tst_id": tsi.current_tst_id,
        "metadata": tsi.metadata,
        "created_at": tsi.created_at.isoformat(), "updated_at": tsi.updated_at.isoformat(),
        # LF410 +10 fields
        "urgency_level": _enum_val(tsi.urgency_level),
        "complexity_level": _enum_val(tsi.complexity_level),
        "legal_type": _enum_val(tsi.legal_type),
        "request_channel": _enum_val(tsi.request_channel),
        "requested_by_external": tsi.requested_by_external,
        "main_supporter_id": tsi.main_supporter_id,
        "drive_link": tsi.drive_link,
        "vendor_used": tsi.vendor_used,
        "cancel_reason": tsi.cancel_reason,
        "task_code_display": tsi.task_code_display,
    }


_INS = """INSERT INTO tsi (tsi_id, tsi_code, tst_id, my_parent_task, title, description,
    status, priority, requested_by, assigned_to, due_date, actual_completion_date,
    current_tst_level, current_tst_id, metadata, created_at, updated_at,
    urgency_level, complexity_level, legal_type, request_channel,
    requested_by_external, main_supporter_id, drive_link, vendor_used,
    cancel_reason, task_code_display)
    VALUES (:tsi_id, :tsi_code, :tst_id, :my_parent_task, :title, :description,
            :status, :priority, :requested_by, :assigned_to, :due_date, :actual_completion_date,
            :current_tst_level, :current_tst_id, :metadata, :created_at, :updated_at,
            :urgency_level, :complexity_level, :legal_type, :request_channel,
            :requested_by_external, :main_supporter_id, :drive_link, :vendor_used,
            :cancel_reason, :task_code_display)"""


class TSIRepository:
    """SQLite TSI repository."""

    def get_all(self) -> list[TSI]:
        return [_row_to_tsi(r) for r in get_db().execute("SELECT * FROM tsi ORDER BY created_at ASC").fetchall()]

    def get_by_id(self, tsi_id: str) -> Optional[TSI]:
        row = get_db().execute("SELECT * FROM tsi WHERE tsi_id=?", (tsi_id,)).fetchone()
        return _row_to_tsi(row) if row else None

    def create(self, tsi: TSI) -> TSI:
        db = get_db()
        db.execute(_INS, _tsi_to_params(tsi))
        db.commit()
        return tsi

    def update(self, tsi_id: str, updates: dict) -> Optional[TSI]:
        db = get_db()
        row = db.execute("SELECT * FROM tsi WHERE tsi_id=?", (tsi_id,)).fetchone()
        if not row:
            return None
        data = _row_to_tsi(row).model_dump()
        data.update(updates)
        data["updated_at"] = datetime.utcnow()
        updated = TSI(**data)
        p = _tsi_to_params(updated)
        db.execute("""UPDATE tsi SET tsi_code=:tsi_code, tst_id=:tst_id,
            my_parent_task=:my_parent_task, title=:title, description=:description,
            status=:status, priority=:priority, requested_by=:requested_by,
            assigned_to=:assigned_to, due_date=:due_date,
            actual_completion_date=:actual_completion_date,
            current_tst_level=:current_tst_level, current_tst_id=:current_tst_id,
            metadata=:metadata,
            urgency_level=:urgency_level, complexity_level=:complexity_level,
            legal_type=:legal_type, request_channel=:request_channel,
            requested_by_external=:requested_by_external,
            main_supporter_id=:main_supporter_id, drive_link=:drive_link,
            vendor_used=:vendor_used, cancel_reason=:cancel_reason,
            task_code_display=:task_code_display,
            updated_at=:updated_at WHERE tsi_id=:tsi_id""", p)
        db.commit()
        return updated

    def next_counter(self) -> int:
        db = get_db()
        db.execute("UPDATE tsi_counter SET counter = counter + 1 WHERE id = 1")
        db.commit()
        row = db.execute("SELECT counter FROM tsi_counter WHERE id = 1").fetchone()
        return row["counter"] if isinstance(row, dict) else row[0]

    def clear(self):
        db = get_db()
        db.execute("DELETE FROM tsi")
        db.execute("UPDATE tsi_counter SET counter = 0 WHERE id = 1")
        db.commit()


tsi_repository = TSIRepository()

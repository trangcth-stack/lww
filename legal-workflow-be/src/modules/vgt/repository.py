"""VGT repository — SQLite data access layer — AP §1.4.4."""

from typing import Optional, List
from datetime import datetime
from src.modules.vgt.model import VGT, VGTPeriodType, VGTStatus
from src.config.database import get_db


def _safe_get(row, key: str, default=None):
    """Safely get value from row."""
    try:
        if isinstance(row, dict):
            return row.get(key, default)
        return row[key]
    except (KeyError, IndexError, TypeError):
        return default


def _row_to_vgt(row) -> VGT:
    """Convert database row to VGT model — AP §1.4.4 schema."""
    return VGT(
        vgt_id=_safe_get(row, "vgt_id"),
        vgt_code=_safe_get(row, "vgt_code"),
        period_type=_safe_get(row, "period_type"),
        period_value=_safe_get(row, "period_value"),
        legal_group=_safe_get(row, "legal_group"),
        goal_count=_safe_get(row, "goal_count", 0),
        actual_count=_safe_get(row, "actual_count", 0),
        alignment_score=float(_safe_get(row, "alignment_score", 0) or 0),
        created_by=_safe_get(row, "created_by"),
        status=_safe_get(row, "status", "ACTIVE"),
        notes=_safe_get(row, "notes"),
        created_at=datetime.fromisoformat(_safe_get(row, "created_at")),
        updated_at=datetime.fromisoformat(_safe_get(row, "updated_at")),
    )


def _vgt_to_params(vgt: VGT) -> dict:
    """Convert VGT model to database parameters."""
    return {
        "vgt_id": vgt.vgt_id,
        "vgt_code": vgt.vgt_code,
        "period_type": vgt.period_type.value if isinstance(vgt.period_type, VGTPeriodType) else vgt.period_type,
        "period_value": vgt.period_value,
        "legal_group": vgt.legal_group,
        "goal_count": vgt.goal_count,
        "actual_count": vgt.actual_count,
        "alignment_score": vgt.alignment_score,
        "created_by": vgt.created_by,
        "status": vgt.status.value if isinstance(vgt.status, VGTStatus) else vgt.status,
        "notes": vgt.notes,
        "created_at": vgt.created_at.isoformat(),
        "updated_at": vgt.updated_at.isoformat(),
    }


class VGTRepository:
    """SQLite VGT repository — AP §1.4.4."""

    def get_all(self) -> List[VGT]:
        """Get all active VGT goals."""
        rows = get_db().execute(
            "SELECT * FROM vgt WHERE status IN ('ACTIVE', 'COMPLETED') ORDER BY period_value DESC"
        ).fetchall()
        return [_row_to_vgt(r) for r in rows]

    def get_by_id(self, vgt_id: str) -> Optional[VGT]:
        """Get a VGT by ID."""
        row = get_db().execute("SELECT * FROM vgt WHERE vgt_id=?", (vgt_id,)).fetchone()
        return _row_to_vgt(row) if row else None

    def get_by_period(self, period_type: str, period_value: Optional[str] = None) -> List[VGT]:
        """Get VGT goals by period type and optionally period value."""
        if period_value:
            rows = get_db().execute(
                "SELECT * FROM vgt WHERE period_type=? AND period_value=? AND status IN ('ACTIVE', 'COMPLETED') ORDER BY created_at ASC",
                (period_type, period_value)
            ).fetchall()
        else:
            rows = get_db().execute(
                "SELECT * FROM vgt WHERE period_type=? AND status IN ('ACTIVE', 'COMPLETED') ORDER BY period_value DESC",
                (period_type,)
            ).fetchall()
        return [_row_to_vgt(r) for r in rows]

    def get_by_legal_group(self, legal_group: str) -> List[VGT]:
        """Get all VGT goals for a legal group."""
        rows = get_db().execute(
            "SELECT * FROM vgt WHERE legal_group=? AND status IN ('ACTIVE', 'COMPLETED') ORDER BY period_value DESC",
            (legal_group,)
        ).fetchall()
        return [_row_to_vgt(r) for r in rows]

    def create(self, vgt: VGT) -> VGT:
        """Create a new VGT goal."""
        db = get_db()
        p = _vgt_to_params(vgt)
        db.execute(
            """INSERT OR IGNORE INTO vgt
            (vgt_id, vgt_code, period_type, period_value, legal_group,
             goal_count, actual_count, alignment_score, created_by,
             status, notes, created_at, updated_at)
            VALUES (:vgt_id, :vgt_code, :period_type, :period_value, :legal_group,
                    :goal_count, :actual_count, :alignment_score, :created_by,
                    :status, :notes, :created_at, :updated_at)""",
            p
        )
        db.commit()
        return vgt

    def update(self, vgt_id: str, updates: dict) -> Optional[VGT]:
        """Update a VGT goal."""
        db = get_db()
        row = db.execute("SELECT * FROM vgt WHERE vgt_id=?", (vgt_id,)).fetchone()
        if not row:
            return None

        data = _row_to_vgt(row).model_dump()
        data.update(updates)
        data["updated_at"] = datetime.utcnow()
        updated = VGT(**data)

        # Auto-compute alignment score
        if updated.goal_count > 0:
            updated.alignment_score = updated.compute_alignment_score()

        p = _vgt_to_params(updated)
        db.execute(
            """UPDATE vgt SET vgt_code=:vgt_code, period_type=:period_type, period_value=:period_value,
               legal_group=:legal_group, goal_count=:goal_count, actual_count=:actual_count,
               alignment_score=:alignment_score, created_by=:created_by, status=:status,
               notes=:notes, updated_at=:updated_at WHERE vgt_id=:vgt_id""",
            p
        )
        db.commit()
        return updated

    def delete(self, vgt_id: str) -> bool:
        """Soft delete a VGT goal (mark as CANCELLED)."""
        return bool(self.update(vgt_id, {"status": VGTStatus.CANCELLED}))

    def clear(self):
        """Clear all VGT data (for testing)."""
        db = get_db()
        db.execute("DELETE FROM vgt")
        db.commit()

    def seed(self, vgt_list: List[VGT]):
        """Seed VGT data."""
        self.clear()
        for vgt in vgt_list:
            self.create(vgt)


vgt_repository = VGTRepository()

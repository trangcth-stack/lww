"""WRP repository — SQLite/PostgreSQL data access layer — AP §1.4.2."""

from typing import Optional
from datetime import datetime
from src.modules.wrp.model import WRP, WRPStatus
from src.config.database import get_db


def _row_to_wrp(row) -> WRP:
    """Convert database row to WRP model."""
    return WRP(
        wrp_id=row["wrp_id"],
        wrp_code=row["wrp_code"],
        emp_id=row["emp_id"],
        week_start=row["week_start"],
        week_end=row["week_end"],
        section_a_data=row["section_a_data"],
        section_b_data=row["section_b_data"],
        section_c_data=row["section_c_data"],
        section_d_data=row["section_d_data"],
        section_e_data=row["section_e_data"],
        status=WRPStatus(row["status"]),
        submitted_at=datetime.fromisoformat(row["submitted_at"]) if row["submitted_at"] else None,
        reviewed_by=row["reviewed_by"],
        reviewed_at=datetime.fromisoformat(row["reviewed_at"]) if row["reviewed_at"] else None,
        notes=row["notes"],
        created_at=datetime.fromisoformat(row["created_at"]),
        updated_at=datetime.fromisoformat(row["updated_at"]),
    )


def _wrp_to_params(wrp: WRP) -> dict:
    """Convert WRP model to query parameters."""
    return {
        "wrp_id": wrp.wrp_id,
        "wrp_code": wrp.wrp_code,
        "emp_id": wrp.emp_id,
        "week_start": wrp.week_start,
        "week_end": wrp.week_end,
        "section_a_data": wrp.section_a_data,
        "section_b_data": wrp.section_b_data,
        "section_c_data": wrp.section_c_data,
        "section_d_data": wrp.section_d_data,
        "section_e_data": wrp.section_e_data,
        "status": wrp.status.value,
        "submitted_at": wrp.submitted_at.isoformat() if wrp.submitted_at else None,
        "reviewed_by": wrp.reviewed_by,
        "reviewed_at": wrp.reviewed_at.isoformat() if wrp.reviewed_at else None,
        "notes": wrp.notes,
        "created_at": wrp.created_at.isoformat(),
        "updated_at": wrp.updated_at.isoformat(),
    }


_INS = """INSERT INTO wrp (
    wrp_id, wrp_code, emp_id, week_start, week_end,
    section_a_data, section_b_data, section_c_data,
    section_d_data, section_e_data, status, submitted_at, reviewed_by, reviewed_at,
    notes, created_at, updated_at
) VALUES (
    :wrp_id, :wrp_code, :emp_id, :week_start, :week_end,
    :section_a_data, :section_b_data, :section_c_data,
    :section_d_data, :section_e_data, :status, :submitted_at, :reviewed_by, :reviewed_at,
    :notes, :created_at, :updated_at
)"""


class WRPRepository:
    """SQLite/PostgreSQL WRP repository."""

    def get_all(self, emp_id: Optional[str] = None, week_start: Optional[str] = None) -> list[WRP]:
        """Get all WRP records, optionally filtered."""
        db = get_db()
        query = "SELECT * FROM wrp WHERE 1=1"
        params = []

        if emp_id:
            query += " AND emp_id = ?"
            params.append(emp_id)
        if week_start:
            query += " AND week_start = ?"
            params.append(week_start)

        query += " ORDER BY week_start DESC, created_at DESC"

        rows = db.execute(query, params).fetchall()
        return [_row_to_wrp(r) for r in rows]

    def get_by_id(self, wrp_id: str) -> Optional[WRP]:
        """Get WRP by ID."""
        row = get_db().execute("SELECT * FROM wrp WHERE wrp_id = ?", (wrp_id,)).fetchone()
        return _row_to_wrp(row) if row else None

    def get_by_emp_and_week(self, emp_id: str, week_start: str) -> Optional[WRP]:
        """Get WRP for a specific employee and week."""
        row = get_db().execute(
            "SELECT * FROM wrp WHERE emp_id = ? AND week_start = ?",
            (emp_id, week_start),
        ).fetchone()
        return _row_to_wrp(row) if row else None

    def create(self, wrp: WRP) -> WRP:
        """Create a new WRP record. Auto-generates wrp_code and week_end if not set."""
        if not wrp.wrp_code:
            wrp.wrp_code = WRP.generate_wrp_code(wrp.emp_id, wrp.week_start)
        if not wrp.week_end:
            wrp.week_end = WRP.compute_week_end(wrp.week_start)
        db = get_db()
        db.execute(_INS, _wrp_to_params(wrp))
        db.commit()
        return wrp

    def update(self, wrp: WRP) -> WRP:
        """Update an existing WRP record."""
        db = get_db()
        params = _wrp_to_params(wrp)
        db.execute("""
            UPDATE wrp SET
                wrp_code = :wrp_code,
                week_end = :week_end,
                section_a_data = :section_a_data,
                section_b_data = :section_b_data,
                section_c_data = :section_c_data,
                section_d_data = :section_d_data,
                section_e_data = :section_e_data,
                status = :status,
                submitted_at = :submitted_at,
                reviewed_by = :reviewed_by,
                reviewed_at = :reviewed_at,
                notes = :notes,
                updated_at = :updated_at
            WHERE wrp_id = :wrp_id
        """, params)
        db.commit()
        return wrp

    def delete(self, wrp_id: str) -> bool:
        """Delete a WRP record."""
        db = get_db()
        cursor = db.execute("DELETE FROM wrp WHERE wrp_id = ?", (wrp_id,))
        db.commit()
        return cursor.rowcount > 0

    def clear(self):
        """Clear all WRP records (for testing)."""
        db = get_db()
        db.execute("DELETE FROM wrp")
        db.commit()


wrp_repository = WRPRepository()

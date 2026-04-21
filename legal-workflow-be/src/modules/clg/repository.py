"""CLG repository — SQLite data access layer."""

from typing import Optional
from datetime import datetime
from src.modules.clg.model import CLG
from src.config.database import get_db


def _row_to_clg(row) -> CLG:
    return CLG(
        clg_id=row["clg_id"],
        complexity_code=row["complexity_code"],
        complexity_name=row["complexity_name"],
        description=row["description"],
        sort_order=row["sort_order"],
        is_active=bool(row["is_active"]),
        created_at=datetime.fromisoformat(row["created_at"]),
        updated_at=datetime.fromisoformat(row["updated_at"]),
    )


def _clg_to_params(clg: CLG) -> dict:
    return {
        "clg_id": clg.clg_id,
        "complexity_code": clg.complexity_code,
        "complexity_name": clg.complexity_name,
        "description": clg.description,
        "sort_order": clg.sort_order,
        "is_active": int(clg.is_active),
        "created_at": clg.created_at.isoformat(),
        "updated_at": clg.updated_at.isoformat(),
    }


class CLGRepository:
    """SQLite CLG repository."""

    def get_all(self) -> list[CLG]:
        return [_row_to_clg(r) for r in get_db().execute(
            "SELECT * FROM clg WHERE is_active=1 ORDER BY sort_order ASC"
        ).fetchall()]

    def get_by_id(self, clg_id: str) -> Optional[CLG]:
        row = get_db().execute("SELECT * FROM clg WHERE clg_id=? AND is_active=1", (clg_id,)).fetchone()
        return _row_to_clg(row) if row else None

    def get_by_code(self, complexity_code: str) -> Optional[CLG]:
        row = get_db().execute(
            "SELECT * FROM clg WHERE complexity_code=? AND is_active=1", (complexity_code,)
        ).fetchone()
        return _row_to_clg(row) if row else None

    def create(self, clg: CLG) -> CLG:
        db = get_db()
        p = _clg_to_params(clg)
        db.execute("""INSERT OR IGNORE INTO clg
            (clg_id, complexity_code, complexity_name, description, sort_order, is_active, created_at, updated_at)
            VALUES (:clg_id, :complexity_code, :complexity_name, :description, :sort_order, :is_active, :created_at, :updated_at)""", p)
        db.commit()
        return clg

    def update(self, clg_id: str, updates: dict) -> Optional[CLG]:
        db = get_db()
        row = db.execute("SELECT * FROM clg WHERE clg_id=?", (clg_id,)).fetchone()
        if not row:
            return None
        data = _row_to_clg(row).model_dump()
        data.update(updates)
        data["updated_at"] = datetime.utcnow()
        updated = CLG(**data)
        p = _clg_to_params(updated)
        db.execute("""UPDATE clg SET complexity_code=:complexity_code, complexity_name=:complexity_name,
            description=:description, sort_order=:sort_order, is_active=:is_active, updated_at=:updated_at
            WHERE clg_id=:clg_id""", p)
        db.commit()
        return updated

    def delete(self, clg_id: str) -> bool:
        row = get_db().execute("SELECT 1 FROM clg WHERE clg_id=?", (clg_id,)).fetchone()
        if not row:
            return False
        self.update(clg_id, {"is_active": False})
        return True

    def clear(self):
        db = get_db()
        db.execute("DELETE FROM clg")
        db.commit()

    def seed(self, clg_list: list[CLG]):
        """Seed CLG data."""
        self.clear()
        for clg in clg_list:
            self.create(clg)


clg_repository = CLGRepository()

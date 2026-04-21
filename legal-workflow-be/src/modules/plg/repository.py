"""PLG repository — SQLite data access layer."""

from typing import Optional
from datetime import datetime
from src.modules.plg.model import PLG
from src.config.database import get_db


def _row_to_plg(row) -> PLG:
    return PLG(
        plg_id=row["plg_id"],
        urgency_code=row["urgency_code"],
        urgency_name=row["urgency_name"],
        color=row["color"],
        review_frequency=row["review_frequency"],
        description=row["description"],
        sort_order=row["sort_order"],
        is_active=bool(row["is_active"]),
        created_at=datetime.fromisoformat(row["created_at"]),
        updated_at=datetime.fromisoformat(row["updated_at"]),
    )


def _plg_to_params(plg: PLG) -> dict:
    return {
        "plg_id": plg.plg_id,
        "urgency_code": plg.urgency_code,
        "urgency_name": plg.urgency_name,
        "color": plg.color,
        "review_frequency": plg.review_frequency,
        "description": plg.description,
        "sort_order": plg.sort_order,
        "is_active": int(plg.is_active),
        "created_at": plg.created_at.isoformat(),
        "updated_at": plg.updated_at.isoformat(),
    }


class PLGRepository:
    """SQLite PLG repository."""

    def get_all(self) -> list[PLG]:
        return [_row_to_plg(r) for r in get_db().execute(
            "SELECT * FROM plg WHERE is_active=1 ORDER BY sort_order ASC"
        ).fetchall()]

    def get_by_id(self, plg_id: str) -> Optional[PLG]:
        row = get_db().execute("SELECT * FROM plg WHERE plg_id=? AND is_active=1", (plg_id,)).fetchone()
        return _row_to_plg(row) if row else None

    def get_by_code(self, urgency_code: str) -> Optional[PLG]:
        row = get_db().execute(
            "SELECT * FROM plg WHERE urgency_code=? AND is_active=1", (urgency_code,)
        ).fetchone()
        return _row_to_plg(row) if row else None

    def create(self, plg: PLG) -> PLG:
        db = get_db()
        p = _plg_to_params(plg)
        db.execute("""INSERT OR IGNORE INTO plg
            (plg_id, urgency_code, urgency_name, color, review_frequency, description, sort_order, is_active, created_at, updated_at)
            VALUES (:plg_id, :urgency_code, :urgency_name, :color, :review_frequency, :description, :sort_order, :is_active, :created_at, :updated_at)""", p)
        db.commit()
        return plg

    def update(self, plg_id: str, updates: dict) -> Optional[PLG]:
        db = get_db()
        row = db.execute("SELECT * FROM plg WHERE plg_id=?", (plg_id,)).fetchone()
        if not row:
            return None
        data = _row_to_plg(row).model_dump()
        data.update(updates)
        data["updated_at"] = datetime.utcnow()
        updated = PLG(**data)
        p = _plg_to_params(updated)
        db.execute("""UPDATE plg SET urgency_code=:urgency_code, urgency_name=:urgency_name,
            color=:color, review_frequency=:review_frequency, description=:description,
            sort_order=:sort_order, is_active=:is_active, updated_at=:updated_at
            WHERE plg_id=:plg_id""", p)
        db.commit()
        return updated

    def delete(self, plg_id: str) -> bool:
        row = get_db().execute("SELECT 1 FROM plg WHERE plg_id=?", (plg_id,)).fetchone()
        if not row:
            return False
        self.update(plg_id, {"is_active": False})
        return True

    def clear(self):
        db = get_db()
        db.execute("DELETE FROM plg")
        db.commit()

    def seed(self, plg_list: list[PLG]):
        """Seed PLG data."""
        self.clear()
        for plg in plg_list:
            self.create(plg)


plg_repository = PLGRepository()

"""ARL repository — SQLite data access layer — AP §1.4.1."""

from typing import Optional
from datetime import datetime
from src.modules.arl.model import ARL
from src.config.database import get_db


def _row_to_arl(row) -> ARL:
    return ARL(
        arl_id=row["arl_id"],
        arl_code=row["arl_code"],
        arl_group=row["arl_group"],
        arl_name=row["arl_name"],
        priority_order=row["priority_order"],
        country_scope=row["country_scope"],
        keyword_match=row["keyword_match"],
        legal_type_match=row["legal_type_match"],
        tst_id_match=row["tst_id_match"],
        complexity_scope=row["complexity_scope"],
        default_pic_id=row["default_pic_id"],
        default_backup_id=row["default_backup_id"],
        sla_hours=row["sla_hours"],
        sla_days_suffix=row["sla_days_suffix"],
        description=row["description"],
        example_tasks=row["example_tasks"],
        is_active=bool(row["is_active"]),
        created_at=datetime.fromisoformat(row["created_at"]),
        updated_at=datetime.fromisoformat(row["updated_at"]),
    )


def _arl_to_params(arl: ARL) -> dict:
    return {
        "arl_id": arl.arl_id,
        "arl_code": arl.arl_code,
        "arl_group": arl.arl_group,
        "arl_name": arl.arl_name,
        "priority_order": arl.priority_order,
        "country_scope": arl.country_scope,
        "keyword_match": arl.keyword_match,
        "legal_type_match": arl.legal_type_match,
        "tst_id_match": arl.tst_id_match,
        "complexity_scope": arl.complexity_scope,
        "default_pic_id": arl.default_pic_id,
        "default_backup_id": arl.default_backup_id,
        "sla_hours": arl.sla_hours,
        "sla_days_suffix": arl.sla_days_suffix,
        "description": arl.description,
        "example_tasks": arl.example_tasks,
        "is_active": int(arl.is_active),
        "created_at": arl.created_at.isoformat(),
        "updated_at": arl.updated_at.isoformat(),
    }


_COLS = """arl_id, arl_code, arl_group, arl_name, priority_order, country_scope, keyword_match,
    legal_type_match, tst_id_match, complexity_scope, default_pic_id, default_backup_id,
    sla_hours, sla_days_suffix, description, example_tasks, is_active, created_at, updated_at"""

_VALS = """:arl_id, :arl_code, :arl_group, :arl_name, :priority_order, :country_scope, :keyword_match,
    :legal_type_match, :tst_id_match, :complexity_scope, :default_pic_id, :default_backup_id,
    :sla_hours, :sla_days_suffix, :description, :example_tasks, :is_active, :created_at, :updated_at"""


class ARLRepository:
    """SQLite ARL repository."""

    def get_all(self) -> list[ARL]:
        """Get all active ARL rules."""
        return [_row_to_arl(r) for r in get_db().execute(
            "SELECT * FROM arl WHERE is_active=1 ORDER BY priority_order ASC"
        ).fetchall()]

    def get_by_id(self, arl_id: str) -> Optional[ARL]:
        """Get ARL by ID."""
        row = get_db().execute("SELECT * FROM arl WHERE arl_id=? AND is_active=1", (arl_id,)).fetchone()
        return _row_to_arl(row) if row else None

    def get_by_code(self, arl_code: str) -> Optional[ARL]:
        """Get ARL by code."""
        row = get_db().execute("SELECT * FROM arl WHERE arl_code=? AND is_active=1", (arl_code,)).fetchone()
        return _row_to_arl(row) if row else None

    def get_by_group(self, arl_group: str) -> list[ARL]:
        """Get all active rules for a group, sorted by priority_order ASC."""
        return [_row_to_arl(r) for r in get_db().execute(
            "SELECT * FROM arl WHERE arl_group=? AND is_active=1 ORDER BY priority_order ASC",
            (arl_group,)
        ).fetchall()]

    def get_overrides(self) -> list[ARL]:
        """Get all OVERRIDE rules, sorted by priority_order ASC."""
        return self.get_by_group("OVERRIDE")

    def count_r03_fallbacks(self, since_date: str) -> dict:
        """Count R03 fallback matches vs total tasks since a date.

        Returns:
            dict with 'r03_count', 'total_count', 'ratio'
        """
        db = get_db()
        total_row = db.execute(
            "SELECT COUNT(*) as cnt FROM tsev WHERE event_type='AUTO_ASSIGNED' AND created_at >= ?",
            (since_date,)
        ).fetchone()
        total = total_row["cnt"] if total_row else 0

        r03_row = db.execute(
            "SELECT COUNT(*) as cnt FROM tsev WHERE event_type='AUTO_ASSIGNED' AND created_at >= ? AND event_data LIKE '%R03%'",
            (since_date,)
        ).fetchone()
        r03 = r03_row["cnt"] if r03_row else 0

        ratio = (r03 / total * 100) if total > 0 else 0
        return {"r03_count": r03, "total_count": total, "ratio": ratio}

    def create(self, arl: ARL) -> ARL:
        """Create a new ARL rule."""
        db = get_db()
        p = _arl_to_params(arl)
        db.execute(f"INSERT OR IGNORE INTO arl ({_COLS}) VALUES ({_VALS})", p)
        db.commit()
        return arl

    def update(self, arl_id: str, updates: dict) -> Optional[ARL]:
        """Update an ARL rule."""
        db = get_db()
        row = db.execute("SELECT * FROM arl WHERE arl_id=?", (arl_id,)).fetchone()
        if not row:
            return None
        data = _row_to_arl(row).model_dump()
        data.update(updates)
        data["updated_at"] = datetime.utcnow()
        updated = ARL(**data)
        p = _arl_to_params(updated)
        db.execute("""UPDATE arl SET arl_code=:arl_code, arl_group=:arl_group, arl_name=:arl_name,
            priority_order=:priority_order, country_scope=:country_scope, keyword_match=:keyword_match,
            legal_type_match=:legal_type_match, tst_id_match=:tst_id_match, complexity_scope=:complexity_scope,
            default_pic_id=:default_pic_id, default_backup_id=:default_backup_id,
            sla_hours=:sla_hours, sla_days_suffix=:sla_days_suffix,
            description=:description, example_tasks=:example_tasks,
            is_active=:is_active, updated_at=:updated_at
            WHERE arl_id=:arl_id""", p)
        db.commit()
        return updated

    def delete(self, arl_id: str) -> bool:
        """Soft delete an ARL rule."""
        row = get_db().execute("SELECT 1 FROM arl WHERE arl_id=?", (arl_id,)).fetchone()
        if not row:
            return False
        self.update(arl_id, {"is_active": False})
        return True

    def clear(self):
        """Clear all ARL rules."""
        db = get_db()
        db.execute("DELETE FROM arl")
        db.commit()

    def seed(self, rules: list[ARL]):
        """Seed ARL rules in batch."""
        self.clear()
        for rule in rules:
            self.create(rule)


arl_repository = ARLRepository()

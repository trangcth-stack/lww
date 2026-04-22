"""Seed lww_system_config for VGT enhancements.

Seeds three KV entries:
- default_delegate_emp_id: TiepTA (EMP-001) — OQ-1 resolved, Legal Manager as backup
- vacation_mode_until: NULL (not active)
- last_inactivity_alert_ts: NULL (never alerted)
"""

from datetime import datetime


def seed_all():
    from src.config.database import get_db

    db = get_db()
    now = datetime.utcnow().isoformat()

    entries = [
        ("default_delegate_emp_id", "EMP-001", now),
        ("vacation_mode_until", None, now),
        ("last_inactivity_alert_ts", None, now),
    ]

    for key, value, updated_at in entries:
        db.execute(
            """INSERT OR IGNORE INTO lww_system_config (key, value, updated_at)
               VALUES (?, ?, ?)""",
            [key, value, updated_at],
        )

    db.commit()

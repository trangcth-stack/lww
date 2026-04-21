"""Seed manager_context on TST entries for VGT-01 COO triage cards.

manager_context is a JSON string with:
- title: display title for COO queue card
- urgency_note: why this task type is time-sensitive
- stakes_template: Discord/card body template with allowed placeholders
  ({days_remaining}, {country}, {task_code}, {deadline}, {pic_name})
"""

import json

# manager_context per TST L1 code
MANAGER_CONTEXT_MAP = {
    "LF1xx": {
        "title": "IP / Trademark Filing",
        "urgency_note": "USPTO/IP office deadlines are hard — missing them forfeits rights.",
        "stakes_template": "[{task_code}] Filing due {deadline} ({days_remaining} days). PIC: {pic_name}. Country: {country}.",
    },
    "LF2xx": {
        "title": "Contract Review",
        "urgency_note": "Contract execution delay blocks business deals.",
        "stakes_template": "[{task_code}] Contract review due {deadline} ({days_remaining} days). PIC: {pic_name}.",
    },
    "LF3xx": {
        "title": "Labor / Entity Compliance",
        "urgency_note": "Compliance deadlines carry regulatory penalties.",
        "stakes_template": "[{task_code}] Compliance task due {deadline} ({days_remaining} days). PIC: {pic_name}.",
    },
    "LF4xx": {
        "title": "Task Management / Internal",
        "urgency_note": "Internal process task requiring COO decision.",
        "stakes_template": "[{task_code}] Internal task due {deadline} ({days_remaining} days). PIC: {pic_name}.",
    },
}


def seed_all():
    from src.config.database import get_db

    db = get_db()

    rows = db.execute("SELECT tst_id, tst_code FROM tst WHERE tst_level = 1").fetchall()

    for row in rows:
        tst_id = row[0] if isinstance(row, (list, tuple)) else row["tst_id"]
        tst_code = row[1] if isinstance(row, (list, tuple)) else row["tst_code"]

        ctx = None
        for prefix, data in MANAGER_CONTEXT_MAP.items():
            if tst_code.startswith(prefix[:-2]):  # e.g. "LF1" matches "LF1xx"
                ctx = data
                break
        if ctx is None:
            ctx = MANAGER_CONTEXT_MAP["LF4xx"]

        db.execute(
            "UPDATE tst SET manager_context = ? WHERE tst_id = ?",
            [json.dumps(ctx), tst_id],
        )

    db.commit()

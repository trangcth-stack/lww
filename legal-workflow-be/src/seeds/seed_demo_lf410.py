"""Seed demo LF410 tasks — 6 realistic tasks for PO testing.

Mỗi task đại diện 1 scenario khác nhau:
- Task A001: UT1 + L2, A_ASSET, VN — Copyright, assigned EMP-002
- Task A002: UT2 + L3, A_ASSET, US — Trademark, assigned EMP-002
- Task E001: UT1 + L1, E_ENTITY, VN — Thành lập công ty con, assigned EMP-001
- Task L001: UT2 + L4, L_LABOR, VN — HĐLĐ nhân viên mới, assigned EMP-003
- Task A003: UT3 + L3, A_ASSET, SG — Domain dispute, NOT_START (chưa assign)
- Task L002: UT1 + L2, L_LABOR, VN — Tranh chấp lao động, COMPLETED
"""

import json
from uuid import uuid4
from datetime import datetime, timedelta

from src.modules.tsi.model import TSI, TSIStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository
from src.config.database import get_db


def _next_counter():
    """Get and increment the tsi_counter."""
    db = get_db()
    cursor = db.cursor()
    cursor.execute("SELECT seq FROM sqlite_sequence WHERE name='tsi_counter'")
    row = cursor.fetchone()
    if row:
        current = row[0]
    else:
        current = 0
    new_val = current + 1
    cursor.execute("INSERT OR REPLACE INTO tsi_counter (id) VALUES (NULL)")
    db.commit()
    return new_val


DEMO_TASKS = [
    # --- Task A001: Copyright VN — UT1, L2, IN_PROGRESS, assigned ---
    {
        "tsi_id": "TSI-demo-0001",
        "tsi_code": "TSI-20260416-001",
        "tst_id": "TST-100",
        "title": "Đăng ký bản quyền app Apero Music VN",
        "description": "Nộp hồ sơ đăng ký bản quyền phần mềm Apero Music tại Cục Bản quyền tác giả VN. Deadline: 30/04/2026.",
        "status": TSIStatus.IN_PROGRESS,
        "urgency_level": UrgencyLevel.UT1,
        "complexity_level": ComplexityLevel.L2,
        "legal_type": LegalType.A_ASSET,
        "request_channel": RequestChannel.EMAIL,
        "requested_by": "EMP-004",  # MinhPT (Product)
        "assigned_to": "EMP-002",   # TrungNV
        "due_date": "2026-04-30",
        "task_code_display": "[A001]",
        "country": "VN",
        "drive_link": "https://drive.google.com/drive/folders/demo-copyright-vn",
        "events": [
            (TSEVEventType.REQUEST_RECEIVED, "EMP-004", {"channel": "EMAIL"}),
            (TSEVEventType.TASK_INGESTED, "SYSTEM", {"legal_type": "A_ASSET", "urgency": "UT1", "complexity": "L2"}),
            (TSEVEventType.AUTO_ASSIGNED, "SYSTEM", {"pic_id": "EMP-002", "rule": "R02", "sla_hours": 24}),
            (TSEVEventType.STATUS_UPDATE, "EMP-002", {"text": "Đã nộp hồ sơ tại Cục SHTT, chờ phản hồi. Số tiếp nhận: BQ-2026-04-1234."}),
        ],
    },
    # --- Task A002: Trademark US — UT2, L3, IN_PROGRESS, assigned ---
    {
        "tsi_id": "TSI-demo-0002",
        "tsi_code": "TSI-20260416-002",
        "tst_id": "TST-100",
        "title": "Trademark registration Apero brand in US",
        "description": "File trademark application with USPTO for 'Apero' brand in Class 9 (software).",
        "status": TSIStatus.IN_PROGRESS,
        "urgency_level": UrgencyLevel.UT2,
        "complexity_level": ComplexityLevel.L3,
        "legal_type": LegalType.A_ASSET,
        "request_channel": RequestChannel.DISCORD,
        "requested_by": "EMP-001",  # TiepTA
        "assigned_to": "EMP-002",   # TrungNV
        "due_date": "2026-05-15",
        "task_code_display": "[A002]",
        "country": "US",
        "events": [
            (TSEVEventType.REQUEST_RECEIVED, "EMP-001", {"channel": "DISCORD"}),
            (TSEVEventType.TASK_INGESTED, "SYSTEM", {"legal_type": "A_ASSET", "urgency": "UT2", "complexity": "L3"}),
            (TSEVEventType.AUTO_ASSIGNED, "SYSTEM", {"pic_id": "EMP-002", "rule": "R05", "sla_hours": 48}),
        ],
    },
    # --- Task E001: Entity — UT1, L1, IN_PROGRESS, escalated ---
    {
        "tsi_id": "TSI-demo-0003",
        "tsi_code": "TSI-20260416-003",
        "tst_id": "TST-100",
        "title": "Thành lập công ty con tại Singapore",
        "description": "Setup subsidiary company in Singapore for APAC expansion. Cần phối hợp với luật sư Singapore và Finance team.",
        "status": TSIStatus.IN_PROGRESS,
        "urgency_level": UrgencyLevel.UT1,
        "complexity_level": ComplexityLevel.L1,
        "legal_type": LegalType.E_ENTITY,
        "request_channel": RequestChannel.MEETING,
        "requested_by": "EMP-001",  # TiepTA
        "assigned_to": "EMP-001",   # TiepTA (manager handles L1)
        "due_date": "2026-05-31",
        "task_code_display": "[E001]",
        "country": "SG",
        "drive_link": "https://drive.google.com/drive/folders/demo-sg-entity",
        "events": [
            (TSEVEventType.REQUEST_RECEIVED, "EMP-001", {"channel": "MEETING"}),
            (TSEVEventType.TASK_INGESTED, "SYSTEM", {"legal_type": "E_ENTITY", "urgency": "UT1", "complexity": "L1"}),
            (TSEVEventType.AUTO_ASSIGNED, "SYSTEM", {"pic_id": "EMP-001", "rule": "R00", "sla_hours": 4}),
            (TSEVEventType.STATUS_UPDATE, "EMP-001", {"text": "Đã liên hệ luật sư Singapore (Baker McKenzie), đang chờ quote và timeline."}),
            (TSEVEventType.BLOCKER_REPORTED, "EMP-001", {"description": "Chờ BOD phê duyệt ngân sách setup entity SG (~$15k USD)", "blocker_type": "EXTERNAL"}),
            (TSEVEventType.ESCALATION_BOD, "EMP-001", {"description": "Cần BOD approve budget $15k cho SG entity", "escalate_to": "EMP-001"}),
        ],
    },
    # --- Task L001: Labor — UT2, L4, IN_PROGRESS, assigned to intern ---
    {
        "tsi_id": "TSI-demo-0004",
        "tsi_code": "TSI-20260416-004",
        "tst_id": "TST-100",
        "title": "HĐLĐ nhân viên mới — Product Designer",
        "description": "Soạn và ký hợp đồng lao động cho vị trí Product Designer mới. Ngày bắt đầu dự kiến: 01/05/2026.",
        "status": TSIStatus.IN_PROGRESS,
        "urgency_level": UrgencyLevel.UT2,
        "complexity_level": ComplexityLevel.L4,
        "legal_type": LegalType.L_LABOR,
        "request_channel": RequestChannel.ZALO,
        "requested_by": "EMP-004",  # MinhPT (Product)
        "assigned_to": "EMP-003",   # HuongLT (Intern)
        "main_supporter_id": "EMP-002",  # TrungNV supports
        "due_date": "2026-04-25",
        "task_code_display": "[L001]",
        "country": "VN",
        "events": [
            (TSEVEventType.REQUEST_RECEIVED, "EMP-004", {"channel": "ZALO"}),
            (TSEVEventType.TASK_INGESTED, "SYSTEM", {"legal_type": "L_LABOR", "urgency": "UT2", "complexity": "L4"}),
            (TSEVEventType.AUTO_ASSIGNED, "SYSTEM", {"pic_id": "EMP-003", "rule": "R22", "sla_hours": 24}),
            (TSEVEventType.ASSIGNMENT_SET, "EMP-001", {"pic_id": "EMP-003", "sla_hours": 72, "note": "Hương handle, Trung support"}),
            (TSEVEventType.STATUS_UPDATE, "EMP-003", {"text": "Đã soạn xong draft HĐLĐ dựa trên template chuẩn. Đang chờ HR confirm mức lương."}),
        ],
    },
    # --- Task A003: Domain SG — UT3, L3, NOT_START (chưa assign) ---
    {
        "tsi_id": "TSI-demo-0005",
        "tsi_code": "TSI-20260416-005",
        "tst_id": "TST-100",
        "title": "Domain dispute — apero.sg bị squatter",
        "description": "Tên miền apero.sg bị đăng ký bởi bên thứ 3. Cần xem xét khả năng khiếu nại UDRP hoặc mua lại.",
        "status": TSIStatus.NOT_START,
        "urgency_level": UrgencyLevel.UT3,
        "complexity_level": ComplexityLevel.L3,
        "legal_type": LegalType.A_ASSET,
        "request_channel": RequestChannel.DISCORD,
        "requested_by": "EMP-005",  # LanNTH (ASO)
        "assigned_to": None,        # Chưa assign
        "due_date": "2026-06-30",
        "task_code_display": "[A003]",
        "country": "SG",
        "events": [
            (TSEVEventType.REQUEST_RECEIVED, "EMP-005", {"channel": "DISCORD"}),
            (TSEVEventType.TASK_INGESTED, "SYSTEM", {"legal_type": "A_ASSET", "urgency": "UT3", "complexity": "L3"}),
        ],
    },
    # --- Task L002: Labor dispute — UT1, L2, COMPLETED ---
    {
        "tsi_id": "TSI-demo-0006",
        "tsi_code": "TSI-20260410-001",
        "tst_id": "TST-100",
        "title": "Xử lý khiếu nại lao động — NV Marketing",
        "description": "Nhân viên marketing khiếu nại về thời gian làm thêm giờ. Đã giải quyết bằng thỏa thuận bổ sung.",
        "status": TSIStatus.COMPLETED,
        "urgency_level": UrgencyLevel.UT1,
        "complexity_level": ComplexityLevel.L2,
        "legal_type": LegalType.L_LABOR,
        "request_channel": RequestChannel.IN_PERSON,
        "requested_by": "EMP-001",  # TiepTA
        "assigned_to": "EMP-002",   # TrungNV
        "due_date": "2026-04-15",
        "actual_completion_date": "2026-04-14",
        "task_code_display": "[L002]",
        "country": "VN",
        "events": [
            (TSEVEventType.REQUEST_RECEIVED, "EMP-001", {"channel": "IN_PERSON"}),
            (TSEVEventType.TASK_INGESTED, "SYSTEM", {"legal_type": "L_LABOR", "urgency": "UT1", "complexity": "L2"}),
            (TSEVEventType.AUTO_ASSIGNED, "SYSTEM", {"pic_id": "EMP-002", "rule": "R20", "sla_hours": 24}),
            (TSEVEventType.STATUS_UPDATE, "EMP-002", {"text": "Đã họp với NV và HR. Hai bên đồng ý ký phụ lục thanh toán OT theo đúng luật LĐ."}),
            (TSEVEventType.DONE_CHECKLIST_PASS, "EMP-002", {"completion_notes": "Phụ lục HĐLĐ đã ký, scan lưu Drive.", "completed_at": "2026-04-14T16:30:00"}),
        ],
    },
]


def seed_all():
    """Insert demo LF410 tasks and their events."""
    db = get_db()
    cursor = db.cursor()

    for task_data in DEMO_TASKS:
        # Check if already exists
        cursor.execute("SELECT 1 FROM tsi WHERE tsi_id = ?", (task_data["tsi_id"],))
        if cursor.fetchone():
            continue

        # Prepare metadata with country
        metadata = {}
        if task_data.get("country"):
            metadata["country"] = task_data["country"]
        metadata_str = json.dumps(metadata) if metadata else None

        now = datetime.utcnow()

        # Insert TSI
        tsi = TSI(
            tsi_id=task_data["tsi_id"],
            tsi_code=task_data["tsi_code"],
            tst_id=task_data["tst_id"],
            title=task_data["title"],
            description=task_data.get("description"),
            status=task_data["status"],
            urgency_level=task_data.get("urgency_level"),
            complexity_level=task_data.get("complexity_level"),
            legal_type=task_data.get("legal_type"),
            request_channel=task_data.get("request_channel"),
            requested_by=task_data.get("requested_by"),
            assigned_to=task_data.get("assigned_to"),
            main_supporter_id=task_data.get("main_supporter_id"),
            due_date=task_data.get("due_date"),
            actual_completion_date=task_data.get("actual_completion_date"),
            task_code_display=task_data.get("task_code_display"),
            drive_link=task_data.get("drive_link"),
            metadata=metadata_str,
        )
        tsi_repository.create(tsi)

        # Insert events
        for i, (event_type, emp_id, event_data) in enumerate(task_data.get("events", [])):
            # Stagger event timestamps by 1 hour each
            event_time = now - timedelta(hours=len(task_data["events"]) - i)
            tsev = TSEV(
                tsev_id=f"TSEV-demo-{task_data['tsi_id'][-4:]}-{i:02d}",
                tsi_id=task_data["tsi_id"],
                event_type=event_type,
                emp_id=emp_id,
                event_data=json.dumps(event_data),
            )
            tsev_repository.create(tsev)

    # Update tsi_counter to reflect demo data (single-row counter table)
    cursor.execute("UPDATE tsi_counter SET counter = ? WHERE id = 1", (len(DEMO_TASKS),))
    db.commit()

    print(f"[SEED] Demo LF410: {len(DEMO_TASKS)} tasks + events inserted")

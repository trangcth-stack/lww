"""Seed LF410 Work Management TST hierarchy + TNT transitions + TRT roles.

LF410 = TaskManagement (Level 1)
LF411–LF418 = Sub-processes (Level 2)
"""

from src.modules.tst.model import TST
from src.modules.tst.repository import tst_repository
from src.modules.tnt.model import TNT
from src.modules.tnt.repository import tnt_repository
from src.modules.trt.model import TRT
from src.modules.trt.repository import trt_repository, tst_trt_repository

# --- TST: LF410 hierarchy ---

LF410_TST_SEED = [
    # Level 1: Root
    TST(tst_id="TST-100", tst_code="LF410", tst_name="TaskManagement",
        tst_level=1, sla_days=None,
        description="Work Management — quản lý đầu việc pháp chế"),

    # Level 2: Sub-processes
    TST(tst_id="TST-101", tst_code="LF411", tst_name="Tiếp nhận yêu cầu",
        tst_level=2, my_parent_task="TST-100", sla_days=1,
        description="Nhận task từ Discord/Zalo/Email/Meeting"),
    TST(tst_id="TST-102", tst_code="LF412", tst_name="Phân loại & Phân công",
        tst_level=2, my_parent_task="TST-100", sla_days=1,
        description="Manager review, auto-assign via ARL, set urgency/complexity"),
    TST(tst_id="TST-103", tst_code="LF413", tst_name="Thực hiện công việc",
        tst_level=2, my_parent_task="TST-100", sla_days=None,
        description="PIC xử lý task, cập nhật Hiện trạng"),
    TST(tst_id="TST-104", tst_code="LF414", tst_name="Cập nhật tiến độ",
        tst_level=2, my_parent_task="TST-100", sla_days=None,
        description="PIC cập nhật status, blocker, todo-list"),
    TST(tst_id="TST-105", tst_code="LF415", tst_name="Review hàng ngày",
        tst_level=2, my_parent_task="TST-100", sla_days=1,
        description="Manager daily review: UT1 + deadline + workload"),
    TST(tst_id="TST-106", tst_code="LF416", tst_name="Báo cáo tuần",
        tst_level=2, my_parent_task="TST-100", sla_days=7,
        description="Weekly Report 5 sections A-E, deadline 17h Thứ 3"),
    TST(tst_id="TST-107", tst_code="LF417", tst_name="Hoàn thành & Đóng task",
        tst_level=2, my_parent_task="TST-100", sla_days=1,
        description="Done checklist, close task, archive"),
    TST(tst_id="TST-108", tst_code="LF418", tst_name="Review tháng & quý",
        tst_level=2, my_parent_task="TST-100", sla_days=30,
        description="Monthly KPI + Quarterly alignment với Voi Tổng"),
]


# --- TNT: LF410 transitions ---

LF410_TNT_SEED = [
    # LF411 → LF412 (tiếp nhận → phân loại)
    TNT(tnt_id="TNT-100", from_tst_id="TST-101", to_tst_id="TST-102",
        priority=1, condition_description="Task đã nhập xong → chuyển phân loại"),
    # LF412 → LF413 (phân loại → thực hiện)
    TNT(tnt_id="TNT-101", from_tst_id="TST-102", to_tst_id="TST-103",
        priority=1, condition_description="Đã assign PIC → bắt đầu thực hiện"),
    # LF413 → LF414 (thực hiện → cập nhật tiến độ)
    TNT(tnt_id="TNT-102", from_tst_id="TST-103", to_tst_id="TST-104",
        priority=1, condition_description="Cần cập nhật hiện trạng"),
    # LF414 → LF413 (cập nhật → tiếp tục thực hiện)
    TNT(tnt_id="TNT-103", from_tst_id="TST-104", to_tst_id="TST-103",
        priority=1, condition_description="Tiếp tục thực hiện sau khi cập nhật"),
    # LF413 → LF417 (thực hiện → hoàn thành)
    TNT(tnt_id="TNT-104", from_tst_id="TST-103", to_tst_id="TST-107",
        priority=2, condition_expression="status == 'COMPLETED'",
        condition_description="Task hoàn thành → close"),
    # LF415: Daily review (triggered by cron, not by transition)
    # LF416: Weekly report (triggered by cron)
    # LF418: Monthly/quarterly review (triggered by cron)

    # LF414 → LF415 (escalation path)
    TNT(tnt_id="TNT-105", from_tst_id="TST-104", to_tst_id="TST-105",
        priority=2, condition_expression="blocker_days > 2",
        condition_description="Blocker > 2 ngày → escalate to daily review"),
    # LF416 → LF418 (weekly → monthly aggregation)
    TNT(tnt_id="TNT-106", from_tst_id="TST-106", to_tst_id="TST-108",
        priority=1, condition_expression="is_last_week_of_month",
        condition_description="Tuần cuối tháng → trigger monthly review"),
]


# --- TRT: New roles for LF410 ---

LF410_TRT_SEED = [
    TRT(trt_id="TRT-REQ", trt_code="REQUESTER", trt_name="Người yêu cầu",
        description="Người gửi yêu cầu pháp chế (internal hoặc external)"),
    TRT(trt_id="TRT-RCV", trt_code="RECEIVER", trt_name="Người tiếp nhận",
        description="Người tiếp nhận và nhập task vào hệ thống"),
    TRT(trt_id="TRT-SUP", trt_code="MAIN_SUPPORTER", trt_name="Người hỗ trợ chính",
        description="Hỗ trợ PIC xử lý task phức tạp"),
    TRT(trt_id="TRT-MGR", trt_code="LEGAL_MANAGER", trt_name="Legal Manager",
        description="Manager review, phân công, escalation"),
]


def seed_all():
    """Seed LF410 TST hierarchy, TNT transitions, and TRT roles."""
    # Seed TSTs
    for tst in LF410_TST_SEED:
        existing = tst_repository.get_by_id(tst.tst_id)
        if not existing:
            tst_repository.create(tst)

    # Seed TNTs
    for tnt in LF410_TNT_SEED:
        existing = tnt_repository.get_by_id(tnt.tnt_id)
        if not existing:
            tnt_repository.create(tnt)

    # Seed TRTs
    for trt in LF410_TRT_SEED:
        existing = trt_repository.get_by_id(trt.trt_id)
        if not existing:
            trt_repository.create(trt)

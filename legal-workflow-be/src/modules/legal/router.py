"""LF410 Legal Workflow Management router."""

import json
from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, Depends
from src.auth.dependencies import get_current_user, require_roles
from src.common.response import send_success, send_error
from src.modules.tsi.model import TSI, TSIStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository
from src.modules.legal.assignment_service import assignment_service
from src.modules.legal.status_update_service import status_update_service
from src.modules.legal.schemas import (
    IngestRequest,
    AssignOverrideRequest,
    StatusUpdateRequest,
    EscalateRequest,
    DoneRequest,
    CoordinateRequest,
    WeeklySubmitRequest,
)
from src.modules.legal.weekly_report_service import weekly_report_service
from src.modules.legal.daily_review_service import daily_review_service
from src.modules.legal.monthly_review_service import monthly_review_service
from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service
from src.modules.legal.notification_service import notification_service
from src.modules.emp.repository import emp_repository

router = APIRouter(prefix="/api/legal", tags=["LF410 Work Management"])


# --- Endpoint 0: GET /tsi/list — List LF410 tasks (Queue) ---
@router.get("/tsi/list")
async def list_lf410_tasks(
    status: str = None,
    urgency_level: str = None,
    legal_type: str = None,
    assigned_to: str = None,
    user: dict = Depends(get_current_user),
):
    """
    List all LF410 tasks with extended fields for NOWA200 Queue.

    Optional filters: status, urgency_level, legal_type, assigned_to.
    Returns TSI records with all LF410 fields (urgency, complexity, legal_type, etc.).
    """
    try:
        from src.config.database import get_db

        db = get_db()
        cursor = db.cursor()

        # Only show LF410 tasks (those with urgency_level set)
        query = """
            SELECT t.*, e.emp_name as pic_name
            FROM tsi t
            LEFT JOIN emp e ON t.assigned_to = e.emp_id OR t.assigned_to = e.emp_code
            WHERE t.urgency_level IS NOT NULL
        """
        params = []

        if status:
            query += " AND t.status = ?"
            params.append(status)
        if urgency_level:
            query += " AND t.urgency_level = ?"
            params.append(urgency_level)
        if legal_type:
            query += " AND t.legal_type = ?"
            params.append(legal_type)
        if assigned_to:
            query += " AND t.assigned_to = ?"
            params.append(assigned_to)

        query += " ORDER BY t.urgency_level ASC, t.due_date ASC NULLS LAST, t.created_at DESC"
        cursor.execute(query, params)
        rows = cursor.fetchall()

        tasks = []
        for row in rows:
            task = dict(row)
            tasks.append(task)

        return send_success(data=tasks, message=f"Found {len(tasks)} tasks")

    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Helper: Generate task code display (e.g., [A004]) ---
def _legal_type_to_prefix(legal_type: str) -> str:
    """Map legal_type to prefix for task_code_display."""
    mapping = {
        "A_ASSET": "A",
        "E_ENTITY": "E",
        "L_LABOR": "L",
    }
    return mapping.get(legal_type, "X")


def _generate_task_code_display(legal_type: str) -> str:
    """Generate task_code_display in format [A004]."""
    prefix = _legal_type_to_prefix(legal_type)
    counter = tsi_repository.next_counter()
    return f"[{prefix}{counter:03d}]"


# --- Endpoint 1: POST /tsi/ingest — Nhập task mới (LF411) ---
@router.post("/tsi/ingest")
async def ingest_task(req: IngestRequest, user: dict = Depends(get_current_user)):
    """
    Ingest a new task into the system.

    - Generates TSI with status=NOT_START
    - Generates task_code_display
    - Creates REQUEST_RECEIVED and TASK_INGESTED events
    - Does NOT auto-assign yet
    """
    try:
        # Validate enums
        try:
            UrgencyLevel(req.urgency_level)
            ComplexityLevel(req.complexity_level)
            LegalType(req.legal_type)
            RequestChannel(req.request_channel)
        except ValueError as e:
            return send_error(message=f"Invalid enum value: {str(e)}", status_code=400)

        # Generate TSI ID and code
        tsi_id = f"TSI-{uuid4().hex[:8]}"
        tsi_code = f"TSI-{datetime.utcnow().strftime('%Y%m%d')}-{tsi_repository.next_counter():03d}"
        task_code_display = _generate_task_code_display(req.legal_type)

        # Resolve requested_by to emp_id
        requested_by_id = user.get("emp_code", "SYSTEM")
        if req.requested_by:
            requested_by_id = req.requested_by

        # Prepare metadata with country for ARL matching
        metadata = {}
        if req.country:
            metadata["country"] = req.country
        metadata_str = json.dumps(metadata) if metadata else None

        # Create TSI with NOT_START status
        tsi = TSI(
            tsi_id=tsi_id,
            tsi_code=tsi_code,
            tst_id="TST-100",  # LF410 root task type
            title=req.title,
            description=req.description,
            status=TSIStatus.NOT_START,
            priority=None,
            requested_by=requested_by_id,
            urgency_level=UrgencyLevel(req.urgency_level),
            complexity_level=ComplexityLevel(req.complexity_level),
            legal_type=LegalType(req.legal_type),
            request_channel=RequestChannel(req.request_channel),
            requested_by_external=req.requested_by_external,
            due_date=req.due_date,
            drive_link=req.drive_link,
            task_code_display=task_code_display,
            metadata=metadata_str,
        )
        tsi_repository.create(tsi)

        # Create REQUEST_RECEIVED event
        tsev_request = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi_id,
            event_type=TSEVEventType.REQUEST_RECEIVED,
            emp_id=user.get("emp_code", "SYSTEM"),
            event_data=json.dumps({"channel": req.request_channel}),
        )
        tsev_repository.create(tsev_request)

        # Create TASK_INGESTED event
        tsev_ingest = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi_id,
            event_type=TSEVEventType.TASK_INGESTED,
            emp_id=user.get("emp_code", "SYSTEM"),
            event_data=json.dumps({
                "legal_type": req.legal_type,
                "urgency": req.urgency_level,
                "complexity": req.complexity_level,
            }),
        )
        tsev_repository.create(tsev_ingest)

        # Return created TSI
        created_tsi = tsi_repository.get_by_id(tsi_id)

        notification_service.notify_task_created(
            tsi_id=tsi_id,
            title=req.title,
            legal_type=req.legal_type,
            urgency=req.urgency_level,
            channel=req.request_channel,
        )

        return send_success(
            data=created_tsi.model_dump(mode="json"),
            message="Task ingested successfully",
            status_code=201,
        )

    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 2: POST /tsi/{tsi_id}/auto-assign — Run ARL matching (LF412) ---
@router.post("/tsi/{tsi_id}/auto-assign")
async def auto_assign_task(tsi_id: str, user: dict = Depends(get_current_user)):
    """
    Auto-assign a task using ARL (AssignmentRule) matching.

    - Runs ARL matching algorithm
    - Sets assigned_to and creates AUTO_ASSIGNED event
    - Returns suggestion + updated TSI
    """
    try:
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            return send_error(message=f"TSI {tsi_id} not found", status_code=404)

        # Extract country from TSI metadata
        country = None
        if tsi.metadata:
            try:
                meta = json.loads(tsi.metadata)
                country = meta.get("country")
            except json.JSONDecodeError:
                pass

        # Run auto-assign service
        updated_tsi = assignment_service.auto_assign(
            tsi_id=tsi_id,
            country=country,
            assigned_by=user.get("emp_code", "SYSTEM"),
        )

        pic_code = updated_tsi.assigned_to or "unassigned"
        pic_emp = emp_repository.get_by_code(pic_code) if updated_tsi.assigned_to else None
        notification_service.notify_assignment(
            tsi_id=tsi_id,
            title=updated_tsi.title or tsi_id,
            pic_id=pic_code,
            pic_name=pic_emp.emp_name if pic_emp else None,
        )

        return send_success(
            data=updated_tsi.model_dump(mode="json"),
            message="Task auto-assigned successfully",
            status_code=200,
        )

    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 3: PUT /tsi/{tsi_id}/assignment — Manual assign/override ---
@router.put("/tsi/{tsi_id}/assignment")
async def override_assignment(
    tsi_id: str,
    req: AssignOverrideRequest,
    user: dict = Depends(require_roles(["LEGAL_MANAGER", "ADMIN"])),
):
    """
    Manually assign a task to a specific person (override auto-assign).

    - Requires LEGAL_MANAGER or ADMIN role
    - Updates assigned_to and creates ASSIGNMENT_SET event
    """
    try:
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            return send_error(message=f"TSI {tsi_id} not found", status_code=404)

        # Build update dict from FE fields
        extra_updates = {}
        if req.urgency_level:
            extra_updates["urgency_level"] = req.urgency_level
        if req.complexity_level:
            extra_updates["complexity_level"] = req.complexity_level
        if req.due_date:
            extra_updates["due_date"] = req.due_date
        if req.main_supporter_id:
            extra_updates["main_supporter_id"] = req.main_supporter_id
        if req.todo_list is not None:
            extra_updates["metadata"] = json.dumps({"todo_list": req.todo_list})

        # Apply extra field updates first
        if extra_updates:
            tsi_repository.update(tsi_id, extra_updates)

        # Apply manual assignment
        updated_tsi = assignment_service.apply_assignment(
            tsi_id=tsi_id,
            pic_id=req.pic_id,
            sla_hours=req.sla_hours,
            assigned_by=user.get("emp_code", "SYSTEM"),
        )

        return send_success(
            data=updated_tsi.model_dump(mode="json"),
            message="Assignment overridden successfully",
            status_code=200,
        )

    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 4: POST /tsi/{tsi_id}/status-update — Cập nhật Hiện trạng (LF414) ---
@router.post("/tsi/{tsi_id}/status-update")
async def create_status_update(
    tsi_id: str,
    req: StatusUpdateRequest,
    user: dict = Depends(get_current_user),
):
    """
    Create a status update for a task.

    - Validates status text (min 10 chars, no lazy text)
    - If blocker provided, also creates BLOCKER_REPORTED event
    - Requires valid status text
    """
    try:
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            return send_error(message=f"TSI {tsi_id} not found", status_code=404)

        # Resolve text from FE fields (done_description + next_step) or legacy text
        resolved_text = req.resolved_text
        if not resolved_text or len(resolved_text) < 10:
            return send_error(message="Status text too short (min 10 chars)", status_code=400)

        # Create status update event
        tsev_status = status_update_service.create_status_update(
            tsi_id=tsi_id,
            text=resolved_text,
            emp_id=user.get("emp_code", "SYSTEM"),
            blocker=req.blocker,
        )

        # If blocker provided, also create BLOCKER_REPORTED event + notify
        if req.blocker:
            tsev_blocker = status_update_service.report_blocker(
                tsi_id=tsi_id,
                description=req.blocker,
                emp_id=user.get("emp_code", "SYSTEM"),
            )
            notification_service.notify_blocker(
                tsi_id=tsi_id,
                title=tsi.title or tsi_id,
                description=req.blocker,
                reported_by=user.get("emp_name", user.get("emp_code", "SYSTEM")),
            )

        return send_success(
            data={
                "tsev_id": tsev_status.tsev_id,
                "event_type": tsev_status.event_type.value,
                "text": req.text,
                "blocker": req.blocker,
            },
            message="Status update created successfully",
            status_code=201,
        )

    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 5: POST /tsi/{tsi_id}/escalate — Báo blocker ---
@router.post("/tsi/{tsi_id}/escalate")
async def escalate_task(
    tsi_id: str,
    req: EscalateRequest,
    user: dict = Depends(get_current_user),
):
    """
    Escalate a task by reporting a blocker to management.

    - Creates ESCALATION_BOD event
    - Escalate_to defaults to Legal Manager if not specified
    """
    try:
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            return send_error(message=f"TSI {tsi_id} not found", status_code=404)

        # Create escalation event — resolve FE field names
        resolved_desc = req.resolved_description
        if not resolved_desc:
            return send_error(message="Description is required", status_code=400)
        escalate_to = req.resolved_escalate_to or "EMP-001"  # Default to Legal Manager
        tsev_escalate = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi_id,
            event_type=TSEVEventType.ESCALATION_BOD,
            emp_id=user.get("emp_code", "SYSTEM"),
            event_data=json.dumps({
                "description": resolved_desc,
                "escalate_to": escalate_to,
                "escalated_at": datetime.utcnow().isoformat(),
            }),
        )
        tsev_repository.create(tsev_escalate)

        notification_service.notify_escalation(
            tsi_id=tsi_id,
            title=tsi.title or tsi_id,
            description=resolved_desc,
            escalate_to=escalate_to,
        )

        return send_success(
            data={
                "tsev_id": tsev_escalate.tsev_id,
                "event_type": tsev_escalate.event_type.value,
                "escalate_to": escalate_to,
            },
            message="Task escalated successfully",
            status_code=201,
        )

    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 6: POST /tsi/{tsi_id}/done — Mark done + checklist (LF417) ---
@router.post("/tsi/{tsi_id}/done")
async def mark_task_done(
    tsi_id: str,
    req: DoneRequest,
    user: dict = Depends(get_current_user),
):
    """
    Mark a task as completed.

    - If checklist_passed=True, update TSI status to COMPLETED
    - Set actual_completion_date
    - Create DONE_CHECKLIST_PASS event
    """
    try:
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            return send_error(message=f"TSI {tsi_id} not found", status_code=404)

        # Resolve checklist_passed from FE individual checks or legacy field
        checklist_passed = req.resolved_checklist_passed

        # If checklist passed, mark as completed
        if checklist_passed:
            completion_date = datetime.utcnow().isoformat()
            tsi_repository.update(tsi_id, {
                "status": TSIStatus.COMPLETED,
                "actual_completion_date": completion_date,
            })

            # Update drive_link if provided via FE checklist
            if req.drive_link:
                tsi_repository.update(tsi_id, {"drive_link": req.drive_link})

            # Create DONE_CHECKLIST_PASS event
            notes = req.completion_notes or ""
            if req.follow_up_tasks:
                notes += f" | Follow-ups: {json.dumps(req.follow_up_tasks)}"
            tsev_done = TSEV(
                tsev_id=f"TSEV-{uuid4().hex[:8]}",
                tsi_id=tsi_id,
                event_type=TSEVEventType.DONE_CHECKLIST_PASS,
                emp_id=user.get("emp_code", "SYSTEM"),
                event_data=json.dumps({
                    "completion_notes": notes,
                    "completed_at": completion_date,
                    "checklist": {
                        "output_meets_goal": req.output_meets_goal,
                        "requester_confirmed": req.requester_confirmed,
                        "files_saved_drive": req.files_saved_drive,
                        "drive_link_filled": req.drive_link_filled,
                        "follow_up_tasks_identified": req.follow_up_tasks_identified,
                    },
                }),
            )
            tsev_repository.create(tsev_done)

            # Notify via Discord webhook
            pic_emp = emp_repository.get_by_code(tsi.assigned_to) if tsi.assigned_to else None
            notification_service.notify_task_done(
                tsi_id=tsi_id,
                title=tsi.title or tsi_id,
                pic_id=tsi.assigned_to or "—",
                pic_name=pic_emp.emp_name if pic_emp else None,
                task_code=tsi.task_code_display,
                legal_type=tsi.legal_type.value if tsi.legal_type else None,
                drive_link=req.drive_link,
            )

        # Return updated TSI
        updated_tsi = tsi_repository.get_by_id(tsi_id)
        return send_success(
            data=updated_tsi.model_dump(mode="json"),
            message="Task marked as done successfully",
            status_code=200,
        )

    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# ======================================================================
# Phase 3 — Management Layer Endpoints
# ======================================================================


# --- Endpoint 7: GET /weekly/draft — Auto-populate WRP (LF416) ---
@router.get("/weekly/draft")
async def weekly_draft(
    week: str = None,
    user: dict = Depends(get_current_user),
):
    """
    Auto-populate a Weekly Report draft for the current user.

    - Generates sections A–E from live TSI data
    - Creates a DRAFT WRP record
    - week param: ISO date (YYYY-MM-DD), defaults to today
    """
    try:
        emp_id = user.get("emp_code", "SYSTEM")
        wrp = weekly_report_service.generate_draft(emp_id=emp_id, week_date=week)
        return send_success(
            data=wrp.model_dump(mode="json"),
            message="Weekly report draft generated",
            status_code=201,
        )
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 8: POST /weekly/{wrp_id}/submit — Submit WRP (LF416) ---
@router.post("/weekly/{wrp_id}/submit")
async def weekly_submit(
    wrp_id: str,
    req: WeeklySubmitRequest = None,
    user: dict = Depends(get_current_user),
):
    """
    Submit a weekly report (DRAFT → SUBMITTED).

    - Validates at least one section has data
    - Creates WEEKLY_REPORT_SUBMITTED event
    """
    try:
        from src.modules.wrp.service import wrp_service
        from src.modules.wrp.schema import WRPSubmitRequest as WRPSubmitReq

        # FE sends section_e_data, map to notes
        notes = None
        if req:
            notes = req.section_e_data or req.notes
        wrp_submit_req = WRPSubmitReq(notes=notes)
        wrp = wrp_service.submit(wrp_id, wrp_submit_req)

        # Create WEEKLY_REPORT_SUBMITTED event
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id="SYSTEM",
            event_type=TSEVEventType.WEEKLY_REPORT_SUBMITTED,
            emp_id=user.get("emp_code", "SYSTEM"),
            event_data=json.dumps({
                "wrp_id": wrp_id,
                "week_start": wrp.week_start,
                "submitted_at": wrp.submitted_at.isoformat() if wrp.submitted_at else None,
            }),
        )
        tsev_repository.create(tsev)

        return send_success(
            data=wrp.model_dump(mode="json"),
            message="Weekly report submitted",
            status_code=200,
        )
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 9: GET /review/daily — Daily Review Dashboard (LF415) ---
@router.get("/review/daily")
async def daily_review(
    date: str = None,
    user: dict = Depends(require_roles(["LEGAL_MANAGER", "ADMIN"])),
):
    """
    Generate Daily Review dashboard data for managers.

    - UT1 tasks, approaching deadlines, overdue, workload per employee
    - Requires LEGAL_MANAGER or ADMIN role

    Query params:
    - date: ISO date string (YYYY-MM-DD), defaults to today
    """
    try:
        review_data = daily_review_service.generate_review(reference_date=date)
        return send_success(data=review_data, message="Daily review generated")
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 10: POST /review/coordinate — Coordination action (LF415) ---
@router.post("/review/coordinate")
async def coordinate(
    req: CoordinateRequest,
    user: dict = Depends(require_roles(["LEGAL_MANAGER", "ADMIN"])),
):
    """
    Execute a coordination action on a task (change PIC, extend deadline, add supporter).

    - Requires LEGAL_MANAGER or ADMIN role
    - Creates COORDINATION_ACTION event
    """
    try:
        resolved_tsi_ids = req.resolved_tsi_ids
        resolved_action = req.resolved_action
        resolved_params = req.resolved_params

        if not resolved_tsi_ids:
            return send_error(message="No task IDs provided", status_code=400)
        if not resolved_action:
            return send_error(message="No action provided", status_code=400)

        # Execute coordination for each task
        results = []
        errors = []
        for tid in resolved_tsi_ids:
            try:
                result = daily_review_service.coordinate_action(
                    tsi_id=tid,
                    action=resolved_action,
                    params=resolved_params,
                    emp_id=user.get("emp_code", "SYSTEM"),
                )
                if result.get("success"):
                    results.append(tid)
                else:
                    errors.append({"tsi_id": tid, "error": result.get("error", "Unknown")})
            except Exception as inner_e:
                errors.append({"tsi_id": tid, "error": str(inner_e)})

        return send_success(
            data={
                "success_count": len(results),
                "failure_count": len(errors),
                "errors": errors if errors else None,
            },
            message=f"Coordination action '{resolved_action}' applied to {len(results)} tasks",
        )
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 11: GET /review/monthly — Monthly KPI Review (LF418) ---
@router.get("/review/monthly")
async def monthly_review(
    month: str = None,
    user: dict = Depends(require_roles(["LEGAL_MANAGER", "ADMIN"])),
):
    """
    Generate monthly review with KPI metrics.

    - Task counts by status, legal_type, urgency, complexity
    - Team metrics, SLA performance, blocker analysis
    - Auto-generated highlights and recommendations
    - Requires LEGAL_MANAGER or ADMIN role

    Query params:
    - month: YYYY-MM string (e.g. "2026-04"), defaults to current month
    """
    try:
        # Parse month string "YYYY-MM" → year, month_num
        if month:
            parts = month.split("-")
            if len(parts) != 2:
                return send_error(message="Invalid month format: use YYYY-MM", status_code=400)
            year_val = int(parts[0])
            month_val = int(parts[1])
        else:
            from datetime import datetime as _dt
            now = _dt.utcnow()
            year_val = now.year
            month_val = now.month

        if not (1 <= month_val <= 12):
            return send_error(message="Invalid month: must be 1-12", status_code=400)

        review = monthly_review_service.generate_review(year_val, month_val)
        return send_success(data=review, message=f"Monthly review for {year_val:04d}-{month_val:02d}")
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint 12: GET /review/quarterly — Quarterly Alignment Review (LF418) ---
@router.get("/review/quarterly")
async def quarterly_review(
    q: str = None,
    user: dict = Depends(require_roles(["LEGAL_MANAGER", "ADMIN"])),
):
    """
    Generate quarterly alignment review linking VGT goals and monthly KPIs.

    - VGT goals for the quarter
    - Monthly data aggregation for 3 months
    - Quarterly KPI calculation
    - VGT alignment score
    - Recommendations for next quarter
    - Requires LEGAL_MANAGER or ADMIN role

    Query params:
    - q: "YYYY-QN" string (e.g. "2026-Q2"), defaults to current quarter
    """
    try:
        # Parse "YYYY-QN" → year, quarter
        if q:
            parts = q.split("-")
            if len(parts) != 2 or not parts[1].startswith("Q"):
                return send_error(message="Invalid quarter format: use YYYY-QN (e.g. 2026-Q2)", status_code=400)
            year_val = int(parts[0])
            quarter_str = parts[1]
        else:
            from datetime import datetime as _dt
            now = _dt.utcnow()
            year_val = now.year
            q_num = (now.month - 1) // 3 + 1
            quarter_str = f"Q{q_num}"

        if quarter_str not in ("Q1", "Q2", "Q3", "Q4"):
            return send_error(message="Invalid quarter: must be Q1, Q2, Q3, or Q4", status_code=400)

        alignment = quarterly_alignment_service.generate_alignment(year_val, quarter_str)
        return send_success(data=alignment, message=f"Quarterly alignment for {year_val} {quarter_str}")
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=f"Internal error: {str(e)}", status_code=500)


# --- Endpoint: POST /sheets/sync — Sync LWW data to Google Sheets ---
@router.post("/sheets/sync")
async def sync_to_sheets(
    month: str = None,
    user: dict = Depends(require_roles(["LEGAL_MANAGER", "ADMIN"])),
):
    """
    Manually trigger sync of LWW data to Google Sheet 'A200_Voi Tổng Legal'.

    Syncs 3 tabs:
    - NOWA200: full task queue (Mã, Title, Type, UT, L, PIC, DDL, Status)
    - Voi Tổng: quarterly VGT goals
    - Monthly KPI: monthly task metrics (appends/updates current month row)

    Optional query param:
    - month: 'YYYY-MM' (defaults to current month)

    Requires GSHEET_A200_ID env var and GOOGLE_APPLICATION_CREDENTIALS.
    """
    try:
        from src.config.database import get_db
        from src.modules.legal.sheets_service import sheets_service

        if not sheets_service._is_configured():
            return send_error(
                message="Google Sheets not configured. Set GSHEET_A200_ID in .env",
                status_code=503,
            )

        db = get_db()
        result = sheets_service.sync_all(db, month=month)
        return send_success(data=result, message="Google Sheets sync complete")
    except Exception as e:
        return send_error(message=f"Sheets sync error: {str(e)}", status_code=500)

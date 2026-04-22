"""VGT-01 Manager Triage router — COO decision queue APIs."""

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from src.auth.dependencies import get_current_user, require_roles
from src.common.response import send_success, send_error
from src.modules.manager_triage.model import (
    BatchApproveRequest,
    DelegateApproveRequest,
    ExtendDeadlineRequest,
    VacationModeRequest,
)
from src.modules.manager_triage.service import manager_triage_service

router = APIRouter(prefix="/api/legal/manager", tags=["VGT-01 Manager Triage"])

_COO_ROLES = ["ADMIN", "COO", "LEGAL_MANAGER"]


@router.get("/triage")
async def get_triage_queue(user: dict = Depends(require_roles(_COO_ROLES))):
    """VGT-01: COO triage queue — all WAITING_APPROVAL tasks with rendered triage cards."""
    try:
        cards = manager_triage_service.get_triage_queue()
        return send_success(data=cards)
    except Exception as e:
        return send_error(message=str(e), status_code=500)


@router.post("/batch-approve")
async def batch_approve(req: BatchApproveRequest, user: dict = Depends(require_roles(_COO_ROLES))):
    """VGT-01: Batch-approve up to MAX_BATCH_SIZE WAITING_APPROVAL tasks.

    Returns HTTP 207 with per-task results (approved / skipped / failed).
    Returns HTTP 400 if batch size exceeds cap.
    """
    try:
        result = manager_triage_service.batch_approve(
            tsi_ids=req.tsi_ids,
            notes=req.notes,
            approver_id=user.get("emp_id", "UNKNOWN"),
        )
        # 207 Multi-Status: partial successes possible
        return JSONResponse(status_code=207, content={"success": True, "data": result})
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=str(e), status_code=500)


@router.post("/tsi/{tsi_id}/delegate-approve")
async def delegate_approve(
    tsi_id: str,
    req: DelegateApproveRequest,
    user: dict = Depends(require_roles(_COO_ROLES)),
):
    """VGT-01: COO delegates approval to Legal Manager for a specific task (Stage 3 unlock)."""
    try:
        result = manager_triage_service.delegate_approve(
            tsi_id=tsi_id,
            delegate_to=req.delegate_to,
            notes=req.notes,
            delegator_id=user.get("emp_id", "UNKNOWN"),
        )
        return send_success(data=result)
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=str(e), status_code=500)


@router.post("/tsi/{tsi_id}/extend-deadline")
async def extend_deadline(
    tsi_id: str,
    req: ExtendDeadlineRequest,
    user: dict = Depends(require_roles(_COO_ROLES)),
):
    """VGT-01: Extend a task deadline (COO or after Stage 2 bottleneck)."""
    try:
        result = manager_triage_service.extend_deadline(
            tsi_id=tsi_id,
            new_due_date=req.new_due_date,
            reason=req.reason,
            requestor_id=user.get("emp_id", "UNKNOWN"),
        )
        return send_success(data=result)
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=str(e), status_code=500)


@router.post("/system/vacation-mode")
async def set_vacation_mode(
    req: VacationModeRequest,
    user: dict = Depends(require_roles(_COO_ROLES)),
):
    """VGT-01/VGT-02: Set or clear COO vacation mode. Suppresses inactivity + bottleneck alerts."""
    try:
        result = manager_triage_service.set_vacation_mode(until=req.until)
        return send_success(data=result)
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=str(e), status_code=500)


@router.get("/system/vacation-mode")
async def get_vacation_mode(user: dict = Depends(require_roles(_COO_ROLES))):
    """VGT-01: Get current vacation mode state."""
    try:
        result = manager_triage_service.get_vacation_mode()
        return send_success(data=result)
    except Exception as e:
        return send_error(message=str(e), status_code=500)

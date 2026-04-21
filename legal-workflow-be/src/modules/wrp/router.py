"""WRP router — weekly report CRUD and submission APIs."""

from fastapi import APIRouter, Depends, Query
from typing import Optional
from src.auth.dependencies import get_current_user
from src.common.response import send_success, send_error
from src.modules.wrp.service import wrp_service
from src.modules.wrp.schema import WRPCreateRequest, WRPUpdateRequest, WRPSubmitRequest

router = APIRouter(
    prefix="/api/legal",
    tags=["Weekly Report"],
)


@router.get("/weekly")
async def list_weekly(
    emp_id: Optional[str] = Query(None),
    week_start: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
):
    """List all weekly reports, optionally filtered by emp_id and/or week_start."""
    try:
        items = wrp_service.list_all(emp_id=emp_id, week_start=week_start)
        return send_success(data=[item.model_dump(mode="json") for item in items])
    except Exception as e:
        return send_error(message=str(e), status_code=400)


@router.get("/weekly/{wrp_id}")
async def get_weekly(wrp_id: str, user: dict = Depends(get_current_user)):
    """Get a single weekly report by ID."""
    try:
        wrp = wrp_service.get_by_id(wrp_id)
        return send_success(data=wrp.model_dump(mode="json"))
    except ValueError as e:
        return send_error(message=str(e), status_code=404)
    except Exception as e:
        return send_error(message=str(e), status_code=400)


@router.post("/weekly")
async def create_weekly(
    req: WRPCreateRequest,
    user: dict = Depends(get_current_user),
):
    """Create a new weekly report (DRAFT status)."""
    try:
        wrp = wrp_service.create(req)
        return send_success(
            data=wrp.model_dump(mode="json"),
            message="Weekly report created",
            status_code=201,
        )
    except Exception as e:
        return send_error(message=str(e), status_code=400)


@router.put("/weekly/{wrp_id}")
async def update_weekly(
    wrp_id: str,
    req: WRPUpdateRequest,
    user: dict = Depends(get_current_user),
):
    """Update a weekly report (only if status is DRAFT)."""
    try:
        wrp = wrp_service.update(wrp_id, req)
        return send_success(data=wrp.model_dump(mode="json"))
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=str(e), status_code=400)


@router.post("/weekly/{wrp_id}/submit")
async def submit_weekly(
    wrp_id: str,
    req: Optional[WRPSubmitRequest] = None,
    user: dict = Depends(get_current_user),
):
    """Submit a weekly report (changes status from DRAFT to SUBMITTED)."""
    try:
        wrp = wrp_service.submit(wrp_id, req)
        return send_success(
            data=wrp.model_dump(mode="json"),
            message="Weekly report submitted",
        )
    except ValueError as e:
        return send_error(message=str(e), status_code=400)
    except Exception as e:
        return send_error(message=str(e), status_code=400)


@router.get("/weekly/current")
async def get_current_weekly(
    user: dict = Depends(get_current_user),
):
    """Get the current week's weekly report for the logged-in user."""
    try:
        # Extract emp_id from user context (assumes user dict has 'emp_id' or 'sub')
        emp_id = user.get("emp_id") or user.get("sub")
        if not emp_id:
            return send_error(message="emp_id not found in user context", status_code=400)

        wrp = wrp_service.get_current_for_emp(emp_id)
        return send_success(data=wrp.model_dump(mode="json"))
    except ValueError as e:
        return send_error(message=str(e), status_code=404)
    except Exception as e:
        return send_error(message=str(e), status_code=400)

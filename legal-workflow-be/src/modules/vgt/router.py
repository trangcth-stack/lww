"""VGT Config CRUD router — AP §1.4.4."""

from fastapi import APIRouter, Depends, Query
from typing import Optional
from src.auth.dependencies import get_current_user, require_roles
from src.common.response import send_success, send_error
from src.modules.vgt.service import vgt_service
from src.modules.vgt.schema import VGTCreateRequest, VGTUpdateRequest

router = APIRouter(
    prefix="/api/legal/config",
    tags=["VGT Config"],
)


@router.get("/vgt")
async def list_vgt(user: dict = Depends(get_current_user)):
    """List all VGT goals."""
    items = vgt_service.list_all()
    return send_success(data=[item.model_dump(mode="json") for item in items])


@router.get("/vgt/{vgt_id}")
async def get_vgt(vgt_id: str, user: dict = Depends(get_current_user)):
    """Get a VGT goal by ID."""
    try:
        vgt = vgt_service.get_by_id(vgt_id)
        return send_success(data=vgt.model_dump(mode="json"))
    except ValueError as e:
        return send_error(message=str(e), status_code=404)


@router.get("/vgt/period/{period_type}")
async def get_vgt_by_period(
    period_type: str,
    period_value: Optional[str] = Query(None),
    user: dict = Depends(get_current_user)
):
    """Get VGT goals by period type (MONTHLY/QUARTERLY) and optionally period_value."""
    try:
        goals = vgt_service.get_by_period(period_type, period_value)
        return send_success(data=[g.model_dump(mode="json") for g in goals])
    except ValueError as e:
        return send_error(message=str(e), status_code=400)


@router.post("/vgt")
async def create_vgt(req: VGTCreateRequest, user: dict = Depends(require_roles(["ADMIN", "LEGAL_MANAGER"]))):
    """Create a new VGT goal (admin or manager only)."""
    try:
        vgt = vgt_service.create(req)
        return send_success(data=vgt.model_dump(mode="json"), message="Created", status_code=201)
    except ValueError as e:
        return send_error(message=str(e), status_code=400)


@router.put("/vgt/{vgt_id}")
async def update_vgt(vgt_id: str, req: VGTUpdateRequest, user: dict = Depends(require_roles(["ADMIN", "LEGAL_MANAGER"]))):
    """Update a VGT goal (admin or manager only)."""
    try:
        vgt = vgt_service.update(vgt_id, req)
        return send_success(data=vgt.model_dump(mode="json"), message="Updated")
    except ValueError as e:
        return send_error(message=str(e), status_code=404)


@router.delete("/vgt/{vgt_id}")
async def delete_vgt(vgt_id: str, user: dict = Depends(require_roles(["ADMIN", "LEGAL_MANAGER"]))):
    """Delete a VGT goal (soft delete, admin or manager only)."""
    if vgt_service.delete(vgt_id):
        return send_success(message="Deleted")
    return send_error(message="VGT not found", status_code=404)

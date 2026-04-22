"""PLG Config CRUD router."""

from fastapi import APIRouter, Depends
from src.auth.dependencies import get_current_user, require_roles
from src.common.response import send_success, send_error
from src.modules.plg.service import plg_service
from src.modules.plg.schema import PLGCreateRequest, PLGUpdateRequest

router = APIRouter(
    prefix="/api/legal/config",
    tags=["PLG Config"],
)


@router.get("/plg")
async def list_plg(user: dict = Depends(get_current_user)):
    """List PLGs."""
    items = plg_service.list_all()
    return send_success(data=[item.model_dump(mode="json") for item in items])


@router.get("/plg/{plg_id}")
async def get_plg(plg_id: str, user: dict = Depends(get_current_user)):
    """Get a PLG by ID."""
    try:
        plg = plg_service.get_by_id(plg_id)
        return send_success(data=plg.model_dump(mode="json"))
    except ValueError as e:
        return send_error(message=str(e), status_code=404)


@router.post("/plg")
async def create_plg(req: PLGCreateRequest, user: dict = Depends(require_roles(["ADMIN"]))):
    """Create a new PLG (admin only)."""
    try:
        plg = plg_service.create(req)
        return send_success(data=plg.model_dump(mode="json"), message="Created", status_code=201)
    except ValueError as e:
        return send_error(message=str(e), status_code=400)


@router.put("/plg/{plg_id}")
async def update_plg(plg_id: str, req: PLGUpdateRequest, user: dict = Depends(require_roles(["ADMIN"]))):
    """Update a PLG (admin only)."""
    try:
        plg = plg_service.update(plg_id, req)
        return send_success(data=plg.model_dump(mode="json"), message="Updated")
    except ValueError as e:
        return send_error(message=str(e), status_code=404)


@router.delete("/plg/{plg_id}")
async def delete_plg(plg_id: str, user: dict = Depends(require_roles(["ADMIN"]))):
    """Delete a PLG (soft delete, admin only)."""
    if plg_service.delete(plg_id):
        return send_success(message="Deleted")
    return send_error(message="PLG not found", status_code=404)

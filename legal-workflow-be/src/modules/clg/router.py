"""CLG Config CRUD router."""

from fastapi import APIRouter, Depends
from src.auth.dependencies import get_current_user, require_roles
from src.common.response import send_success, send_error
from src.modules.clg.service import clg_service
from src.modules.clg.schema import CLGCreateRequest, CLGUpdateRequest

router = APIRouter(
    prefix="/api/legal/config",
    tags=["CLG Config"],
)


@router.get("/clg")
async def list_clg(user: dict = Depends(get_current_user)):
    """List CLGs."""
    items = clg_service.list_all()
    return send_success(data=[item.model_dump(mode="json") for item in items])


@router.get("/clg/{clg_id}")
async def get_clg(clg_id: str, user: dict = Depends(get_current_user)):
    """Get a CLG by ID."""
    try:
        clg = clg_service.get_by_id(clg_id)
        return send_success(data=clg.model_dump(mode="json"))
    except ValueError as e:
        return send_error(message=str(e), status_code=404)


@router.post("/clg")
async def create_clg(req: CLGCreateRequest, user: dict = Depends(require_roles(["ADMIN"]))):
    """Create a new CLG (admin only)."""
    try:
        clg = clg_service.create(req)
        return send_success(data=clg.model_dump(mode="json"), message="Created", status_code=201)
    except ValueError as e:
        return send_error(message=str(e), status_code=400)


@router.put("/clg/{clg_id}")
async def update_clg(clg_id: str, req: CLGUpdateRequest, user: dict = Depends(require_roles(["ADMIN"]))):
    """Update a CLG (admin only)."""
    try:
        clg = clg_service.update(clg_id, req)
        return send_success(data=clg.model_dump(mode="json"), message="Updated")
    except ValueError as e:
        return send_error(message=str(e), status_code=404)


@router.delete("/clg/{clg_id}")
async def delete_clg(clg_id: str, user: dict = Depends(require_roles(["ADMIN"]))):
    """Delete a CLG (soft delete, admin only)."""
    if clg_service.delete(clg_id):
        return send_success(message="Deleted")
    return send_error(message="CLG not found", status_code=404)

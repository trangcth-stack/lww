"""ARL Config CRUD router + CSV import."""

from fastapi import APIRouter, Depends
from src.auth.dependencies import get_current_user, require_roles
from src.common.response import send_success, send_error
from src.modules.arl.service import arl_service
from src.modules.arl.schema import ARLCreateRequest, ARLUpdateRequest, ARLImportRequest

router = APIRouter(
    prefix="/api/legal",
    tags=["ARL Config"],
)


@router.get("/arl")
async def list_arl(user: dict = Depends(get_current_user)):
    """List all active ARL rules."""
    items = arl_service.list_all()
    return send_success(data=[item.model_dump(mode="json") for item in items])


@router.get("/arl/{arl_id}")
async def get_arl(arl_id: str, user: dict = Depends(get_current_user)):
    """Get ARL by ID."""
    arl = arl_service.get_by_id(arl_id)
    if not arl:
        return send_error(message="ARL not found", status_code=404)
    return send_success(data=arl.model_dump(mode="json"))


@router.post("/arl")
async def create_arl(req: ARLCreateRequest, user: dict = Depends(require_roles(["ADMIN"]))):
    """Create a new ARL rule (admin only)."""
    try:
        arl = arl_service.create(req)
        return send_success(data=arl.model_dump(mode="json"), message="Created", status_code=201)
    except ValueError as e:
        return send_error(message=str(e), status_code=400)


@router.put("/arl/{arl_id}")
async def update_arl(arl_id: str, req: ARLUpdateRequest, user: dict = Depends(require_roles(["ADMIN"]))):
    """Update an ARL rule (admin only)."""
    arl = arl_service.update(arl_id, req)
    if not arl:
        return send_error(message="ARL not found", status_code=404)
    return send_success(data=arl.model_dump(mode="json"), message="Updated")


@router.delete("/arl/{arl_id}")
async def delete_arl(arl_id: str, user: dict = Depends(require_roles(["ADMIN"]))):
    """Soft delete an ARL rule (admin only)."""
    success = arl_service.delete(arl_id)
    if not success:
        return send_error(message="ARL not found", status_code=404)
    return send_success(message="Deleted")


@router.post("/arl/import-csv")
async def import_arl_csv(req: ARLImportRequest, user: dict = Depends(require_roles(["ADMIN"]))):
    """Import ARL rules from CSV (admin only).

    CSV format (with header):
    arl_code,arl_group,arl_name,priority_order,country_scope,keyword_match,legal_type_match,default_pic_id,default_backup_id,sla_hours,tst_id_match,complexity_scope,sla_days_suffix,example_tasks,description
    """
    try:
        rules = arl_service.import_from_csv(req.csv_text)
        return send_success(
            data={"imported_count": len(rules)},
            message=f"Imported {len(rules)} ARL rules",
            status_code=201
        )
    except ValueError as e:
        return send_error(message=str(e), status_code=400)

"""Trademark agent proxy router — forwards requests to the external agent to avoid browser CORS."""

from fastapi import APIRouter, Body
import httpx

TRADEMARK_AGENT_BASE = "https://agent-legal.coderhanoi.id.vn"

router = APIRouter(
    prefix="/api/legal/trademark",
    tags=["Trademark"],
)


@router.post("/submit")
async def submit_trademark(payload: dict = Body(...)):
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                f"{TRADEMARK_AGENT_BASE}/chat",
                json={"message": payload.get("message", "")},
                headers={"Content-Type": "application/json"},
            )
            return {"success": True, "data": resp.json()}
    except Exception as e:
        return {"success": False, "error": str(e)}


@router.get("/status/{job_id}")
async def get_trademark_status(job_id: str):
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(f"{TRADEMARK_AGENT_BASE}/status/{job_id}")
            return {"success": True, "data": resp.json()}
    except Exception as e:
        return {"success": False, "error": str(e)}

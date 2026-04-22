"""FastAPI dependencies for authentication and authorization."""

from typing import Callable
from fastapi import Request, HTTPException
from src.auth.jwt_utils import decode_jwt
import jwt as pyjwt


async def get_current_user(request: Request) -> dict:
    """Extract and verify JWT from Authorization header.

    Sets request.state.user with decoded payload.
    Raises HTTPException 401 if missing/invalid/expired.
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = auth_header[7:]  # strip "Bearer "

    try:
        payload = decode_jwt(token)
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

    request.state.user = payload
    return payload


def _resolve_effective_role(user: dict) -> str:
    """Resolve the effective role from JWT payload.

    SEC permission model has role_legal (Approver, Checker, User) + empsec (SEC1-4).
    Map these to the role names used in require_roles():
      - empsec=SEC4 → ADMIN
      - role_legal=Approver → LEGAL_MANAGER
      - role_legal=Checker → LEGAL_MANAGER
      - Explicit 'role' field (if present) takes precedence
    """
    # If explicit role field exists (e.g. from legacy flows), use it
    if user.get("role"):
        return user["role"]

    # Map SEC permission fields to LF410 roles
    role_legal = user.get("role_legal", "")
    empsec = user.get("empsec", "")

    if empsec == "SEC4":
        return "ADMIN"
    if role_legal in ("Approver", "Checker"):
        return "LEGAL_MANAGER"

    return role_legal or "USER"


def require_roles(allowed_roles: list[str]) -> Callable:
    """Dependency factory: restrict endpoint to specific roles.

    Usage: Depends(require_roles(["ADMIN", "LEGAL_MANAGER"]))

    Resolves effective role from JWT payload which may contain:
      - role (explicit, from legacy flows)
      - role_legal + empsec (from SEC permission service)
    """
    async def _check_role(request: Request) -> dict:
        user = await get_current_user(request)
        effective_role = _resolve_effective_role(user)
        if effective_role not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail=f"Role '{effective_role}' not in allowed roles: {allowed_roles}",
            )
        return user

    return _check_role

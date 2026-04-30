"""Authentication: login, JWT, current user dependency."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token, decode_access_token, verify_password
from app.db.session import get_db

router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer(auto_error=False)


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


@router.post("/login", response_model=LoginResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Authenticate and return JWT + user info."""
    q = text("""
        SELECT id, email, password_hash, name, role, district_id, active
        FROM users WHERE LOWER(email) = LOWER(:email)
    """)
    row = (await db.execute(q, {"email": body.email})).mappings().first()
    if not row or not row["active"]:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not verify_password(body.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(
        subject=str(row["id"]),
        payload={"email": row["email"], "role": row["role"], "district_id": str(row["district_id"]) if row["district_id"] else None},
    )
    return LoginResponse(
        access_token=token,
        user={
            "id": str(row["id"]),
            "email": row["email"],
            "name": row["name"] or row["email"],
            "role": row["role"],
            "district_id": str(row["district_id"]) if row["district_id"] else None,
        },
    )


async def get_current_user_optional(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> dict | None:
    """Return current user from Bearer token or None if not authenticated."""
    if not credentials or credentials.credentials is None:
        return None
    payload = decode_access_token(credentials.credentials)
    if not payload or "sub" not in payload:
        return None
    user_id = payload["sub"]
    q = text("SELECT id, email, name, role, district_id, active FROM users WHERE id = :id")
    row = (await db.execute(q, {"id": user_id})).mappings().first()
    if not row or not row["active"]:
        return None
    return {
        "id": str(row["id"]),
        "email": row["email"],
        "name": row["name"] or row["email"],
        "role": row["role"],
        "district_id": str(row["district_id"]) if row["district_id"] else None,
    }


async def get_current_user(user: dict | None = Depends(get_current_user_optional)) -> dict | None:
    """Same as optional; use require_current_user for protected routes."""
    return user


def require_roles(*allowed_roles: str):
    """Dependency factory: require user to have one of the roles."""

    async def _require(current: dict | None = Depends(get_current_user_optional)) -> dict:
        if not current:
            raise HTTPException(status_code=401, detail="Not authenticated")
        if current["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current

    return _require

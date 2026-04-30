"""User management: list, create, update (admin only)."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_current_user_optional, require_roles
from app.core.security import hash_password
from app.db.session import get_db

router = APIRouter(prefix="/users", tags=["users"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


class CreateUserBody(BaseModel):
    email: str
    password: str
    name: str | None = None
    role: str = "Public"
    district_id: str | None = None
    active: bool = True


class UpdateUserBody(BaseModel):
    name: str | None = None
    role: str | None = None
    district_id: str | None = None
    active: bool | None = None
    password: str | None = None


@router.get("")
async def list_users(
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current: dict = Depends(require_roles("System Admin")),
):
    """List users (admin only)."""
    try:
        q = text("""
            SELECT id, email, name, role, district_id, active, created_at
            FROM users ORDER BY email LIMIT :limit OFFSET :offset
        """)
        rows = (await db.execute(q, {"limit": limit, "offset": offset})).mappings().all()
        qc = text("SELECT COUNT(*) AS total FROM users")
        total = (await db.execute(qc)).scalar() or 0
        items = [_row_to_item(r) for r in rows]
        return {"items": items, "total": total}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.post("")
async def create_user(
    body: CreateUserBody,
    db: AsyncSession = Depends(get_db),
    current: dict = Depends(require_roles("System Admin")),
):
    """Create user (admin only)."""
    try:
        existing = await db.execute(
            text("SELECT id FROM users WHERE LOWER(email) = LOWER(:email)"),
            {"email": body.email},
        )
        if existing.mappings().first():
            raise HTTPException(status_code=400, detail="Email already registered")
        password_hash = hash_password(body.password)
        q = text("""
            INSERT INTO users (email, password_hash, name, role, district_id, active)
            VALUES (:email, :password_hash, :name, :role, :district_id, :active)
            RETURNING id, email, name, role, district_id, active, created_at
        """)
        result = await db.execute(q, {
            "email": body.email,
            "password_hash": password_hash,
            "name": body.name or body.email,
            "role": body.role,
            "district_id": body.district_id if body.district_id else None,
            "active": body.active,
        })
        await db.commit()
        row = result.mappings().first()
        return _row_to_item(row)
    except HTTPException:
        raise
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.patch("/{user_id}")
async def update_user(
    user_id: UUID,
    body: UpdateUserBody,
    db: AsyncSession = Depends(get_db),
    current: dict = Depends(require_roles("System Admin")),
):
    """Update user (admin only)."""
    updates = []
    params = {"user_id": str(user_id)}
    if body.name is not None:
        updates.append("name = :name")
        params["name"] = body.name
    if body.role is not None:
        updates.append("role = :role")
        params["role"] = body.role
    if body.district_id is not None:
        updates.append("district_id = :district_id")
        params["district_id"] = body.district_id if body.district_id else None
    if body.active is not None:
        updates.append("active = :active")
        params["active"] = body.active
    if body.password is not None and body.password.strip():
        updates.append("password_hash = :password_hash")
        params["password_hash"] = hash_password(body.password)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    try:
        sql = "UPDATE users SET " + ", ".join(updates) + ", updated_at = NOW() WHERE id = :user_id RETURNING id, email, name, role, district_id, active"
        result = await db.execute(text(sql), params)
        await db.commit()
        row = result.mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="User not found")
        return _row_to_item(row)
    except HTTPException:
        raise
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e

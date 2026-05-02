from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/villages", tags=["villages"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


def _valid_uuid(s: str | None) -> str | None:
    if not s or not str(s).strip():
        return None
    try:
        UUID(str(s).strip())
        return str(s).strip()
    except (ValueError, TypeError):
        return None


@router.get("")
async def list_villages(
    parish_id: str | None = Query(None, description="Filter by parish UUID"),
    sub_county_id: str | None = Query(None, description="Filter by sub-county UUID"),
    db: AsyncSession = Depends(get_db),
):
    """List villages, optionally filtered by parish or sub-county. All params optional."""
    try:
        pid = _valid_uuid(parish_id)
        sid = _valid_uuid(sub_county_id)
        if pid and sid:
            q = text("""
                SELECT v.id, v.name, v.parish_id
                FROM villages v
                JOIN parishes p ON p.id = v.parish_id
                WHERE v.parish_id = :parish_id AND p.sub_county_id = :sub_county_id
                ORDER BY v.name
            """)
            result = await db.execute(q, {"parish_id": pid, "sub_county_id": sid})
        elif pid:
            q = text("""
                SELECT id, name, parish_id
                FROM villages
                WHERE parish_id = :parish_id
                ORDER BY name
            """)
            result = await db.execute(q, {"parish_id": pid})
        elif sid:
            q = text("""
                SELECT v.id, v.name, v.parish_id
                FROM villages v
                JOIN parishes p ON p.id = v.parish_id
                WHERE p.sub_county_id = :sub_county_id
                ORDER BY v.name
            """)
            result = await db.execute(q, {"sub_county_id": sid})
        else:
            q = text("""
                SELECT id, name, parish_id
                FROM villages
                ORDER BY name
            """)
            result = await db.execute(q)
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows]}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/{village_id}")
async def get_village(
    village_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get village by ID with coordinates."""
    q = text("""
        SELECT id, name, parish_id, ST_AsGeoJSON(coordinates)::json AS coordinates
        FROM villages
        WHERE id = :village_id
    """)
    result = await db.execute(q, {"village_id": str(village_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Village not found")
    return _row_to_item(dict(row))

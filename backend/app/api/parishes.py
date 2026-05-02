from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/parishes", tags=["parishes"])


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
async def list_parishes(
    sub_county_id: str | None = Query(None, description="Filter by sub-county UUID"),
    county_id: str | None = Query(None, description="Filter by county UUID"),
    db: AsyncSession = Depends(get_db),
):
    """List parishes, optionally filtered by sub-county or county. All params optional."""
    try:
        sid = _valid_uuid(sub_county_id)
        cid = _valid_uuid(county_id)
        if sid and cid:
            q = text("""
                SELECT p.id, p.name, p.sub_county_id
                FROM parishes p
                JOIN sub_counties sc ON sc.id = p.sub_county_id
                WHERE p.sub_county_id = :sub_county_id AND sc.county_id = :county_id
                ORDER BY p.name
            """)
            result = await db.execute(q, {"sub_county_id": sid, "county_id": cid})
        elif sid:
            q = text("""
                SELECT id, name, sub_county_id
                FROM parishes
                WHERE sub_county_id = :sub_county_id
                ORDER BY name
            """)
            result = await db.execute(q, {"sub_county_id": sid})
        elif cid:
            q = text("""
                SELECT p.id, p.name, p.sub_county_id
                FROM parishes p
                JOIN sub_counties sc ON sc.id = p.sub_county_id
                WHERE sc.county_id = :county_id
                ORDER BY p.name
            """)
            result = await db.execute(q, {"county_id": cid})
        else:
            q = text("""
                SELECT id, name, sub_county_id
                FROM parishes
                ORDER BY name
            """)
            result = await db.execute(q)
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows]}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/{parish_id}")
async def get_parish(
    parish_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get parish by ID with boundary geometry."""
    q = text("""
        SELECT id, name, sub_county_id, ST_AsGeoJSON(geometry)::json AS geometry
        FROM parishes
        WHERE id = :parish_id
    """)
    result = await db.execute(q, {"parish_id": str(parish_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Parish not found")
    return _row_to_item(dict(row))


@router.get("/{parish_id}/roads")
async def list_parish_roads(
    parish_id: UUID,
    limit: int = 500,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    """List road segments in this parish."""
    q = text("""
        SELECT r.id, r.road_id, r.segment_code, r.road_name, r.road_number, r.road_class,
               r.ownership, r.length_m, r.surface_type, ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        WHERE r.parish_id = :parish_id
        ORDER BY r.segment_code
        LIMIT :limit OFFSET :offset
    """)
    result = await db.execute(
        q, {"parish_id": str(parish_id), "limit": limit, "offset": offset}
    )
    rows = result.mappings().all()
    return {"items": [_row_to_item(row) for row in rows], "parish_id": str(parish_id)}


@router.get("/{parish_id}/statistics")
async def get_parish_statistics(parish_id: UUID, db: AsyncSession = Depends(get_db)):
    """Road stats summary for a parish."""
    q = text("""
        SELECT COUNT(*) AS total_segments, COALESCE(SUM(r.length_m), 0) AS total_length_m
        FROM road_segments r WHERE r.parish_id = :parish_id
    """)
    result = await db.execute(q, {"parish_id": str(parish_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Parish not found")
    q2 = text("""
        SELECT road_class, COUNT(*) AS count, COALESCE(SUM(length_m), 0) AS length_m
        FROM road_segments WHERE parish_id = :parish_id GROUP BY road_class
    """)
    result2 = await db.execute(q2, {"parish_id": str(parish_id)})
    by_class = [dict(r) for r in result2.mappings().all()]
    return {
        "parish_id": str(parish_id),
        "total_segments": row["total_segments"],
        "total_length_m": float(row["total_length_m"]) if row["total_length_m"] else 0,
        "by_road_class": by_class,
    }

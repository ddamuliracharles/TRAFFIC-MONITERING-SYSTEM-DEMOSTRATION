from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/sub-counties", tags=["sub_counties"])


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
async def list_sub_counties(
    county_id: str | None = Query(None, description="Filter by county UUID"),
    district_id: str | None = Query(None, description="Filter by district UUID"),
    db: AsyncSession = Depends(get_db),
):
    """List sub-counties, optionally filtered by county or district. All params optional."""
    try:
        cid = _valid_uuid(county_id)
        did = _valid_uuid(district_id)
        if cid and did:
            q = text("""
                SELECT sc.id, sc.name, sc.county_id, sc.sub_county_type
                FROM sub_counties sc
                JOIN counties c ON c.id = sc.county_id
                WHERE sc.county_id = :county_id AND c.district_id = :district_id
                ORDER BY sc.name
            """)
            result = await db.execute(q, {"county_id": cid, "district_id": did})
        elif cid:
            q = text("""
                SELECT id, name, county_id, sub_county_type
                FROM sub_counties
                WHERE county_id = :county_id
                ORDER BY name
            """)
            result = await db.execute(q, {"county_id": cid})
        elif did:
            q = text("""
                SELECT sc.id, sc.name, sc.county_id, sc.sub_county_type
                FROM sub_counties sc
                JOIN counties c ON c.id = sc.county_id
                WHERE c.district_id = :district_id
                ORDER BY sc.name
            """)
            result = await db.execute(q, {"district_id": did})
        else:
            q = text("""
                SELECT id, name, county_id, sub_county_type
                FROM sub_counties
                ORDER BY name
            """)
            result = await db.execute(q)
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows]}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/{sub_county_id}")
async def get_sub_county(
    sub_county_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get sub-county by ID with boundary geometry."""
    q = text("""
        SELECT id, name, county_id, sub_county_type, ST_AsGeoJSON(geometry)::json AS geometry
        FROM sub_counties
        WHERE id = :sub_county_id
    """)
    result = await db.execute(q, {"sub_county_id": str(sub_county_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Sub-county not found")
    return _row_to_item(dict(row))


@router.get("/{sub_county_id}/roads")
async def list_sub_county_roads(
    sub_county_id: UUID,
    limit: int = 500,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    """List road segments in this sub-county."""
    q = text("""
        SELECT r.id, r.road_id, r.segment_code, r.road_name, r.road_number, r.road_class,
               r.ownership, r.length_m, r.surface_type, ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        WHERE r.sub_county_id = :sub_county_id
        ORDER BY r.segment_code
        LIMIT :limit OFFSET :offset
    """)
    result = await db.execute(
        q, {"sub_county_id": str(sub_county_id), "limit": limit, "offset": offset}
    )
    rows = result.mappings().all()
    return {"items": [_row_to_item(row) for row in rows], "sub_county_id": str(sub_county_id)}


@router.get("/{sub_county_id}/statistics")
async def get_sub_county_statistics(sub_county_id: UUID, db: AsyncSession = Depends(get_db)):
    """Road stats summary for a sub-county."""
    q = text("""
        SELECT COUNT(*) AS total_segments, COALESCE(SUM(r.length_m), 0) AS total_length_m
        FROM road_segments r WHERE r.sub_county_id = :sub_county_id
    """)
    result = await db.execute(q, {"sub_county_id": str(sub_county_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Sub-county not found")
    q2 = text("""
        SELECT road_class, COUNT(*) AS count, COALESCE(SUM(length_m), 0) AS length_m
        FROM road_segments WHERE sub_county_id = :sub_county_id GROUP BY road_class
    """)
    result2 = await db.execute(q2, {"sub_county_id": str(sub_county_id)})
    by_class = [dict(r) for r in result2.mappings().all()]
    return {
        "sub_county_id": str(sub_county_id),
        "total_segments": row["total_segments"],
        "total_length_m": float(row["total_length_m"]) if row["total_length_m"] else 0,
        "by_road_class": by_class,
    }

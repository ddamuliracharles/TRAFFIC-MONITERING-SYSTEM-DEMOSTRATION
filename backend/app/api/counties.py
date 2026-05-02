from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/counties", tags=["counties"])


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
async def list_counties(
    district_id: str | None = Query(None, description="Filter by district UUID"),
    region_id: str | None = Query(None, description="Filter by region UUID"),
    db: AsyncSession = Depends(get_db),
):
    """List counties, optionally filtered by district or region. All params optional."""
    try:
        did = _valid_uuid(district_id)
        rid = _valid_uuid(region_id)
        if did and rid:
            q = text("""
                SELECT c.id, c.name, c.district_id
                FROM counties c
                JOIN districts d ON d.id = c.district_id
                WHERE c.district_id = :district_id AND d.region_id = :region_id
                ORDER BY c.name
            """)
            result = await db.execute(q, {"district_id": did, "region_id": rid})
        elif did:
            q = text("""
                SELECT id, name, district_id
                FROM counties
                WHERE district_id = :district_id
                ORDER BY name
            """)
            result = await db.execute(q, {"district_id": did})
        elif rid:
            q = text("""
                SELECT c.id, c.name, c.district_id
                FROM counties c
                JOIN districts d ON d.id = c.district_id
                WHERE d.region_id = :region_id
                ORDER BY c.name
            """)
            result = await db.execute(q, {"region_id": rid})
        else:
            q = text("""
                SELECT id, name, district_id
                FROM counties
                ORDER BY name
            """)
            result = await db.execute(q)
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows]}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/{county_id}")
async def get_county(
    county_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get county by ID with boundary geometry."""
    q = text("""
        SELECT id, name, district_id, ST_AsGeoJSON(geometry)::json AS geometry
        FROM counties
        WHERE id = :county_id
    """)
    result = await db.execute(q, {"county_id": str(county_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="County not found")
    return _row_to_item(dict(row))


@router.get("/{county_id}/roads")
async def list_county_roads(
    county_id: UUID,
    limit: int = 500,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    """List road segments in this county."""
    q = text("""
        SELECT r.id, r.road_id, r.segment_code, r.road_name, r.road_number, r.road_class,
               r.ownership, r.length_m, r.surface_type, ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        WHERE r.county_id = :county_id
        ORDER BY r.segment_code
        LIMIT :limit OFFSET :offset
    """)
    result = await db.execute(q, {"county_id": str(county_id), "limit": limit, "offset": offset})
    rows = result.mappings().all()
    return {"items": [_row_to_item(row) for row in rows], "county_id": str(county_id)}


@router.get("/{county_id}/statistics")
async def get_county_statistics(county_id: UUID, db: AsyncSession = Depends(get_db)):
    """Road stats summary for a county."""
    q = text("""
        SELECT COUNT(*) AS total_segments, COALESCE(SUM(r.length_m), 0) AS total_length_m
        FROM road_segments r WHERE r.county_id = :county_id
    """)
    result = await db.execute(q, {"county_id": str(county_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="County not found")
    q2 = text("""
        SELECT road_class, COUNT(*) AS count, COALESCE(SUM(length_m), 0) AS length_m
        FROM road_segments WHERE county_id = :county_id GROUP BY road_class
    """)
    result2 = await db.execute(q2, {"county_id": str(county_id)})
    by_class = [dict(r) for r in result2.mappings().all()]
    return {
        "county_id": str(county_id),
        "total_segments": row["total_segments"],
        "total_length_m": float(row["total_length_m"]) if row["total_length_m"] else 0,
        "by_road_class": by_class,
    }

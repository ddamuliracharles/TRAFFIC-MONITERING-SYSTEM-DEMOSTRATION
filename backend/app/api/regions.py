"""Regions API — administrative hierarchy per Uganda_Infrastructure_GIS_Project.md §3."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/regions", tags=["regions"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


@router.get("/{region_id}")
async def get_region(
    region_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get region by ID with boundary geometry."""
    q = text("""
        SELECT id, name, ST_AsGeoJSON(geometry)::json AS geometry
        FROM regions
        WHERE id = :region_id
    """)
    result = await db.execute(q, {"region_id": str(region_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Region not found")
    return _row_to_item(dict(row))


@router.get("")
async def list_regions(db: AsyncSession = Depends(get_db)):
    """List all regions (administrative level above district)."""
    try:
        q = text("""
            SELECT id, name
            FROM regions
            ORDER BY name
        """)
        result = await db.execute(q)
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows]}
    except OperationalError as e:
        raise HTTPException(
            status_code=503,
            detail="Database not ready.",
        ) from e


@router.get("/{region_id}/roads")
async def list_region_roads(
    region_id: UUID,
    limit: int = 1000,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    """List road segments in districts of this region."""
    q = text("""
        SELECT r.id, r.road_id, r.segment_code, r.road_name, r.road_number, r.road_class,
               r.ownership, r.length_m, r.surface_type, ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        JOIN districts d ON r.district_id = d.id
        WHERE d.region_id = :region_id
        ORDER BY r.segment_code
        LIMIT :limit OFFSET :offset
    """)
    result = await db.execute(
        q, {"region_id": str(region_id), "limit": limit, "offset": offset}
    )
    rows = result.mappings().all()
    return {"items": [_row_to_item(row) for row in rows], "region_id": str(region_id)}


@router.get("/{region_id}/statistics")
async def get_region_statistics(region_id: UUID, db: AsyncSession = Depends(get_db)):
    """Road stats summary for a region."""
    q = text("""
        SELECT COUNT(*) AS total_segments, COALESCE(SUM(r.length_m), 0) AS total_length_m
        FROM road_segments r
        JOIN districts d ON r.district_id = d.id
        WHERE d.region_id = :region_id
    """)
    result = await db.execute(q, {"region_id": str(region_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Region not found")
    q2 = text("""
        SELECT r.road_class, COUNT(*) AS count, COALESCE(SUM(r.length_m), 0) AS length_m
        FROM road_segments r
        JOIN districts d ON r.district_id = d.id
        WHERE d.region_id = :region_id
        GROUP BY r.road_class
    """)
    result2 = await db.execute(q2, {"region_id": str(region_id)})
    by_class = [dict(r) for r in result2.mappings().all()]
    return {
        "region_id": str(region_id),
        "total_segments": row["total_segments"],
        "total_length_m": float(row["total_length_m"]) if row["total_length_m"] else 0,
        "by_road_class": by_class,
    }

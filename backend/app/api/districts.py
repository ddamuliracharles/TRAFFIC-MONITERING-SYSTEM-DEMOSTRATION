from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/districts", tags=["districts"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):  # UUID
            d[k] = str(v)
    return d


@router.get("")
async def list_districts(
    region_id: UUID | None = Query(None, description="Filter by region UUID"),
    db: AsyncSession = Depends(get_db),
):
    """List all districts, optionally filtered by region."""
    try:
        if region_id:
            q = text("""
                SELECT id, name, district_code, region_id
                FROM districts
                WHERE region_id = :region_id
                ORDER BY name
            """)
            result = await db.execute(q, {"region_id": str(region_id)})
        else:
            q = text("""
                SELECT id, name, district_code, region_id
                FROM districts
                ORDER BY name
            """)
            result = await db.execute(q)
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows]}
    except OperationalError as e:
        raise HTTPException(
            status_code=503,
            detail="Database not ready. Run: alembic upgrade head, then load seed data (see infrastructure/init-db/README.md).",
        ) from e


@router.get("/geojson")
async def get_districts_geojson(db: AsyncSession = Depends(get_db)):
    """Return all districts with geometry as a GeoJSON FeatureCollection for the map and offline cache."""
    try:
        q = text("""
            SELECT id, name, district_code, region_id,
                   ST_AsGeoJSON(geometry)::json AS geometry
            FROM districts
            WHERE geometry IS NOT NULL
            ORDER BY name
        """)
        result = await db.execute(q)
        rows = result.mappings().all()
        features = []
        for row in rows:
            features.append({
                "type": "Feature",
                "properties": {
                    "id": str(row["id"]),
                    "name": row["name"] or "",
                    "district_code": row["district_code"] or "",
                    "region_id": str(row["region_id"]) if row["region_id"] else None,
                },
                "geometry": row["geometry"],
            })
        return {"type": "FeatureCollection", "features": features}
    except OperationalError as e:
        raise HTTPException(
            status_code=503,
            detail="Database not ready.",
        ) from e


@router.get("/{district_id}")
async def get_district(
    district_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get a single district by ID with boundary geometry (GeoJSON)."""
    q = text("""
        SELECT
            id,
            name,
            district_code,
            region_id,
            ST_AsGeoJSON(geometry)::json AS geometry
        FROM districts
        WHERE id = :district_id
    """)
    result = await db.execute(q, {"district_id": str(district_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="District not found")
    return dict(row)


@router.get("/{district_id}/roads")
async def list_district_roads(
    district_id: UUID,
    limit: int = 500,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    """List all road segments in a district (GeoJSON-friendly)."""
    q = text("""
        SELECT
            r.id,
            r.road_id,
            r.segment_code,
            r.road_name,
            r.road_number,
            r.road_class,
            r.ownership,
            r.length_m,
            r.surface_type,
            ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        WHERE r.district_id = :district_id
        ORDER BY r.segment_code
        LIMIT :limit OFFSET :offset
    """)
    result = await db.execute(
        q,
        {"district_id": str(district_id), "limit": limit, "offset": offset},
    )
    rows = result.mappings().all()
    return {"items": [dict(row) for row in rows], "district_id": str(district_id)}


@router.get("/{district_id}/statistics")
async def get_district_statistics(
    district_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Road stats summary for a district."""
    q = text("""
        SELECT
            COUNT(*) AS total_segments,
            COALESCE(SUM(r.length_m), 0) AS total_length_m,
            COUNT(DISTINCT r.road_class) AS road_classes_count
        FROM road_segments r
        WHERE r.district_id = :district_id
    """)
    result = await db.execute(q, {"district_id": str(district_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="District not found")

    q2 = text("""
        SELECT road_class, COUNT(*) AS count, COALESCE(SUM(length_m), 0) AS length_m
        FROM road_segments
        WHERE district_id = :district_id
        GROUP BY road_class
    """)
    result2 = await db.execute(q2, {"district_id": str(district_id)})
    by_class = [dict(r) for r in result2.mappings().all()]

    return {
        "district_id": str(district_id),
        "total_segments": row["total_segments"],
        "total_length_m": float(row["total_length_m"]) if row["total_length_m"] else 0,
        "by_road_class": by_class,
    }

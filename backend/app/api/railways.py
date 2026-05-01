from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/railways", tags=["railways"])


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


@router.get("/geojson")
async def railways_geojson(
    district_id: str | None = Query(None, description="Filter by district UUID"),
    bbox: str | None = Query(None, description="min_lon,min_lat,max_lon,max_lat"),
    limit: int = Query(2000, ge=1, le=10000),
    db: AsyncSession = Depends(get_db),
):
    """Return railway segments as GeoJSON FeatureCollection for map display. All params optional."""
    conditions = ["1=1"]
    params: dict = {"limit": limit}
    did = _valid_uuid(district_id)
    if did:
        conditions.append("district_id = :district_id")
        params["district_id"] = did
    if bbox:
        try:
            parts = [float(x.strip()) for x in bbox.split(",")]
            if len(parts) == 4:
                conditions.append(
                    "geometry && ST_MakeEnvelope(:minx, :miny, :maxx, :maxy, 4326)"
                )
                params["minx"], params["miny"], params["maxx"], params["maxy"] = parts
        except (ValueError, TypeError):
            pass
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT id, line_name, segment_code, gauge_mm, track_type,
               operational_status, ownership,
               ST_AsGeoJSON(geometry)::json AS geometry
        FROM railway_segments
        WHERE {where}
        ORDER BY segment_code
        LIMIT :limit
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        features = []
        for row in rows:
            r = _row_to_item(dict(row))
            geom = r.pop("geometry", None)
            if not geom:
                continue
            features.append({
                "type": "Feature",
                "id": r.get("id"),
                "properties": r,
                "geometry": geom,
            })
        return {"type": "FeatureCollection", "features": features}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("")
async def list_railways(
    limit: int = Query(500, ge=1, le=2000),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List railway segments with geometry for map display."""
    q = text("""
        SELECT
            id,
            line_name,
            segment_code,
            gauge_mm,
            track_type,
            operational_status,
            ownership,
            ST_AsGeoJSON(geometry)::json AS geometry
        FROM railway_segments
        ORDER BY segment_code
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, {"limit": limit, "offset": offset})
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows], "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(
            status_code=503,
            detail="Database not ready. Run: alembic upgrade head, then load seed data.",
        ) from e

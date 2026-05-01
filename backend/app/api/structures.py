"""Structures (bridges, culverts, etc.) API — GeoJSON for map."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/structures", tags=["structures"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


@router.get("/geojson")
async def structures_geojson(
    district_id: UUID | None = Query(None),
    bbox: str | None = Query(None),
    limit: int = Query(1000, ge=1, le=5000),
    db: AsyncSession = Depends(get_db),
):
    """Return structures with coordinates as GeoJSON FeatureCollection (points)."""
    conditions = ["s.coordinates IS NOT NULL"]
    params = {"limit": limit}
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    if bbox:
        try:
            parts = [float(x.strip()) for x in bbox.split(",")]
            if len(parts) == 4:
                conditions.append("s.coordinates && ST_MakeEnvelope(:minx, :miny, :maxx, :maxy, 4326)")
                params["minx"], params["miny"], params["maxx"], params["maxy"] = parts
        except (ValueError, TypeError):
            pass
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT s.id, s.structure_type, s.name, s.road_segment_id,
               ST_AsGeoJSON(s.coordinates)::json AS geometry
        FROM structures s
        JOIN road_segments r ON r.id = s.road_segment_id
        WHERE {where}
        ORDER BY s.structure_type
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

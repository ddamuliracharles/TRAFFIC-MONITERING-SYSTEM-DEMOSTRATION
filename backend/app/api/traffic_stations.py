"""Traffic count stations as GeoJSON points for map."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/traffic-stations", tags=["traffic_stations"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


@router.get("/geojson")
async def traffic_stations_geojson(
    district_id: UUID | None = Query(None),
    limit: int = Query(500, ge=1, le=2000),
    db: AsyncSession = Depends(get_db),
):
    """Return traffic count locations as GeoJSON points (use segment centroid if coordinates null)."""
    conditions = ["1=1"]
    params = {"limit": limit}
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT tc.id, tc.segment_id, tc.count_year, tc.aadt,
               COALESCE(
                 ST_AsGeoJSON(tc.coordinates)::json,
                 ST_AsGeoJSON(ST_LineInterpolatePoint(r.geometry, 0.5))::json
               ) AS geometry
        FROM traffic_counts tc
        JOIN road_segments r ON r.id = tc.segment_id
        WHERE {where}
        ORDER BY tc.count_year DESC NULLS LAST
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

"""Railway stations: GeoJSON for map, list, get, create."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/railway-stations", tags=["railway_stations"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


class RailwayStationCreate(BaseModel):
    station_name: str
    district_id: UUID | None = None
    sub_county_id: UUID | None = None
    platform_length_m: int | None = None
    platform_count: int | None = None
    operational_status: str | None = None
    last_rehabilitation_year: int | None = None


@router.get("/geojson")
async def railway_stations_geojson(
    district_id: UUID | None = Query(None),
    limit: int = Query(500, ge=1, le=2000),
    db: AsyncSession = Depends(get_db),
):
    """Return railway stations as GeoJSON points for map."""
    conditions = ["coordinates IS NOT NULL"]
    params: dict = {"limit": limit}
    if district_id:
        conditions.append("district_id = :district_id")
        params["district_id"] = str(district_id)
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT id, station_name, district_id, operational_status, platform_count,
               ST_AsGeoJSON(coordinates)::json AS geometry
        FROM railway_stations
        WHERE {where}
        ORDER BY station_name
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
async def list_railway_stations(
    district_id: UUID | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List railway stations."""
    conditions = ["1=1"]
    params: dict = {"limit": limit, "offset": offset}
    if district_id:
        conditions.append("rs.district_id = :district_id")
        params["district_id"] = str(district_id)
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT rs.id, rs.station_name, rs.district_id, rs.sub_county_id, rs.platform_length_m,
               rs.platform_count, rs.operational_status, rs.last_rehabilitation_year,
               d.name AS district_name
        FROM railway_stations rs
        LEFT JOIN districts d ON rs.district_id = d.id
        WHERE {where}
        ORDER BY rs.station_name
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        items = [_row_to_item(dict(r)) for r in rows]
        q_count = text(f"SELECT COUNT(*) AS total FROM railway_stations rs WHERE {where}")
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] if count_row else 0
        return {"items": items, "total": total, "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/{station_id}")
async def get_railway_station(
    station_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get a single railway station by id."""
    q = text("""
        SELECT rs.id, rs.station_name, rs.district_id, rs.sub_county_id, rs.platform_length_m,
               rs.platform_count, rs.operational_status, rs.last_rehabilitation_year, rs.facilities,
               ST_AsGeoJSON(rs.coordinates)::json AS geometry, d.name AS district_name
        FROM railway_stations rs
        LEFT JOIN districts d ON rs.district_id = d.id
        WHERE rs.id = :id
    """)
    result = await db.execute(q, {"id": str(station_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Railway station not found.")
    return _row_to_item(dict(row))


class RailwayStationUpdate(BaseModel):
    station_name: str | None = None
    district_id: UUID | None = None
    sub_county_id: UUID | None = None
    platform_length_m: int | None = None
    platform_count: int | None = None
    operational_status: str | None = None
    last_rehabilitation_year: int | None = None


@router.patch("/{station_id}")
async def update_railway_station(
    station_id: UUID,
    body: RailwayStationUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a railway station (partial)."""
    updates = []
    params: dict = {"id": str(station_id)}
    if body.station_name is not None:
        updates.append("station_name = :station_name")
        params["station_name"] = body.station_name
    if body.district_id is not None:
        updates.append("district_id = :district_id")
        params["district_id"] = str(body.district_id) if body.district_id else None
    if body.sub_county_id is not None:
        updates.append("sub_county_id = :sub_county_id")
        params["sub_county_id"] = str(body.sub_county_id) if body.sub_county_id else None
    if body.platform_length_m is not None:
        updates.append("platform_length_m = :platform_length_m")
        params["platform_length_m"] = body.platform_length_m
    if body.platform_count is not None:
        updates.append("platform_count = :platform_count")
        params["platform_count"] = body.platform_count
    if body.operational_status is not None:
        updates.append("operational_status = :operational_status")
        params["operational_status"] = body.operational_status
    if body.last_rehabilitation_year is not None:
        updates.append("last_rehabilitation_year = :last_rehabilitation_year")
        params["last_rehabilitation_year"] = body.last_rehabilitation_year
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update.")
    q = text(f"""
        UPDATE railway_stations SET {", ".join(updates)}
        WHERE id = :id
        RETURNING id, station_name, district_id, sub_county_id, platform_length_m, platform_count, operational_status, last_rehabilitation_year
    """)
    try:
        result = await db.execute(q, params)
        row = result.mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="Railway station not found.")
        await db.commit()
        return _row_to_item(dict(row))
    except OperationalError as e:
        await db.rollback()
        raise HTTPException(status_code=503, detail="Database error.") from e


@router.post("")
async def create_railway_station(
    body: RailwayStationCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a railway station (without coordinates; add via PATCH or separate endpoint)."""
    q = text("""
        INSERT INTO railway_stations (station_name, district_id, sub_county_id, platform_length_m, platform_count, operational_status, last_rehabilitation_year)
        VALUES (:station_name, :district_id, :sub_county_id, :platform_length_m, :platform_count, :operational_status, :last_rehabilitation_year)
        RETURNING id, station_name, district_id, sub_county_id, platform_length_m, platform_count, operational_status, last_rehabilitation_year, created_at
    """)
    params = {
        "station_name": body.station_name,
        "district_id": str(body.district_id) if body.district_id else None,
        "sub_county_id": str(body.sub_county_id) if body.sub_county_id else None,
        "platform_length_m": body.platform_length_m,
        "platform_count": body.platform_count,
        "operational_status": body.operational_status,
        "last_rehabilitation_year": body.last_rehabilitation_year,
    }
    try:
        result = await db.execute(q, params)
        row = result.mappings().first()
        await db.commit()
        return _row_to_item(dict(row))
    except OperationalError as e:
        await db.rollback()
        raise HTTPException(status_code=503, detail="Database error.") from e

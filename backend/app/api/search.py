"""Full-text search across roads and admin places."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/search", tags=["search"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


@router.get("")
async def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Search roads (by name, number, segment_code) and places (districts, sub_counties, parishes, villages). Returns grouped results with bbox for map zoom."""
    term = f"%{q.strip()}%"
    try:
        roads_q = text("""
            SELECT r.id, r.road_name, r.road_number, r.segment_code,
                   d.name AS district_name, reg.name AS region_name,
                   ST_AsGeoJSON(ST_Envelope(r.geometry))::json AS bbox_geojson
            FROM road_segments r
            LEFT JOIN districts d ON r.district_id = d.id
            LEFT JOIN regions reg ON r.region_id = reg.id
            WHERE (
                r.road_name ILIKE :term
                OR r.road_number ILIKE :term
                OR r.segment_code ILIKE :term
            )
            LIMIT :limit
        """)
        roads_result = await db.execute(roads_q, {"term": term, "limit": limit})
        roads = [_row_to_item(dict(r)) for r in roads_result.mappings().all()]

        places: list = []
        districts_q = text("""
            SELECT id, name, 'district' AS type, reg.name AS region_name, NULL AS district_name,
                   ST_AsGeoJSON(ST_Envelope(d.geometry))::json AS bbox_geojson
            FROM districts d
            LEFT JOIN regions reg ON d.region_id = reg.id
            WHERE d.name ILIKE :term
            LIMIT 5
        """)
        dr = await db.execute(districts_q, {"term": term})
        for row in dr.mappings().all():
            places.append(_row_to_item(dict(row)))

        sub_q = text("""
            SELECT sc.id, sc.name, 'sub_county' AS type, d.name AS district_name, NULL AS region_name,
                   ST_AsGeoJSON(ST_Envelope(sc.geometry))::json AS bbox_geojson
            FROM sub_counties sc
            LEFT JOIN districts d ON sc.county_id IN (SELECT id FROM counties WHERE district_id = d.id)
            LEFT JOIN counties c ON sc.county_id = c.id
            LEFT JOIN districts d2 ON c.district_id = d2.id
            WHERE sc.name ILIKE :term
            LIMIT 5
        """)
        sub_q2 = text("""
            SELECT sc.id, sc.name, 'sub_county' AS type, d.name AS district_name, NULL AS region_name,
                   ST_AsGeoJSON(ST_Envelope(sc.geometry))::json AS bbox_geojson
            FROM sub_counties sc
            JOIN counties c ON sc.county_id = c.id
            JOIN districts d ON c.district_id = d.id
            WHERE sc.name ILIKE :term
            LIMIT 5
        """)
        sr = await db.execute(sub_q2, {"term": term})
        for row in sr.mappings().all():
            places.append(_row_to_item(dict(row)))

        parish_q = text("""
            SELECT p.id, p.name, 'parish' AS type, d.name AS district_name, NULL AS region_name,
                   ST_AsGeoJSON(ST_Envelope(p.geometry))::json AS bbox_geojson
            FROM parishes p
            JOIN sub_counties sc ON p.sub_county_id = sc.id
            JOIN counties c ON sc.county_id = c.id
            JOIN districts d ON c.district_id = d.id
            WHERE p.name ILIKE :term
            LIMIT 5
        """)
        pr = await db.execute(parish_q, {"term": term})
        for row in pr.mappings().all():
            places.append(_row_to_item(dict(row)))

        village_q = text("""
            SELECT v.id, v.name, 'village' AS type, d.name AS district_name, p.name AS parish_name,
                   ST_AsGeoJSON(v.coordinates)::json AS bbox_geojson
            FROM villages v
            JOIN parishes p ON v.parish_id = p.id
            JOIN sub_counties sc ON p.sub_county_id = sc.id
            JOIN counties c ON sc.county_id = c.id
            JOIN districts d ON c.district_id = d.id
            WHERE v.name ILIKE :term
            LIMIT 5
        """)
        vr = await db.execute(village_q, {"term": term})
        for row in vr.mappings().all():
            places.append(_row_to_item(dict(row)))

        return {"roads": roads, "places": places}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e

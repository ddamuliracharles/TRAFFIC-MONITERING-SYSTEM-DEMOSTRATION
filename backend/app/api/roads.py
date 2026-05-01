from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/roads", tags=["roads"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


@router.get("")
async def list_roads(
    district_id: UUID | None = Query(None, description="Filter by district"),
    road_class: str | None = Query(None, description="Filter by road class (A, B, C, D, Urban, Village)"),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List road segments with optional filters. Returns GeoJSON for map display."""
    conditions = ["1=1"]
    params = {"limit": limit, "offset": offset}
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    if road_class:
        conditions.append("r.road_class = :road_class")
        params["road_class"] = road_class

    where = " AND ".join(conditions)
    q = text(f"""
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
            r.district_id,
            d.name AS district_name,
            ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE {where}
        ORDER BY r.segment_code
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        return {"items": [_row_to_item(row) for row in rows], "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(
            status_code=503,
            detail="Database not ready. Run: alembic upgrade head, then load seed data (see infrastructure/init-db/README.md).",
        ) from e


def _valid_uuid(s: str | None) -> str | None:
    """Return string if valid UUID, else None."""
    if not s or not s.strip():
        return None
    try:
        UUID(s.strip())
        return s.strip()
    except (ValueError, TypeError):
        return None


@router.get("/geojson")
async def roads_geojson(
    district_id: str | None = Query(None, description="Filter by district UUID"),
    region_id: str | None = Query(None, description="Filter by region UUID"),
    county_id: str | None = Query(None, description="Filter by county UUID"),
    sub_county_id: str | None = Query(None, description="Filter by sub-county UUID"),
    parish_id: str | None = Query(None, description="Filter by parish UUID"),
    road_class: str | None = Query(None),
    bbox: str | None = Query(None, description="min_lon,min_lat,max_lon,max_lat"),
    limit: int = Query(5000, ge=1, le=50000),
    db: AsyncSession = Depends(get_db),
):
    """Return road segments as GeoJSON FeatureCollection for map display. Includes pci_score (latest survey) and flood_risk. All filter params are optional."""
    conditions = ["1=1"]
    params: dict = {"limit": limit}
    did = _valid_uuid(district_id)
    if did:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = did
    rid = _valid_uuid(region_id)
    if rid:
        conditions.append("r.district_id IN (SELECT id FROM districts WHERE region_id = :region_id)")
        params["region_id"] = rid
    cid = _valid_uuid(county_id)
    if cid:
        conditions.append("r.county_id = :county_id")
        params["county_id"] = cid
    sid = _valid_uuid(sub_county_id)
    if sid:
        conditions.append("r.sub_county_id = :sub_county_id")
        params["sub_county_id"] = sid
    pid = _valid_uuid(parish_id)
    if pid:
        conditions.append("r.parish_id = :parish_id")
        params["parish_id"] = pid
    if road_class:
        conditions.append("r.road_class = :road_class")
        params["road_class"] = road_class
    if bbox:
        try:
            parts = [float(x.strip()) for x in bbox.split(",")]
            if len(parts) == 4:
                conditions.append(
                    "r.geometry && ST_MakeEnvelope(:minx, :miny, :maxx, :maxy, 4326)"
                )
                params["minx"], params["miny"], params["maxx"], params["maxy"] = parts
        except (ValueError, TypeError):
            pass
    where = " AND ".join(conditions)
    q = text(f"""
        WITH latest_pci AS (
            SELECT DISTINCT ON (segment_id) segment_id, pci_score
            FROM condition_surveys
            ORDER BY segment_id, survey_date DESC
        )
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
            r.flood_risk,
            lp.pci_score,
            ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        LEFT JOIN latest_pci lp ON lp.segment_id = r.id
        WHERE {where}
        ORDER BY r.segment_code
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
            pci = r.pop("pci_score", None)
            features.append({
                "type": "Feature",
                "id": r.get("id"),
                "properties": {
                    **{k: v for k, v in r.items() if v is not None},
                    "pci_score": pci,
                },
                "geometry": geom,
            })
        return {"type": "FeatureCollection", "features": features}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/{segment_id}")
async def get_road(
    segment_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get a single road segment with full attributes, latest condition, maintenance summary, structures count."""
    q = text("""
        SELECT
            r.id, r.road_id, r.segment_code, r.road_name, r.road_number, r.road_class,
            r.ownership, r.length_m, r.surface_type, r.carriageway_width_m, r.number_of_lanes,
            r.shoulder_type, r.shoulder_width_m, r.terrain_class, r.max_axle_load_tonnes,
            r.district_id, r.region_id, r.sub_county_id, r.parish_id,
            r.year_constructed, r.year_last_upgraded, r.gazette_status, r.gazette_reference,
            r.flood_risk, r.months_impassable, r.soil_type,
            d.name AS district_name,
            reg.name AS region_name,
            sc.name AS sub_county_name,
            p.name AS parish_name,
            ST_AsGeoJSON(r.geometry)::json AS geometry
        FROM road_segments r
        LEFT JOIN districts d ON r.district_id = d.id
        LEFT JOIN regions reg ON r.region_id = reg.id
        LEFT JOIN sub_counties sc ON r.sub_county_id = sc.id
        LEFT JOIN parishes p ON r.parish_id = p.id
        WHERE r.id = :id
    """)
    result = await db.execute(q, {"id": str(segment_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Road segment not found")
    out = _row_to_item(dict(row))

    q_cond = text("""
        SELECT pci_score, iri_value, pothole_count, pothole_severity, rutting_depth_mm,
               cracking_percent, edge_failure_percent, surface_erosion, survey_date, surveyor_name, surveyor_org, survey_method
        FROM condition_surveys
        WHERE segment_id = :id
        ORDER BY survey_date DESC
        LIMIT 1
    """)
    r_cond = (await db.execute(q_cond, {"id": str(segment_id)})).mappings().first()
    out["latest_condition"] = _row_to_item(dict(r_cond)) if r_cond else None

    q_maint = text("""
        SELECT COUNT(*) AS total, intervention_type, completion_date, contractor_name
        FROM maintenance_interventions
        WHERE segment_id = :id
        GROUP BY id, intervention_type, completion_date, contractor_name
        ORDER BY completion_date DESC NULLS LAST
        LIMIT 1
    """)
    # Get count and last intervention separately
    q_count = text("SELECT COUNT(*) AS total FROM maintenance_interventions WHERE segment_id = :id")
    count_row = (await db.execute(q_count, {"id": str(segment_id)})).mappings().first()
    out["maintenance_count"] = count_row["total"] if count_row else 0
    q_last = text("""
        SELECT intervention_type, completion_date, contractor_name
        FROM maintenance_interventions WHERE segment_id = :id
        ORDER BY completion_date DESC NULLS LAST LIMIT 1
    """)
    last_maint = (await db.execute(q_last, {"id": str(segment_id)})).mappings().first()
    out["last_maintenance"] = _row_to_item(dict(last_maint)) if last_maint else None

    q_struct = text("""
        SELECT structure_type, COUNT(*) AS cnt
        FROM structures WHERE road_segment_id = :id AND structure_type IS NOT NULL
        GROUP BY structure_type
    """)
    struct_rows = (await db.execute(q_struct, {"id": str(segment_id)})).mappings().all()
    out["structures"] = {"bridges": 0, "culverts": 0}
    for s in struct_rows:
        if s["structure_type"] == "Bridge":
            out["structures"]["bridges"] = s["cnt"]
        elif s["structure_type"] == "Culvert":
            out["structures"]["culverts"] = s["cnt"]

    return out

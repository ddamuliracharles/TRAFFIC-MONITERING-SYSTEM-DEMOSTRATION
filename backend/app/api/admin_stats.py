"""Unified admin-level statistics for the Key Stats panel."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/admin-stats", tags=["admin_stats"])

ROAD_CLASS_LABELS = {
    "A": "Class A (National)",
    "B": "Class B (Regional)",
    "C": "Class C (District)",
    "D": "Class D (Community)",
    "Urban": "Urban Streets",
    "Village": "Village Tracks",
}

PAVED_SURFACES = ("Tarmac", "Concrete", "Asphalt", "Paved")


def _scope_filter(level: str, scope_id: str | None) -> tuple[str, dict]:
    """Return (WHERE fragment for road_segments r, params dict)."""
    if level == "country" or not scope_id:
        return "1=1", {}
    params = {"scope_id": scope_id}
    if level == "region":
        return "r.district_id IN (SELECT id FROM districts WHERE region_id = :scope_id)", params
    if level == "district":
        return "r.district_id = :scope_id", params
    if level == "county":
        return "r.county_id = :scope_id", params
    if level == "sub_county":
        return "r.sub_county_id = :scope_id", params
    if level == "parish":
        return "r.parish_id = :scope_id", params
    return "1=1", {}


@router.get("")
async def get_admin_stats(
    level: str = Query("country", description="country | region | district | county | sub_county | parish"),
    id: str | None = Query(None, description="Admin unit ID (required except for country)"),
    db: AsyncSession = Depends(get_db),
):
    """Full statistics for the Key Stats panel at any admin level. All params optional; level defaults to country."""
    if level != "country" and not (id and str(id).strip()):
        raise HTTPException(status_code=400, detail="id required for non-country level")
    scope_id = str(id).strip() if id and str(id).strip() else None
    where_roads, params = _scope_filter(level, scope_id)

    try:
        # Totals
        q_totals = text(f"""
            SELECT COUNT(*) AS total_segments, COALESCE(SUM(r.length_m), 0) AS total_length_m
            FROM road_segments r WHERE {where_roads}
        """)
        r_totals = (await db.execute(q_totals, params)).mappings().first()
        total_segments = r_totals["total_segments"] or 0
        total_length_m = float(r_totals["total_length_m"] or 0)

        # By road class (with labels)
        q_class = text(f"""
            SELECT road_class, COUNT(*) AS count, COALESCE(SUM(length_m), 0) AS length_m
            FROM road_segments r WHERE {where_roads}
            GROUP BY road_class ORDER BY road_class
        """)
        rows_class = (await db.execute(q_class, params)).mappings().all()
        by_road_class = [
            {
                "road_class": r["road_class"],
                "label": ROAD_CLASS_LABELS.get(r["road_class"], r["road_class"]),
                "count": r["count"],
                "length_m": float(r["length_m"] or 0),
            }
            for r in rows_class
        ]

        # By surface: paved vs unpaved
        q_surface = text(f"""
            SELECT
                COALESCE(SUM(CASE WHEN r.surface_type = ANY(:paved) THEN r.length_m ELSE 0 END), 0) AS paved_m,
                COALESCE(SUM(r.length_m), 0) AS total_m
            FROM road_segments r WHERE {where_roads}
        """)
        params_surf = {**params, "paved": list(PAVED_SURFACES)}
        r_surf = (await db.execute(q_surface, params_surf)).mappings().first()
        total_m = float(r_surf["total_m"] or 0)
        paved_m = float(r_surf["paved_m"] or 0)
        unpaved_m = total_m - paved_m
        by_surface = {
            "paved_km": round(paved_m / 1000, 1),
            "paved_pct": round(100 * paved_m / total_m, 0) if total_m else 0,
            "unpaved_km": round(unpaved_m / 1000, 1),
            "unpaved_pct": round(100 * unpaved_m / total_m, 0) if total_m else 0,
        }

        # Condition (from latest survey per segment in scope)
        q_cond = text(f"""
            WITH latest_survey AS (
                SELECT DISTINCT ON (segment_id) segment_id, pci_score, survey_date
                FROM condition_surveys
                ORDER BY segment_id, survey_date DESC
            )
            SELECT
                COUNT(*) AS surveyed_count,
                AVG(ls.pci_score) AS avg_pci,
                COUNT(*) FILTER (WHERE ls.pci_score >= 71) AS good_count,
                COUNT(*) FILTER (WHERE ls.pci_score BETWEEN 56 AND 70) AS fair_count,
                COUNT(*) FILTER (WHERE ls.pci_score < 56) AS poor_count
            FROM road_segments r
            JOIN latest_survey ls ON ls.segment_id = r.id
            WHERE {where_roads}
        """)
        r_cond = (await db.execute(q_cond, params)).mappings().first()
        surveyed = r_cond["surveyed_count"] or 0
        cond_total = surveyed or 1
        condition = {
            "avg_pci": round(float(r_cond["avg_pci"] or 0), 0),
            "good_pct": round(100 * (r_cond["good_count"] or 0) / cond_total, 0),
            "fair_pct": round(100 * (r_cond["fair_count"] or 0) / cond_total, 0),
            "poor_pct": round(100 * (r_cond["poor_count"] or 0) / cond_total, 0),
            "surveyed_count": surveyed,
        }

        # Structures (bridges, culverts) in scope
        q_struct = text(f"""
            SELECT structure_type, COUNT(*) AS cnt
            FROM structures s
            JOIN road_segments r ON r.id = s.road_segment_id
            WHERE {where_roads} AND s.structure_type IS NOT NULL
            GROUP BY structure_type
        """)
        rows_struct = (await db.execute(q_struct, params)).mappings().all()
        struct_map = {r["structure_type"]: r["cnt"] for r in rows_struct}
        structures = {
            "bridges": struct_map.get("Bridge", 0),
            "culverts": struct_map.get("Culvert", 0),
        }

        # Railways in scope
        if level == "country":
            rail_where = "1=1"
            rail_params = {}
        elif level == "district":
            rail_where = "district_id = :scope_id"
            rail_params = {"scope_id": scope_id}
        elif level == "sub_county":
            rail_where = "sub_county_id = :scope_id"
            rail_params = {"scope_id": scope_id}
        elif level == "region":
            rail_where = "district_id IN (SELECT id FROM districts WHERE region_id = :scope_id)"
            rail_params = {"scope_id": scope_id}
        else:
            rail_where = "1=0"
            rail_params = {}
        q_rail = text(f"""
            SELECT
                COALESCE(SUM(ST_Length(geometry::geography)), 0) AS total_m,
                COALESCE(SUM(ST_Length(geometry::geography)) FILTER (WHERE operational_status = 'Operational'), 0) AS operational_m
            FROM railway_segments
            WHERE {rail_where}
        """)
        r_rail = (await db.execute(q_rail, rail_params)).mappings().first()
        rail_total_m = float(r_rail["total_m"] or 0)
        rail_op_m = float(r_rail["operational_m"] or 0)
        railways = {
            "total_km": round(rail_total_m / 1000, 1),
            "operational_km": round(rail_op_m / 1000, 1),
        }

        # Last data update (max updated_at from roads, max survey_date)
        where_roads_r2 = where_roads.replace("r.", "r2.")
        q_last = text(f"""
            SELECT MAX(r.updated_at) AS road_updated
            FROM road_segments r WHERE {where_roads}
        """)
        r_last = (await db.execute(q_last, params)).mappings().first()
        road_updated = r_last["road_updated"]
        q_survey = text(f"""
            SELECT MAX(cs.survey_date) AS last_survey
            FROM condition_surveys cs
            JOIN road_segments r2 ON r2.id = cs.segment_id
            WHERE {where_roads_r2}
        """)
        r_survey = (await db.execute(q_survey, params)).mappings().first()
        last_survey = r_survey["last_survey"]
        road_d = getattr(road_updated, "date", lambda: road_updated)() if road_updated else None
        last_updated = max(
            (d for d in [road_d, last_survey] if d is not None),
            default=None,
            key=lambda d: d.isoformat() if d else ""
        )
        last_data_update = last_updated.isoformat() if last_updated else None

        return {
            "level": level,
            "scope_id": scope_id,
            "total_segments": total_segments,
            "total_length_m": total_length_m,
            "by_road_class": by_road_class,
            "by_surface": by_surface,
            "condition": condition,
            "structures": structures,
            "railways": railways,
            "last_data_update": last_data_update,
        }
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e

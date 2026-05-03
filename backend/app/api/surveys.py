"""Condition surveys: submit, list, and pending (unsurveyed) segments."""
from uuid import UUID
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/surveys", tags=["surveys"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
        elif hasattr(v, "isoformat"):
            d[k] = v.isoformat() if v else None
    return d


class SurveyCreate(BaseModel):
    segment_id: UUID
    survey_date: date
    pci_score: int | None = Field(None, ge=0, le=100)
    iri_value: float | None = None
    pothole_count: int | None = None
    pothole_severity: str | None = None
    rutting_depth_mm: float | None = None
    cracking_percent: float | None = None
    edge_failure_percent: float | None = None
    surface_erosion: str | None = None
    surveyor_name: str | None = None
    surveyor_org: str | None = None
    survey_method: str | None = None
    survey_notes: str | None = None


@router.post("")
async def create_survey(
    body: SurveyCreate,
    db: AsyncSession = Depends(get_db),
):
    """Submit a new condition survey for a road segment."""
    # Verify segment exists
    q_seg = text("SELECT id FROM road_segments WHERE id = :id")
    r_seg = (await db.execute(q_seg, {"id": str(body.segment_id)})).mappings().first()
    if not r_seg:
        raise HTTPException(status_code=404, detail="Segment not found")
    q = text("""
        INSERT INTO condition_surveys (
            segment_id, survey_date, pci_score, iri_value, pothole_count, pothole_severity,
            rutting_depth_mm, cracking_percent, edge_failure_percent, surface_erosion,
            surveyor_name, surveyor_org, survey_method, survey_notes
        ) VALUES (
            :segment_id, :survey_date, :pci_score, :iri_value, :pothole_count, :pothole_severity,
            :rutting_depth_mm, :cracking_percent, :edge_failure_percent, :surface_erosion,
            :surveyor_name, :surveyor_org, :survey_method, :survey_notes
        )
        RETURNING id, segment_id, survey_date, pci_score, iri_value, pothole_count, pothole_severity,
                  rutting_depth_mm, cracking_percent, edge_failure_percent, surface_erosion,
                  surveyor_name, surveyor_org, survey_method, survey_notes, created_at
    """)
    params = {
        "segment_id": str(body.segment_id),
        "survey_date": body.survey_date.isoformat(),
        "pci_score": body.pci_score,
        "iri_value": body.iri_value,
        "pothole_count": body.pothole_count,
        "pothole_severity": body.pothole_severity,
        "rutting_depth_mm": body.rutting_depth_mm,
        "cracking_percent": body.cracking_percent,
        "edge_failure_percent": body.edge_failure_percent,
        "surface_erosion": body.surface_erosion,
        "surveyor_name": body.surveyor_name,
        "surveyor_org": body.surveyor_org,
        "survey_method": body.survey_method,
        "survey_notes": body.survey_notes,
    }
    try:
        result = await db.execute(q, params)
        row = result.mappings().first()
        await db.commit()
        return _row_to_item(dict(row))
    except OperationalError as e:
        await db.rollback()
        raise HTTPException(status_code=503, detail="Database error.") from e


@router.get("")
async def list_surveys(
    segment_id: UUID | None = Query(None, description="Filter by segment"),
    district_id: UUID | None = Query(None, description="Filter by district"),
    from_date: str | None = Query(None, description="From date YYYY-MM-DD"),
    to_date: str | None = Query(None, description="To date YYYY-MM-DD"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List condition surveys with optional filters."""
    conditions = ["1=1"]
    params: dict = {"limit": limit, "offset": offset}
    if segment_id:
        conditions.append("cs.segment_id = :segment_id")
        params["segment_id"] = str(segment_id)
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    if from_date:
        conditions.append("cs.survey_date >= :from_date")
        params["from_date"] = from_date
    if to_date:
        conditions.append("cs.survey_date <= :to_date")
        params["to_date"] = to_date
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT cs.id, cs.segment_id, cs.survey_date, cs.pci_score, cs.iri_value,
               cs.pothole_count, cs.pothole_severity, cs.rutting_depth_mm, cs.cracking_percent,
               cs.edge_failure_percent, cs.surface_erosion, cs.surveyor_name, cs.surveyor_org,
               cs.survey_method, cs.survey_notes, cs.created_at,
               r.segment_code, r.road_name, r.road_class, d.name AS district_name
        FROM condition_surveys cs
        JOIN road_segments r ON r.id = cs.segment_id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE {where}
        ORDER BY cs.survey_date DESC, cs.created_at DESC
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        items = [_row_to_item(dict(r)) for r in rows]
        q_count = text(f"""
            SELECT COUNT(*) AS total FROM condition_surveys cs
            JOIN road_segments r ON r.id = cs.segment_id
            WHERE {where}
        """)
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] if count_row else 0
        return {"items": items, "total": total, "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/pending")
async def get_pending_surveys(
    district_id: UUID | None = Query(None),
    road_class: str | None = Query(None),
    days_since_survey: int = Query(365, ge=30, le=2000, description="Segments with no survey in this many days"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """Segments not surveyed recently (or never). For field survey assignment."""
    conditions = ["1=1"]
    params: dict = {"limit": limit, "offset": offset, "days_since": days_since_survey}
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    if road_class:
        conditions.append("r.road_class = :road_class")
        params["road_class"] = road_class
    where = " AND ".join(conditions)
    q = text(f"""
        WITH latest_survey AS (
            SELECT segment_id, MAX(survey_date) AS last_date
            FROM condition_surveys
            GROUP BY segment_id
        )
        SELECT r.id, r.segment_code, r.road_name, r.road_class, r.length_m,
               d.name AS district_name, ls.last_date AS last_survey_date
        FROM road_segments r
        LEFT JOIN latest_survey ls ON ls.segment_id = r.id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE {where}
        AND (ls.last_date IS NULL OR ls.last_date < CURRENT_DATE - :days_since)
        ORDER BY ls.last_date ASC NULLS FIRST, r.segment_code
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        items = [_row_to_item(dict(r)) for r in rows]
        q_count = text(f"""
            WITH latest_survey AS (
                SELECT segment_id, MAX(survey_date) AS last_date
                FROM condition_surveys GROUP BY segment_id
            )
            SELECT COUNT(*) AS total FROM road_segments r
            LEFT JOIN latest_survey ls ON ls.segment_id = r.id
            WHERE {where}
            AND (ls.last_date IS NULL OR ls.last_date < CURRENT_DATE - :days_since)
        """)
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] if count_row else 0
        return {"items": items, "total": total, "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/{survey_id}")
async def get_survey(
    survey_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get a single survey by ID."""
    q = text("""
        SELECT cs.id, cs.segment_id, cs.survey_date, cs.pci_score, cs.iri_value,
               cs.pothole_count, cs.pothole_severity, cs.rutting_depth_mm, cs.cracking_percent,
               cs.edge_failure_percent, cs.surface_erosion, cs.surveyor_name, cs.surveyor_org,
               cs.survey_method, cs.survey_notes, cs.created_at,
               r.segment_code, r.road_name, r.road_number, r.road_class, r.length_m,
               d.name AS district_name
        FROM condition_surveys cs
        JOIN road_segments r ON r.id = cs.segment_id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE cs.id = :id
    """)
    result = await db.execute(q, {"id": str(survey_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Survey not found")
    return _row_to_item(dict(row))

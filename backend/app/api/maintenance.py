"""Maintenance backlog, work orders, cost estimator, interventions CRUD."""
from uuid import UUID
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/maintenance", tags=["maintenance"])

# Unit rates UGX per km (simplified)
UNIT_RATES = {
    "Routine Grading": 8_000_000,
    "Pothole Patching": 25_000_000,
    "Regravelling": 180_000_000,
    "Resealing": 450_000_000,
    "Rehabilitation": 1_200_000_000,
    "Reconstruction": 3_500_000_000,
}


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
        elif hasattr(v, "isoformat"):
            d[k] = v.isoformat() if v else None
    return d


INTERVENTION_TYPES_LIST = list(UNIT_RATES.keys())
INTERVENTION_STATUSES = ["Planned", "Tendered", "In Progress", "Completed", "Inspected", "Defects Liability"]


class InterventionCreate(BaseModel):
    segment_id: UUID
    intervention_type: str | None = None
    intervention_subtype: str | None = None
    start_date: date | None = None
    completion_date: date | None = None
    contractor_name: str | None = None
    contract_value_ugx: int | None = None
    actual_cost_ugx: int | None = None
    funding_source: str | None = None
    works_description: str | None = None
    pre_works_pci: int | None = None
    post_works_pci: int | None = None
    supervising_engineer: str | None = None
    status: str = "Planned"


class InterventionUpdate(BaseModel):
    intervention_type: str | None = None
    intervention_subtype: str | None = None
    start_date: date | None = None
    completion_date: date | None = None
    contractor_name: str | None = None
    contract_value_ugx: int | None = None
    actual_cost_ugx: int | None = None
    funding_source: str | None = None
    works_description: str | None = None
    pre_works_pci: int | None = None
    post_works_pci: int | None = None
    supervising_engineer: str | None = None
    status: str | None = None


def _flood_risk_factor(risk: str | None) -> float:
    if not risk:
        return 1.0
    return {"Seasonal": 1.2, "High": 1.5, "Very High": 2.0}.get(risk, 1.0)


def _traffic_weight(aadt: int | None) -> float:
    if aadt is None or aadt <= 0:
        return 1.0
    return min(2.0, 1.0 + (aadt / 10000.0))


@router.get("/backlog")
async def get_backlog(
    district_id: UUID | None = Query(None),
    road_class: str | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """Segments needing work (PCI < 70 or no survey). Returns list with composite priority_score = (100-PCI) * flood_risk_factor * traffic_weight, sorted by priority descending."""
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
        WITH latest_pci AS (
            SELECT DISTINCT ON (segment_id) segment_id, pci_score, survey_date
            FROM condition_surveys ORDER BY segment_id, survey_date DESC
        ),
        latest_traffic AS (
            SELECT DISTINCT ON (segment_id) segment_id, aadt
            FROM traffic_counts WHERE aadt IS NOT NULL ORDER BY segment_id, count_year DESC
        ),
        base AS (
            SELECT r.id, r.segment_code, r.road_name, r.road_class, r.length_m, r.flood_risk,
                   d.name AS district_name, lp.pci_score, lp.survey_date, lt.aadt
            FROM road_segments r
            LEFT JOIN latest_pci lp ON lp.segment_id = r.id
            LEFT JOIN districts d ON r.district_id = d.id
            LEFT JOIN latest_traffic lt ON lt.segment_id = r.id
            WHERE {where}
            AND (lp.pci_score IS NULL OR lp.pci_score < 70)
        )
        SELECT * FROM base
        ORDER BY COALESCE(pci_score, 0) ASC
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        items = []
        for r in rows:
            row_dict = dict(r)
            pci = row_dict.get("pci_score")
            pci_val = int(pci) if pci is not None else 0
            flood = _flood_risk_factor(row_dict.get("flood_risk"))
            aadt = row_dict.get("aadt")
            aadt_int = int(aadt) if aadt is not None else None
            traffic = _traffic_weight(aadt_int)
            priority_score = round((100 - pci_val) * flood * traffic, 2)
            out = _row_to_item(row_dict)
            out["priority_score"] = priority_score
            items.append(out)
        items.sort(key=lambda x: -x["priority_score"])
        q_count = text(f"""
            WITH latest_pci AS (
                SELECT DISTINCT ON (segment_id) segment_id, pci_score
                FROM condition_surveys ORDER BY segment_id, survey_date DESC
            )
            SELECT COUNT(*) AS total
            FROM road_segments r
            LEFT JOIN latest_pci lp ON lp.segment_id = r.id
            WHERE {where} AND (lp.pci_score IS NULL OR lp.pci_score < 70)
        """)
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] if count_row else 0
        critical = sum(1 for i in items if (i.get("pci_score") is not None and i["pci_score"] < 25))
        return {"items": items, "total": total, "critical_count": critical}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.post("/estimate")
async def estimate_cost(
    body: dict,
    db: AsyncSession = Depends(get_db),
):
    """Estimate cost for an intervention on a segment. Body: segment_id, intervention_type, length_km?, width_factor?."""
    segment_id = body.get("segment_id")
    intervention_type = body.get("intervention_type")
    length_km = body.get("length_km")
    width_factor = float(body.get("width_factor", 1.0))
    if not segment_id or not intervention_type:
        raise HTTPException(status_code=400, detail="segment_id and intervention_type required")
    try:
        segment_id = UUID(segment_id) if isinstance(segment_id, str) else segment_id
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid segment_id")
    if intervention_type not in UNIT_RATES:
        raise HTTPException(status_code=400, detail=f"Unknown intervention type. Use one of: {list(UNIT_RATES.keys())}")
    q = text("SELECT length_m FROM road_segments WHERE id = :id")
    r = (await db.execute(q, {"id": str(segment_id)})).mappings().first()
    if not r:
        raise HTTPException(status_code=404, detail="Segment not found")
    length_m = float(r["length_m"] or 0)
    length_km_val = length_km if length_km is not None else length_m / 1000
    unit_rate = UNIT_RATES[intervention_type]
    total_ugx = int(length_km_val * unit_rate * width_factor)
    return {
        "segment_id": str(segment_id),
        "intervention_type": intervention_type,
        "length_km": length_km_val,
        "unit_rate_per_km": unit_rate,
        "width_factor": width_factor,
        "total_ugx": total_ugx,
        "total_usd_approx": round(total_ugx / 3700),
    }


@router.get("")
async def list_interventions(
    segment_id: UUID | None = Query(None),
    district_id: UUID | None = Query(None),
    year: int | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List maintenance interventions with optional filters."""
    conditions = ["1=1"]
    params: dict = {"limit": limit, "offset": offset}
    if segment_id:
        conditions.append("m.segment_id = :segment_id")
        params["segment_id"] = str(segment_id)
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    if year is not None:
        conditions.append("EXTRACT(YEAR FROM COALESCE(m.completion_date, m.start_date, m.created_at)) = :year")
        params["year"] = year
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT m.id, m.segment_id, m.intervention_type, m.intervention_subtype,
               m.start_date, m.completion_date, m.contractor_name, m.contract_value_ugx, m.actual_cost_ugx,
               m.funding_source, m.works_description, m.pre_works_pci, m.post_works_pci,
               m.supervising_engineer, m.status, m.created_at,
               r.segment_code, r.road_name, d.name AS district_name
        FROM maintenance_interventions m
        JOIN road_segments r ON r.id = m.segment_id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE {where}
        ORDER BY COALESCE(m.completion_date, m.start_date, m.created_at) DESC NULLS LAST
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        items = [_row_to_item(dict(r)) for r in rows]
        q_count = text(f"SELECT COUNT(*) AS total FROM maintenance_interventions m JOIN road_segments r ON r.id = m.segment_id WHERE {where}")
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] if count_row else 0
        return {"items": items, "total": total, "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.post("")
async def create_intervention(
    body: InterventionCreate,
    db: AsyncSession = Depends(get_db),
):
    """Record a new maintenance intervention."""
    if body.intervention_type and body.intervention_type not in INTERVENTION_TYPES_LIST:
        raise HTTPException(status_code=400, detail=f"intervention_type must be one of: {INTERVENTION_TYPES_LIST}")
    if body.status and body.status not in INTERVENTION_STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of: {INTERVENTION_STATUSES}")
    q_seg = text("SELECT id FROM road_segments WHERE id = :id")
    r_seg = (await db.execute(q_seg, {"id": str(body.segment_id)})).mappings().first()
    if not r_seg:
        raise HTTPException(status_code=404, detail="Segment not found")
    q = text("""
        INSERT INTO maintenance_interventions (
            segment_id, intervention_type, intervention_subtype, start_date, completion_date,
            contractor_name, contract_value_ugx, actual_cost_ugx, funding_source, works_description,
            pre_works_pci, post_works_pci, supervising_engineer, status
        ) VALUES (
            :segment_id, :intervention_type, :intervention_subtype, :start_date, :completion_date,
            :contractor_name, :contract_value_ugx, :actual_cost_ugx, :funding_source, :works_description,
            :pre_works_pci, :post_works_pci, :supervising_engineer, :status
        )
        RETURNING id, segment_id, intervention_type, intervention_subtype, start_date, completion_date,
                  contractor_name, contract_value_ugx, actual_cost_ugx, funding_source, works_description,
                  pre_works_pci, post_works_pci, supervising_engineer, status, created_at
    """)
    params = {
        "segment_id": str(body.segment_id),
        "intervention_type": body.intervention_type,
        "intervention_subtype": body.intervention_subtype,
        "start_date": body.start_date.isoformat() if body.start_date else None,
        "completion_date": body.completion_date.isoformat() if body.completion_date else None,
        "contractor_name": body.contractor_name,
        "contract_value_ugx": body.contract_value_ugx,
        "actual_cost_ugx": body.actual_cost_ugx,
        "funding_source": body.funding_source,
        "works_description": body.works_description,
        "pre_works_pci": body.pre_works_pci,
        "post_works_pci": body.post_works_pci,
        "supervising_engineer": body.supervising_engineer,
        "status": body.status or "Planned",
    }
    try:
        result = await db.execute(q, params)
        row = result.mappings().first()
        await db.commit()
        return _row_to_item(dict(row))
    except OperationalError as e:
        await db.rollback()
        raise HTTPException(status_code=503, detail="Database error.") from e


@router.get("/{intervention_id}")
async def get_intervention(
    intervention_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get a single intervention by ID."""
    q = text("""
        SELECT m.id, m.segment_id, m.intervention_type, m.intervention_subtype,
               m.start_date, m.completion_date, m.contractor_name, m.contract_value_ugx, m.actual_cost_ugx,
               m.funding_source, m.works_description, m.pre_works_pci, m.post_works_pci,
               m.supervising_engineer, m.status, m.created_at,
               r.segment_code, r.road_name, d.name AS district_name
        FROM maintenance_interventions m
        JOIN road_segments r ON r.id = m.segment_id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE m.id = :id
    """)
    result = await db.execute(q, {"id": str(intervention_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Intervention not found")
    return _row_to_item(dict(row))


@router.patch("/{intervention_id}")
async def update_intervention(
    intervention_id: UUID,
    body: InterventionUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a maintenance intervention."""
    if body.status is not None and body.status not in INTERVENTION_STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of: {INTERVENTION_STATUSES}")
    q_check = text("SELECT id FROM maintenance_interventions WHERE id = :id")
    r_check = (await db.execute(q_check, {"id": str(intervention_id)})).mappings().first()
    if not r_check:
        raise HTTPException(status_code=404, detail="Intervention not found")
    updates = []
    params: dict = {"id": str(intervention_id)}
    for field, key in [
        ("intervention_type", "intervention_type"),
        ("intervention_subtype", "intervention_subtype"),
        ("contractor_name", "contractor_name"),
        ("contract_value_ugx", "contract_value_ugx"),
        ("actual_cost_ugx", "actual_cost_ugx"),
        ("funding_source", "funding_source"),
        ("works_description", "works_description"),
        ("pre_works_pci", "pre_works_pci"),
        ("post_works_pci", "post_works_pci"),
        ("supervising_engineer", "supervising_engineer"),
        ("status", "status"),
    ]:
        v = getattr(body, field, None)
        if v is not None:
            updates.append(f"{key} = :{key}")
            params[key] = v
    if body.start_date is not None:
        updates.append("start_date = :start_date")
        params["start_date"] = body.start_date.isoformat()
    if body.completion_date is not None:
        updates.append("completion_date = :completion_date")
        params["completion_date"] = body.completion_date.isoformat()
    if not updates:
        return await get_intervention(intervention_id, db)
    q = text(f"UPDATE maintenance_interventions SET {', '.join(updates)} WHERE id = :id RETURNING id, segment_id, intervention_type, intervention_subtype, start_date, completion_date, contractor_name, contract_value_ugx, actual_cost_ugx, funding_source, works_description, pre_works_pci, post_works_pci, supervising_engineer, status, created_at")
    try:
        result = await db.execute(q, params)
        row = result.mappings().first()
        await db.commit()
        return _row_to_item(dict(row))
    except OperationalError as e:
        await db.rollback()
        raise HTTPException(status_code=503, detail="Database error.") from e

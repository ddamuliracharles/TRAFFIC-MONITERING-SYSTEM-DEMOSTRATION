"""Work orders: list, create, get, update status."""
from uuid import UUID
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/maintenance", tags=["maintenance"])

WORK_ORDER_STATUSES = [
    "Identified", "Planned", "Approved", "Tendered", "Contract Awarded",
    "Mobilisation", "In Progress", "Substantial Completion",
    "Final Inspection", "Defects Liability Period", "Closed",
]


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
        elif hasattr(v, "isoformat"):
            d[k] = v.isoformat() if v else None
    return d


class WorkOrderCreate(BaseModel):
    segment_id: UUID
    intervention_type: str | None = None
    estimated_cost_ugx: int | None = None
    contractor_name: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    funding_source: str | None = None
    supervising_engineer: str | None = None
    status: str = "Planned"


class WorkOrderUpdate(BaseModel):
    status: str | None = None
    intervention_type: str | None = None
    estimated_cost_ugx: int | None = None
    contractor_name: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    funding_source: str | None = None
    supervising_engineer: str | None = None


@router.get("/work-orders")
async def list_work_orders(
    district_id: UUID | None = Query(None),
    segment_id: UUID | None = Query(None),
    status: str | None = Query(None, description="Filter by status"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List work orders with optional filters."""
    conditions = ["1=1"]
    params: dict = {"limit": limit, "offset": offset}
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    if segment_id:
        conditions.append("wo.segment_id = :segment_id")
        params["segment_id"] = str(segment_id)
    if status:
        conditions.append("wo.status = :status")
        params["status"] = status
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT wo.id, wo.segment_id, wo.intervention_type, wo.estimated_cost_ugx,
               wo.contractor_name, wo.start_date, wo.end_date, wo.funding_source,
               wo.supervising_engineer, wo.status, wo.created_at, wo.updated_at,
               r.segment_code, r.road_name, r.road_class, d.name AS district_name
        FROM work_orders wo
        JOIN road_segments r ON r.id = wo.segment_id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE {where}
        ORDER BY wo.created_at DESC
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        items = [_row_to_item(dict(r)) for r in rows]
        q_count = text(f"SELECT COUNT(*) AS total FROM work_orders wo JOIN road_segments r ON r.id = wo.segment_id WHERE {where}")
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] if count_row else 0
        return {"items": items, "total": total, "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.post("/work-orders")
async def create_work_order(
    body: WorkOrderCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a new work order."""
    if body.status and body.status not in WORK_ORDER_STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of: {WORK_ORDER_STATUSES}")
    q_seg = text("SELECT id FROM road_segments WHERE id = :id")
    r_seg = (await db.execute(q_seg, {"id": str(body.segment_id)})).mappings().first()
    if not r_seg:
        raise HTTPException(status_code=404, detail="Segment not found")
    q = text("""
        INSERT INTO work_orders (
            segment_id, intervention_type, estimated_cost_ugx, contractor_name,
            start_date, end_date, funding_source, supervising_engineer, status
        ) VALUES (
            :segment_id, :intervention_type, :estimated_cost_ugx, :contractor_name,
            :start_date, :end_date, :funding_source, :supervising_engineer, :status
        )
        RETURNING id, segment_id, intervention_type, estimated_cost_ugx, contractor_name,
                  start_date, end_date, funding_source, supervising_engineer, status, created_at, updated_at
    """)
    params = {
        "segment_id": str(body.segment_id),
        "intervention_type": body.intervention_type,
        "estimated_cost_ugx": body.estimated_cost_ugx,
        "contractor_name": body.contractor_name,
        "start_date": body.start_date.isoformat() if body.start_date else None,
        "end_date": body.end_date.isoformat() if body.end_date else None,
        "funding_source": body.funding_source,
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


@router.get("/work-orders/{work_order_id}")
async def get_work_order(
    work_order_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get a single work order by ID."""
    q = text("""
        SELECT wo.id, wo.segment_id, wo.intervention_type, wo.estimated_cost_ugx,
               wo.contractor_name, wo.start_date, wo.end_date, wo.funding_source,
               wo.supervising_engineer, wo.status, wo.created_at, wo.updated_at,
               r.segment_code, r.road_name, r.road_class, r.length_m, d.name AS district_name
        FROM work_orders wo
        JOIN road_segments r ON r.id = wo.segment_id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE wo.id = :id
    """)
    result = await db.execute(q, {"id": str(work_order_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Work order not found")
    return _row_to_item(dict(row))


@router.patch("/work-orders/{work_order_id}")
async def update_work_order(
    work_order_id: UUID,
    body: WorkOrderUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a work order (status and other fields)."""
    if body.status is not None and body.status not in WORK_ORDER_STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of: {WORK_ORDER_STATUSES}")
    q_check = text("SELECT id FROM work_orders WHERE id = :id")
    r_check = (await db.execute(q_check, {"id": str(work_order_id)})).mappings().first()
    if not r_check:
        raise HTTPException(status_code=404, detail="Work order not found")
    updates = []
    params: dict = {"id": str(work_order_id)}
    if body.status is not None:
        updates.append("status = :status")
        params["status"] = body.status
    if body.intervention_type is not None:
        updates.append("intervention_type = :intervention_type")
        params["intervention_type"] = body.intervention_type
    if body.estimated_cost_ugx is not None:
        updates.append("estimated_cost_ugx = :estimated_cost_ugx")
        params["estimated_cost_ugx"] = body.estimated_cost_ugx
    if body.contractor_name is not None:
        updates.append("contractor_name = :contractor_name")
        params["contractor_name"] = body.contractor_name
    if body.start_date is not None:
        updates.append("start_date = :start_date")
        params["start_date"] = body.start_date.isoformat()
    if body.end_date is not None:
        updates.append("end_date = :end_date")
        params["end_date"] = body.end_date.isoformat()
    if body.funding_source is not None:
        updates.append("funding_source = :funding_source")
        params["funding_source"] = body.funding_source
    if body.supervising_engineer is not None:
        updates.append("supervising_engineer = :supervising_engineer")
        params["supervising_engineer"] = body.supervising_engineer
    if not updates:
        # Just return current
        return await get_work_order(work_order_id, db)
    updates.append("updated_at = NOW()")
    q = text(f"UPDATE work_orders SET {', '.join(updates)} WHERE id = :id RETURNING id, segment_id, intervention_type, estimated_cost_ugx, contractor_name, start_date, end_date, funding_source, supervising_engineer, status, created_at, updated_at")
    try:
        result = await db.execute(q, params)
        row = result.mappings().first()
        await db.commit()
        return _row_to_item(dict(row))
    except OperationalError as e:
        await db.rollback()
        raise HTTPException(status_code=503, detail="Database error.") from e

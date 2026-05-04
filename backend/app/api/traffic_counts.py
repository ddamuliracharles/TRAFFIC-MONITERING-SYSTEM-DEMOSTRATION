"""Traffic counts (AADT) CRUD: list and create."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/traffic-counts", tags=["traffic_counts"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
        elif hasattr(v, "isoformat"):
            d[k] = v.isoformat() if v else None
    return d


class TrafficCountCreate(BaseModel):
    segment_id: UUID
    count_year: int
    aadt: int | None = None
    pct_motorcycles: float | None = None
    pct_light_vehicles: float | None = None
    pct_medium_trucks: float | None = None
    pct_heavy_trucks: float | None = None
    count_method: str | None = None
    count_duration_days: int | None = None


@router.get("")
async def list_traffic_counts(
    segment_id: UUID | None = Query(None),
    count_year: int | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List traffic counts with optional segment_id and year filters."""
    conditions = ["1=1"]
    params: dict = {"limit": limit, "offset": offset}
    if segment_id:
        conditions.append("tc.segment_id = :segment_id")
        params["segment_id"] = str(segment_id)
    if count_year is not None:
        conditions.append("tc.count_year = :count_year")
        params["count_year"] = count_year
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT tc.id, tc.segment_id, tc.count_year, tc.aadt,
               tc.pct_motorcycles, tc.pct_light_vehicles, tc.pct_medium_trucks, tc.pct_heavy_trucks,
               tc.count_method, tc.count_duration_days,
               r.segment_code, r.road_name, d.name AS district_name
        FROM traffic_counts tc
        JOIN road_segments r ON r.id = tc.segment_id
        LEFT JOIN districts d ON r.district_id = d.id
        WHERE {where}
        ORDER BY tc.count_year DESC, tc.segment_id
        LIMIT :limit OFFSET :offset
    """)
    try:
        result = await db.execute(q, params)
        rows = result.mappings().all()
        items = [_row_to_item(dict(r)) for r in rows]
        q_count = text(f"SELECT COUNT(*) AS total FROM traffic_counts tc WHERE {where}")
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] if count_row else 0
        return {"items": items, "total": total, "limit": limit, "offset": offset}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.post("")
async def create_traffic_count(
    body: TrafficCountCreate,
    db: AsyncSession = Depends(get_db),
):
    """Record a new traffic count (AADT) for a segment."""
    q_seg = text("SELECT id FROM road_segments WHERE id = :id")
    r_seg = (await db.execute(q_seg, {"id": str(body.segment_id)})).mappings().first()
    if not r_seg:
        raise HTTPException(status_code=404, detail="Segment not found")
    q = text("""
        INSERT INTO traffic_counts (
            segment_id, count_year, aadt, pct_motorcycles, pct_light_vehicles,
            pct_medium_trucks, pct_heavy_trucks, count_method, count_duration_days
        ) VALUES (
            :segment_id, :count_year, :aadt, :pct_motorcycles, :pct_light_vehicles,
            :pct_medium_trucks, :pct_heavy_trucks, :count_method, :count_duration_days
        )
        RETURNING id, segment_id, count_year, aadt, pct_motorcycles, pct_light_vehicles,
                  pct_medium_trucks, pct_heavy_trucks, count_method, count_duration_days
    """)
    params = {
        "segment_id": str(body.segment_id),
        "count_year": body.count_year,
        "aadt": body.aadt,
        "pct_motorcycles": body.pct_motorcycles,
        "pct_light_vehicles": body.pct_light_vehicles,
        "pct_medium_trucks": body.pct_medium_trucks,
        "pct_heavy_trucks": body.pct_heavy_trucks,
        "count_method": body.count_method,
        "count_duration_days": body.count_duration_days,
    }
    try:
        result = await db.execute(q, params)
        row = result.mappings().first()
        await db.commit()
        return _row_to_item(dict(row))
    except OperationalError as e:
        await db.rollback()
        raise HTTPException(status_code=503, detail="Database error.") from e

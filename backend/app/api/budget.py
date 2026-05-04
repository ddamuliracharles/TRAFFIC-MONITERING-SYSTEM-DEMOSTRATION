"""Budget overview, expenditure, gap analysis, benchmarking."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/budget", tags=["budget"])


def _row_to_item(row):
    d = dict(row)
    for k, v in d.items():
        if hasattr(v, "hex"):
            d[k] = str(v)
    return d


@router.get("/overview")
async def get_overview(
    year: int = Query(..., description="Fiscal year"),
    db: AsyncSession = Depends(get_db),
):
    """Total budget (allocations), spent (interventions), remaining. By district and funding source."""
    try:
        # Total allocated (from budget_allocations)
        q_alloc = text("""
            SELECT COALESCE(SUM(amount_ugx), 0) AS total
            FROM budget_allocations WHERE year = :year
        """)
        r_alloc = (await db.execute(q_alloc, {"year": year})).mappings().first()
        total_budget = int(r_alloc["total"] or 0)

        # Spent: interventions with start_date in year (or completion_date)
        q_spent = text("""
            SELECT COALESCE(SUM(COALESCE(actual_cost_ugx, contract_value_ugx, 0)), 0) AS total
            FROM maintenance_interventions
            WHERE EXTRACT(YEAR FROM COALESCE(completion_date, start_date, created_at)) = :year
        """)
        r_spent = (await db.execute(q_spent, {"year": year})).mappings().first()
        total_spent = int(r_spent["total"] or 0)

        # By district (allocations + spent per district)
        q_by_district = text("""
            SELECT d.id, d.name,
                   COALESCE(ba.allocated, 0) AS allocated,
                   COALESCE(mi.spent, 0) AS spent
            FROM districts d
            LEFT JOIN (
                SELECT district_id, SUM(amount_ugx) AS allocated
                FROM budget_allocations WHERE year = :year GROUP BY district_id
            ) ba ON ba.district_id = d.id
            LEFT JOIN (
                SELECT r.district_id,
                       SUM(COALESCE(m.actual_cost_ugx, m.contract_value_ugx, 0)) AS spent
                FROM maintenance_interventions m
                JOIN road_segments r ON r.id = m.segment_id
                WHERE EXTRACT(YEAR FROM COALESCE(m.completion_date, m.start_date, m.created_at)) = :year
                GROUP BY r.district_id
            ) mi ON mi.district_id = d.id
            ORDER BY d.name
        """)
        rows_dist = (await db.execute(q_by_district, {"year": year})).mappings().all()
        by_district = [
            {
                "district_id": str(r["id"]),
                "district_name": r["name"],
                "allocated_ugx": int(r["allocated"] or 0),
                "spent_ugx": int(r["spent"] or 0),
            }
            for r in rows_dist
        ]

        # By funding source (from interventions only)
        q_by_source = text("""
            SELECT COALESCE(funding_source, 'Unspecified') AS funding_source,
                   SUM(COALESCE(actual_cost_ugx, contract_value_ugx, 0)) AS spent
            FROM maintenance_interventions
            WHERE EXTRACT(YEAR FROM COALESCE(completion_date, start_date, created_at)) = :year
            GROUP BY funding_source
        """)
        rows_src = (await db.execute(q_by_source, {"year": year})).mappings().all()
        by_funding_source = [{"funding_source": r["funding_source"], "spent_ugx": int(r["spent"] or 0)} for r in rows_src]

        return {
            "year": year,
            "total_budget_ugx": total_budget,
            "total_spent_ugx": total_spent,
            "remaining_ugx": max(0, total_budget - total_spent),
            "by_district": by_district,
            "by_funding_source": by_funding_source,
        }
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/expenditure")
async def get_expenditure(
    year: int | None = Query(None),
    district_id: UUID | None = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List interventions with contract_value_ugx, actual_cost_ugx, segment, district, type, funding_source."""
    conditions = ["1=1"]
    params = {"limit": limit, "offset": offset}
    if year is not None:
        conditions.append("EXTRACT(YEAR FROM COALESCE(m.completion_date, m.start_date, m.created_at)) = :year")
        params["year"] = year
    if district_id:
        conditions.append("r.district_id = :district_id")
        params["district_id"] = str(district_id)
    where = " AND ".join(conditions)
    q = text(f"""
        SELECT m.id, m.segment_id, m.intervention_type, m.contract_value_ugx, m.actual_cost_ugx,
               m.funding_source, m.start_date, m.completion_date,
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
        items = [_row_to_item(r) for r in rows]
        q_count = text(f"""
            SELECT COUNT(*) AS total FROM maintenance_interventions m
            JOIN road_segments r ON r.id = m.segment_id
            WHERE {where}
        """)
        count_row = (await db.execute(q_count, params)).mappings().first()
        total = count_row["total"] or 0
        return {"items": items, "total": total}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/gap")
async def get_gap(
    year: int = Query(..., description="Fiscal year"),
    db: AsyncSession = Depends(get_db),
):
    """Backlog cost per district vs allocation; gap (UGX and %)."""
    try:
        # Backlog cost: from maintenance backlog logic we use estimated cost per segment.
        # Simplified: sum(segment length * unit rate for Rehabilitation) per district for segments with PCI < 70
        # For now return allocation vs spent per district as gap (allocated - spent = remaining; negative = gap)
        q = text("""
            SELECT d.id, d.name,
                   COALESCE(ba.allocated, 0) AS allocated,
                   COALESCE(mi.spent, 0) AS spent
            FROM districts d
            LEFT JOIN (
                SELECT district_id, SUM(amount_ugx) AS allocated
                FROM budget_allocations WHERE year = :year GROUP BY district_id
            ) ba ON ba.district_id = d.id
            LEFT JOIN (
                SELECT r.district_id,
                       SUM(COALESCE(m.actual_cost_ugx, m.contract_value_ugx, 0)) AS spent
                FROM maintenance_interventions m
                JOIN road_segments r ON r.id = m.segment_id
                WHERE EXTRACT(YEAR FROM COALESCE(m.completion_date, m.start_date, m.created_at)) = :year
                GROUP BY r.district_id
            ) mi ON mi.district_id = d.id
            ORDER BY d.name
        """)
        rows = (await db.execute(q, {"year": year})).mappings().all()
        items = []
        for r in rows:
            alloc = int(r["allocated"] or 0)
            spent = int(r["spent"] or 0)
            remaining = alloc - spent
            gap_pct = (remaining / alloc * 100) if alloc else 0
            items.append({
                "district_id": str(r["id"]),
                "district_name": r["name"],
                "allocated_ugx": alloc,
                "spent_ugx": spent,
                "remaining_ugx": remaining,
                "gap_percent": round(gap_pct, 1),
            })
        return {"year": year, "items": items}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/benchmarking")
async def get_benchmarking(
    year: int = Query(..., description="Fiscal year"),
    db: AsyncSession = Depends(get_db),
):
    """Actual cost per km by intervention type and road class vs national average; flag >20% above."""
    try:
        q = text("""
            SELECT m.intervention_type, r.road_class,
                   SUM(COALESCE(m.actual_cost_ugx, m.contract_value_ugx, 0)) AS total_ugx,
                   SUM(r.length_m) / 1000.0 AS total_km
            FROM maintenance_interventions m
            JOIN road_segments r ON r.id = m.segment_id
            WHERE r.length_m > 0
              AND EXTRACT(YEAR FROM COALESCE(m.completion_date, m.start_date, m.created_at)) = :year
            GROUP BY m.intervention_type, r.road_class
        """)
        rows = (await db.execute(q, {"year": year})).mappings().all()
        # National average per km by type
        by_type = {}
        for r in rows:
            t = r["intervention_type"] or "Other"
            total_ugx = int(r["total_ugx"] or 0)
            total_km = float(r["total_km"] or 0)
            cost_per_km = total_ugx / total_km if total_km else 0
            if t not in by_type:
                by_type[t] = {"total_ugx": 0, "total_km": 0}
            by_type[t]["total_ugx"] += total_ugx
            by_type[t]["total_km"] += total_km
        national_avg = {t: (d["total_ugx"] / d["total_km"] if d["total_km"] else 0) for t, d in by_type.items()}
        items = []
        for r in rows:
            t = r["intervention_type"] or "Other"
            total_ugx = int(r["total_ugx"] or 0)
            total_km = float(r["total_km"] or 0)
            cost_per_km = total_ugx / total_km if total_km else 0
            avg = national_avg.get(t, 0)
            pct_above = ((cost_per_km - avg) / avg * 100) if avg else 0
            items.append({
                "intervention_type": t,
                "road_class": r["road_class"] or "—",
                "total_ugx": total_ugx,
                "total_km": round(total_km, 2),
                "cost_per_km_ugx": round(cost_per_km, 0),
                "national_avg_per_km_ugx": round(avg, 0),
                "pct_above_national": round(pct_above, 1),
                "flag_high": pct_above > 20,
            })
        return {"year": year, "items": items}
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e

"""Report generation: PDF and Excel endpoints for district condition, national inventory, budget gap, etc."""
from io import BytesIO
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from openpyxl.styles import Font
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

router = APIRouter(prefix="/reports", tags=["reports"])


def _pdf_doc(title: str, table_data: list[list[str]]) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, rightMargin=2 * cm, leftMargin=2 * cm, topMargin=2 * cm, bottomMargin=1.5 * cm)
    styles = getSampleStyleSheet()
    story = [Paragraph(f"<b>{title}</b>", styles["Heading1"]), Spacer(1, 12)]
    if table_data:
        t = Table(table_data)
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.grey),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        story.append(t)
    doc.build(story)
    return buf.getvalue()


def _xlsx_from_table(title: str, table_data: list[list[str]]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]
    ws.append([title])
    ws.cell(1, 1).font = Font(bold=True)
    for row in table_data:
        ws.append(row)
    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _report_response(title: str, table_data: list[list[str]], filename_base: str, fmt: str):
    if fmt == "xlsx":
        xlsx_bytes = _xlsx_from_table(title, table_data)
        return StreamingResponse(
            BytesIO(xlsx_bytes),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename_base}.xlsx"},
        )
    pdf_bytes = _pdf_doc(title, table_data)
    return StreamingResponse(BytesIO(pdf_bytes), media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename={filename_base}.pdf"})


@router.get("/segment/{segment_id}")
async def report_segment(
    segment_id: UUID,
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Single road segment summary (identity, condition). PDF or Excel."""
    try:
        q = text("""
            SELECT r.segment_code, r.road_name, r.road_number, r.road_class, r.ownership, r.length_m,
                   r.surface_type, r.year_constructed, r.year_last_upgraded, r.flood_risk,
                   d.name AS district_name, reg.name AS region_name
            FROM road_segments r
            LEFT JOIN districts d ON r.district_id = d.id
            LEFT JOIN regions reg ON r.region_id = reg.id
            WHERE r.id = :segment_id
        """)
        row = (await db.execute(q, {"segment_id": str(segment_id)})).mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="Segment not found")
        table_data = [["Attribute", "Value"]]
        for key, label in [
            ("segment_code", "Segment code"), ("road_name", "Road name"), ("road_number", "Road number"),
            ("road_class", "Road class"), ("ownership", "Ownership"), ("length_m", "Length (m)"),
            ("surface_type", "Surface type"), ("district_name", "District"), ("region_name", "Region"),
            ("year_constructed", "Year constructed"), ("year_last_upgraded", "Year last upgraded"),
            ("flood_risk", "Flood risk"),
        ]:
            val = row.get(key)
            table_data.append([label, str(val) if val is not None else "—"])
        q_cond = text("""
            SELECT pci_score, survey_date, surveyor_name FROM condition_surveys
            WHERE segment_id = :segment_id ORDER BY survey_date DESC LIMIT 1
        """)
        cond = (await db.execute(q_cond, {"segment_id": str(segment_id)})).mappings().first()
        if cond:
            table_data.append(["Latest PCI", str(cond["pci_score"]) if cond["pci_score"] is not None else "—"])
            table_data.append(["Survey date", str(cond["survey_date"]) if cond["survey_date"] else "—"])
            table_data.append(["Surveyor", str(cond["surveyor_name"]) if cond["surveyor_name"] else "—"])
        title = f"Segment Report — {row.get('segment_code') or row.get('road_name') or str(segment_id)}"
        return _report_response(title, table_data, "segment-report", format)
    except HTTPException:
        raise
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/district-condition")
async def report_district_condition(
    district_id: UUID = Query(...),
    quarter: str | None = Query(None),
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """District condition summary. PDF or Excel."""
    try:
        q = text("""
            SELECT d.name AS district_name,
                   COUNT(r.id) AS segments,
                   ROUND(SUM(r.length_m) / 1000.0, 2) AS length_km
            FROM districts d
            LEFT JOIN road_segments r ON r.district_id = d.id
            WHERE d.id = :district_id
            GROUP BY d.id, d.name
        """)
        row = (await db.execute(q, {"district_id": str(district_id)})).mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="District not found")
        q2 = text("""
            SELECT r.road_class, COUNT(*) AS cnt, ROUND(SUM(r.length_m) / 1000.0, 2) AS km
            FROM road_segments r WHERE r.district_id = :district_id
            GROUP BY r.road_class ORDER BY r.road_class
        """)
        rows = (await db.execute(q2, {"district_id": str(district_id)})).mappings().all()
        table_data = [["Road class", "Segments", "Length (km)"]]
        for r in rows:
            table_data.append([str(r["road_class"]), str(r["cnt"]), str(r["km"])])
        title = f"District Condition Report — {row['district_name']}"
        if quarter:
            title += f" (Quarter {quarter})"
        return _report_response(title, table_data, "district-condition", format)
    except HTTPException:
        raise
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/national-inventory")
async def report_national_inventory(
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """National road inventory summary. PDF or Excel."""
    try:
        q = text("""
            SELECT road_class, COUNT(*) AS segments, ROUND(SUM(length_m) / 1000.0, 2) AS length_km
            FROM road_segments GROUP BY road_class ORDER BY road_class
        """)
        rows = (await db.execute(q)).mappings().all()
        table_data = [["Road class", "Segments", "Length (km)"]]
        for r in rows:
            table_data.append([str(r["road_class"]), str(r["segments"]), str(r["length_km"])])
        q_tot = text("SELECT COUNT(*) AS n, COALESCE(SUM(length_m), 0) / 1000.0 AS km FROM road_segments")
        tot = (await db.execute(q_tot)).mappings().first()
        table_data.append(["TOTAL", str(tot["n"]), f"{float(tot['km'] or 0):.2f}"])
        return _report_response("National Road Inventory", table_data, "national-inventory", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/poor-condition")
async def report_poor_condition(
    region_id: UUID | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Segments in poor condition (PCI < 70 or no survey). PDF or Excel."""
    try:
        where = "r.district_id IN (SELECT id FROM districts WHERE region_id = :region_id)" if region_id else "1=1"
        params = {"limit": limit}
        if region_id:
            params["region_id"] = str(region_id)
        q = text(f"""
            WITH latest_pci AS (
                SELECT DISTINCT ON (segment_id) segment_id, pci_score, survey_date
                FROM condition_surveys ORDER BY segment_id, survey_date DESC
            )
            SELECT r.segment_code, r.road_class, d.name AS district_name, lp.pci_score, lp.survey_date
            FROM road_segments r
            LEFT JOIN latest_pci lp ON lp.segment_id = r.id
            LEFT JOIN districts d ON r.district_id = d.id
            WHERE {where} AND (lp.pci_score IS NULL OR lp.pci_score < 70)
            ORDER BY COALESCE(lp.pci_score, 0) ASC
            LIMIT :limit
        """)
        rows = (await db.execute(q, params)).mappings().all()
        table_data = [["Segment", "Class", "District", "PCI", "Survey date"]]
        for r in rows:
            table_data.append([
                str(r["segment_code"] or ""),
                str(r["road_class"] or ""),
                str(r["district_name"] or ""),
                str(r["pci_score"]) if r["pci_score"] is not None else "No survey",
                str(r["survey_date"]) if r["survey_date"] else "",
            ])
        title = "Poor Condition Segments" + (f" (Region {region_id})" if region_id else " (National)")
        return _report_response(title, table_data, "poor-condition", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/budget-gap")
async def report_budget_gap(
    year: int = Query(...),
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Budget gap by district. PDF or Excel."""
    try:
        q = text("""
            SELECT d.name,
                   COALESCE(ba.allocated, 0) AS allocated,
                   COALESCE(mi.spent, 0) AS spent
            FROM districts d
            LEFT JOIN (SELECT district_id, SUM(amount_ugx) AS allocated FROM budget_allocations WHERE year = :year GROUP BY district_id) ba ON ba.district_id = d.id
            LEFT JOIN (
                SELECT r.district_id, SUM(COALESCE(m.actual_cost_ugx, m.contract_value_ugx, 0)) AS spent
                FROM maintenance_interventions m JOIN road_segments r ON r.id = m.segment_id
                WHERE EXTRACT(YEAR FROM COALESCE(m.completion_date, m.start_date, m.created_at)) = :year
                GROUP BY r.district_id
            ) mi ON mi.district_id = d.id
            ORDER BY d.name
        """)
        rows = (await db.execute(q, {"year": year})).mappings().all()
        table_data = [["District", "Allocated (UGX)", "Spent (UGX)", "Remaining"]]
        for r in rows:
            alloc = int(r["allocated"] or 0)
            spent = int(r["spent"] or 0)
            table_data.append([str(r["name"]), f"{alloc:,}", f"{spent:,}", f"{alloc - spent:,}"])
        return _report_response(f"Budget Gap Report — {year}", table_data, "budget-gap", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/flood-risk")
async def report_flood_risk(
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Segments by flood risk. PDF or Excel."""
    try:
        q = text("""
            SELECT COALESCE(flood_risk, 'Not set') AS risk, COUNT(*) AS segments, ROUND(SUM(length_m) / 1000.0, 2) AS km
            FROM road_segments GROUP BY flood_risk ORDER BY risk
        """)
        rows = (await db.execute(q)).mappings().all()
        table_data = [["Flood risk", "Segments", "Length (km)"]]
        for r in rows:
            table_data.append([str(r["risk"]), str(r["segments"]), str(r["km"])])
        return _report_response("Flood Risk Report", table_data, "flood-risk", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/contractor-performance")
async def report_contractor_performance(
    start: str | None = Query(None),
    end: str | None = Query(None),
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Contractor performance (interventions by contractor). PDF or Excel."""
    try:
        where = "1=1"
        params = {}
        if start:
            where += " AND m.completion_date >= :start"
            params["start"] = start
        if end:
            where += " AND m.completion_date <= :end"
            params["end"] = end
        q = text(f"""
            SELECT COALESCE(m.contractor_name, 'Unspecified') AS contractor,
                   COUNT(*) AS interventions,
                   SUM(COALESCE(m.actual_cost_ugx, m.contract_value_ugx, 0)) AS total_ugx
            FROM maintenance_interventions m
            WHERE {where}
            GROUP BY m.contractor_name ORDER BY total_ugx DESC NULLS LAST
        """)
        rows = (await db.execute(q, params)).mappings().all()
        table_data = [["Contractor", "Interventions", "Total (UGX)"]]
        for r in rows:
            table_data.append([str(r["contractor"]), str(r["interventions"]), f"{int(r['total_ugx'] or 0):,}"])
        title = "Contractor Performance"
        if start or end:
            title += f" ({start or '…'} to {end or '…'})"
        return _report_response(title, table_data, "contractor-performance", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/railway-condition")
async def report_railway_condition(
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Railway condition summary by operational status and track condition. PDF or Excel."""
    try:
        q = text("""
            SELECT COALESCE(operational_status, 'Not set') AS status,
                   COUNT(*) AS segments,
                   ROUND(SUM(ST_Length(ST_Transform(geometry, 32636))) / 1000.0, 2) AS length_km
            FROM railway_segments GROUP BY operational_status ORDER BY status
        """)
        rows = (await db.execute(q)).mappings().all()
        table_data = [["Operational status", "Segments", "Length (km)"]]
        for r in rows:
            table_data.append([str(r["status"]), str(r["segments"]), str(r["length_km"])])
        q2 = text("""
            SELECT COALESCE(track_condition, 'Not set') AS cond, COUNT(*) AS segments
            FROM railway_segments GROUP BY track_condition ORDER BY cond
        """)
        rows2 = (await db.execute(q2)).mappings().all()
        table_data.append([])
        table_data.append(["Track condition", "Segments", ""])
        for r in rows2:
            table_data.append([str(r["cond"]), str(r["segments"]), ""])
        return _report_response("Railway Condition Summary", table_data, "railway-condition", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/maintenance-expenditure")
async def report_maintenance_expenditure(
    year: int = Query(..., description="Fiscal year"),
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Maintenance expenditure by year (total and by district). PDF or Excel."""
    try:
        q = text("""
            SELECT r.district_id, d.name AS district_name,
                   SUM(COALESCE(m.actual_cost_ugx, m.contract_value_ugx, 0)) AS spent_ugx,
                   COUNT(*) AS interventions
            FROM maintenance_interventions m
            JOIN road_segments r ON r.id = m.segment_id
            LEFT JOIN districts d ON r.district_id = d.id
            WHERE EXTRACT(YEAR FROM COALESCE(m.completion_date, m.start_date, m.created_at)) = :year
            GROUP BY r.district_id, d.name ORDER BY spent_ugx DESC NULLS LAST
        """)
        rows = (await db.execute(q, {"year": year})).mappings().all()
        table_data = [["District", "Interventions", "Spent (UGX)"]]
        total = 0
        for r in rows:
            spent = int(r["spent_ugx"] or 0)
            total += spent
            table_data.append([str(r["district_name"] or "—"), str(r["interventions"]), f"{spent:,}"])
        table_data.append(["TOTAL", "", f"{total:,}"])
        return _report_response(f"Maintenance Expenditure Report — {year}", table_data, "maintenance-expenditure", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/access-gap")
async def report_access_gap(
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Infrastructure access gap: road length by district. PDF or Excel."""
    try:
        q = text("""
            SELECT d.name AS district_name, COUNT(r.id) AS segment_count,
                   ROUND(COALESCE(SUM(r.length_m), 0) / 1000.0, 2) AS road_km
            FROM districts d
            LEFT JOIN road_segments r ON r.district_id = d.id
            GROUP BY d.id, d.name ORDER BY road_km ASC
        """)
        rows = (await db.execute(q)).mappings().all()
        table_data = [["District", "Segment count", "Road length (km)"]]
        for r in rows:
            table_data.append([str(r["district_name"]), str(r["segment_count"]), str(r["road_km"])])
        return _report_response("Infrastructure Access Gap (road length by district)", table_data, "access-gap", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e


@router.get("/encroachment")
async def report_encroachment(
    format: str = Query("pdf", description="pdf or xlsx"),
    db: AsyncSession = Depends(get_db),
):
    """Road reserve summary. PDF or Excel."""
    try:
        q = text("SELECT COUNT(*) AS reserve_count FROM road_reserves")
        count_row = (await db.execute(q)).mappings().first()
        total = count_row["reserve_count"] if count_row else 0
        table_data = [["Road reserves", "Count"], ["Total records", str(total)]]
        return _report_response("Road Reserve Summary", table_data, "encroachment", format)
    except OperationalError as e:
        raise HTTPException(status_code=503, detail="Database not ready.") from e

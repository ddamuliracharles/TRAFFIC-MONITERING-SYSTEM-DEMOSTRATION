"""Seed demo data for visualization: admin + roads (if empty), railway stations, traffic counts, surveys, work orders, interventions, budget.
Run after alembic upgrade head. Safe to run multiple times (skips if data already present).
"""
import asyncio
import os
import sys
from uuid import uuid4

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.db.session import async_session_maker


# Uganda railway stations (Kampala–Malaba / Tororo): approximate WGS84 (lon, lat)
RAILWAY_STATIONS = [
    ("Kampala Station", 32.6016, 0.3166),
    ("Namanve", 32.7100, 0.3650),
    ("Mukono", 32.7550, 0.3560),
    ("Jinja", 33.2050, 0.4430),
    ("Iganga", 33.4850, 0.6090),
    ("Tirinyi", 33.5200, 0.6950),
    ("Mbale", 34.1750, 1.0820),
    ("Tororo", 34.1810, 0.6920),
    ("Malaba", 34.2750, 0.6350),
]


async def ensure_minimal_geo(session) -> tuple[str | None, list[str]]:
    """Ensure at least one region, two districts, and a few road segments. Returns (district_id, [segment_ids])."""
    r = await session.execute(text("SELECT id FROM regions LIMIT 1"))
    region_row = r.mappings().first()
    if not region_row:
        region_id = str(uuid4())
        await session.execute(
            text("""
                INSERT INTO regions (id, name, geometry)
                VALUES (:id, 'Central', ST_SetSRID(ST_GeomFromText('MULTIPOLYGON(((32.5 0.2, 33.0 0.2, 33.0 0.5, 32.5 0.5, 32.5 0.2)))'), 4326))
            """),
            {"id": region_id},
        )
    else:
        region_id = str(region_row["id"])

    r = await session.execute(text("SELECT id FROM districts LIMIT 2"))
    districts = [str(row["id"]) for row in r.mappings().all()]
    if len(districts) < 2:
        for name, code in [("Kampala", "KLA"), ("Wakiso", "WAK")]:
            did = str(uuid4())
            await session.execute(
                text("""
                    INSERT INTO districts (id, name, region_id, district_code)
                    VALUES (:id, :name, :region_id, :code)
                """),
                {"id": did, "name": name, "region_id": region_id, "code": code},
            )
            districts.append(did)
    district_id = districts[0]

    r = await session.execute(text("SELECT id FROM road_segments LIMIT 5"))
    segments = [str(row["id"]) for row in r.mappings().all()]
    if len(segments) < 3:
        for i, (code, name, lon1, lat1, lon2, lat2) in enumerate([
            ("KLA-A-001", "Kampala Northern Bypass", 32.55, 0.35, 32.65, 0.38),
            ("KLA-B-002", "Entebbe Road", 32.45, 0.30, 32.52, 0.33),
            ("WAK-C-003", "Hoima Road", 32.48, 0.40, 32.55, 0.42),
        ]):
            seg_id = str(uuid4())
            await session.execute(
                text("""
                    INSERT INTO road_segments (id, road_id, segment_code, road_name, road_class, region_id, district_id, geometry, length_m, surface_type, flood_risk)
                    VALUES (:id, :road_id, :segment_code, :road_name, :road_class, :region_id, :district_id,
                            ST_SetSRID(ST_GeomFromText(:geom), 4326), 5000, 'Asphalt', NULL)
                """),
                {
                    "id": seg_id,
                    "road_id": f"R{i+1}",
                    "segment_code": code,
                    "road_name": name,
                    "road_class": "A" if i == 0 else "B",
                    "region_id": region_id,
                    "district_id": district_id if i < 2 else (districts[1] if len(districts) > 1 else district_id),
                    "geom": f"LINESTRING({lon1} {lat1}, {lon2} {lat2})",
                },
            )
            segments.append(seg_id)

    return district_id, segments


async def seed_railway_stations(session):
    r = await session.execute(text("SELECT COUNT(*) AS n FROM railway_stations"))
    if (r.scalar() or 0) > 0:
        print("Railway stations already present, skipping.")
        return
    for name, lon, lat in RAILWAY_STATIONS:
        await session.execute(
            text("""
                INSERT INTO railway_stations (station_name, coordinates, operational_status, platform_count)
                VALUES (:name, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326), 'Operational', 2)
            """),
            {"name": name, "lon": lon, "lat": lat},
        )
    print(f"Inserted {len(RAILWAY_STATIONS)} railway stations.")


async def seed_traffic_counts(session, segment_ids: list[str]):
    r = await session.execute(text("SELECT COUNT(*) AS n FROM traffic_counts"))
    if (r.scalar() or 0) > 0:
        print("Traffic counts already present, skipping.")
        return
    for seg_id in segment_ids[:4]:
        for year in [2023, 2024]:
            await session.execute(
                text("""
                    INSERT INTO traffic_counts (segment_id, count_year, aadt, count_method, count_duration_days)
                    VALUES (:seg_id, :year, :aadt, 'Manual count', 7)
                """),
                {"seg_id": seg_id, "year": year, "aadt": 8000 + hash(seg_id + str(year)) % 5000},
            )
    print("Inserted traffic count records.")


async def seed_condition_surveys(session, segment_ids: list[str]):
    r = await session.execute(text("SELECT COUNT(*) AS n FROM condition_surveys"))
    if (r.scalar() or 0) > 0:
        print("Condition surveys already present, skipping.")
        return
    for seg_id in segment_ids[:4]:
        pci = 35 + hash(seg_id) % 50
        await session.execute(
            text("""
                INSERT INTO condition_surveys (segment_id, survey_date, pci_score, surveyor_name, survey_method)
                VALUES (:seg_id, CURRENT_DATE - INTERVAL '90 days', :pci, 'Demo Surveyor', 'Visual')
            """),
            {"seg_id": seg_id, "pci": min(85, max(15, pci))},
        )
    print("Inserted condition surveys.")


async def seed_work_orders(session, segment_ids: list[str]):
    r = await session.execute(text("SELECT COUNT(*) AS n FROM work_orders"))
    if (r.scalar() or 0) > 0:
        print("Work orders already present, skipping.")
        return
    statuses = ["Planned", "Approved", "Tendered", "In Progress"]
    for i, seg_id in enumerate(segment_ids[:3]):
        await session.execute(
            text("""
                INSERT INTO work_orders (segment_id, intervention_type, estimated_cost_ugx, status, start_date, end_date)
                VALUES (:seg_id, :itype, :cost, :status, CURRENT_DATE + 30, CURRENT_DATE + 90)
            """),
            {
                "seg_id": seg_id,
                "itype": "Resealing",
                "cost": 120_000_000,
                "status": statuses[i % len(statuses)],
            },
        )
    print("Inserted work orders.")


async def seed_maintenance_interventions(session, segment_ids: list[str]):
    r = await session.execute(text("SELECT COUNT(*) AS n FROM maintenance_interventions"))
    if (r.scalar() or 0) > 0:
        print("Maintenance interventions already present, skipping.")
        return
    for seg_id in segment_ids[:3]:
        await session.execute(
            text("""
                INSERT INTO maintenance_interventions (segment_id, intervention_type, start_date, completion_date, status, pre_works_pci, post_works_pci)
                VALUES (:seg_id, 'Pothole patching', CURRENT_DATE - 180, CURRENT_DATE - 150, 'Completed', 42, 58)
            """),
            {"seg_id": seg_id},
        )
    print("Inserted maintenance interventions.")


async def seed_budget(session, district_id: str):
    r = await session.execute(text("SELECT COUNT(*) AS n FROM budget_allocations"))
    if (r.scalar() or 0) > 0:
        print("Budget allocations already present, skipping.")
        return
    for year in [2023, 2024, 2025]:
        await session.execute(
            text("""
                INSERT INTO budget_allocations (year, district_id, amount_ugx, funding_source)
                VALUES (:year, :district_id, :amount, 'GoU')
            """),
            {"year": year, "district_id": district_id, "amount": 500_000_000 + year * 50_000_000},
        )
    print("Inserted budget allocations.")


async def main():
    async with async_session_maker() as session:
        try:
            district_id, segment_ids = await ensure_minimal_geo(session)
            await seed_railway_stations(session)
            await seed_traffic_counts(session, segment_ids)
            await seed_condition_surveys(session, segment_ids)
            await seed_work_orders(session, segment_ids)
            await seed_maintenance_interventions(session, segment_ids)
            await seed_budget(session, district_id)
            await session.commit()
            print("Demo data seed complete.")
        except Exception as e:
            await session.rollback()
            print(f"Seed failed: {e}")
            raise


if __name__ == "__main__":
    asyncio.run(main())

"""Quick check: print row counts for all tables."""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from sqlalchemy import text
from app.db.session import async_session_maker

TABLES = [
    "regions", "districts", "counties", "sub_counties", "parishes", "villages",
    "road_segments", "railway_segments", "railway_stations",
    "condition_surveys", "traffic_counts", "budget_allocations",
    "work_orders", "maintenance_interventions", "structures",
]

async def main():
    async with async_session_maker() as s:
        for t in TABLES:
            try:
                r = await s.execute(text(f"SELECT COUNT(*) FROM {t}"))
                print(f"{t}: {r.scalar()}")
            except Exception as e:
                print(f"{t}: ERROR - {e}")

asyncio.run(main())

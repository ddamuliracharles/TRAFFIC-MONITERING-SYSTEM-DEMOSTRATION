from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin_stats, auth, budget, counties, districts, parishes, regions, roads, railways, railway_stations, structures, sub_counties, surveys, villages, traffic_stations, traffic_counts, road_reserves, search, maintenance, work_orders, reports, users
from app.core.config import settings
from app.db.session import engine
from app.db.base import Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await engine.dispose()


app = FastAPI(
    title="UGIS API",
    description="Uganda Infrastructure GIS — Roads & Railways Asset Management",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(regions.router, prefix=settings.API_V1_PREFIX)
app.include_router(districts.router, prefix=settings.API_V1_PREFIX)
app.include_router(counties.router, prefix=settings.API_V1_PREFIX)
app.include_router(sub_counties.router, prefix=settings.API_V1_PREFIX)
app.include_router(parishes.router, prefix=settings.API_V1_PREFIX)
app.include_router(villages.router, prefix=settings.API_V1_PREFIX)
app.include_router(admin_stats.router, prefix=settings.API_V1_PREFIX)
app.include_router(roads.router, prefix=settings.API_V1_PREFIX)
app.include_router(railways.router, prefix=settings.API_V1_PREFIX)
app.include_router(railway_stations.router, prefix=settings.API_V1_PREFIX)
app.include_router(structures.router, prefix=settings.API_V1_PREFIX)
app.include_router(traffic_stations.router, prefix=settings.API_V1_PREFIX)
app.include_router(traffic_counts.router, prefix=settings.API_V1_PREFIX)
app.include_router(road_reserves.router, prefix=settings.API_V1_PREFIX)
app.include_router(search.router, prefix=settings.API_V1_PREFIX)
app.include_router(work_orders.router, prefix=settings.API_V1_PREFIX)
app.include_router(maintenance.router, prefix=settings.API_V1_PREFIX)
app.include_router(budget.router, prefix=settings.API_V1_PREFIX)
app.include_router(reports.router, prefix=settings.API_V1_PREFIX)
app.include_router(surveys.router, prefix=settings.API_V1_PREFIX)
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(users.router, prefix=settings.API_V1_PREFIX)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get(settings.API_V1_PREFIX)
async def api_root():
    """List available API route prefixes so clients can verify the correct backend is running."""
    return {
        "message": "UGIS API v1",
        "docs": "/docs",
        "routes": [
            "regions",
            "districts",
            "counties",
            "sub-counties",
            "parishes",
            "villages",
            "admin-stats",
            "roads",
            "railways",
            "railway-stations",
            "structures",
            "traffic-stations",
            "road-reserves",
            "search",
            "maintenance",
            "budget",
            "reports",
            "surveys",
            "auth",
            "users",
            "health",
        ],
    }


@app.get(settings.API_V1_PREFIX + "/health")
async def health_db():
    from sqlalchemy import text
    from fastapi.responses import JSONResponse
    from app.db.session import async_session_maker
    try:
        async with async_session_maker() as session:
            await session.execute(text("SELECT 1"))
            r_roads = await session.execute(text("SELECT COUNT(*) AS c FROM road_segments"))
            r_rail = await session.execute(text("SELECT COUNT(*) AS c FROM railway_segments"))
            r_updated = await session.execute(
                text("SELECT MAX(updated_at) AS t FROM road_segments")
            )
            road_count = r_roads.scalar() or 0
            railway_count = r_rail.scalar() or 0
            last_updated = r_updated.scalar()
        return {
            "status": "ok",
            "database": "connected",
            "road_count": road_count,
            "railway_count": railway_count,
            "last_updated": last_updated.isoformat() if last_updated else None,
        }
    except Exception as e:
        return JSONResponse(
            status_code=503,
            content={"status": "error", "database": "disconnected", "detail": str(e)},
        )

@echo off
setlocal
set PATH=%PATH%;C:\Program Files\PostgreSQL\18\bin
echo UGIS Database Setup
echo.
set /p PGPASS=Enter your PostgreSQL password for user postgres: 

set DATABASE_URL=postgresql+asyncpg://postgres:%PGPASS%@localhost:5432/ugis
set PGPASSWORD=%PGPASS%

echo.
echo Running migrations...
python -m alembic upgrade head
if errorlevel 1 (
    echo Migrations failed. Check that PostgreSQL is running and the password is correct.
    exit /b 1
)

echo.
echo Loading seed data...
psql -U postgres -d ugis -f "%~dp0..\infrastructure\init-db\02_seed_admin_boundaries.sql" -q
psql -U postgres -d ugis -f "%~dp0..\infrastructure\init-db\03_seed_sample_roads_rail.sql" -q

echo.
echo Done. You can start the backend with:
echo   set DATABASE_URL=postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/ugis
echo   python -m uvicorn app.main:app --reload --port 8000
echo.
endlocal

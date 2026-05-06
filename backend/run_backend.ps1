# Start UGIS backend with DB connection (use this so DATABASE_URL is set)
$env:DATABASE_URL = "postgresql+asyncpg://postgres:charles@127.0.0.1:5432/ugis"
Set-Location $PSScriptRoot
python -m uvicorn app.main:app --reload --port 8000

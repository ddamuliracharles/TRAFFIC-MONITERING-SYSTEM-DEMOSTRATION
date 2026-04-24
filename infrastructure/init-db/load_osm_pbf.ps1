# Load Uganda OSM PBF into PostGIS using osm2pgsql.
# Requires: osm2pgsql on PATH (e.g. install from https://osm2pgsql.org/ and add C:\Program Files\osm2pgsql\ to PATH).
# Database ugis must exist with PostGIS + UGIS schema (run: cd backend && alembic upgrade head).
#
# Usage: .\load_osm_pbf.ps1 [-DbName ugis] [-DbUser postgres] [-PgPassword ""] [-Host "127.0.0.1"] [-Port 5432] [-DataDir ""] [-SkipDownload]
#   -DataDir: folder for PBF file (default: script dir). Use e.g. ..\..\data to save to project data\.
param(
    [string]$DbName = "ugis",
    [string]$DbUser = "postgres",
    [string]$PgPassword = "",
    [string]$Host = "127.0.0.1",
    [int]$Port = 5432,
    [string]$DataDir = "",
    [switch]$SkipDownload
)

$ErrorActionPreference = "Stop"
$GeoFabrikUrl = "https://download.geofabrik.de/africa/uganda-latest.osm.pbf"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if ([string]::IsNullOrWhiteSpace($DataDir)) { $DataDir = $ScriptDir }
$PbfPath = Join-Path $DataDir "uganda-latest.osm.pbf"
if (-not (Test-Path $DataDir)) { New-Item -ItemType Directory -Path $DataDir -Force | Out-Null }

if (-not $SkipDownload) {
    Write-Host "Downloading Uganda OSM extract from GeoFabrik..."
    try {
        Invoke-WebRequest -Uri $GeoFabrikUrl -OutFile $PbfPath -UseBasicParsing
    } catch {
        Write-Host "Download failed. Download manually from $GeoFabrikUrl and save to: $PbfPath"
        exit 1
    }
    Write-Host "Downloaded to $PbfPath"
}

if (-not (Test-Path $PbfPath)) {
    Write-Host "PBF file not found: $PbfPath"
    exit 1
}

# osm2pgsql creates planet_osm_line, planet_osm_point, etc. Use --hstore for tags; --latlong for WGS84 way (optional).
$env:PGPASSWORD = $PgPassword
$osm2pgsqlExe = Get-Command osm2pgsql -ErrorAction SilentlyContinue
if (-not $osm2pgsqlExe) {
    Write-Host "osm2pgsql not found in PATH. Install from https://osm2pgsql.org/doc/install.html and add to PATH (e.g. C:\Program Files\osm2pgsql\)."
    Write-Host "Or run via Docker: docker run -v `"${DataDir}:/data`" -e PGPASSWORD=... openfirmware/osm2pgsql osm2pgsql -d $DbName -U $DbUser -H host.docker.internal -P $Port --hstore /data/uganda-latest.osm.pbf"
    exit 1
}

Write-Host "Running osm2pgsql (this may take several minutes)..."
& osm2pgsql -d $DbName -U $DbUser -H $Host -P $Port --hstore $PbfPath
if ($LASTEXITCODE -ne 0) {
    Write-Host "osm2pgsql failed. Ensure database $DbName exists and PostGIS is enabled."
    exit 1
}
Write-Host "Done. Next: run 04_osm_to_roads_rail.sql in psql (or transform_osm_to_ugis.py) to fill road_segments and railway_segments, then spatial_join_roads_to_admin.sql."

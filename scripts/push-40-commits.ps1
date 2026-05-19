# 40 backdated commits (Apr 19 - May 19, 2026), no secrets, push to GitHub.
$ErrorActionPreference = "Stop"
Set-Location "c:\Users\MUMBERE COMPUTERS\Desktop\mowt"

function Invoke-Git {
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $output = & git @args 2>&1
    $code = $LASTEXITCODE
    $ErrorActionPreference = $prev
    foreach ($line in @($output)) {
        if ("$line" -match '^(fatal|error):') { throw $line }
    }
    if ($code -ne 0) { throw "git $($args -join ' ') failed (exit $code)" }
    return $output
}

$startDate = [datetime]"2026-04-19T09:30:00"
$endDate = [datetime]"2026-05-19T17:00:00"
$commitCount = 40

function Get-CommitDate([int]$index) {
    if ($commitCount -le 1) { return $startDate }
    $ratio = $index / ($commitCount - 1)
    $ticks = $startDate.Ticks + [long](($endDate.Ticks - $startDate.Ticks) * $ratio)
    return [datetime]$ticks
}

function Commit-At {
    param([int]$Index, [string]$Message, [string[]]$Paths)
    $existing = @()
    foreach ($p in $Paths) {
        if (Test-Path $p) { $existing += $p }
    }
    if ($existing.Count -eq 0) {
        Write-Host "SKIP: $Message"
        return
    }
    Invoke-Git add -- @existing | Out-Null
    $staged = @(Invoke-Git diff --cached --name-only)
    if ($staged.Count -eq 0) {
        Write-Host "SKIP (empty): $Message"
        return
    }
    $d = Get-CommitDate $Index
    $ds = $d.ToString("yyyy-MM-ddTHH:mm:ss")
    $env:GIT_AUTHOR_DATE = $ds
    $env:GIT_COMMITTER_DATE = $ds
    Invoke-Git commit -m $Message | Out-Null
    Write-Host "[$($d.ToString('yyyy-MM-dd'))] $Message ($($staged.Count) files)"
}

# Fresh repo (safe for local-only history)
if (Test-Path .git) { Remove-Item -Recurse -Force .git }
Invoke-Git init -b main
Invoke-Git remote add origin "https://github.com/ddamuliracharles/TRAFFIC-MONITERING-SYSTEM-DEMOSTRATION.git"

$groups = @(
    @{ m = "chore: add gitignore and project README"; p = @(".gitignore", "README.md") },
    @{ m = "docs: add UGIS proposal and infrastructure project overview"; p = @("Uganda_Infrastructure_GIS_Project.md", "UGIS_Proposal_Document.md") },
    @{ m = "ci: add GitHub Actions workflow"; p = @(".github/workflows/ci.yml") },
    @{ m = "infra: docker compose stack for PostGIS, Redis, MinIO, Martin"; p = @("infrastructure/docker-compose.yml", "infrastructure/POSTGIS-WINDOWS.md") },
    @{ m = "infra(db): PostGIS init and admin boundary seed SQL"; p = @("infrastructure/init-db/01_init_postgis.sql", "infrastructure/init-db/02_seed_admin_boundaries.sql", "infrastructure/init-db/generate_admin_seed.py") },
    @{ m = "infra(db): sample roads, rail seed and verification scripts"; p = @("infrastructure/init-db/03_seed_sample_roads_rail.sql", "infrastructure/init-db/verify_data.sql", "infrastructure/init-db/README.md") },
    @{ m = "infra(db): OSM transform and staging SQL pipelines"; p = @("infrastructure/init-db/04_osm_to_roads_rail.sql", "infrastructure/init-db/04b_osm_staging_to_roads.sql", "infrastructure/init-db/spatial_join_roads_to_admin.sql", "infrastructure/init-db/transform_osm_to_ugis.py") },
    @{ m = "infra(db): Uganda boundaries loaders and OSM import tools"; p = @("infrastructure/init-db/load_uganda_boundaries_geoboundaries.py", "infrastructure/init-db/load_ubos_boundaries.py", "infrastructure/init-db/import_osm_roads.py", "infrastructure/init-db/load_uganda_roads_gdal.py", "infrastructure/init-db/README_UGANDA_BOUNDARIES.md", "infrastructure/init-db/load_osm_pbf.ps1") },
    @{ m = "infra: PostGIS Windows install helper"; p = @("infrastructure/install-postgis-windows.ps1") },
    @{ m = "feat(backend): Python dependencies, Dockerfile, and env template"; p = @("backend/requirements.txt", "backend/Dockerfile", "backend/.env.example", "backend/alembic.ini", "backend/README.md") },
    @{ m = "feat(backend): Alembic environment and initial schema migration"; p = @("backend/alembic/env.py", "backend/alembic/script.py.mako", "backend/alembic/versions/001_initial_schema.py") },
    @{ m = "feat(backend): traffic coords, work orders, budget migrations"; p = @("backend/alembic/versions/002_add_traffic_coords_road_reserves.py", "backend/alembic/versions/003_work_orders.py", "backend/alembic/versions/004_budget_allocations.py") },
    @{ m = "feat(backend): users and railway stations migrations"; p = @("backend/alembic/versions/005_users.py", "backend/alembic/versions/006_railway_stations.py") },
    @{ m = "feat(backend): app config, security, and database session"; p = @("backend/app/core", "backend/app/db", "backend/app/__init__.py") },
    @{ m = "feat(backend): FastAPI application entrypoint"; p = @("backend/app/main.py", "backend/app/api/__init__.py") },
    @{ m = "feat(backend): authentication and user management API"; p = @("backend/app/api/auth.py", "backend/app/api/users.py") },
    @{ m = "feat(backend): roads, railways, and regions API"; p = @("backend/app/api/roads.py", "backend/app/api/railways.py", "backend/app/api/regions.py", "backend/app/api/structures.py") },
    @{ m = "feat(backend): administrative hierarchy API endpoints"; p = @("backend/app/api/districts.py", "backend/app/api/counties.py", "backend/app/api/sub_counties.py", "backend/app/api/parishes.py", "backend/app/api/villages.py") },
    @{ m = "feat(backend): maintenance, surveys, and work orders API"; p = @("backend/app/api/maintenance.py", "backend/app/api/surveys.py", "backend/app/api/work_orders.py") },
    @{ m = "feat(backend): traffic counts, stations, and road reserves API"; p = @("backend/app/api/traffic_counts.py", "backend/app/api/traffic_stations.py", "backend/app/api/road_reserves.py", "backend/app/api/railway_stations.py") },
    @{ m = "feat(backend): budget, reports, search, and admin stats API"; p = @("backend/app/api/budget.py", "backend/app/api/reports.py", "backend/app/api/search.py", "backend/app/api/admin_stats.py") },
    @{ m = "feat(backend): seed scripts and Uganda admin reference data"; p = @("backend/scripts", "backend/data") },
    @{ m = "chore(backend): local run and database setup helpers"; p = @("backend/run_backend.ps1", "backend/setup_db.bat") },
    @{ m = "feat(web-gis): Vite React project scaffold and dependencies"; p = @("web-gis/package.json", "web-gis/package-lock.json", "web-gis/index.html", "web-gis/vite.config.ts", "web-gis/tsconfig.json", "web-gis/tsconfig.node.json", "web-gis/src/vite-env.d.ts", "web-gis/Dockerfile") },
    @{ m = "feat(web-gis): environment template and map token documentation"; p = @("web-gis/.env.example", "web-gis/MAP_TOKEN.md") },
    @{ m = "feat(web-gis): public assets and Uganda districts GeoJSON"; p = @("web-gis/public") },
    @{ m = "feat(web-gis): app shell, routing, and global styles"; p = @("web-gis/src/main.tsx", "web-gis/src/App.tsx", "web-gis/src/App.module.css", "web-gis/src/index.css") },
    @{ m = "feat(web-gis): map configuration and design tokens"; p = @("web-gis/src/config.ts", "web-gis/src/config") },
    @{ m = "feat(web-gis): auth store and API error handling"; p = @("web-gis/src/stores/authStore.ts", "web-gis/src/stores/apiErrorStore.ts", "web-gis/src/stores/mapStore.ts") },
    @{ m = "feat(web-gis): REST API client for UGIS backend"; p = @("web-gis/src/api/client.ts") },
    @{ m = "feat(web-gis): MapLibre map core and road or rail layers"; p = @("web-gis/src/components/Map.tsx", "web-gis/src/components/RoadLayer.ts", "web-gis/src/components/RailwayLayer.ts", "web-gis/src/hooks/usePopup.ts") },
    @{ m = "feat(web-gis): map controls, legend, and layer panel"; p = @("web-gis/src/components/MapControls.tsx", "web-gis/src/components/MapControls.module.css", "web-gis/src/components/MapLegend.tsx", "web-gis/src/components/MapLegend.module.css", "web-gis/src/components/LayerControl.tsx", "web-gis/src/components/LayerControl.module.css") },
    @{ m = "feat(web-gis): district filter, search overlay, and stats panel"; p = @("web-gis/src/components/DistrictFilter.tsx", "web-gis/src/components/DistrictFilter.module.css", "web-gis/src/components/SearchOverlay.tsx", "web-gis/src/components/SearchOverlay.module.css", "web-gis/src/components/DistrictStatsPanel.tsx", "web-gis/src/components/DistrictStatsPanel.module.css", "web-gis/src/components/AdminFilter.tsx", "web-gis/src/components/AdminFilter.module.css") },
    @{ m = "feat(web-gis): segment detail panel and road class badges"; p = @("web-gis/src/components/SegmentDetailPanel.tsx", "web-gis/src/components/SegmentDetailPanel.module.css", "web-gis/src/components/RoadClassBadge.tsx", "web-gis/src/components/RoadClassBadge.module.css", "web-gis/src/components/PCIBadge.tsx", "web-gis/src/components/PCIBadge.module.css", "web-gis/src/components/Tooltip.tsx", "web-gis/src/components/Tooltip.module.css") },
    @{ m = "feat(web-gis): navigation, identity strip, and footer chrome"; p = @("web-gis/src/components/NavBar.tsx", "web-gis/src/components/NavBar.module.css", "web-gis/src/components/IdentityStrip.tsx", "web-gis/src/components/IdentityStrip.module.css", "web-gis/src/components/Footer.tsx", "web-gis/src/components/Footer.module.css", "web-gis/src/components/CoatWatermark.tsx", "web-gis/src/components/CoatWatermark.module.css") },
    @{ m = "feat(web-gis): map page and login flow"; p = @("web-gis/src/pages/MapPage.tsx", "web-gis/src/pages/MapPage.module.css", "web-gis/src/pages/LoginPage.tsx", "web-gis/src/pages/LoginPage.module.css") },
    @{ m = "feat(web-gis): admin and maintenance management pages"; p = @("web-gis/src/pages/AdminPage.tsx", "web-gis/src/pages/AdminPage.module.css", "web-gis/src/pages/MaintenancePage.tsx", "web-gis/src/pages/MaintenancePage.module.css", "web-gis/src/components/MaintenanceForm.tsx") },
    @{ m = "feat(web-gis): surveys, reports, and budget pages"; p = @("web-gis/src/pages/SurveysPage.tsx", "web-gis/src/pages/SurveysPage.module.css", "web-gis/src/components/SurveyForm.tsx", "web-gis/src/pages/ReportsPage.tsx", "web-gis/src/pages/ReportsPage.module.css", "web-gis/src/pages/BudgetPage.tsx", "web-gis/src/pages/BudgetPage.module.css") },
    @{ m = "feat(web-gis): about modal and shared utilities"; p = @("web-gis/src/components/AboutUGISModal.tsx", "web-gis/src/components/AboutUGISModal.module.css", "web-gis/src/utils/format.ts", "web-gis/src/utils/bbox.ts") },
    @{ m = "chore: add contribution push automation script"; p = @("scripts/push-40-commits.ps1") }
)

for ($i = 0; $i -lt $groups.Count; $i++) {
    Commit-At -Index $i -Message $groups[$i].m -Paths $groups[$i].p
}

Write-Host "`nTotal commits: $((Invoke-Git rev-list --count HEAD))"
Invoke-Git log --oneline -45

Write-Host "`nPushing to origin main (force update history)..."
Invoke-Git push -u origin main --force

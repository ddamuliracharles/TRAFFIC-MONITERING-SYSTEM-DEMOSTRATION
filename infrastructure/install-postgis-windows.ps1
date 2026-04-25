# Run this script to open Stack Builder so you can install PostGIS.
# You only need to: pick PostGIS -> Next -> Next -> enter postgres password -> Finish.

$paths = @(
    "C:\Program Files\PostgreSQL\18\bin\stackbuilder.exe",
    "C:\Program Files\PostgreSQL\16\bin\stackbuilder.exe",
    "C:\Program Files\PostgreSQL\15\bin\stackbuilder.exe",
    "C:\Program Files\PostgreSQL\14\bin\stackbuilder.exe",
    "C:\Program Files (x86)\PostgreSQL\18\bin\stackbuilder.exe",
    "C:\Program Files (x86)\PostgreSQL\16\bin\stackbuilder.exe",
    "C:\Program Files (x86)\PostgreSQL\15\bin\stackbuilder.exe"
)
$found = $null
foreach ($p in $paths) {
    if (Test-Path $p) { $found = $p; break }
}
if ($found) {
    Write-Host "Starting Stack Builder: $found"
    Write-Host ""
    Write-Host "In Stack Builder:"
    Write-Host "  1. Select your PostgreSQL server -> Next"
    Write-Host "  2. Under 'Spatial Extensions', check 'PostGIS' -> Next"
    Write-Host "  3. Accept defaults -> Next"
    Write-Host "  4. Enter your postgres password when asked -> Install"
    Write-Host ""
    Start-Process -FilePath $found -Wait
} else {
    Write-Host "Stack Builder not found. Install PostGIS manually:"
    Write-Host "  - Start Menu -> PostgreSQL 15 (or your version) -> Stack Builder"
    Write-Host "  - Or download EDB installer with PostGIS: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads"
    Write-Host ""
    $dir = "C:\Program Files\PostgreSQL"
    if (Test-Path $dir) {
        Write-Host "Found PostgreSQL at: $dir"
        Get-ChildItem $dir -Directory | ForEach-Object { Write-Host "  - $($_.Name)" }
    }
}

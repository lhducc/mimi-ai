param(
  [string]$PgHost = "localhost",
  [int]$PgPort = 5432,
  [string]$PgUser = "postgres",
  [string]$PgPassword = "root"
)

$ErrorActionPreference = "Stop"
$env:PGPASSWORD = $PgPassword

$psql = (Get-Command psql -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
if (-not $psql) {
  $psql = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $psql) {
  throw "Khong tim thay psql.exe. Hay cai PostgreSQL hoac them bin/ vao PATH."
}

$sqlDir = $PSScriptRoot
$targets = @(
  @{ Db = "lumio";  File = "cgv_lumio.sql";       Label = "CGV" },
  @{ Db = "lotte";  File = "lotte.sql";           Label = "LOTTE" },
  @{ Db = "cinema"; File = "cinestar_cinema.sql"; Label = "CINESTAR" }
)

foreach ($t in $targets) {
  Write-Host "==> [$($t.Label)] Kiem tra & tao DB '$($t.Db)'..." -ForegroundColor Cyan
  $exists = & $psql -U $PgUser -h $PgHost -p $PgPort -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$($t.Db)';"
  if ($exists.Trim() -ne "1") {
    & $psql -U $PgUser -h $PgHost -p $PgPort -d postgres -c "CREATE DATABASE `"$($t.Db)`";"
  }
  Write-Host "==> [$($t.Label)] Dang import $($t.File) vao '$($t.Db)'..." -ForegroundColor Green
  & $psql -U $PgUser -h $PgHost -p $PgPort -d $t.Db -v ON_ERROR_STOP=1 -f (Join-Path $sqlDir $t.File) | Out-Null
}

Write-Host "`nHoan tat! Ca 3 database (lumio, lotte, cinema) da co day du du lieu." -ForegroundColor Green

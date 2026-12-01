#!/usr/bin/env bash
set -euo pipefail

PGHOST="${PGHOST:-localhost}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
export PGPASSWORD="${PGPASSWORD:-root}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

restore_db() {
  local db="$1"
  local file="$2"
  local label="$3"

  echo "==> [$label] Kiem tra & tao DB '$db'..."
  if [ "$(psql -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$db';")" != "1" ]; then
    psql -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d postgres -c "CREATE DATABASE \"$db\";"
  fi

  echo "==> [$label] Dang import $file vao '$db'..."
  psql -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d "$db" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/$file" >/dev/null
}

restore_db "lumio"  "cgv_lumio.sql"       "CGV"
restore_db "lotte"  "lotte.sql"           "LOTTE"
restore_db "cinema" "cinestar_cinema.sql" "CINESTAR"

echo "Hoan tat! Ca 3 database (lumio, lotte, cinema) da co day du du lieu."

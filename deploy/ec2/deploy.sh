#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/mimi-ai}"
DEPLOY_TARGET="${DEPLOY_TARGET:-all}"

log() {
  echo "[deploy-ec2] $*"
}

restart_if_exists() {
  local svc="$1"
  # Not "list-unit-files | grep -q": grep exits early, systemctl gets SIGPIPE and pipefail turns a match into failure.
  if systemctl cat "${svc}.service" >/dev/null 2>&1; then
    log "Restarting systemd service: ${svc}"
    sudo systemctl restart "${svc}"
    sudo systemctl is-active --quiet "${svc}"
  else
    log "Skipping ${svc}.service (not installed on this EC2)"
  fi
}

deploy_mimi() {
  log "=== Deploying MiMi Frontend ==="
  cd "$APP_DIR/mimi-ai"
  npm ci
  # The AI session code is compiled out unless this is set at build time (useAiAssistant.ts).
  VITE_MIMI_AI_ENABLED="${VITE_MIMI_AI_ENABLED:-1}" npm run build
  if ! grep -rqs "api/session" dist/assets frontend/dist/assets; then
    echo "Frontend build has no AI session code (VITE_MIMI_AI_ENABLED=${VITE_MIMI_AI_ENABLED:-1})" >&2; exit 1
  fi

  log "=== Deploying MiMi Backend ==="
  cd "$APP_DIR/mimi-ai/backend"
  if [ ! -d ".venv" ]; then
    python3 -m venv .venv
  fi
  .venv/bin/pip install --upgrade pip >/dev/null
  .venv/bin/pip install -r requirements.txt >/dev/null

  # Prepare voice models if missing (reuse existing files on EC2 if already downloaded elsewhere)
  if [ ! -f "models/silero/verified.json" ]; then
    log "Preparing Silero VAD model..."
    .venv/bin/python scripts/prepare_models.py --component vad || true
  fi
  if [ ! -f "models/vietasr/verified.json" ] && [ ! -d "models/vietasr" ]; then
    log "Preparing VietASR STT model..."
    .venv/bin/python scripts/prepare_stt.py || true
  fi
  if [ ! -f "models/codec/verified.json" ]; then
    log "Preparing TTS codec..."
    .venv/bin/python scripts/prepare_models.py --component codec || true
  fi
  if [ ! -f "models/blaze-d3/verified.json" ]; then
    log "Preparing Blaze-d3 TTS model..."
    .venv/bin/python scripts/prepare_models.py --component tts || true
  fi
  if [ ! -f "artifacts/reference.wav" ]; then
    mkdir -p artifacts
    if [ -f "$APP_DIR/mimi-ai/frontend/public/audio/mimi-greeting-helo.wav" ]; then
      log "Using bundled MiMi greeting voice as artifacts/reference.wav..."
      cp "$APP_DIR/mimi-ai/frontend/public/audio/mimi-greeting-helo.wav" "artifacts/reference.wav"
    elif [ -f "$APP_DIR/mimi-ai/video/public/audio/voice/clips/mimi01.wav" ]; then
      log "Using bundled MiMi clip as artifacts/reference.wav..."
      cp "$APP_DIR/mimi-ai/video/public/audio/voice/clips/mimi01.wav" "artifacts/reference.wav"
    fi
  fi

  # Detect existing MiMi systemd service or install mimi-backend.service
  local mimi_unit=""
  mimi_unit="$(systemctl list-unit-files --type=service --no-legend | awk '{print $1}' | grep -E '^mimi(-backend|-ai|-api)?\.service$' | head -n1 || true)"
  if [ -n "$mimi_unit" ]; then
    local svc_dir=""
    svc_dir="$(systemctl show -p WorkingDirectory --value "$mimi_unit" 2>/dev/null || true)"
    log "Detected systemd service: $mimi_unit (WorkingDirectory=${svc_dir:-unknown})"
    if [ -n "$svc_dir" ] && [ "$svc_dir" != "$APP_DIR/mimi-ai/backend" ] && [ -d "$svc_dir" ]; then
      log "Syncing .env.local, models, and reference.wav into $svc_dir..."
      cp -f "$APP_DIR/mimi-ai/backend/.env.local" "$svc_dir/.env.local" 2>/dev/null || true
      mkdir -p "$svc_dir/models" "$svc_dir/artifacts" "$svc_dir/.cache"
      cp -rn "$APP_DIR/mimi-ai/backend/models/." "$svc_dir/models/" 2>/dev/null || true
      cp -rn "$APP_DIR/mimi-ai/backend/.cache/." "$svc_dir/.cache/" 2>/dev/null || true
      cp -f "$APP_DIR/mimi-ai/backend/artifacts/reference.wav" "$svc_dir/artifacts/reference.wav" 2>/dev/null || true
    fi
    # Older units reject cinema context at 20 kB before the application can
    # enforce its own 128 kB message limit.
    local unit_path=""
    unit_path="$(systemctl show -p FragmentPath --value "$mimi_unit")"
    if [[ "$unit_path" == "/etc/systemd/system/$mimi_unit" ]] &&
       sudo grep -Eq '^ExecStart=.*uvicorn mimi\.app:app .*--ws-max-size 20000([[:space:]]|$)' "$unit_path"; then
      sudo sed -Ei.bak '/^ExecStart=.*uvicorn mimi\.app:app /s/--ws-max-size 20000([[:space:]]|$)/--ws-max-size 128000\1/' "$unit_path"
      sudo systemctl daemon-reload
    fi
    sudo systemctl restart "$mimi_unit"
    sudo systemctl is-active --quiet "$mimi_unit"
  else
    log "No existing mimi systemd unit found; checking processes on port 8765..."
    ps -ef | grep -E 'uvicorn|mimi\.app' | grep -v grep || true
    sudo fuser -k 8765/tcp 2>/dev/null || true
    sleep 1
    sudo tee /etc/systemd/system/mimi-backend.service >/dev/null <<EOF
[Unit]
Description=MiMi AI FastAPI Backend
After=network.target

[Service]
Type=simple
User=${USER}
WorkingDirectory=${APP_DIR}/mimi-ai/backend
Environment=PYTHONIOENCODING=utf-8
ExecStart=${APP_DIR}/mimi-ai/backend/.venv/bin/python -m uvicorn mimi.app:app --host 127.0.0.1 --port 8765 --ws-max-size 128000 --ws-max-queue 4 --no-access-log
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
    sudo systemctl daemon-reload
    sudo systemctl enable --now mimi-backend.service
  fi
}

# Write a systemd unit for a Java sandbox; reload systemd only when the unit changed.
install_java_unit() {
  local name="$1" desc="$2" dir="$3" jar="$4" port="$5" heap="$6" extra_env="${7:-}" extra_args="${8:-}"
  local unit="/etc/systemd/system/${name}.service" tmp
  tmp="$(mktemp)"
  cat >"$tmp" <<EOF
[Unit]
Description=${desc} (:${port})
After=network.target docker.service

[Service]
Type=simple
User=${USER}
WorkingDirectory=${dir}
${extra_env}
ExecStart=/bin/bash -c 'exec java -Xms96m -Xmx${heap} -jar ${jar} --server.port=${port} ${extra_args}'
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
  if ! sudo cmp -s "$tmp" "$unit"; then
    log "Installing systemd unit ${name}.service"
    sudo install -m 644 "$tmp" "$unit"
    sudo systemctl daemon-reload
    sudo systemctl enable "$name" >/dev/null 2>&1
  fi
  rm -f "$tmp"
}

# The cinema sandboxes share one PostgreSQL 16 (Docker, 127.0.0.1:5432, password from their application.yml).
# A fresh host gets the container and the public seed dumps; existing databases are never overwritten.
ensure_cinema_db() {
  if ! sudo docker ps -a --format '{{.Names}}' | grep -qx mimi-pg; then
    log "Creating PostgreSQL container mimi-pg"
    sudo docker volume create mimi_pgdata >/dev/null
    sudo docker run -d --name mimi-pg --restart unless-stopped -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=root \
      -p 127.0.0.1:5432:5432 -v mimi_pgdata:/var/lib/postgresql/data postgres:16-alpine >/dev/null
  fi
  sudo docker start mimi-pg >/dev/null
  for i in $(seq 1 30); do sudo docker exec mimi-pg pg_isready -U postgres >/dev/null 2>&1 && break; sleep 2; done
  local pair db file
  for pair in lumio:cgv_lumio.sql lotte:lotte.sql cinema:cinestar_cinema.sql; do
    db="${pair%%:*}"; file="${pair#*:}"
    if [ "$(sudo docker exec mimi-pg psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$db'")" != "1" ]; then
      log "Seeding database $db from cinema/seed-data/sql/$file"
      sudo docker exec mimi-pg psql -U postgres -q -c "CREATE DATABASE \"$db\""
      sudo docker exec -i mimi-pg psql -U postgres -q -v ON_ERROR_STOP=1 -d "$db" <"$APP_DIR/cinema/seed-data/sql/$file" >/dev/null
    fi
  done
}

apply_contest_cinema_data() {
  local today
  today="$(TZ=Asia/Ho_Chi_Minh date +%F)"
  if [[ "$today" < "2026-12-03" || "$today" > "2026-12-12" ]]; then
    return
  fi

  local state="/var/backups/mimi-contest-cinema-20261212"
  local pair brand db backup
  local -a pending=()
  sudo install -d -m 0700 "$state"
  for pair in cgv:lumio cinestar:cinema lotte:lotte; do
    db="${pair#*:}"
    if ! sudo test -f "$state/$db.applied"; then pending+=("$pair"); fi
  done
  if [ "${#pending[@]}" -eq 0 ]; then return; fi

  backup="$(sudo mktemp -d "$state/backup.XXXXXX")"
  for pair in "${pending[@]}"; do
    db="${pair#*:}"
    log "Backing up cinema sandbox database $db"
    sudo docker exec mimi-pg pg_dump -U postgres -Fc "$db" | sudo tee "$backup/$db.dump" >/dev/null
    sudo test -s "$backup/$db.dump"
  done
  for pair in "${pending[@]}"; do
    brand="${pair%%:*}"; db="${pair#*:}"
    log "Applying contest catalog to the $brand sandbox ($db)"
    python3 -B "$APP_DIR/cinema/seed-data/scripts/contest_catalog.py" --brand "$brand" --output /dev/stdout \
      | sudo docker exec -i mimi-pg psql -X -q -U postgres -v ON_ERROR_STOP=1 -d "$db"
    sudo touch "$state/$db.applied"
  done
}

deploy_cinema() {
  ensure_cinema_db
  local entry app svc port
  for entry in CGV:cgv:8089 CINESTAR:cinestar:8088 LOTTE:lotte:8091; do
    IFS=: read -r app svc port <<<"$entry"
    local dir="$APP_DIR/cinema/$app/backend"
    log "=== Building $app backend ==="
    cd "$dir"
    mvn -q -DskipTests package
    # Behind Caddy: trust X-Forwarded-* so same-origin HTTPS requests are not rejected as CORS.
    install_java_unit "mimi-$svc" "MiMi $app Sandbox" "$dir" 'target/*.jar' "$port" 320m \
      "Environment=SERVER_FORWARDHEADERSSTRATEGY=native"
    restart_if_exists "mimi-$svc"
    build_frontend "$APP_DIR/cinema/$app/frontend" "$app"
  done
  apply_contest_cinema_data
}

# Caddy serves each sandbox build at https://<name>.mimi-ai.online (deploy/ec2/Caddyfile).
build_frontend() {
  local fe="$1" label="$2"
  if [ -f "$fe/package.json" ]; then
    log "=== Building $label frontend ==="
    cd "$fe"
    npm ci --no-audit --no-fund
    npm run build
  fi
}

deploy_highlands() {
  local dir="$APP_DIR/highland/backend"
  log "=== Building Highlands backend ==="
  cd "$dir"
  mvn -q -DskipTests package
  install_java_unit mimi-highland "MiMi Highlands Sandbox" "$dir" 'target/highlands-sandbox-*.jar' 8080 384m \
    $'Environment=SANDBOX_ENFORCE_OPENING_HOURS=false\nEnvironment=SERVER_FORWARDHEADERSSTRATEGY=native\nEnvironment=SANDBOX_CORS_ORIGINS=https://highlands.mimi-ai.online,http://localhost:5173,http://localhost:5174,http://localhost:5175' \
    "--sandbox.ordering.enforce-opening-hours=false"
  restart_if_exists mimi-highland
  build_frontend "$APP_DIR/highland/frontend" Highlands
}

deploy_futa() {
  local dir="$APP_DIR/futa-bus/backend"
  log "=== Building FUTA backend ==="
  cd "$dir"
  mvn -q -DskipTests package
  install_java_unit mimi-futa "MiMi FUTA Bus Sandbox" "$dir" 'target/futa-sandbox-*.jar' 8081 384m \
    "Environment=SANDBOX_CORS_ORIGINS=https://futa.mimi-ai.online,http://localhost:5174"
  restart_if_exists mimi-futa
  build_frontend "$APP_DIR/futa-bus/frontend" FUTA
}

case "$DEPLOY_TARGET" in
  all)
    deploy_mimi
    deploy_cinema
    deploy_highlands
    deploy_futa
    ;;
  mimi)
    deploy_mimi
    ;;
  cinema)
    deploy_cinema
    ;;
  highlands)
    deploy_highlands
    ;;
  futa)
    deploy_futa
    ;;
  *)
    echo "Unknown DEPLOY_TARGET: $DEPLOY_TARGET"
    exit 1
    ;;
esac

if command -v caddy >/dev/null 2>&1 && systemctl is-active --quiet caddy 2>/dev/null && [ -f "$APP_DIR/deploy/ec2/Caddyfile" ]; then
  if ! sudo cmp -s "$APP_DIR/deploy/ec2/Caddyfile" /etc/caddy/Caddyfile; then
    log "Validating and installing Caddyfile from the repo..."
    sudo caddy validate --adapter caddyfile --config "$APP_DIR/deploy/ec2/Caddyfile"
    sudo cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.bak.$(date +%Y%m%d%H%M%S)"
    sudo install -m 644 "$APP_DIR/deploy/ec2/Caddyfile" /etc/caddy/Caddyfile
    sudo systemctl reload caddy
  fi
fi

if command -v nginx >/dev/null 2>&1 && systemctl is-active --quiet nginx 2>/dev/null; then
  log "Testing and reloading Nginx..."
  sudo nginx -t
  sudo systemctl reload nginx
fi

log "Running health check on MiMi backend (127.0.0.1:8765)..."
for i in $(seq 1 15); do
  if body="$(curl -fsS http://127.0.0.1:8765/api/health 2>/dev/null)"; then
    log "MiMi backend is HEALTHY: $body"
    exit 0
  fi
  sleep 2
done

log "WARNING: Health check did not return 200 on http://127.0.0.1:8765/api/health"
sudo journalctl -u mimi-backend -n 30 --no-pager || true
exit 1

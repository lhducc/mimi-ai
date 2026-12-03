#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/mimi-ai}"
DEPLOY_TARGET="${DEPLOY_TARGET:-all}"

log() {
  echo "[deploy-ec2] $*"
}

restart_if_exists() {
  local svc="$1"
  if systemctl list-unit-files | grep -q "^${svc}\.service"; then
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
ExecStart=${APP_DIR}/mimi-ai/backend/.venv/bin/python -m uvicorn mimi.app:app --host 127.0.0.1 --port 8765 --ws-max-size 20000 --ws-max-queue 4 --no-access-log
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
    sudo systemctl daemon-reload
    sudo systemctl enable --now mimi-backend.service
  fi
}

deploy_cinema() {
  for app in CGV CINESTAR LOTTE; do
    local dir="$APP_DIR/cinema/$app/backend"
    local svc="cinema-$(echo "$app" | tr '[:upper:]' '[:lower:]')"
    if [ -d "$dir" ] && systemctl list-unit-files | grep -q "^${svc}\.service"; then
      log "=== Building $app backend ==="
      cd "$dir"
      mvn -q -DskipTests package
      restart_if_exists "$svc"
    fi
    # Caddy serves this build at https://<app>.mimi-ai.online (deploy/ec2/Caddyfile).
    local fe="$APP_DIR/cinema/$app/frontend"
    if [ -f "$fe/package.json" ]; then
      log "=== Building $app frontend ==="
      cd "$fe"
      npm ci --no-audit --no-fund
      npm run build
    fi
  done
}

deploy_highlands() {
  local dir="$APP_DIR/highland/backend"
  if [ -d "$dir" ] && systemctl list-unit-files | grep -q "^mimi-highlands\.service"; then
    log "=== Building Highlands backend ==="
    cd "$dir"
    mvn -q -DskipTests package
    restart_if_exists "mimi-highlands"
  fi
}

deploy_futa() {
  local dir="$APP_DIR/futa-bus/backend"
  if [ -d "$dir" ] && systemctl list-unit-files | grep -q "^mimi-futa\.service"; then
    log "=== Building FUTA backend ==="
    cd "$dir"
    mvn -q -DskipTests package
    restart_if_exists "mimi-futa"
  fi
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

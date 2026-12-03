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
  npm run build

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

  restart_if_exists "mimi-backend"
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

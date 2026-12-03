#!/usr/bin/env bash
# Chay 1 lan duy nhat tren Ubuntu 22.04 / 24.04 EC2 de chuan bi moi truong deploy.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/lhducc/mimi-ai.git}"
APP_DIR="${APP_DIR:-/opt/mimi-ai}"
RUN_USER="${SUDO_USER:-$USER}"

echo "==> 1. Cai dat goi he thong (git, python3, java 21, maven, postgresql)..."
sudo apt-get update -y
sudo apt-get install -y git curl ca-certificates gnupg python3 python3-venv python3-pip maven postgresql postgresql-contrib
if ! command -v java >/dev/null 2>&1; then
  sudo apt-get install -y openjdk-21-jdk
fi
if ! systemctl is-active --quiet caddy 2>/dev/null; then
  sudo apt-get install -y nginx
fi

echo "==> 2. Cai dat Node.js 22..."
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "==> 3. Clone repository vao $APP_DIR..."
sudo mkdir -p "$APP_DIR"
sudo chown -R "$RUN_USER:$RUN_USER" "$APP_DIR"
if [ ! -d "$APP_DIR/.git" ]; then
  git clone -b main "$REPO_URL" "$APP_DIR"
fi

echo "==> 4. Cau hinh PostgreSQL password mac dinh 'root' (doi lai neu can)..."
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'root';"

echo "==> 5. Tao systemd service cho MiMi Backend..."
sudo tee /etc/systemd/system/mimi-backend.service >/dev/null <<EOF
[Unit]
Description=MiMi AI FastAPI Backend
After=network.target

[Service]
Type=simple
User=${RUN_USER}
WorkingDirectory=${APP_DIR}/mimi-ai/backend
Environment=PYTHONIOENCODING=utf-8
ExecStart=${APP_DIR}/mimi-ai/backend/.venv/bin/python -m uvicorn mimi.app:app --host 127.0.0.1 --port 8765 --ws-max-size 128000 --ws-max-queue 4 --no-access-log
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

if ! systemctl is-active --quiet caddy 2>/dev/null; then
  echo "==> 6. Cau hinh Nginx..."
  sudo cp "$APP_DIR/deploy/ec2/nginx-mimi.conf" /etc/nginx/sites-available/mimi
  sudo ln -sf /etc/nginx/sites-available/mimi /etc/nginx/sites-enabled/mimi
  sudo rm -f /etc/nginx/sites-enabled/default
  sudo systemctl enable nginx
else
  echo "==> 6. Phat hien Caddy dang chay — giu nguyen reverse proxy hien co (bo qua Nginx)."
fi

echo "==> 7. Cap quyen sudo restart khong can mat khau cho GitHub Actions deploy..."
sudo tee /etc/sudoers.d/mimi-deploy >/dev/null <<EOF
${RUN_USER} ALL=(ALL) NOPASSWD: /bin/systemctl restart mimi-backend, /bin/systemctl is-active --quiet mimi-backend, /bin/systemctl restart cinema-cgv, /bin/systemctl restart cinema-cinestar, /bin/systemctl restart cinema-lotte, /bin/systemctl restart mimi-highlands, /bin/systemctl restart mimi-futa, /bin/systemctl reload nginx, /usr/sbin/nginx -t, /usr/bin/journalctl -u mimi-backend *
EOF
sudo chmod 440 /etc/sudoers.d/mimi-deploy

sudo systemctl daemon-reload
sudo systemctl enable mimi-backend

echo "==> 8. Chay deploy lan dau..."
APP_DIR="$APP_DIR" DEPLOY_TARGET="mimi" bash "$APP_DIR/deploy/ec2/deploy.sh"

echo "Hoan tat bootstrap EC2! Mo http://<EC2_PUBLIC_IP> de kiem tra."

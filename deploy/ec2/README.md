# CI/CD tự động deploy lên AWS EC2

Hệ thống sử dụng 2 workflow GitHub Actions:
- [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml): chạy `npm run check` (MiMi FE) và `pytest` (MiMi BE) trên mọi PR và push vào `dev`.
- [`.github/workflows/deploy-ec2.yml`](../../.github/workflows/deploy-ec2.yml): tự động kiểm tra rồi SSH deploy lên AWS EC2 mỗi khi push/merge vào nhánh `main` (hoặc chạy tay bằng **Run workflow**).

## Bước 1 — Thiết lập EC2 lần đầu (1 lệnh)

SSH vào máy chủ Ubuntu EC2 (mở sẵn cổng `22`, `80`, `443` trong Security Group) và chạy:

```bash
curl -fsSL https://raw.githubusercontent.com/lhducc/mimi-ai/main/deploy/ec2/bootstrap-ec2.sh | bash
```

*(Hoặc `git clone` repo rồi chạy `bash deploy/ec2/bootstrap-ec2.sh`.)*

### Reverse proxy

Nếu EC2 đang chạy Caddy, `deploy.sh` cài [`deploy/ec2/Caddyfile`](Caddyfile) vào `/etc/caddy/Caddyfile` (kiểm tra cú pháp trước, giữ bản sao `Caddyfile.bak.*`, rồi `reload`). Sửa proxy trong repo, không sửa tay trên server. Caddyfile không ghi đè header `Origin`: backend chỉ nhận `/api/session` và POST giữ ghế/đặt vé từ origin trong `MIMI_ALLOWED_ORIGINS`. Truy cập HTTP bằng IP được chuyển sang domain HTTPS.

## Bước 2 — Thêm Secrets trên GitHub

Vào **GitHub Repository → Settings → Secrets and variables → Actions → Secrets → New repository secret**, thêm các secret sau:

| Tên Secret | Bắt buộc | Giá trị |
|---|---|---|
| `EC2_HOST` | Có | IP public hoặc domain của EC2 (vd: `54.251.xxx.xxx`) |
| `EC2_USER` | Có | User SSH của EC2 (Ubuntu là `ubuntu`, Amazon Linux là `ec2-user`) |
| `EC2_SSH_KEY` | Có | Toàn bộ nội dung file private key `.pem` (từ `-----BEGIN ...` đến `-----END ...`) |
| `DEEPSEEK_API_KEY` | Tùy chọn | API key DeepSeek để tự động ghi vào `mimi-ai/backend/.env.local` |
| `EC2_PORT` | Tùy chọn | Cổng SSH nếu khác `22` |

### Variables tùy chọn (tab **Variables**)
- `EC2_APP_DIR`: thư mục code trên EC2 (mặc định `/opt/mimi-ai`).
- `MIMI_LLM_MODEL`: `deepseek-flash` (mặc định) hoặc `deepseek-v4-pro`.
- `MIMI_ENABLE_PAID_API`: `1` hoặc `0`.
- `MIMI_ALLOWED_ORIGINS`: danh sách origin (phân cách bằng dấu phẩy) backend chấp nhận cho `/api/session` và POST giữ ghế/đặt vé, mặc định `https://mimi-ai.online,https://www.mimi-ai.online,https://18-140-56-118.sslip.io`. Khi đổi domain, cập nhật cả biến này và `deploy/ec2/Caddyfile`; origin không có trong danh sách bị từ chối 403 và MiMi báo “Chưa kết nối được MiMi”.

## Bước 3 — Deploy

Từ lúc này, mỗi lần bạn **push/merge vào `main`**, GitHub Actions sẽ tự động:
1. Build & kiểm tra MiMi Frontend (`tsc`, `eslint`, `vite build`) + chạy toàn bộ `pytest` backend.
2. SSH vào EC2, kéo code mới nhất từ `main`, build lại frontend/backend, khởi động lại `mimi-backend` + các service sandbox (nếu đã cài), reload Nginx.
3. Gọi health check `http://127.0.0.1:8765/api/health` để xác nhận server lên thành công.

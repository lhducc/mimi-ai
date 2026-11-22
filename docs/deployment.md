# Deploy frontend MiMi lên Vercel

Repository: `https://github.com/lhducc/mimi-ai`. Production branch: `main`. Domain dự kiến: `mimi-ai.online`.

## Cấu hình

Import repository vào Vercel, giữ **Root Directory là thư mục gốc repo** (không chọn `frontend`). File `vercel.json` tại root cấu hình:

| Mục | Giá trị |
| --- | --- |
| Framework | Vite |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `frontend/dist` |

Chọn Node.js 22.x trong Project Settings để phù hợp môi trường phát triển. Root package quản lý npm workspace và lockfile; lệnh build chuyển sang `@mimi/frontend`. Không cần environment variables cho bản UI hiện tại. Không đặt OpenAI key hoặc payment secret vào biến `VITE_*`.

Landing nằm tại `/`, app tại `/#home`. Router hiện dùng hash nên không cần rewrite SPA riêng. Backend vẫn trống. Bản deploy chỉ có hành vi demo đang được ghi rõ trong UI.

## Domain

Sau khi deployment Ready, thêm `mimi-ai.online` vào Project → Settings → Domains. Có thể thêm `www.mimi-ai.online` và redirect về domain gốc nếu muốn sử dụng cả hai.

Lấy chính xác A/CNAME/TXT mà Vercel hiển thị cho dự án rồi cập nhật tại nơi đang quản lý DNS của domain. Không dùng địa chỉ IP hay CNAME của dự án khác. Không cần chuyển nameserver để chỉ trỏ website; giữ nguyên MX và các bản ghi email/xác minh hiện có.

Xác minh domain có trạng thái valid, HTTPS hoạt động, landing và app mở được, asset tải thành công và refresh route vẫn đúng. Khi liên kết GitHub đã hoàn tất, push `main` sẽ tạo deployment production theo cấu hình dự án.

Không coi việc có file cấu hình là đã deploy hoặc đã gắn domain; trạng thái phải được xác nhận từ Vercel và URL công khai.

Tài liệu: [Vite trên Vercel](https://vercel.com/docs/frameworks/frontend/vite), [cấu hình dự án](https://vercel.com/docs/project-configuration), [thêm domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain).

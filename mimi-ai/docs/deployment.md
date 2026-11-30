# Deploy frontend MiMi lên Vercel

Repository: `https://github.com/lhducc/mimi-ai`. Production branch: `main`. Domain production: [mimi-ai.online](https://mimi-ai.online). Alias Vercel: [mimi-ai-dusky.vercel.app](https://mimi-ai-dusky.vercel.app).

## Trạng thái đã xác nhận

- Project Vercel `mimi-ai`, scope `duclhse182106-fpteduvns-projects`, đã liên kết GitHub `lhducc/mimi-ai` và production branch `main`.
- Deployment production đầu tiên đạt `READY`; alias công khai trả HTTP 200 không cần đăng nhập. Đã dùng Chrome headless kiểm tra landing, CTA mở app và mobile 390px, không có lỗi JavaScript.
- Domain `mimi-ai.online` đã thêm vào project. Sau khi người dùng xác nhận Cloudflare Domain Connect, Vercel báo `configured-correctly`, `verified: true`. HTTPS domain trả HTTP 200 với nội dung MiMi.
- DNS tiếp tục quản lý trên Cloudflare (`art.ns.cloudflare.com`, `rihana.ns.cloudflare.com`). Tại thời điểm xác minh, apex trả A `216.198.79.1` và `64.29.17.1`. Khi cần chỉnh lại, lấy giá trị mới nhất từ Vercel; không mặc định bản ghi sẽ không đổi.
- Chỉ gắn apex, chưa thêm `www`. Chứng thư HTTPS do nền tảng quản lý. Không có backend, voice/API đối tác hoặc giao dịch thật được thêm trong bước deploy.

## Cấu hình

Sau khi gom service vào `mimi-ai/`, project hiện tại có thể giữ **Root Directory là thư mục gốc repo**. File `vercel.json` tại gốc repo chuyển lệnh cài/build vào service:

| Mục | Giá trị |
| --- | --- |
| Framework | Vite |
| Install Command | `npm --prefix mimi-ai ci` |
| Build Command | `npm --prefix mimi-ai run build` |
| Output Directory | `mimi-ai/frontend/dist` |

Nếu tạo project với **Root Directory `mimi-ai`**, file `mimi-ai/vercel.json` dùng `npm ci`, `npm run build`, output `frontend/dist`. Không chọn riêng `mimi-ai/frontend` vì package và lockfile thuộc service. Chưa đổi cài đặt project từ xa hay deploy trong lần chuyển thư mục này; trạng thái production bên trên là lịch sử trước khi chuyển.

Project Vercel trước khi chuyển dùng Node.js 26.x; build production đã đạt. Môi trường local dùng Node.js 22.15, engines hiện cho phép từ 22.12.0. Package tại `mimi-ai/package.json` quản lý npm workspace và lockfile riêng; lệnh build chuyển sang `@mimi/frontend`. Không cần environment variables cho bản UI hiện tại. Không đặt OpenAI key hoặc payment secret vào biến `VITE_*`.

Vercel CLI liên kết bằng `.vercel/` và có thể tạo `.env.local` chứa OIDC token. Cả hai đã được loại khỏi Git; không commit hoặc sao chép nội dung token vào tài liệu.

Landing nằm tại `/`, app tại `/#home`. Router hiện dùng hash nên không cần rewrite SPA riêng. Cấu hình Vercel này chỉ deploy frontend; backend FastAPI/worker model hiện chạy local và không được đưa lên Vercel bằng cấu hình này. Chưa có deployment backend công khai. Bản frontend public vẫn chỉ có hành vi demo nếu không có backend tương thích được cấu hình riêng.

PWA production tạo manifest/service worker khi build, launch URL `/?source=pwa#home`. Vercel headers trong `vercel.json` ngăn giữ worker/manifest cũ qua HTTP cache. Xem [hướng dẫn cài và kiểm tra PWA](pwa.md); icon đã cài từ bản website trước cần được thêm lại trên iPhone.

## Domain

Sau khi deployment Ready, thêm `mimi-ai.online` vào Project → Settings → Domains. Có thể thêm `www.mimi-ai.online` và redirect về domain gốc nếu muốn sử dụng cả hai.

Lấy chính xác A/CNAME/TXT mà Vercel hiển thị cho dự án rồi cập nhật tại nơi đang quản lý DNS của domain. Không dùng địa chỉ IP hay CNAME của dự án khác. Không cần chuyển nameserver để chỉ trỏ website; giữ nguyên MX và các bản ghi email/xác minh hiện có.

Xác minh domain có trạng thái valid, HTTPS hoạt động, landing và app mở được, asset tải thành công và refresh route vẫn đúng. Khi liên kết GitHub đã hoàn tất, push `main` sẽ tạo deployment production theo cấu hình dự án.

Không coi việc có file cấu hình là đã deploy hoặc đã gắn domain; trạng thái phải được xác nhận từ Vercel và URL công khai.

Tài liệu: [Vite trên Vercel](https://vercel.com/docs/frameworks/frontend/vite), [cấu hình dự án](https://vercel.com/docs/project-configuration), [thêm domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain).

## Chốt phát hành giao diện — 24/11/2026

Người dùng đã yêu cầu push → PR → merge main → deploy bản giao diện hiện tại. Trước phát hành: main local khớp origin/main, không có unmerged files; npm run check đạt,39 bài frontend và2 bài PWA production đạt. QA screenshot đã dọn và không tái tạo trong test thường. Kiểm tra file thay đổi không phát hiện mẫu credential; .env.local/.vercel/artifacts tiếp tục được ignore. Project Vercel xác nhận mimi-ai, repo lhducc/mimi-ai, production branch main, root repo và output frontend/dist đúng.

Bản này gồm landing/home đã duyệt, Calling Dynamic UI, tài khoản/onboarding/GPS và phản hồi form MiMi. Backend vẫn chưa triển khai, các giới hạn demo/xác minh/voice/thanh toán giữ như mô tả chức năng. Khi merge xong cần xác nhận deployment Ready, SHA merge và domain production; không coi build local là bằng chứng đã phát hành.

## Bản chuẩn bị deploy sau cập nhật Plan 2 — 24/11/2026

Người dùng chốt danh mục14 dịch vụ, icon3D MiMi, các trạng thái phát triển và tinh chỉnh PWA/onboarding/Calling. Đã rà bỏ component VoiceCapture và CSS cũ không còn dùng, dọn106 ảnh QA trong artifacts/ui. Build/typecheck/lint đạt,44 bài frontend và2 bài PWA production đạt trên bản local. Bản này sẵn sàng cho bước push/PR/merge/deploy tiếp theo; tác vụ dọn code chưa tạo deployment mới hoặc xác minh domain production cho các thay đổi này. Chi tiết trong design/ui-review.md.

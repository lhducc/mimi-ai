# MiMi PWA

## Cài trên iPhone

1. Nếu đã thêm icon từ bản chưa có PWA, xóa icon cũ khỏi màn hình chính.
2. Mở `https://mimi-ai.online/?source=pwa#home` bằng Safari.
3. Chọn Chia sẻ → Thêm vào Màn hình chính. Nếu có lựa chọn “Mở dưới dạng ứng dụng web”, bật lựa chọn đó rồi chọn Thêm.
4. Mở MiMi từ icon mới: tên hiển thị MiMi, mở trang chủ app, không ở trong tab Safari có thanh địa chỉ. Giao diện giữ thanh điều hướng mobile và safe area theo bố cục app hiện có.

Nếu thiết bị vẫn dùng icon/metadata cũ, đóng các cửa sổ MiMi và cài lại từ trang đã tải phiên bản mới. Không cần xóa toàn bộ dữ liệu Safari vì có thể mất hồ sơ/đơn demo đã lưu.

## Cấu hình

- `vite-plugin-pwa` tạo `/manifest.webmanifest` và `/sw.js` khi production build. Dev server không đăng ký service worker để tránh cache che bản sửa UI.
- Manifest: `id: /`, `scope: /`, `display: standalone`, `start_url: /?source=pwa#home`, tên MiMi, ngôn ngữ vi, theme/background lavender.
- Browser thường mở `/` vẫn thấy landing. Bản standalone mở root không có hash sẽ ưu tiên trang chủ app, có hỗ trợ `navigator.standalone` trên iOS. Các hash route được chọn rõ vẫn giữ nguyên.
- Apple metadata: web-app-capable, tên MiMi, status bar default, viewport-fit cover và apple-touch-icon. Bộ icon v2 được xuất xác định từ artwork gốc 1254×1254, không tạo lại logo/nhân vật: bỏ khoảng trống bên ngoài tile và padding tím bổ sung để tránh icon lồng trong một ô khác. PNG 64/192/512, maskable 512 và Apple icon 180 dùng cùng tile đầy khung; hệ điều hành áp mặt nạ riêng. Đã xem mô phỏng bo góc/tròn, chưa cài lên điện thoại vật lý.
- Favicon có crop riêng ưu tiên mặt/tai nghe ở kích thước nhỏ: ICO đa cỡ 16/32/48/64 và PNG 16/32. Head dùng URL favicon-v2 và query v=2 cho icon cài đặt để tránh giữ hình cũ trong cache; Workbox precache toàn bộ public/icons và nhận tham số phiên bản này khi tìm cache.
- Tái xuất từ root bằng `python frontend/scripts/export_icons.py` (cần Pillow). Script chứa vùng crop và kích thước, chạy ở bất kỳ cwd nào cũng được; file nguồn giữ nguyên. Thay thế preset cũ pwa-assets.config.mjs vì preset đó thêm padding/nền tím. Không cần dùng imagegen cho bước xuất kích thước từ artwork đã duyệt.

## Nút cài trên landing

Thẻ “MiMi ngay trên màn hình chính” nằm trong cột nội dung hero, thay vị trí CTA Khám phá bản demo (mobile nằm trước mascot), căn trái với icon cạnh nội dung. Lắng nghe beforeinstallprompt từ lúc khởi tạo app, kể cả khi người dùng đang ở route khác. Khi có sự kiện, hiện Cài MiMi và gọi prompt đúng từ thao tác người dùng; event chỉ dùng một lần. Không hiển thị thành công chỉ vì userChoice accepted: chờ appinstalled. Khi người dùng từ chối, cho phép xem hướng dẫn; lỗi prompt cũng mở hướng dẫn. Nếu đang chạy standalone hoặc vừa nhận appinstalled, hiện Mở MiMi thay hành động cài.

Khi không có lời mời cài, nút Cách cài MiMi mở dialog native có các lựa chọn iPhone/iPad, Android và Máy tính. iPhone dùng hướng dẫn Chia sẻ → Thêm vào Màn hình chính; website không thể tự mở hộp cài native như Chromium. Dialog hỗ trợ Escape, giữ focus bên trong và trả focus về nút mở, nội dung dài cuộn được. Không giả lập là cài xong. Safari và các trình duyệt không hỗ trợ sự kiện vẫn dùng hướng dẫn được.

Dev local không bật service worker; nút hướng dẫn vẫn xem được. Kiểm tra cài đặt/worker bằng production preview, không suy từ synthetic event rằng đã cài native thật. Nguồn: [MDN về lời mời cài](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt), [web.dev về cài trên iOS](https://web.dev/learn/pwa/installation/).

## Cache và cập nhật

- Precache HTML, JS, CSS, font, manifest và icon để mở lại app shell khi offline sau lần tải online đầu tiên.
- Hình trong `/assets/` được cache khi xem qua service worker, CacheFirst, tối đa 48 ảnh/30 ngày. Ảnh chưa từng xem có thể chưa có khi offline.
- Navigation dùng shell fallback, loại `/api` và `/.well-known/`. Không cache API, audio, thanh toán hoặc dữ liệu đối tác. Các luồng nghiệp vụ hiện vẫn là demo local.
- Service worker đăng ký sau khi trang tải xong, kiểm tra cập nhật khi quay lại cửa sổ online. Worker mới chờ cửa sổ cũ đóng; không ép reload hay dùng autoUpdate giữa một form/booking. Khi cần nhận bản mới, đóng tất cả cửa sổ MiMi rồi mở lại.
- Vercel phục vụ sw.js với no-cache/no-store, manifest no-cache. Các assets có hash theo bản build.

## Kiểm tra

`npm run check` kiểm tra TypeScript, lint và build. `npm run test` chạy bộ UI, gồm các tình huống cài PWA trên landing. `npm run test:pwa` build rồi chạy 2 test trên Vite preview cổng 4173:

- Manifest và metadata Apple, kích thước PNG thật khớp từng entry, Apple icon 180×180, start URL mở đúng app. Chrome DevTools không báo lỗi installability sau khi bỏ qua `in-incognito` do context kiểm thử của Playwright. Bản icon nguồn 1254 từng bị từ chối; đã sửa bằng bộ icon chuẩn và kiểm tra lại.
- Mô phỏng `navigator.standalone` và viewport 390×844; worker active/control; reload online để cache hình rồi mở lại offline, font/UI/hình trong viewport và điều hướng vẫn truy cập được.

Kết quả PWA ghi trong `frontend/test-results-pwa` (không commit) để không xung đột trace với bộ UI. Ảnh kiểm tra nằm trong `artifacts/ui/pwa-offline-iphone-size.png`.

Kiểm thử trên Chrome headless không thay thế việc cài từ Safari trên iPhone vật lý. Chưa xác nhận trên thiết bị người dùng, và không tuyên bố notification, microphone hay thanh toán đã hoạt động. Runtime dependencies có `npm audit --omit=dev` sạch tại thời điểm triển khai; npm audit đầy đủ còn 4 moderate trong chuỗi build của Workbox/glob/minimatch, chưa dùng override major hoặc audit fix --force.

Tham khảo: [WebKit về Home Screen web apps và manifest](https://webkit.org/blog/13878/), [đăng ký service worker trong Vite PWA](https://vite-pwa-org.netlify.app/guide/register-service-worker), [chiến lược cập nhật](https://vite-pwa-org.netlify.app/guide/service-worker-strategies-and-behaviors).

## Ô nhập trên iPhone

Giữ cỡ chữ input/textarea/select tối thiểu16px ở mobile và thiết bị pointer:coarse để tránh focus auto-zoom. Không khóa zoom người dùng bằng viewport metadata. Quy tắc nằm trong shared/styles/global.css để các style gọn ở Voice/checkout không làm ô nhập nhỏ lại. Test mobile-inputs.spec.ts kiểm tra computed font và viewport; vẫn cần kiểm tra bàn phím/zoom trên iPhone vật lý.

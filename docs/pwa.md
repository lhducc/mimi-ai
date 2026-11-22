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
- Apple metadata: web-app-capable, tên MiMi, status bar `default`, viewport-fit cover và apple-touch-icon. Dùng artwork gốc 1254×1254, không tạo lại logo/nhân vật. Công cụ `@vite-pwa/assets-generator@2.0.0` xuất PNG 192/512 cho manifest, maskable 512 có padding riêng, Apple touch icon 180 nền tím và favicon 48; các file nằm ở `frontend/public/icons/`. Avatar dùng cùng icon 192 để tránh tải PNG nguồn 1.7MB cho hình nhỏ.
- Preset giữ trong `frontend/pwa-assets.config.mjs`. Để tái xuất, copy `src/shared/assets/brand/mimi-app-icon-source.png` sang `public/icons/mimi-app-icon.png`, chạy `npx --yes --package=@vite-pwa/assets-generator@2.0.0 pwa-assets-generator --config pwa-assets.config.mjs` từ frontend, rồi bỏ bản sao nguồn trong public. Artwork gốc luôn giữ nguyên. Đã xem Apple icon sau khi xuất, không có viền trắng lớn của preset mặc định. Chưa có bộ splash screen riêng theo từng thiết bị.

## Cache và cập nhật

- Precache HTML, JS, CSS, font, manifest và icon để mở lại app shell khi offline sau lần tải online đầu tiên.
- Hình trong `/assets/` được cache khi xem qua service worker, CacheFirst, tối đa 48 ảnh/30 ngày. Ảnh chưa từng xem có thể chưa có khi offline.
- Navigation dùng shell fallback, loại `/api` và `/.well-known/`. Không cache API, audio, thanh toán hoặc dữ liệu đối tác. Các luồng nghiệp vụ hiện vẫn là demo local.
- Service worker đăng ký sau khi trang tải xong, kiểm tra cập nhật khi quay lại cửa sổ online. Worker mới chờ cửa sổ cũ đóng; không ép reload hay dùng autoUpdate giữa một form/booking. Khi cần nhận bản mới, đóng tất cả cửa sổ MiMi rồi mở lại.
- Vercel phục vụ sw.js với no-cache/no-store, manifest no-cache. Các assets có hash theo bản build.

## Kiểm tra

`npm run check` kiểm tra TypeScript, lint và build. `npm run test` giữ bộ 11 test UI. `npm run test:pwa` build rồi chạy 2 test trên Vite preview cổng 4173:

- Manifest và metadata Apple, kích thước PNG thật khớp từng entry, Apple icon 180×180, start URL mở đúng app. Chrome DevTools không báo lỗi installability sau khi bỏ qua `in-incognito` do context kiểm thử của Playwright. Bản icon nguồn 1254 từng bị từ chối; đã sửa bằng bộ icon chuẩn và kiểm tra lại.
- Mô phỏng `navigator.standalone` và viewport 390×844; worker active/control; reload online để cache hình rồi mở lại offline, font/UI/hình trong viewport và điều hướng vẫn truy cập được.

Kết quả PWA ghi trong `frontend/test-results-pwa` (không commit) để không xung đột trace với bộ UI. Ảnh kiểm tra nằm trong `artifacts/ui/pwa-offline-iphone-size.png`.

Kiểm thử trên Chrome headless không thay thế việc cài từ Safari trên iPhone vật lý. Chưa xác nhận trên thiết bị người dùng, và không tuyên bố notification, microphone hay thanh toán đã hoạt động. Runtime dependencies có `npm audit --omit=dev` sạch tại thời điểm triển khai; npm audit đầy đủ còn 4 moderate trong chuỗi build của Workbox/glob/minimatch, chưa dùng override major hoặc audit fix --force.

Tham khảo: [WebKit về Home Screen web apps và manifest](https://webkit.org/blog/13878/), [đăng ký service worker trong Vite PWA](https://vite-pwa-org.netlify.app/guide/register-service-worker), [chiến lược cập nhật](https://vite-pwa-org.netlify.app/guide/service-worker-strategies-and-behaviors).

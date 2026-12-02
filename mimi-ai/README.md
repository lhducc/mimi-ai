# MiMi

Ứng dụng AI voice first cho bài dự thi MoMo TechContest.
Frontend React/Vite có Calling nối STT → DeepSeek → giọng MiMi, chuyển dịch vụ qua Stinger và các luồng chọn dịch vụ. Backend local FastAPI có điều phối voice cùng API tài khoản, hồ sơ, reminder và đơn sandbox. FE chưa nối API nghiệp vụ này; thao tác dữ liệu cá nhân/đơn trên FE vẫn dùng localStorage. Chưa tích hợp đối tác hoặc thanh toán thật.

## Chạy dự án

Yêu cầu Node.js 22.12+ và npm 10+.

```sh
npm install
npm run dev
```

Chạy các lệnh từ thư mục `mimi-ai/` (từ gốc repo: `cd mimi-ai`). Frontend mặc định tại http://localhost:5173.

| Lệnh | Công dụng |
| --- | --- |
| `npm run dev` | Chạy frontend với hot reload |
| `npm run typecheck` | Kiểm tra TypeScript |
| `npm run lint` | Kiểm tra quy tắc code |
| `npm run build` | Kiểm tra kiểu và xuất bản build vào `frontend/dist` |
| `npm run preview` | Xem bản build sau khi build |
| `npm run check` | Chạy typecheck, lint và build |
| `npm run test` | Kiểm tra luồng sử dụng và responsive bằng Chrome headless |
| `npm run test:pwa` | Build và kiểm tra manifest, chế độ standalone và mở lại offline |
| `npm run format` | Định dạng code bằng Prettier |
| `npm run backend` | Chạy backend local tại cổng 8765 |
| `npm run test:backend` | Kiểm tra backend với dữ liệu tạm/fixture |
| `npm run test:backend-server` | Kiểm tra HTTP/WebSocket server local, không gọi API trả phí |

## Cấu trúc

```text
mimi-ai/
├── frontend/                   # React + TypeScript + Vite, chung cho web/PWA
│   ├── public/                 # File tĩnh giữ nguyên tên/đường dẫn
│   ├── src/
│   │   ├── app/                # State ứng dụng, điều hướng, layout và hệ styles theo khu vực
│   │   ├── pages/              # Các màn hình, ghép tính năng thành trang
│   │   │   ├── landing/
│   │   │   ├── home/
│   │   │   ├── account/
│   │   │   ├── cinema/
│   │   │   ├── voice/
│   │   │   ├── food/
│   │   │   └── library/
│   │   ├── features/           # Chia theo chức năng sản phẩm
│   │   │   ├── account/
│   │   │   ├── voice/
│   │   │   └── cinema/
│   │   ├── shared/             # Thành phần dùng chung, không phụ thuộc nghiệp vụ
│   │   │   ├── ui/
│   │   │   ├── hooks/
│   │   │   ├── styles/         # Design tokens và CSS toàn cục
│   │   │   └── assets/
│   │   │       ├── brand/
│   │   │       ├── mascot/
│   │   │       └── partners/
│   │   ├── mocks/             # Catalog và dữ liệu local cho giao diện
│   │   ├── pwa/               # Đăng ký/cập nhật PWA và hướng dẫn cài đặt
│   │   └── main.tsx
│   └── .env.example
├── backend/                    # FastAPI, voice workers, API nghiệp vụ và tests riêng
├── fixtures/                   # Catalog sandbox dùng chung
├── docs/
│   ├── architecture.md
│   └── design/references/      # Ảnh mẫu thiết kế, không bundle vào ứng dụng
└── package.json                # npm workspace và lệnh chung
```

Xem [quy ước kiến trúc](docs/architecture.md) trước khi thêm tính năng.

Deploy frontend lên Vercel: xem [hướng dẫn deployment](docs/deployment.md). Cấu hình ở gốc repo chuyển lệnh vào `mimi-ai/`; cấu hình trong service hỗ trợ Root Directory `mimi-ai`.

Xem [hướng dẫn backend](backend/README.md) để tạo Python venv, chuẩn bị model đã khóa revision và bật voice local. Key giữ trong `backend/.env.local`; model, cache, database và file audio không đưa vào Git. Dùng `/?ai=local#home` trên FE để bật kết nối AI local khi backend sẵn sàng. DeepSeek cần key và opt-in gọi thật; OpenAI đã bị loại khỏi runtime.

[Voice architecture](docs/voice-architecture.md) phân biệt triển khai hiện tại với định hướng; [tiến độ AI](docs/ai-build-status.md) ghi số đo và giới hạn. [Backend nghiệp vụ](docs/backend-business.md) mô tả API đã có và phần FE còn cần nối. Trong Calling, AI có công cụ cập nhật bản nháp xe, rạp/phim/suất/ghế và giỏ Highlands qua nhiều lượt; thao tác bấm cập nhật lại ngữ cảnh. UI xác nhận áp dụng hoặc từ chối trước khi AI xác nhận kết quả. Đây vẫn là lựa chọn demo, chưa tạo đơn qua API nghiệp vụ hoặc đối tác thật.

Khi làm giao diện, đọc [chuẩn UI/UX MiMi](docs/design/ui-ux-standard.md) và [nhận diện thương hiệu](docs/design/brand-direction.md). Hướng dẫn cho agent nằm ở [AGENTS.md](AGENTS.md). Màn chọn ghế đã được duyệt là ví dụ về bố cục theo tác vụ; viewport-fit áp dụng có chọn lọc, nội dung dài vẫn được cuộn.

## Phạm vi hiện tại

- Plan 2: danh mục 14 dịch vụ theo ảnh tham chiếu; ưu tiên sandbox vé phim → vé xe → Highlands → Jollibee. Hiện chỉ cập nhật frontend, chưa dựng các sandbox. Mười dịch vụ ngoài kế hoạch ghi Đang phát triển; vé xe/Jollibee ghi Sắp có. Xem [phạm vi module](docs/partner-modules.md). Icon dịch vụ bổ sung được tạo bằng built-in imagegen theo brief người dùng và artwork MiMi hiện có; dùng minh họa concept cuộc thi, không phải asset chính thức hay xác nhận hợp tác. Nguồn/tham chiếu/prompt: [danh mục asset](docs/design/assets.md), [prompt đầy đủ](docs/design/service-module-prompts.json). Chưa có xác nhận quyền sử dụng nhãn hiệu từ chủ sở hữu; cần rà quyền trước khi phát hành ngoài phạm vi concept.

- UI responsive theo nhận diện riêng MiMi: logo/mascot gốc, hình 3D, lavender/hồng, kính mờ, desktop sidebar và mobile bottom navigation.
- App shell giữ điều hướng/header trong khung ở zoom 100%; nội dung cuộn theo nhu cầu từng màn. Voice và màn chờ thanh toán ưu tiên vừa khung khi đủ không gian; biểu mẫu và danh sách không bị ép vừa một màn. Desktop home sắp banner và phim cạnh nhau; transcript cuộn riêng. Không dùng CSS zoom hay scale toàn giao diện.
- Trang chủ mở được để xem trước. Chọn ghế hoặc lưu đơn cần đăng nhập bằng số điện thoại (username) và mật khẩu đã tạo. Đăng ký yêu cầu mật khẩu ít nhất 6 ký tự và xác nhận mật khẩu; không dùng bước OTP/SMS. Tài khoản lưu trên trình duyệt, chưa phải xác thực backend production. Xem [luồng tài khoản](docs/account-flow.md).
- Tài khoản: đăng ký / đăng nhập demo bằng số điện thoại. Lần đầu phải hoàn tất onboarding thông tin cơ bản, một địa chỉ và tự tick chính sách dữ liệu trước khi vào app. Hồ sơ có chế độ xem/chỉnh sửa, quản lý nhiều địa chỉ và địa chỉ mặc định; bỏ sở thích. GPS chỉ lấy vị trí sau thao tác chủ động và khi được cấp quyền; tra địa chỉ gần đúng qua Photon, cho phép kiểm tra/sửa hoặc nhập tay khi có lỗi. Xem [luồng tài khoản](docs/account-flow.md). Thông tin hồ sơ điền sẵn vào đơn; sửa đơn không đổi hồ sơ.
- Cinema: lọc thể loại, chọn phim/rạp/suất, chọn ghế trực tiếp hoặc tìm cụm ghế liền nhau gần giữa rạp cho 1–10 người.
- Voice: có trạng thái mic, waveform, tiến trình và hội thoại mô phỏng bằng nhập văn bản/câu gợi ý. Không bật microphone, không gọi OpenAI, không thực hiện nhận dạng giọng nói.
- Highlands: menu đồ uống demo, số lượng, ghi chú, tính tổng và lưu đơn trải nghiệm. Menu, hình sản phẩm và giá không phải danh mục chính thức của đối tác. Jollibee là module đang phát triển, minh họa khả năng mở rộng; chưa có menu hoặc đặt món.
- Thanh toán: xem lại đơn, sửa thông tin, trạng thái chờ/thành công/thất bại/hết hạn. Mobile minh họa việc chuyển app, desktop dành chỗ cho QR. Không có QR thanh toán thật, không tạo đơn Cinestar, không trừ tiền.
- Tiện ích hiển thị vé/đơn demo; lịch sử mở lại hội thoại trong phiên. Vé demo không có giá trị vào rạp.
- Hồ sơ, lựa chọn đặt vé, giỏ món và đơn demo lưu bằng localStorage trên máy; chỉ nhập dữ liệu thử nghiệm. Đăng xuất xóa dữ liệu tác vụ đang mở và kết thúc phiên; hồ sơ/đơn được giữ theo từng tài khoản demo để đăng nhập lại. Xóa tài khoản trong hồ sơ để xóa thông tin tài khoản đó và rút đồng ý. Hội thoại chỉ giữ trong bộ nhớ và mất khi tải lại.
- Có manifest, service worker và metadata iPhone để cài vào màn hình chính; bản cài mở thẳng app. App shell có thể mở lại offline sau lần tải đầu, hình được cache khi xem. Worker mới chờ cửa sổ cũ đóng để tránh reload giữa thao tác. Xem [cài PWA trên iPhone và chính sách cache](docs/pwa.md).
- Điều hướng dùng URL hash, hỗ trợ nút back/forward và tải lại; app state dùng React Context. Backend vẫn trống.
- `VITE_*` là thông tin công khai được đưa vào bundle. API key và payment secret chỉ đặt ở backend khi triển khai.

## Thử luồng chính

Mở trang chủ → Vé xem phim → chọn phim/rạp/suất → Chọn ghế → Đăng ký bằng số điện thoại, mật khẩu và xác nhận mật khẩu (hoặc đăng nhập bằng tài khoản đã tạo) → hoàn tất hồ sơ, địa chỉ và đồng ý chính sách → chọn ghế → kiểm tra thông tin nhận vé và lựa chọn tại bước xem lại. Lựa chọn trên FE không tự phát hành vé hoặc thực hiện thanh toán thật.

Các màn có thể mở trực tiếp bằng `/#home`, `/#cinema`, `/#highlands`, `/#jollibee`, `/#voice`, `/#tickets`, `/#history`, `/#profile`, `/#login`. Màn chọn ghế/thanh toán yêu cầu phiên demo. Đường dẫn `/#food` cũ mở Highlands.

Landing page giới thiệu MiMi tại `/` hoặc `/#landing`; nút “Bắt đầu cùng MiMi” mở `/#home`, header có Đăng nhập/Thiết lập/Mở MiMi theo phiên. Trang có ví dụ tìm ghế tương tác (dùng dữ liệu/thuật toán demo của app), các lối vào menu và hồ sơ, cùng FAQ giải thích phạm vi hiện tại. Trong app desktop, nút “Giới thiệu MiMi” ở footer quay lại landing. Landing cuộn độc lập, không dùng app shell. Kế hoạch nội dung ở [landing-plan.md](docs/design/landing-plan.md).

`npm run test` dùng Google Chrome đã cài qua Playwright; nếu môi trường chưa có Chrome, cài Chrome trước. Test thường không lưu screenshot. Khi cần rà giao diện, bật `MIMI_CAPTURE_UI=1`; ảnh được ghi vào `artifacts/ui/` ở thư mục gốc, có thể giữ trong quá trình chỉnh sửa để so sánh. Dọn ảnh QA khi người dùng chốt final để deploy; giữ riêng asset ứng dụng, ảnh tham chiếu đã duyệt và ảnh bàn giao cần thiết.

Ảnh tham chiếu và nguồn asset: [danh mục asset](docs/design/assets.md). Kết quả đánh giá UI: [báo cáo thiết kế](docs/design/ui-review.md).


## Bản UI final — 01/12/2026

Đã dọn nhãn thử nghiệm trên UI, công cụ tự chuyển trạng thái đơn và nút thử thất bại/hết hạn. Ba luồng phim/xe/Highlands vẫn dùng dữ liệu local; lưu lựa chọn không tạo giao dịch hoặc phát hành vé. Trạng thái này nằm ở bước lưu và Ví tiện ích. Phần backend và kế hoạch nối API được mô tả ở docs/backend-business.md, không thay bằng tuyên bố đã tích hợp.

Giữ namespace localStorage `mimi.demo.*` để tương thích dữ liệu cũ; đây là tên nội bộ, không phải nội dung giao diện. Không xóa dữ liệu trình duyệt khi dọn source. Artwork gốc/ảnh tham chiếu được giữ; chỉ bỏ screenshot runtime cũ, audio đã thay và ảnh QA có thể tạo lại. Ảnh QA chỉ xuất khi đặt `MIMI_CAPTURE_UI=1`.

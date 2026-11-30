# Quy ước frontend MiMi

## Backend nghiệp vụ — 29/11/2026

Đã triển khai API local `/api/v1` trong `backend/mimi/business/`, tách Controller → Service → Repository, entity/DTO riêng và SQLite có migration. MiMi CRUD tài khoản/hồ sơ, địa chỉ, reminder; ghi nhận consent và quản lý phiên. Catalog đối tác chỉ đọc qua adapter sandbox. Đơn chỉ tạo/xem/hủy theo quy tắc, không có API sửa/xóa tùy ý hoặc client xác nhận thanh toán. FE hiện vẫn dùng dữ liệu demo localStorage, chưa nối API này. Xem [backend nghiệp vụ](backend-business.md) cho schema, quyền, endpoint và giới hạn; các đoạn bên dưới mô tả giai đoạn FE trước đó.

## Phạm vi service trong repo chung

Toàn bộ dự án MiMi nằm trong `mimi-ai/`: frontend, backend local, tài liệu, npm workspace và lockfile riêng. Backend Python có venv/dependencies riêng trong `backend/`. Các đường dẫn trong tài liệu này tính từ `mimi-ai/`. Các sandbox service khác sẽ nằm cùng cấp, tự quản lý dependencies và cấu hình. Chạy các lệnh npm từ `mimi-ai/`; Git vẫn nằm ở gốc repo.

Định hướng voice streaming và lớp LLM có thể thay thế được ghi tại [voice architecture](voice-architecture.md). Backend local, DeepSeek và kết nối text/micro bật riêng đã có; VietASR và d3 chạy offline, chuỗi WAV tổng hợp → STT → LLM → TTS đã chạy thật. Chưa benchmark hội thoại micro người thật; Calling vẫn demo. Xem [tiến độ AI](ai-build-status.md) và [hướng dẫn backend](../backend/README.md).

## Hướng phụ thuộc

`app → pages → features → shared`

- `app` khởi tạo ứng dụng và sau này lắp ghép route, provider, layout toàn cục.
- `pages` ghép các tính năng thành màn hình. Đặt logic nghiệp vụ trong feature tương ứng.
- `features` sở hữu UI, hook, kiểu dữ liệu và thao tác của từng chức năng.
- `shared` dùng cho thành phần có thể tái sử dụng giữa các chức năng; không import từ `features`, `pages` hay `app`.
- Các feature không import chi tiết nội bộ của nhau. Ghép chúng ở `pages` hoặc `app`, truyền dữ liệu qua props/callback khi cần.
- Alias `@/` trỏ đến `frontend/src/`.

## Tổ chức một tính năng

Tạo thư mục con khi có code thực sự, không dựng sẵn mọi tầng cho mỗi feature.

```text
features/cinema/
├── components/        # MovieCard.tsx, SeatMap.tsx, CSS module cùng component
├── hooks/             # Hook chỉ dùng trong cinema
├── types.ts           # Kiểu dữ liệu cinema
└── index.ts           # Export phần mà page cần dùng, thêm khi có nhu cầu
```

Đặt test cạnh phần code được kiểm tra khi có logic cần test. Không thêm kho test riêng cho các component chỉ hiển thị.

## Giai đoạn UI/UX

Tuân theo [định hướng custom brand identity của MiMi](design/brand-direction.md) và các ảnh mẫu người dùng đã cung cấp khi xây dựng giao diện.

- Component đặt tên PascalCase, hook bắt đầu bằng `use`, file tiện ích dùng camelCase.
- Dùng CSS Modules (`Component.module.css`) cho style cục bộ. CSS toàn cục chỉ chứa nền tảng chung và tokens.
- Bản prototype hiện có hệ style chung tại `src/app/styles/`, chia file theo khu vực sản phẩm (shell, home, cinema, voice, food, checkout, account, library) và nhóm điều khiển/form. `responsive.css` điều chỉnh breakpoint, `polish.css` chứa các chỉnh sửa sau visual QA. Component riêng phát sinh thêm nên dùng CSS Modules để giữ phạm vi nhỏ.
- Bắt đầu từ mobile theo ảnh mẫu. Responsive desktop dùng chung dữ liệu và component, điều chỉnh cách bố trí.
- Voice là một feature dùng xuyên màn hình; khi cần chia sẻ phiên voice, đặt provider tại `app`.
- Asset được import vào code đặt trong `shared/assets`; file cần URL cố định đặt trong `public`.
- Giữ ảnh tham khảo tại `docs/design/references`. Mascot/logo dùng trong ứng dụng đặt tại `shared/assets`.
- Danh mục asset người dùng cung cấp và quy tắc tạo ảnh bổ sung nằm tại [design/assets.md](design/assets.md).
- Dữ liệu demo đặt trong `mocks`, gắn kiểu dữ liệu của feature tương ứng. Có thể import trực tiếp khi phát triển UI; thay điểm cấp dữ liệu khi nối API.
- Mock cần có các kịch bản loading, empty, error, sold out và success khi dựng các màn hình liên quan.
- Khi tích hợp backend, đặt API của từng tính năng ngay trong feature; chỉ đưa cơ chế HTTP dùng chung vào `shared` nếu thực sự cần.

## PWA và thanh toán sau này

`src/pwa` sở hữu đăng ký service worker, không chứa phiên bản UI thứ hai. Manifest và worker được `vite-plugin-pwa` tạo khi build, icon tĩnh ở `public/icons`. Dev không bật worker. Production cache app shell và ảnh đã xem; cập nhật chờ cửa sổ cũ đóng. Xem [vòng đời PWA](pwa.md).

Định hướng checkout: điện thoại chuyển sang MoMo khi được hỗ trợ; desktop hiển thị QR. Backend xác minh kết quả thanh toán. Giai đoạn UI chỉ dùng trạng thái mô phỏng được ghi rõ, chưa thực hiện giao dịch thật.

## Kiểm tra trước khi chia sẻ

Chạy `npm run check`. Khi đã dựng UI, kiểm tra thêm trên kích thước điện thoại và desktop, bàn phím, focus, tương phản, safe area và trạng thái mic. Build thành công chưa chứng minh UI đã khớp ảnh mẫu hay hoạt động trên thiết bị thật.

## Tài khoản demo

`features/account/types.ts` sở hữu Profile, Address và điều kiện hoàn tất onboarding; không phụ thuộc cinema. App điều phối phiên/tài khoản local; các màn account dùng CSS Modules và dialog native. GPS chỉ gọi theo thao tác; reverse-geocoding qua Photon trả địa chỉ gần đúng để người dùng kiểm tra/sửa. Backend MiMi chưa triển khai. Xem [account-flow.md](account-flow.md) cho schema, điều hướng và chính sách dữ liệu.

## Dynamic UI cinema — 24/11/2026

`pages/voice/VoicePage.tsx` ghép phiên MiMi, dialog nhập/lịch sử và vùng tác vụ. `features/voice/useVoiceTask.ts` sở hữu controller intent demo, ngữ cảnh rạp/phim/suất được chọn rõ ràng và transcript. `features/cinema/CinemaTaskSurface.tsx` là catalog UI có kiểu `CinemaSurface` (theaters/movies/times/seats/review); nhận dữ liệu và callback từ page, không import feature voice hoặc AppContext. Hai feature được nối tại page theo đúng hướng phụ thuộc.

`mocks/cinemaSessions.ts` cấp cùng một fixture ghế cho lịch chiếu, thống kê so sánh và sơ đồ; không để con số ghế trống khác trạng thái ghế. Thay rạp/phim/suất sẽ bỏ các ghế không còn thuộc lựa chọn mới; sửa bước hoặc mở/đóng dialog giữ nguyên lựa chọn. Cờ chọn trong VoiceTaskState phân biệt dữ liệu Booking mặc định với thông tin người dùng thực sự đã chọn.

Đây là nền tảng frontend có kiểu tĩnh, chưa phải bộ nhận schema từ LLM. Khi tích hợp agent cần thêm kiểm tra payload runtime tại biên dữ liệu, tool/API kiểm tra nghiệp vụ và phiên bản catalog; không coi JSON từ agent là dữ liệu đáng tin để tự xác nhận giao dịch.

## Form và phản hồi chung

Mọi form dùng Form và FieldError từ shared/ui/Form. Form tắt tooltip native bằng noValidate nhưng giữ required/type/pattern và tự kiểm tra ràng buộc, đồng thời gọi onSubmit nghiệp vụ chỉ khi dữ liệu trường hợp lệ. Backend tương lai vẫn phải kiểm tra lại dữ liệu, không coi kiểm tra frontend là bảo mật.

Mỗi input/select/textarea cần name duy nhất trong form, nhãn truy cập rõ và FieldError theo name khi có ràng buộc. Trường được đánh aria-invalid và liên kết lỗi aria-describedby; lỗi focus đầu tiên, sửa đúng xóa phản hồi. Dùng data-pattern-message/data-required-message cho ràng buộc cần lời nhắn riêng. Không gọi reportValidity hoặc dùng browser validationMessage làm copy. Kiểm tra nghiệp vụ tiếp tục nằm tại feature/page.

Các form đã áp dụng: đăng nhập/đăng ký bằng số điện thoại và mật khẩu, onboarding, sửa hồ sơ, thêm/sửa địa chỉ, thông tin nhận vé và composer Calling. Dialog/toast đã có theo MiMi được tái sử dụng. Cấp quyền/cài ứng dụng vẫn do trình duyệt sở hữu. ESLint cấm raw form ngoài shared Form, alert/confirm/prompt toàn cục và window/globalThis, reportValidity và tooltip DOM title; title prop của component nội dung không bị ảnh hưởng.

## Đa dịch vụ và trợ lý cá nhân — 24/11/2026

`shared/types/services.ts` sở hữu Service, DemoOrder và Reminder dùng xuyên sản phẩm; đơn không còn thuộc kiểu dữ liệu cinema. Các trường mới của đơn là tùy chọn để đọc được lựa chọn cũ đã lưu. App điều phối route bus, dịch vụ đang gọi, hàng đợi yêu cầu và chuyển cảnh Stinger; không có backend hay SDK voice/thanh toán mới.

`features/bus/BusTaskSurface` và `features/food/HighlandsTaskSurface` nhận dữ liệu/callback từ page, cùng được ghép ở trang trực tiếp và VoicePage. Bus có fixture chuyến/chỗ, tìm kiếm, trạng thái loading/empty/error/sold out, chọn chỗ, kiểm tra liên hệ và lưu lựa chọn. Draft bus giữ lựa chọn qua đăng nhập; yêu cầu demo có điểm đến/số người/ngày được dùng để điền form, người dùng kiểm tra trước khi lưu. Highlands có giỏ, ghi chú, nhận tại quầy/giao địa chỉ và review; chưa gửi tới cửa hàng. Các draft được xóa khi đăng xuất/đổi tài khoản.

`pages/library/TicketsPage` là Ví tiện ích, ghép bộ lọc, lối vào dịch vụ và `features/orders/OrderDetail`. Timeline chỉ đổi trạng thái khi người dùng bấm thử bước demo; cập nhật đơn ghi lại vào tài khoản local. Không coi confirmed/completed demo là kết quả từ đối tác hoặc giao dịch thật.

`features/assistant/resolveRequest` là bộ luật intent giới hạn, không phải LLM: ưu tiên câu hỏi dữ liệu đã lưu, sau đó mới mở tác vụ dịch vụ. `PersonalAssistant` trả lời trong thanh phiên MiMi nằm trong bố cục trang, không dùng dialog/backdrop, và quản lý Reminder (thêm/xong/xóa) trong disclosure; App truyền profile/orders/reminders và callback để feature không import AppContext. Reminder lưu theo tài khoản, chưa có lịch nền/push. Trợ lý có thể mở từ companion và nút mic topbar ở mọi màn app, kể cả chọn ghế/checkout. Điều hướng Gọi MiMi và thanh hỏi Home đều bật phiên tại chỗ. Landing/login/onboarding có lối gọi riêng. App giữ component phiên xuyên route; chuyển tác vụ dịch vụ đóng thanh và dùng Stinger tới Calling. AssistantLayout dành chỗ thực trong khung, trang hiện tại vẫn thao tác/cuộn và không bị thanh phiên che; visualViewport điều chỉnh khi bàn phím mobile mở. Đổi tài khoản/đăng xuất kết thúc phiên để không giữ phản hồi riêng tư.

Stinger kéo dài700ms, đổi màn ở330ms và focus heading sau chuyển cảnh; reduced motion đi thẳng tới Calling. Yêu cầu ban đầu được tiêu thụ một lần, giữ nội dung trong transcript. Các feature không import nội bộ nhau; VoicePage là nơi ghép bộ phân loại, controller cinema và hai surface mới.

`useStoredState` nhận initializer tùy chọn, chỉ chạy khi mount, để ghép draft đã lưu với yêu cầu dịch vụ mới mà không đồng bộ setState từ effect. Bus surface được tạo lại khi yêu cầu đầu vào đổi. Không thay format hay key localStorage của dữ liệu hiện có.

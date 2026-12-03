# Highlands và FUTA sandbox — triển khai 02/12/2026

Cập nhật 03/12/2026 — FUTA bỏ ô chọn số khách trước hành trình. Tìm chuyến còn chỗ và suy số khách từ 1–5 ghế đã chọn khi giữ chỗ/báo giá. Count người dùng nói cho AI vẫn có thể dùng để gợi ý nhóm ghế trước khi chọn.

Cập nhật độ bền 03/12/2026: sửa khôi phục giỏ/phiên, hủy action đang chạy và hold FUTA. Xem [các lỗi đã tái hiện, bản sửa và giới hạn](highlands-futa-hardening-2026-12-03.md).

MiMi mặc định đọc hai sandbox đang chạy, dùng chung dữ liệu cho UI và tool AI. Thủ công, Calling và Accessibility ghép cùng surface live. Không tự rơi về fixture khi API mất kết nối. Đây là nghiệp vụ **sandbox**, không phải hệ thống Highlands/FUTA hoặc thanh toán MoMo production.

## Đã triển khai

| Highlands | FUTA |
|---|---|
| Catalog, danh mục, quán, ảnh qua API | Thành phố, tìm chuyến theo tuyến/ngày/số khách, cả chiều ngược |
| Size và nhóm option từ chi tiết từng món | Sơ đồ tầng/vị trí/giá chỗ và điểm đón trả từ chi tiết chuyến |
| Giỏ trên server, sửa/xóa cấu hình món, tổng do sandbox tính | Số khách 1–5 độc lập số ghế; yêu cầu chọn đủ chỗ |
| Pickup; delivery với địa chỉ + tọa độ người dùng chọn/xác nhận | Giữ/nhả ghế, hết hạn, báo giá trên server |
| Xác nhận gửi đơn, chống gửi trùng bằng idempotency đối tác | Xác nhận đặt vé dạng guest, lưu attempt và mã đơn |
| Tạo link checkout, đọc trạng thái, hủy theo allowed_actions | Link checkout có sẵn trong booking, tra đơn guest bằng code + phone ở server |

Checkout là web riêng của sandbox. Người dùng tự chọn kết quả ở đó; MiMi không có tool gọi simulate/admin. Khi quay lại, bấm **Kiểm tra trạng thái** để đọc kết quả từ đối tác. Không suy thanh toán thành công từ việc mở checkout hoặc lưu vào Ví tiện ích.

Ví lưu liên kết đối tác và hiển thị trạng thái qua `PartnerOrderPanel`, không cho tự chuyển trạng thái hoặc hủy local thay cho hủy đối tác. Vé & đơn trợ năng dùng cùng panel; đọc thông tin đơn đối tác phải lấy trạng thái hiện tại, không nói câu “chưa gửi đơn” của fixture.

## Ranh giới dữ liệu và phiên

`/api/v1/partners` thuộc backend MiMi. Các controller gọi `PartnerBookings` và `PartnerServices`; adapter chỉ gọi các đường dẫn định sẵn, base URL từ config server. FE chỉ gọi MiMi cùng origin. Không cần mở CORS của sandbox để gọi server-to-server.

Backend dùng cookie phiên HttpOnly/SameSite=Strict, kiểm Origin cho mutation và lưu hash cookie, giỏ/hold/đơn/attempt trong SQLite qua migration `002_partner_sessions.sql`. Phiên sandbox sống 24 giờ, tối đa 128 phiên đang hoạt động; **chưa phải liên kết tài khoản MiMi với tài khoản đối tác**. Logout/đổi tài khoản thu hồi phiên, nhả hold nếu API còn kết nối; đơn đã tạo không bị tự hủy. Khi logout không liên lạc được server, lần mở dịch vụ tiếp theo phải thu hồi phiên cũ trước khi dùng phiên mới.

Giỏ Highlands được dựng lại từ toàn bộ bản nháp mỗi lần cập nhật. Điều này tránh cộng dồn số lượng do retry add-item bị timeout; đổi lại sandbox có thể còn các giỏ nháp cũ chưa checkout. Revision ngăn hai tab ghi đè giỏ nhau. Giỏ đã checkout không khôi phục thành nháp mới.

Nháp live dùng ID đối tác, không tự chuyển món/chuyến/giá v2 local cũ thành giao dịch. Highlands khôi phục giỏ server; FUTA lưu lựa chọn không chứa contact trong sessionStorage theo scope phiên và tải lại inventory khi mở lại. FUTA trở về bước chọn chỗ để kiểm lại hold/quote, không khôi phục thao tác gửi đơn/thanh toán.

UI context chỉ gồm ID, danh mục, lựa chọn, inventory, giá và mã issue cần thiết. Không đưa địa chỉ, tọa độ, contact, hold token, cookie hoặc checkout token vào LLM. Tool `catalog`, `bus_search`, `highlands_product` đọc cùng API; `update_ui` kiểm ID/option theo catalog live và ACK state đã áp dụng. Backend đợi catalog sẵn sàng trước khi gửi action; không coi thiếu `surface` là nguyên nhân mặc định vì hợp đồng action dùng `service + patch.step`.

## Tạo đơn, timeout và xác nhận

Xác nhận HTTP gồm request ID, revision, expected total, contact và `confirmed=true`; Highlands còn yêu cầu `cartId` đúng giỏ đang hiển thị, kể cả khi tổng tiền không đổi. Backend đọc lại giá/trạng thái trước POST; giá đổi hoặc nháp đổi buộc kiểm tra/xác nhận lại. LLM không có tool tạo đơn hoặc payment. Frontend/backend cần cập nhật cùng phiên bản hợp đồng này.

- Highlands gửi cùng Idempotency-Key khi retry cùng attempt. Kết quả tạo đơn và liên kết phiên được commit cùng transaction SQLite. Tạo payment riêng nên lỗi checkout không làm mất đơn đã tạo.
- FUTA hiện chưa có idempotency tạo booking. MiMi ghi `pending` trước POST, serialize xác nhận theo phiên và phát lại kết quả đã lưu nếu request ID cũ đã hoàn tất. Nếu POST timeout/kết quả không rõ, chặn cả retry cùng ID và tạo attempt khác trong phiên với `BOOKING_STATUS_UNKNOWN`. **Không hứa exactly-once qua hai hệ thống**; tự đối soát/retry sau crash cần API idempotency hoặc tra theo client request ID phía FUTA.
- Hủy Highlands chỉ thực hiện sau nút xác nhận cụ thể và kiểm `allowed_actions` mới nhất. Hủy/đổi/e-ticket qua `/me` của FUTA cần token khách hàng đối tác, chưa nối trong bản guest này.

## Chạy local

Giữ mỗi terminal ở thư mục service tương ứng. Không chạy lệnh reset/seed admin lên DB đang dùng; H2 dưới đây là dữ liệu tạm mất khi dừng Java.

| Thành phần | Cổng |
|---|---|
| MiMi web/API mặc định | 5173 / 8765 |
| Highlands web/API | **5175** / 8080 |
| FUTA web/API | 5174 / 8081 |

Từ `highland/backend/` và `futa-bus/backend/`, chạy `mvn -DskipTests package`, sau đó chạy jar trong `target/`. Highlands dùng `highlands-sandbox-0.1.0-SNAPSHOT.jar`; API prefix giữ nguyên. Đặt `SANDBOX_ENFORCE_OPENING_HOURS=false` nếu cần QA ngoài giờ, hoặc dùng cờ Java `--sandbox.ordering.enforce-opening-hours=false` (có tầng **ordering**). Có thể đặt `--sandbox.auto-advance=false` cho FUTA QA.

Từ frontend của mỗi sandbox: `npm ci`, rồi `npm run dev`. Nếu cần chỉ bind IPv4 trên Windows, dùng `node node_modules/vite/bin/vite.js --host=127.0.0.1` (tham số dùng dấu `=`). Highlands đã đổi cả Vite dev/preview và frontend URL backend sang 5175 để không tranh cổng MiMi; đặt `SANDBOX_FRONTEND_URL` nếu dùng host/cổng khác.

Từ `mimi-ai/`: `npm run backend` và `npm run dev`. Nếu backend đang chạy trước thay đổi này, khởi động lại để nạp route/migration mới. Giữ cấu hình/model voice riêng hiện có; không cần bật paid API để dùng nghiệp vụ thủ công.

Cấu hình có trong `backend/config.example.env`:

```dotenv
MIMI_PARTNER_MODE=live
MIMI_HIGHLANDS_URL=http://127.0.0.1:8080
MIMI_FUTA_URL=http://127.0.0.1:8081
MIMI_HIGHLANDS_WEB_URL=http://localhost:5175
MIMI_FUTA_WEB_URL=http://localhost:5174
MIMI_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Chỉ dùng origin chính xác, không wildcard. Frontend mặc định live; chế độ fixture cần `VITE_MIMI_PARTNER_MODE=fixture` và backend `MIMI_PARTNER_MODE=fixture`. Đây là công tắc môi trường/test, không phải fallback mạng. Giữ secrets ở backend, không đặt trong VITE_*.

## Kiểm chứng

- `npm run check`: typecheck, ESLint và production build đã đạt.
- Backend: **246 đạt**, một test live opt-in bỏ qua trong lượt thông thường. Test bao phủ revision/giá/cart ID/xác nhận, quyền phiên, double-submit, timeout FUTA bền qua restart, khôi phục giỏ mất/hủy, giới hạn ghế, hold revision, thu hồi phiên, guard ngữ cảnh và arguments model sai kiểu.
- `MIMI_TEST_LIVE_PARTNERS=1`: **16 đạt** trong nhóm API, gồm test chạy với hai H2 thật kiểm catalog/giỏ/quote/guest booking/idempotency phía MiMi/checkout. Không dùng model trả phí.
- Playwright `playwright.partners.config.ts`: **11 đạt, 13 bỏ qua có chủ đích** trong lượt thông thường. Hai dịch vụ chạy desktop 1440 và mobile 390; chọn kết quả thanh toán qua UI checkout thật của sandbox rồi đọc lại trạng thái MiMi. Các bài điều khiển UI/hủy action dùng WebSocket có kịch bản trên desktop + HTTP sandbox thật, bỏ qua entry companion desktop trên mobile. Các bài model/voice dùng opt-in riêng.
- DeepSeek thật: hai hội thoại Highlands/FUTA đạt; hỏi so sánh không đổi giỏ/chọn chuyến, chọn chuyến theo số thứ tự hiện tại và gợi ý ghế không tự chọn.
- Voice thật trên backend QA: hai ca đạt qua WAV tổng hợp → micro ảo trình duyệt → PhoWhisper → DeepSeek → UI live và d3. Chưa thử mic người thật hoặc đánh giá WER toàn tập.
- Java Highlands: **52 đạt**, toàn bộ bộ test hiện có qua `mvn test`.
- Regression fixture: **46 đạt** (`booking-v2`, `calling-booking`, `highlands-v2`, 6 test ngữ cảnh và 2 test phiên) trên server riêng 5180, kích thước 1440/1366/1280/390/320 theo từng bài.
- Đã xem ảnh render desktop/mobile cho review Highlands và sơ đồ/review FUTA; kiểm không tràn ngang. Chưa chứng nhận VoiceOver/TalkBack/WCAG hoặc mic người thật.

Bộ live browser yêu cầu web QA ở `MIMI_PARTNER_QA_URL` (mặc định `http://127.0.0.1:5176`) và backend chấp nhận đúng origin đó. Có thể chạy backend QA 8766 với SQLite riêng rồi đặt `MIMI_DEV_BACKEND_URL=http://127.0.0.1:8766` khi mở Vite 5176. Không dùng lại backend dữ liệu người dùng để reset dữ liệu test.

Từ `mimi-ai/frontend/`:

```powershell
npm run test:partners
npm run test:fixtures -- booking-v2.spec.ts highlands-v2.spec.ts calling-booking.spec.ts
```

## Phần còn lại

Chưa liên kết auth MiMi/partner, loyalty/điểm/voucher cá nhân, đặt vé khứ hồi, đổi/hủy vé FUTA dạng đăng nhập, push/webhook hoặc đối soát tự động. Bản này dùng phiên sandbox trình duyệt, chưa đồng bộ lịch sử đối tác qua thiết bị hoặc sau khi logout/hết phiên. Các đơn fixture cũ và `/me/orders` local vẫn giữ nghĩa riêng; không coi đó là vé/đơn đối tác.

Đã áp dụng phần rebrand Highlands từ main, giữ cấu hình port 5175. Migration V8 đổi tên hiển thị cho DB cũ, không đổi ID/FK/đơn. Kiểm chứng trên H2 file riêng: cửa hàng `bb-cong-hoa` đổi tên thành Highlands Cộng Hòa, đơn cũ giữ nguyên ID và tổng 29.000đ. Nhắc tên cũ trong lịch sử/báo cáo và biểu thức migration là có chủ đích. Chưa merge toàn nhánh hoặc commit thay đổi của người dùng.

## UI theo ngữ cảnh

FUTA có góc nhìn giá, thời lượng, giờ đến và gợi ý nhóm ghế. UI tự tính từ danh sách đang hiển thị, giữ đủ các chuyến đồng hạng; so sánh không đặt vé. `referenceIndex` chỉ chuyến theo số thứ tự hiện tại; `seatOptionIndex` chỉ nhận gợi ý sau lựa chọn rõ ràng. Nhóm ghế phải cùng hàng/tầng, liền cột và còn trống. Mốc “đến trước” dùng cùng ngày khởi hành, không tự coi chuyến qua đêm là đến sớm hơn.

Highlands hiển thị giá size cơ bản và tùy chọn đúng món từ API; giá size chưa gồm topping. `lineIndex` sửa toàn bộ dòng; `unitIndex` sửa một ly theo khoảng số đang hiển thị, tách khỏi dòng nhiều ly và giữ nguyên các ly còn lại. Server vẫn chốt giá và gộp các cấu hình trùng nhau; số thứ tự luôn thuộc snapshot mới nhất.

Prompt, schema và guard tách thao tác xem/so sánh khỏi thay đổi lựa chọn. Câu “chưa chọn” bị chặn mutation; “chọn chuyến 2, chưa chọn ghế” chỉ cho chọn chuyến. Sửa false positive STT khiến “nhất trong” bị nhận thành Nha Trang; tên thành phố gần đúng cần ngữ cảnh tuyến trước khi hỏi xác nhận. Đây là guard tiếng Việt có giới hạn, chưa phải bảo đảm hiểu mọi cách diễn đạt.

Các script QA voice đã sửa: STT smoke bỏ qua sự kiện không có text; doctor báo gói chưa cài; VAD smoke nhận đường dẫn nguồn và thư mục output, không ghi đè nguồn. Các smoke đã chạy đạt; không thay model/checkpoint đã duyệt.

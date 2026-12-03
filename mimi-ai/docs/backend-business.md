# Backend nghiệp vụ MiMi

Cập nhật 03/12/2026 — frontend tài khoản/hồ sơ/lịch đã nối API backend. Xem [lịch cá nhân](personal-calendar.md) cho phạm vi, phiên xác thực, UI theo ngữ cảnh và giới hạn kiểm chứng. Các mô tả FE tài khoản chỉ dùng localStorage bên dưới là lịch sử trước thay đổi này.

## Highlands/FUTA sandbox — cập nhật 02/12/2026

Luồng mới dùng `/api/v1/partners` qua PartnerBookings/PartnerServices, giỏ/hold/quote/đơn nằm ở sandbox. Migration `002_partner_sessions.sql` lưu phiên browser và attempt để ràng buộc quyền truy cập/chống gửi trùng; chưa liên kết auth đối tác hoặc đồng bộ account qua thiết bị. Catalog công khai Highlands/bus chuyển sang nguồn live khi bật mode live. `/me/orders` và ledger được mô tả bên dưới vẫn là nghiệp vụ local, không dùng để phát hành đơn đối tác. FE tài khoản vẫn localStorage; xem [cách chạy và phạm vi kiểm chứng](highlands-futa-integration.md).

Triển khai local ngày 29/11/2026 theo các luồng FE hiện có. Python/FastAPI dùng chung tiến trình với khung AI; nghiệp vụ không phụ thuộc model, voice hoặc API tính phí. **Frontend vẫn dùng tài khoản/đơn localStorage**, chưa chuyển sang API này. Không tự nhập tài khoản demo, password hash SHA-256 hoặc mật khẩu mặc định từ trình duyệt vào database.

## Cấu trúc và quyền sở hữu

Trong `backend/mimi/business/`:

| File | Trách nhiệm |
| --- | --- |
| `api.py` | Controller HTTP, xác thực bearer, DTO, mã lỗi, giới hạn body |
| `services.py` | Account/Auth/Reminder/Order service, quyền sở hữu, quy tắc và transaction |
| `repositories.py` | Truy vấn tham số hóa, ánh xạ row thành entity |
| `entities.py` | Entity Account, Address, Reminder, Order và lỗi nghiệp vụ |
| `dto.py` | Request/response có schema, tách khỏi entity lưu trữ |
| `database.py`, `migrations/` | SQLite, unit of work, migration có version |
| `security.py` | Scrypt password, kiểm tra mật khẩu, hash session token |
| `sandbox.py` | Adapter catalog chỉ đọc, tính báo giá sandbox |

Hướng gọi: **API → Service → Repository → Database**. Controller không gọi SQL; repository không quyết định quyền hay vòng đời nghiệp vụ. Service mở transaction cho cả thao tác nhiều repository. Entity không được trả trực tiếp để tránh lộ hash, khóa chống lặp hoặc account ID nội bộ của dữ liệu con.

MiMi sở hữu tài khoản/hồ sơ, địa chỉ, consent, phiên đăng nhập, việc cần nhớ và bản ghi điều phối đơn. Catalog phim/rạp/suất chiếu, tuyến/chuyến, menu do service đối tác sở hữu: MiMi **không có API CRUD catalog**. Adapter hiện đọc `fixtures/services.json`; chưa gọi đối tác thật.

`sandbox_seat_claims` chỉ mô phỏng tồn kho trong tiến trình triển khai local dùng chung database. Không phải giữ chỗ đối tác. Khi tích hợp service thật, thay quote/đặt/hủy bằng hợp đồng đối tác và cơ chế idempotency/đối soát của họ; không dùng ledger này để khẳng định đã phát hành vé.

## Entity và quan hệ

- `accounts`: phone duy nhất, scrypt password hash, name/email, consent version/time, default address.
- `addresses`: nhiều địa chỉ thuộc một account; GPS tùy chọn, không tự định vị hoặc reverse-geocode từ backend.
- `sessions`: nhiều phiên thuộc account; lưu hash của opaque token và thời hạn 24 giờ, tối đa 5 phiên/account.
- `reminders`: text, thời gian UTC, trạng thái hoàn thành; thuộc account.
- `orders`: kind, trạng thái, số tiền nguyên VND, lịch thực hiện, thời điểm tạo/hủy, idempotency key và fingerprint request; thuộc account.
- `orders.snapshot`: bản chụp bất biến của món/phim/chuyến, giá, contact, địa chỉ, ghi chú tại thời điểm tạo. Không tạo khóa ngoại sang catalog của service khác; thay đổi hồ sơ/menu không sửa đơn cũ.
- `sandbox_seat_claims`: khóa duy nhất `(resource, seat)` và FK đơn. Resource gồm dịch vụ, lựa chọn, ngày, suất/chuyến. Hủy đơn giải phóng chỗ sandbox nhưng giữ lịch sử đơn.
- `auth_attempts`: cửa sổ giới hạn đăng ký/đăng nhập/xác nhận xóa tài khoản.

SQLite bật foreign keys và WAL; mỗi request có connection riêng. Ghi dùng `BEGIN IMMEDIATE`, tạo đơn + claim chỗ trong cùng transaction, unique constraint là lớp bảo vệ cuối. Không giữ connection SQLite xuyên thread. Migration SQL trong `migrations/` được áp dụng có thứ tự và ghi nhận ở `schema_migrations`; toàn bộ một lượt migration được commit cùng nhau. Thay schema bằng migration mới, không sửa file đã áp dụng. Backup database trước migration trên dữ liệu cần giữ; chưa có rollback migration tự động.

## API và quyền

Base URL local `http://127.0.0.1:8765/api/v1`. Tài liệu schema tương tác: `http://127.0.0.1:8765/api/docs`; OpenAPI: `/api/openapi.json`.

| Method | Đường dẫn sau `/api/v1` | Nghiệp vụ |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | SĐT + mật khẩu; trả token và profile |
| POST | `/auth/logout` | Thu hồi phiên hiện tại |
| GET | `/me` | Hồ sơ, địa chỉ, consent, trạng thái onboarding |
| PUT | `/me/profile` | Thay name/email; phone là định danh, không sửa qua API này |
| POST | `/me/consent` | Đồng ý chủ động với version hiện tại; server ghi thời gian |
| DELETE | `/me` | Xác nhận password, xóa account và dữ liệu sandbox liên quan |
| GET/POST | `/me/addresses` | Liệt kê/thêm địa chỉ |
| GET/PUT/DELETE | `/me/addresses/{id}` | Xem/thay thế/xóa địa chỉ của mình |
| POST | `/me/addresses/{id}/default` | Đặt địa chỉ mặc định |
| GET/POST | `/me/reminders` | Liệt kê/thêm việc cần nhớ |
| GET/PUT/DELETE | `/me/reminders/{id}` | Xem/thay thế/xóa; PUT gồm `done` |
| GET | `/catalog/{cinema\|bus\|highlands}` | Catalog công khai, chỉ đọc |
| GET | `/availability/cinema` | `movieId`, `theater`, `date`, `time`; tồn chỗ fixture + ledger sandbox |
| GET | `/availability/bus` | `origin`, `destination`, `date`; chuyến còn thời gian đặt |
| GET/POST | `/me/orders` | Liệt kê/tạo đơn sandbox |
| GET | `/me/orders/{id}` | Chi tiết đơn của mình |
| POST | `/me/orders/{id}/cancel` | Hủy theo điều kiện; gọi lại trả đơn đã hủy |

Mọi `/me` và `/auth/logout` yêu cầu `Authorization: Bearer <accessToken>`. Endpoint cá nhân không nhận owner ID từ client. Dữ liệu tài khoản khác trả 404. Không có quyền admin/catalog mutation trong MiMi. Không có PUT/PATCH/DELETE vé/đơn hoặc endpoint cho client tự chuyển confirmed/completed/payment status.

GET danh sách đơn/reminder dùng `limit` 1–100 (mặc định 50), `offset` >=0 (tối đa100000); response là mảng. Đơn lọc thêm `kind=cinema|bus|food`. Địa chỉ tối đa20 nên trả toàn bộ.

## Quy tắc chính

- Chuẩn hóa SĐT +84 về0, kiểm tra số Việt Nam. Password6–128 ký tự theo FE, giữ nguyên whitespace, hash scrypt có salt riêng; không dùng mật khẩu demo123456 để mở tài khoản cũ.
- Hồ sơ cần tên/email hợp lệ, ít nhất1 địa chỉ và consent hiện hành để tạo đơn/reminder. `ready` tính trên server, client không ghi được. Consent không tự cấp: POST cần `accepted: true`, version `2026-11-23`; thiếu hồ sơ/địa chỉ bị từ chối. Gọi lại cùng version giữ thời gian lần đồng ý đầu.
- Địa chỉ đầu là mặc định, giữ tối thiểu1 và tối đa20. Xóa mặc định chọn địa chỉ còn lại đầu tiên. PUT địa chỉ là thay thế đầy đủ; bỏ location sẽ gỡ GPS.
- Reminder mới/lịch mới phải tương lai và có timezone. Cho phép đánh dấu hoàn thành hoặc sửa nội dung reminder quá hạn khi giữ nguyên thời gian. Chưa có scheduler, push hoặc thông báo nền.
- Tạo đơn yêu cầu header `Idempotency-Key` dài8–128 ký tự (chữ ASCII, số, `_`, `-`). Cùng account/key/nội dung trả lại đơn cũ, kể cả đã hủy; khác nội dung trả409. Muốn tạo đơn mới dùng key mới. Server tạo ID, giá, thời gian và trạng thái; không nhận amount/status từ client.
- Phim: chọn1–10 ghế tồn tại, không lặp, không có người; xe:1–4 hành khách, đủ chỗ tương ứng, tuyến/chuyến được hỗ trợ. Lịch tương lai tối đa90 ngày, hiểu giờ dịch vụ ở UTC+7. Tồn chỗ là fixture cho từng ngày, không phải lịch phát hành của đối tác.
- Highlands: món thuộc menu, quantity1–10/món, không lặp dòng, note tối đa200 ký tự. Delivery cần addressId của account; phí mẫu15000đ. Pickup không nhận addressId. Contact nhập riêng theo từng đơn.
- Đơn local chỉ có `saved → cancelled`; chưa có callback đối tác hoặc thanh toán. Vé/chuyến đã bắt đầu không được hủy. Không có hoàn tiền. Luôn trả `demo: true`, `paymentStatus: not_started`.
- Xóa tài khoản local yêu cầu password hiện tại; cascade xóa dữ liệu cá nhân/đơn/phiên và giải phóng claim sandbox, không ảnh hưởng account khác. Khi có đơn/thanh toán thật cần thiết kế lại chính sách lưu giữ, ẩn danh hóa và hủy dịch vụ trước khi triển khai dữ liệu thật.

## Ví dụ tạo đơn

Đăng ký với `{"phone":"0901234567","password":"your-local-password"}`; dùng token trả về để cập nhật profile, thêm địa chỉ và POST consent. Sau đó gửi POST `/me/orders`, kèm Authorization và `Idempotency-Key: highlands-request-001`:

```json
{
  "kind": "food",
  "items": [{ "productId": "coffee", "quantity": 2 }],
  "fulfillment": "pickup",
  "note": "Ít đá",
  "contact": { "name": "An", "phone": "0901234567" }
}
```

Server tính78000đ; lưu snapshot món/giá/contact và trả mã đơn. Schema cho cinema/bus xem discriminator `kind` trong OpenAPI. Endpoint tạo trả201 cả khi phát lại kết quả idempotent.

## Chạy và kiểm tra

Chạy từ `mimi-ai/`:

```powershell
npm run backend
npm run test:backend
npm run test:backend-server
npm run check
```

Database mặc định `backend/data/mimi.sqlite3`, tự khởi tạo ở lần dùng API dữ liệu đầu tiên; file/database WAL bị Git bỏ qua. Có thể đổi `MIMI_DATABASE_PATH` trong `backend/.env.local` hoặc môi trường tiến trình. Không thay requirements/lockfile, không tải thêm model hoặc gọi API ngoài để chạy nghiệp vụ. Test dùng database tạm; smoke server override đường dẫn nên không sửa database local của người dùng.

Response lỗi có `error.code`, `error.message`; validation thêm `error.fields` gồm path/message, không echo password/body. HTTP401 cho hết/thiếu phiên,403 cho thiếu onboarding,404 cho ID không thuộc tài khoản,409 cho xung đột nghiệp vụ,422 cho input,429 khi quá số lần auth. Body giới hạn32KiB kể cả chunked; response nghiệp vụ `Cache-Control: no-store`.

Mỗi15phút tối đa10 lần auth/SĐT và60 lần/client host, tính cả thành công để hạn chế tạo hàng loạt tài khoản; lưu DB để restart không reset cửa sổ. Không tin `X-Forwarded-For` tùy ý. Phiên không tự gia hạn; logout thu hồi token hiện tại, xóa account thu hồi mọi token. Bearer không dùng cookie nên trình duyệt không tự gửi token giữa website. FE tích hợp sau cần xử lý401, không đưa token vào URL/log và không cache dữ liệu riêng trong service worker.

Đây là bản backend local bind loopback, chưa phải cấu hình public production: chưa xác minh quyền sở hữu SĐT/SMS, chưa reset/change password, chưa distributed limiter, chưa đối tác/MoMo, chưa worker reminder. FE vẫn chạy demo; bước nối FE cần thay thao tác localStorage bằng API và cập nhật chính sách hiển thị cho dữ liệu server, không âm thầm gửi dữ liệu demo cũ.

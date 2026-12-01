# 08 — Đặc tả: Thanh toán (M15, M16)

## Hai kênh
| Kênh | Endpoint | Ai gọi | Tin cậy dựa vào |
|---|---|---|---|
| Simulator demo | `POST /api/demo-payments/{id}/simulate` `{outcome}` + `Idempotency-Key` (`N/booking/BookingController.java:45-50`) | **Chính khách hàng** (UI checkout, `*/frontend/src/pages/BookingPages.tsx:193-195`) | Không gì cả: khách tự chọn SUCCESS (F-001) |
| MoMo test | `POST /api/payments/momo/{bookingId}` → payUrl; `GET /return`, `POST /ipn`, `POST /{id}/check` | Khách + MoMo | HMAC-SHA256 trên các trường MoMo; số tiền lưu ở `momo_orders.amount` |

## Luồng MoMo (`N/payment/MomoService.java`)
1. `create` (`:64-90`): khoá đơn PENDING của khách, amount ∈ [1.000; 50.000.000], `orderId = PREFIX + bookingId + "-" + millis`, ký HMAC, gọi `/v2/gateway/api/create`. Thành công thì lưu `momo_orders(CREATED)` và gia hạn giữ ghế ≥ 15'.
2. `handleResult` (`:94-105`): kiểm chữ ký bằng so sánh thời gian hằng; sai thì bỏ qua (trả null).
3. `apply` (`:125-152`): `SELECT … FOR UPDATE` đơn MoMo; khác CREATED thì no-op (idempotent cho return + IPN). Số tiền phải khớp `momo_orders.amount`. Gọi `BookingService.applyGatewayResult` trong **REQUIRES_NEW**: so `bookings.total` với số đã trả; lỗi khi đã trả tiền → `NOT_APPLIED`.
4. `checkLatest` (`:109-123`): hỏi MoMo trạng thái **đơn MoMo mới nhất** của booking.

## Bất biến đạt được
- Callback giả mạo bị loại (HMAC). ✓
- Callback trùng không xác nhận 2 lần (khoá + kiểm tra status CREATED, `payments.idempotency_key UNIQUE` = `momo-<orderId>`). ✓
- Trả tiền sau khi hết giữ ghế không xác nhận đơn và để lại dấu vết `NOT_APPLIED`. ✓
- Số tiền khớp tổng đơn tại thời điểm áp. ✓

## Thiếu sót
- F-001: simulator mở cho khách → xác nhận đơn không cần trả tiền (và được cộng điểm ở LUMIO/LOTTE).
- F-010: `NOT_APPLIED` không có màn hình, báo cáo hay quy trình hoàn tiền.
- F-011: `checkLatest` chỉ hỏi đơn mới nhất; đơn cũ đã trả tiền mà mất IPN (luôn mất ở local vì MoMo không gọi được localhost) sẽ không bao giờ được áp hoặc đánh dấu.
- F-009: đổi giỏ hàng / giữ ghế mới sau khi tạo đơn MoMo dẫn tới tiền về nhưng không áp được.
- Phản hồi của `/v2/gateway/api/query` không được kiểm chữ ký (chỉ tin TLS). Mức thấp.
- F-017: UI tạo `Idempotency-Key` mới cho mỗi lần bấm (`…-${Date.now()}`), nên header không chống được double-submit từ UI. Server vẫn an toàn nhờ khoá dòng + kiểm trạng thái.
- Không có `payments` cho kênh MoMo trước khi áp; không có bảng giao dịch tổng hợp (ledger) cho đối soát.

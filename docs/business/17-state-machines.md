# 17 — State machine

Vẽ theo trạng thái **code thực sự dùng**. Thực thể không có trạng thái riêng trong code được ghi rõ là "ngầm định" hoặc "chưa có".

## Movie
```mermaid
stateDiagram-v2
  [*] --> COMING_SOON
  [*] --> NOW_SHOWING
  COMING_SOON --> NOW_SHOWING: admin cập nhật
  NOW_SHOWING --> SPECIAL: admin
  NOW_SHOWING --> ARCHIVED: xoá khi đã có suất
  COMING_SOON --> [*]: xoá khi chưa có suất
  NOW_SHOWING --> ENDED: chỉ LOTTE
```
Mọi chuyển trạng thái đều tự do qua `PUT /api/admin/movies/{id}`; code không chặn chuyển ngược.

## Cinema / Room (Hall)
```mermaid
stateDiagram-v2
  [*] --> ACTIVE
  ACTIVE --> INACTIVE: admin tắt (không xử lý vé đã bán)
  INACTIVE --> ACTIVE: admin bật
```

## Showtime
```mermaid
stateDiagram-v2
  [*] --> PUBLISHED
  [*] --> HIDDEN: published=false
  PUBLISHED --> HIDDEN
  HIDDEN --> PUBLISHED
  PUBLISHED --> STARTED: now >= starts_at (ngầm định)
  STARTED --> ENDED: now >= ends_at (ngầm định)
  HIDDEN --> [*]: xoá khi chưa có đơn
  PUBLISHED --> [*]: xoá khi chưa có đơn
```
Chưa có: CANCELLED (kèm hoàn tiền).

## ShowtimeSeat (ngầm định, suy ra từ `booking_seats` + `bookings`)
```mermaid
stateDiagram-v2
  [*] --> AVAILABLE
  AVAILABLE --> HELD: hold()
  HELD --> AVAILABLE: hết hạn / huỷ / giữ đơn khác
  HELD --> BOOKED: thanh toán thành công
  BOOKED --> AVAILABLE: hoàn tiền
  AVAILABLE --> BLOCKED: admin tắt ghế
  BLOCKED --> AVAILABLE: admin bật ghế
  BOOKED --> BLOCKED: admin tắt ghế đã bán (không chặn, F-012)
```

## SeatHold = Booking ở PENDING_PAYMENT; Booking
```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT: hold()
  PENDING_PAYMENT --> CONFIRMED: SUCCESS, đúng số tiền, còn hạn
  PENDING_PAYMENT --> CANCELLED: khách/admin huỷ, outcome CANCELLED, giữ ghế mới cùng suất
  PENDING_PAYMENT --> EXPIRED: hold_expires_at <= now
  PENDING_PAYMENT --> PENDING_PAYMENT: FAILED/TIMEOUT (giữ tới hạn), đổi combo/voucher/điểm
  CONFIRMED --> REFUNDED: admin; khách (LUMIO ≥60', LOTTE ≥120')
```

## Payment (`payments.outcome`) và MoMo order
```mermaid
stateDiagram-v2
  state "momo_orders" as M {
    [*] --> CREATED
    CREATED --> PAID: chữ ký OK, đúng tiền, áp được
    CREATED --> NOT_APPLIED: đã trả nhưng đơn hết hạn/đã trả/sai tổng
    CREATED --> FAILED: resultCode khác 0/9000
    CREATED --> CREATED: sai số tiền (chỉ log)
  }
```
`payments` là bản ghi bất biến: SUCCESS / FAILED / CANCELLED / TIMEOUT (LOTTE, LUMIO) / REFUND hoặc REFUNDED.

## Ticket
```mermaid
stateDiagram-v2
  [*] --> VALID: đơn CONFIRMED
  VALID --> USED: redeem (đơn CONFIRMED, suất chưa kết thúc)
  VALID --> CANCELLED: hoàn/huỷ
  USED --> CANCELLED: chỉ LUMIO, refund đổi cả vé USED (F-002)
```

## Refund (chưa phải thực thể riêng; nằm trên `bookings` + `payments`)
```mermaid
stateDiagram-v2
  [*] --> REQUESTED_AND_DONE: đồng bộ, mô phỏng
```
Chưa có: REQUESTED → PROCESSING (gọi cổng) → SUCCEEDED/FAILED.

## Voucher
LUMIO: `active` + khoảng thời gian + `used_count`; redemption `USED → REVERSED`.
```mermaid
stateDiagram-v2
  [*] --> SCHEDULED: now < starts_at
  SCHEDULED --> ACTIVE
  ACTIVE --> EXHAUSTED: used_count = usage_limit
  EXHAUSTED --> ACTIVE: hoàn vé trả lượt
  ACTIVE --> EXPIRED: now >= ends_at
  ACTIVE --> DISABLED: admin
```
LOTTE: redemption tạo lúc áp (PENDING), chỉ bị xoá khi huỷ/đổi combo/áp mã khác.

## FoodOrder
Ngầm định theo Booking; không có trạng thái riêng (chưa có PREPARING/PICKED_UP).

## Membership
LUMIO: `MEMBER → SILVER → GOLD → PLATINUM` chỉ tăng (không hạ khi hoàn). LOTTE: `MEMBER ↔ VIP ↔ VVIP` tính lại theo điểm chỉ khi có đơn thành công.

## CashierSession, SupportRequest
Chưa có (M30, M31 NOT_IMPLEMENTED). Không vẽ để tránh bịa quy trình.

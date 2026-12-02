# 18 — Kịch bản kiểm thử đồng thời (chỉ local)

**Phạm vi an toàn:** chỉ chạy với embedded Postgres (`EmbeddedPostgresConfig`, profile/cấu hình local của từng project) hoặc Postgres local. Không chạy trên môi trường dùng chung, không gọi MoMo test với tải lớn (dùng stub chữ ký HMAC bằng khoá test cục bộ).
**Trạng thái:** chưa chạy trong phiên này. Đã có sẵn một số test trong `*/backend/src/test/.../BookingFlowIntegrationTest.java` (chưa đọc chi tiết để xác định kịch bản nào đã phủ).

Mẫu chung: `ExecutorService` N luồng + `CountDownLatch` khởi động cùng lúc, gọi service/API thật, sau đó assert trên DB.

| ID | Kịch bản | Thao tác | Kỳ vọng | Liên quan |
|---|---|---|---|---|
| CT-01 | 20 khách giữ cùng 1 ghế | 20 × `hold(showtime, [seat])` | Đúng 1 thành công, 19 lỗi `SEAT_UNAVAILABLE`; 1 dòng active | INV-01 |
| CT-02 | Giữ chồng lấn | A giữ [1,2], B giữ [2,3] đồng thời | Một đơn thành công, đơn kia rollback toàn bộ (không có giữ một phần) | INV-01 |
| CT-03 | Giữ đúng lúc hết hạn | Đặt `hold-minutes` rất nhỏ / sửa `hold_expires_at`; B giữ ghế của A khi A thanh toán | Không có trường hợp cả hai CONFIRMED | INV-02, INV-05 |
| CT-04 | IPN + return cùng lúc | 2 luồng `handleResult` cùng payload hợp lệ | 1 `payments`, vé = số ghế, `momo_orders.PAID` | INV-04 |
| CT-05 | Hai đơn MoMo cùng trả | Tạo 2 order cho 1 booking, áp cả hai đồng thời | 1 PAID, 1 NOT_APPLIED | INV-05 |
| CT-06 | Đổi combo trong khi IPN tới | `setConcessions` ∥ `apply` | Hoặc CONFIRMED với tổng cũ = số đã trả, hoặc NOT_APPLIED; không bao giờ CONFIRMED với tổng ≠ số đã trả | INV-06, F-009 |
| CT-07 | Soát vé ∥ hoàn tiền | `redeem(code)` ∥ `refund(booking)` lặp 200 lần | Không có đơn REFUNDED mà có vé USED (**dự kiến thất bại hiện nay**) | F-002 |
| CT-08 | Soát trùng | 10 × `redeem(code)` | 1 REDEEMED, 9 ALREADY_USED | INV-08 |
| CT-09 | Voucher lượt cuối (LUMIO) | `usage_limit = 1`, 2 khách thanh toán đồng thời | 1 CONFIRMED, 1 `VOUCHER_EXHAUSTED`; `used_count = 1` | INV-10 |
| CT-10 | Voucher/người (LUMIO) | 1 khách, 2 suất, cùng mã `per_user_limit = 1`, thanh toán đồng thời | Tối đa 1 redemption USED (**dự kiến thất bại**) | F-006 |
| CT-11 | Voucher hết hạn chiếm lượt (LOTTE) | `max_redemptions = 1`; A áp mã rồi để hết hạn; B áp mã | B được dùng (**dự kiến thất bại**) | F-003 |
| CT-12 | Điểm chi tiêu song song (LUMIO) | Số dư 100, hai đơn mỗi đơn dùng 100, thanh toán đồng thời | 1 thành công, 1 `NOT_ENOUGH_POINTS`; số dư 0 | INV-11 |
| CT-13 | Xếp lịch đồng thời | 2 admin tạo suất chồng nhau cùng phòng | 1 thành công, 1 `HALL_OVERLAP` | INV-07 |
| CT-14 | Job hết hạn ∥ thanh toán | `expireAll` ∥ `simulatePayment(SUCCESS)` sát hạn | Hoặc CONFIRMED với ghế active, hoặc EXPIRED; không có CONFIRMED với ghế inactive | INV-02 |
| CT-15 | Hoàn hai lần | 2 × refund đồng thời | 1 dòng REFUND, điểm/voucher chỉ đảo 1 lần | INV-12 |

Assert DB tổng quát sau mỗi kịch bản:
```sql
-- không có ghế bị claim hai lần
SELECT showtime_id, seat_id FROM booking_seats WHERE active GROUP BY 1,2 HAVING count(*) > 1;
-- đơn CONFIRMED phải có đủ vé
SELECT b.id FROM bookings b JOIN booking_seats bs ON bs.booking_id=b.id AND bs.active
 LEFT JOIN tickets t ON t.booking_seat_id=bs.id WHERE b.status='CONFIRMED' AND t.id IS NULL;
-- đơn REFUNDED không có vé USED
SELECT b.id FROM bookings b JOIN tickets t ON t.booking_id=b.id WHERE b.status='REFUNDED' AND t.status='USED';
```

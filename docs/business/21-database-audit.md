# 21 — Audit cơ sở dữ liệu

Nguồn: `*/backend/src/main/resources/db/migration/V*.sql`.

## Điểm mạnh
- Ràng buộc nghiệp vụ đặt ở DB: `uq_booking_seats_live`, `tickets.booking_seat_id UNIQUE`, `tickets.code UNIQUE`, `payments.idempotency_key UNIQUE`, `bookings.reference UNIQUE`, `CHECK (ends_at > starts_at)`, `CHECK price >= 0`, `CHECK points >= 0` (LUMIO/LOTTE), `CHECK used_count <= usage_limit` (LUMIO), `uq_loyalty_booking_kind` (LUMIO), `voucher_redemptions.booking_id UNIQUE`.
- `timestamptz` cho mọi mốc thời gian; Hibernate `jdbc.time_zone: UTC`.
- Index phù hợp truy vấn nóng: `idx_bookings_pending (hold_expires_at) WHERE status='PENDING_PAYMENT'`, `idx_showtimes_hall_time`, `idx_momo_orders_booking`.

## Phát hiện
| ID | Vấn đề | Chi tiết | Mức |
|---|---|---|---|
| DB-01 | Không có ràng buộc chống chồng lịch ở DB | Có thể dùng `EXCLUDE USING gist (hall_id WITH =, tstzrange(starts_at - '15 min', ends_at + '15 min') WITH &&)` (cần `btree_gist`); hiện chỉ dựa vào ứng dụng + khoá `halls` (F-019) | Low |
| DB-02 | `booking_seats.showtime_id` không ràng buộc bằng `bookings.showtime_id` | Code luôn chèn đúng, nhưng DB không đảm bảo (có thể dùng FK kép `(booking_id, showtime_id)`) | Low |
| DB-03 | `payments.outcome`/dấu số tiền hoàn không thống nhất | NEMA `REFUND` +, LUMIO `REFUND` −, LOTTE `REFUNDED` + (F-015) | Low |
| DB-04 | LOTTE không có `bookings.refund_amount` | Hoàn một phần sau này sẽ không ghi được | Low |
| DB-05 | `momo_orders` không có `UNIQUE (booking_id) WHERE status='PAID'` | Code đã tránh 2 PAID nhờ REQUIRES_NEW + kiểm trạng thái, nhưng không có lưới an toàn ở DB | Low |
| DB-06 | `bookings.total` có thể âm? | NEMA/LOTTE không có `CHECK (total >= 0)`; LOTTE `total = gross − discount` với discount ≤ gross nên hiện không âm | Info |
| DB-07 | `ON DELETE CASCADE` từ `cinemas → halls → seats` | Không có API xoá rạp/phòng nên hiện không gây mất dữ liệu; nếu thêm xoá cứng sẽ đụng FK `booking_seats.seat_id` (không cascade) → lỗi, không mất dữ liệu | Info |
| DB-08 | Không lưu `age_rating`, tên phim, rạp, giờ chiếu dạng snapshot trên đơn | Đổi tên phim/giờ hiển thị sẽ đổi cả lịch sử đơn. Giờ chiếu không đổi được khi đã có claim (BR-17) | Low |
| DB-09 | `audit_logs` không có index theo `entity, entity_id` | Truy vết theo đơn chậm khi dữ liệu lớn | Low |
| DB-10 | `annual_spend` (LUMIO) không có mốc năm | Không reset được theo năm | Thiếu yêu cầu |
| DB-11 | Không có bảng hoàn tiền riêng (refund request) và sổ cái giao dịch | Cần cho đối soát (M16) | Thiếu yêu cầu |

## Truy vấn kiểm tra toàn vẹn (chạy local)
```sql
-- MoMo đã trả tiền nhưng đơn không CONFIRMED (cần hoàn)
SELECT o.order_id, o.booking_id, o.amount, b.status FROM momo_orders o JOIN bookings b ON b.id=o.booking_id
 WHERE o.status IN ('PAID','NOT_APPLIED') AND b.status <> 'CONFIRMED';
-- LOTTE: redemption của đơn không còn hiệu lực
SELECT r.* FROM voucher_redemptions r JOIN bookings b ON b.id=r.booking_id WHERE b.status IN ('EXPIRED','CANCELLED','REFUNDED');
-- LUMIO: điểm dùng vượt giá trị
SELECT id FROM bookings WHERE points_used*1000 > seats_total+concessions_total-discount_total;
```

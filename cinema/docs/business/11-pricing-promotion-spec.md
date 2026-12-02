# 11 — Đặc tả: Giá vé, loại vé, voucher, khuyến mãi (M09, M21–M23)

## Giá vé
- Giá theo `(showtime, seat_type)`. Mặc định khi tạo suất: STANDARD 75.000, VIP 95.000, COUPLE 180.000 (`ShowtimeService.DEFAULT_PRICES`). Admin sửa qua `PUT /api/admin/showtimes/{id}/prices`.
- Giá được **snapshot** vào `booking_seats.price` lúc giữ ghế; đổi giá sau đó không ảnh hưởng đơn đang có. ✓ Đơn PENDING giữ giá cũ tới khi hết hạn: đây là hành vi mong muốn hay không là quyết định của stakeholder.
- Combo: snapshot `unit_price` lúc chọn. ✓

## Loại vé (LUMIO)
`ticket_types`: ADULT 0%, STUDENT 20%, CHILD 30%, SENIOR 30%; `price = round(base_price × (100 − pct)/100 / 1000) × 1000` (`LU/loyalty/CommerceService.java:84-86`). Không chặn theo `movies.age_rating`, không kiểm giấy tờ khi soát (F-008).

## Voucher
| Thuộc tính | LUMIO (`vouchers` V8) | LOTTE (`vouchers` V4) |
|---|---|---|
| Kiểu | PERCENT (≤100) / FIXED, `max_discount` | PERCENT / AMOUNT, **không có trần** |
| Hiệu lực | `starts_at`/`ends_at` timestamptz | `valid_until` date |
| Lượt | `usage_limit`, `used_count`, `per_user_limit` | `max_redemptions` (đếm dòng `voucher_redemptions`) |
| Phạm vi | hạng, thứ trong tuần, phim, rạp | không |
| Thời điểm trừ lượt | Lúc thanh toán thành công (`onConfirmed`, khoá `FOR UPDATE`) | **Lúc áp voucher trên đơn PENDING** |
| Trả lượt | Khi hoàn vé | Khi huỷ hoặc đổi combo; **không** khi hết hạn, bị thay đơn, hay hoàn vé |

## Khuyến mãi (nội dung)
LOTTE có `promotions` (CRUD admin, hiển thị công khai). Bảng này không gắn với logic giảm giá.

Chi tiết lỗi xem `19-pricing-promotion-audit.md`.

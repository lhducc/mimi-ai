# 10 — Đặc tả: Huỷ đơn và hoàn tiền (M19, M20)

## Huỷ
- Khách/admin huỷ đơn PENDING → CANCELLED, nhả ghế (`N/booking/BookingService.java:273-277, 282-286`). LOTTE xoá luôn `voucher_redemptions` khi huỷ.
- Thanh toán CANCELLED (simulator) cũng gọi `cancelInternal`.

## Hoàn tiền (tất cả là **mô phỏng**, không gọi API hoàn của MoMo)
| | NEMA | LUMIO | LOTTE |
|---|---|---|---|
| Khách tự hoàn | Không có | `POST /api/bookings/{id}/refund`, trước giờ chiếu 60' | `POST /api/bookings/{id}/refund`, trước giờ chiếu 120' |
| Admin hoàn | `POST /api/admin/bookings/{id}/cancel` khi suất chưa kết thúc | như NEMA | Không giới hạn thời gian |
| Chặn khi có vé USED | ✓ | ✓ | ✓ |
| Số tiền | `total` | `total` | `total` |
| Ghi `refund_amount` | ✓ | ✓ | Không có cột (chỉ `refunded_at` + `payments`) |
| Dòng `payments` | `REFUND`, +amount | `REFUND`, −amount | `REFUNDED`, +amount |
| Điểm | — | Trả điểm đã dùng; thu hồi điểm đã tích (sàn 0) | Thu hồi `total/1000` điểm (sàn 0) |
| Voucher | — | Trả lượt (`REVERSED`, `used_count − 1`) | **Không trả lượt** (F-003) |
| Idempotent | khoá `refund-<id>` | trạng thái REFUNDED trả về sớm | trạng thái REFUNDED trả về sớm |
| Thông báo khách | — | in-app | — |

Nguồn: `N/booking/BookingService.java:258-271`, `LU/loyalty/CommerceService.java:241-284`, `LO/booking/BookingService.java:288-306`.

## Bất biến "hoàn không vượt số đã nhận"
Mỗi đơn chỉ hoàn 1 lần với đúng `total`, và `total` của đơn CONFIRMED không đổi được nữa → không vượt. ✓ Tuy vậy:
- Số "đã nhận" thực tế với MoMo là `momo_orders.amount`; hoàn tiền không đối chiếu bảng này và không xử lý đơn `NOT_APPLIED` (F-010).
- F-002: race giữa hoàn tiền và soát vé.
- F-016: thu hồi điểm bị kẹp ở 0. Nếu khách đã tiêu số điểm vừa tích thì hệ thống mất giá trị đó.
- F-015: dấu và tên `outcome` không thống nhất giữa 3 project, gây khó khi báo cáo.

## Thiếu (cần stakeholder)
Hoàn một phần (huỷ bớt ghế), phí hoàn, hoàn về ví/điểm thay vì tiền, hoàn khi huỷ suất chiếu (F-012), NEMA cho khách tự hoàn (F-022).

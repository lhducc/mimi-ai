# Toàn vẹn dữ liệu
| Bất biến | Cơ chế | Bằng chứng |
|---|---|---|
| Không bán trùng ghế | `uq_booking_seats_live` | a15, a17, a18, h01 |
| Không xác nhận khi thiếu bằng chứng | HMAC, simulator tắt | PG, i10 |
| Không vé trùng | unique `booking_seat_id` | c05, i07 |
| Không hoàn trùng | khoá idempotency, UPDATE có điều kiện | e07, i12 |
| Không tổng âm | kẹp voucher/điểm | g02, g17, i29 |
| Không xem đơn người khác | 404 | b06, b07, b10 |
| Phân quyền chi nhánh | **Chưa có** (F-014) | — |
| Voucher đúng số | suy từ đơn / khoá dòng | g05–g09, i30 |
| Không tiêu điểm hai lần | UPDATE có điều kiện | g16 |
| Không ghế treo | h01, i19 | |
| Không mất tiền đã nhận | NOT_APPLIED | d06, d07, d09, i03–i08 |

Thứ tự khoá: giữ ghế = advisory → showtime SHARE → booking; đổi suất = showtime UPDATE → hall; thanh toán/hoàn/soát = momo_order → booking → voucher/user.
V20 được test trên schema sạch và schema cũ có đơn trùng (i31). Chưa chạy trên DB thật của bạn.
Rủi ro còn lại: `create` và `checkLatest` gọi HTTP trong giao dịch DB (giữ kết nối tới 30s). Order ID lạ có chữ ký đúng không được lưu. Chưa chạy nhiều instance thật; khoá nằm ở Postgres nên không phụ thuộc instance.

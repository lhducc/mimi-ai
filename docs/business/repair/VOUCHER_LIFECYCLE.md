# Vòng đời voucher
| | Giữ lượt | Tiêu lượt | Trả lượt |
|---|---|---|---|
| LOTTE | Lúc áp mã, khi đơn PENDING còn hạn | CONFIRMED | Tự động khi EXPIRED/CANCELLED/REFUNDED hoặc gỡ mã |
| CGV | Không giữ | Lúc xác nhận, khoá dòng voucher, kiểm tổng lượt và lượt/người | Hoàn vé: `REVERSED`, giảm `used_count` một lần |

LOTTE không dùng bộ đếm: số lượt được **tính từ trạng thái đơn**, nên trả lượt luôn idempotent và không cần dọn dữ liệu cũ. NEMA không có voucher.
Chưa chốt: voucher bị tắt sau khi đã áp (F-007), giới hạn lượt/người ở LOTTE (F-004).

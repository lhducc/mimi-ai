# Đồng thời
Chạy trên PostgreSQL thật (embedded), luồng xuất phát cùng lúc.

| Ca | Lặp | Kết quả 3 rạp |
|---|---|---|
| a17 8 khách 1 ghế | 1 | Đúng 1 người được |
| a18 ghế chéo thứ tự | 10 | Đạt, không deadlock |
| a19 2 tab (baseline đỏ 10/10) | 10 | Đạt 10/10 |
| i18 6 request cùng khách | 1 | Còn 1 đơn |
| c05 trả 3 lần, c06 trả↔huỷ | 1, 5 | Đạt |
| d05, i07 callback song song | 1, 5 | Đạt |
| e09 (xen kẽ ép buộc), i26 hoàn↔soát | 1, 5 | Đạt |
| f12 (xen kẽ ép buộc), i21 đổi giờ↔giữ ghế | 1, 5 | Đạt |
| i15 sửa giỏ↔IPN, i19 trả↔giữ lại | 5, 5 | Đạt |
| g05, g16, i30 voucher/điểm | 1 | Đạt (rạp áp dụng) |

k6 không chạy: đây là kiểm tra tính đúng, không phải tải.

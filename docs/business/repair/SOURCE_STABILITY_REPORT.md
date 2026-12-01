# Ổn định nguồn (2026-11-30)
| Rạp | Thư mục chuẩn | Entry point | Migration |
|---|---|---|---|
| CINESTAR/NEMA | `NEMA/` | `NemaApplication` | V1–V10, V20 |
| CGV/LUMIO | `CGV/` (nội dung vẫn mang tên LUMIO) | `LumioApplication` | V1–V12, V13 rỗng 0 byte, V20 |
| LOTTE | `LOTTE/` | `LotteApplication` | V1–V6, V20 |

`CINESTAR/` không phải nguồn: chỉ có `V11__rebrand_cinestar.sql` và `Layout.tsx`. Không đổi tên, không xoá, không khôi phục.

## Dòng thời gian
- 12:12 LUMIO→CGV, NEMA→CINESTAR; khoảng 12:19–12:21 tên cũ của NEMA quay lại, nội dung hoàn về tên cũ. Chưa xác định bên thực hiện.
- Từ 12:51 có tác nhân khác sửa frontend (18 file khác base lúc 14:25) và tạo `qa/`. Backend không bị sửa từ lúc lấy base tới lúc ghép.
- Trước khi nhận yêu cầu cô lập, đợt sửa 12:50–12:51 đã ghi thẳng vào repo. Từ sau đó mọi việc làm trong bản sao và chỉ ghép file trùng base.

## Đính chính
Báo cáo trước nói CGV "mất V13" và bản test "còn V13" là **sai** (đọc ngược diff). V13 nằm trong repo nhưng rỗng; bản test không có nó.

## File lúc đầu không ghép (tác nhân khác đã sửa)
**Cập nhật 15:25: cả 4 patch đã áp, giữ nguyên thay đổi của tác nhân kia.**
Xem `patches/`: AdminPages.tsx của cả 3 (link menu Đối soát) và BookingPages.tsx của LOTTE (nút 0đ, F-017, hoàn tác số lượng combo). Áp bằng `git apply`.

## Rủi ro migration
V20 được chọn để tránh V11/V13 của đợt rebrand. Nếu sau này thêm V11–V19, Flyway sẽ báo out-of-order trên DB đã chạy V20: phải đánh số từ V21.

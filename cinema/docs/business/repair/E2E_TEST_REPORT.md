# E2E Playwright
Stack cô lập: backend 18088/18089/18091, Vite 15180/15181/15183, Postgres nhúng riêng. Playwright 1.65.1 có sẵn trong dự án. Chạy trên bản sao có **toàn bộ** thay đổi (kể cả 4 patch), không phải frontend hiện tại của tác nhân kia.

| | Đạt | Đỏ | Bỏ qua | Giải thích |
|---|---|---|---|---|
| NEMA | 28 | 3 | 2 | cinema-selection "date filter" và responsive-location đỏ cả trên bản gốc; booking-flow đỏ 1 lần (phần tử bị gỡ khỏi DOM), lặp lại 4/4 đạt |
| CGV | 22 | 2 | 2 | "date filter" và commerce voucher đỏ cả trên bản gốc (commerce: đơn 135.000đ < tối thiểu 150.000đ của LUMIO20) |
| LOTTE | 18 | 1 | 0 | lotte-map chập chờn; cũng đỏ 1/4 trên bản gốc, lặp lại bản sửa 4/4 đạt |

Không phát hiện hồi quy do thay đổi. Spec mới `transaction-integrity.spec.ts` (3 ca) đạt ở cả 3 rạp.
Dữ liệu của màn Đối soát trong E2E là giả lập ở trình duyệt; API thật được kiểm ở i11/i12.

## Chưa phủ
Bán tại quầy (chưa có chức năng, MR-10), thanh toán trên trang MoMo test thật, Playwright MCP, luồng admin hoàn tiền và báo cáo doanh thu qua UI.
Một lượt chạy đầu bị loại do script chạy trước khi seed xong (đăng nhập 401).

## Lượt sau khi áp 4 patch (frontend hiện tại trong repo, 15:25)
| | Đạt | Đỏ | Bỏ qua |
|---|---|---|---|
| NEMA | 27 | 4 | 2 |
| CGV | 20 | 4 | 2 |
| LOTTE | 19 | 0 | 0 |

- Đỏ có sẵn từ bản gốc: "date filter" (NEMA, CGV), responsive-location (NEMA), commerce voucher (CGV).
- Đỏ mới do thay đổi của tác nhân khác: 2 ca cinema-location (NEMA), 1 ca (CGV), vì `CinemaFinderPage.tsx` bỏ aria-label mà spec dùng.
- CGV admin thêm suất đỏ 1 lần, chưa rõ nguyên nhân; chạy lặp booking-flow + transaction-integrity x5: 30/30 đạt.

## Đợt sửa bug 2026-11-30 (chiều tối)
Sửa app: form "Tạo suất" gửi phòng rỗng khi danh sách chưa tải (400); bảng suất/giá vẽ ~2.400 dòng một lúc; bottom sheet NEMA/LOTTE che ghi công bản đồ; kiểm tra endpoint MoMo theo host thay vì chuỗi con.
Sửa test: lọc ngày, voucher dưới mức tối thiểu, tên nút rạp, marker bị tạo lại khi zoom, timeout NEMA/LOTTE.

| | Backend | E2E |
|---|---|---|
| NEMA | 231 lượt, 0 lỗi, 39 bỏ qua | 24 đạt, 7 đỏ, 2 bỏ qua |
| CGV | 238 lượt, 0 lỗi, 15 bỏ qua | 23 đạt, 0 đỏ, 3 bỏ qua; booking-flow lặp 12/12 |
| LOTTE | 236 lượt, 0 lỗi, 22 bỏ qua | 19 đạt, 0 đỏ |

NEMA 7 đỏ: 6 do `index.css` bị tác nhân khác đặt `.leaflet-control-attribution { display: none }` lúc 16:26; 1 do click marker (đã sửa helper sau lượt này).
Với CSS gốc, toàn bộ spec bản đồ NEMA đạt 18/18. Đính chính: ca "admin thêm suất" trước đây ghi là chập chờn thực ra là lỗi form kể trên.

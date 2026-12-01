# Báo cáo chất lượng dữ liệu (01/12/2026)
| | CGV | LOTTE | CINESTAR |
|---|---|---|---|
| Phim (đang chiếu / sắp chiếu) | 27 / 26 | 13 / 3 | 36 / 55 |
| Chi nhánh | 86 | 43 | 10 |
| Phòng / ghế | 436 / 49.708 | 230 / 26.316 | 52 / 9.815 |
| Suất OFFICIAL | 0 | 0 | 779 |
| Suất PROJECTED | 32.492 | 17.673 | 3.344 |
| Suất SIMULATED (đã qua lúc seed) | 2.710 | 1.485 | 317 |
| Khách hàng mô phỏng | 15.000 | 12.000 | 8.000 |
| Đơn CONFIRMED | 99.682 | 46.808 | 19.043 |
| Vé VALID / USED | 123.022 / 85.607 | 56.877 / 39.620 | 26.737 / 15.781 |
| Thanh toán (mọi kết quả) | 107.273 | 50.451 | 20.416 |
| Sản phẩm bắp nước | 21 | 20 | 20 |
| Suất hết vé | 68 | 23 | 11 |
| Doanh thu mô phỏng | 24,46 tỷ | 11,12 tỷ | 3,83 tỷ |
| Dung lượng DB | 240 MB | 110 MB | 48 MB |
| Kiểm tra toàn vẹn lỗi | 0/32 | 0/30 | 0/29 |
| E2E | 20/20 | 20/20 | 19/19 (voucher không áp dụng) |

## Nguồn
- CINESTAR: trang công khai, robots.txt cho phép, 30/11/2026. CGV và LOTTE chặn client tự động nên dùng bản chụp 25/11/2026 có sẵn trong repo.
- Giá CINESTAR thứ Hai, trước 10h, sau 22h: theo trang khuyến mãi. Các giá khác, sơ đồ ghế và menu: mô phỏng.

## Chưa xác minh / giới hạn
- CGV, LOTTE: không có suất, giá, combo chính thức. 27 phim LOTTE thiếu thời lượng và 2 phim thiếu phân loại bị bỏ; 4 phim CGV không có ngày chiếu bị bỏ.
- 23 phim CINESTAR ghi "99 phút" (giá trị giữ chỗ). 4 suất chính thức cách nhau dưới 15 phút, 18 suất chiếu sớm: giữ nguyên.
- Không lưu tóm tắt phim (bản quyền). Không gán phòng IMAX/4DX vì không có nguồn. Schema không có tồn kho, phương thức thanh toán, khung giờ rạp, vai trò quản lý chi nhánh.
- Tỷ lệ lấp đầy ngày xa thấp vì chỉ là vé đặt trước tính tới lúc seed. Ghế HELD hết hạn sau 5 phút theo cấu hình.
- `/api/showtimes` không lọc trả 14 MB trong 5–12 giây ở CGV: chưa sửa.

## Cập nhật 01/12/2026 (sáng)
- `/api/showtimes` không lọc giới hạn 500 suất gần nhất: LOTTE 4,2 s → 0,12 s; CINESTAR 0,9 s → 0,10 s. Trang admin Suất chiếu và Giá vé tải theo ngày.
- Trang mới `/admin/analytics`: doanh thu vé/bắp nước, ngày, rạp, phim, khung giờ, phương thức, huỷ, hoàn, lấp đầy, thành viên mới; tính từ bảng nghiệp vụ.
- E2E qua `run-demo.ps1` với frontend hiện tại: CGV 22/22, LOTTE 22/22, CINESTAR 21/21. Ca voucher nay bắt buộc bị trừ tiền thật.
- `tests/test_seed.py` 8/8: tái lập, city, scale, voucher, refresh (thay suất chưa bán, giữ suất đã bán), từ chối DB khác.
- Toàn vẹn: khi backend tắt, kiểm tra "hold expired" đỏ (CGV 3, LOTTE 1, CINESTAR 1) vì không có scheduler dọn; các kiểm tra khác 0 lỗi.
- Backend đầy đủ: CGV 242 lượt, 0 lỗi, 15 bỏ qua. CINESTAR, LOTTE: xem kết quả lượt chạy kế tiếp.

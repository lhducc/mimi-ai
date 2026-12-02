# 02 — Phân loại 37 module

Ký hiệu: **I** = IMPLEMENTED, **P** = PARTIALLY_IMPLEMENTED, **N** = NOT_IMPLEMENTED, **O** = OUT_OF_SCOPE (sandbox không nhắm tới), **U** = UNKNOWN.
Danh mục M02–M36 là suy luận (xem 01).

| ID | Module | NEMA | LUMIO | LOTTE | Bằng chứng / ghi chú |
|---|---|---|---|---|---|
| M01 | Auth (đăng ký, đăng nhập, phiên) | I | I | I | `auth/AuthController.java`: cookie phiên HttpOnly SameSite=Strict, BCrypt(12), đổi session id khi đăng nhập. Không có quên mật khẩu hay xác minh email; nếu yêu cầu những thứ đó thì là P |
| M02 | Hồ sơ khách hàng | P | P | P | `PATCH /api/me/profile` chỉ sửa tên + SĐT; không đổi mật khẩu/email |
| M03 | Phân quyền vai trò | P | P | P | CUSTOMER/STAFF/ADMIN theo tiền tố URL (`security/SecurityConfig.java`); không có quyền chi tiết |
| M04 | Danh mục phim | I | I | I | `movie/MovieController.java`; xoá phim đã có suất thì chuyển ARCHIVED |
| M05 | Rạp / chi nhánh | I | I | I | `cinema/CinemaController.java` + toạ độ |
| M06 | Phòng chiếu | I | I | I | `halls`: 2D/3D/IMAX/PREMIUM, bật/tắt |
| M07 | Sơ đồ ghế | P | P | P | STANDARD/VIP/COUPLE, bật/tắt; không ghép cặp ghế đôi, không mô hình lối đi/khu |
| M08 | Lịch chiếu | I | I | I | `ShowtimeService.validateSlot` chặn trùng phòng, tính cả 15 phút dọn |
| M09 | Giá vé theo suất | I | I | I | `ticket_prices(showtime_id, seat_type)`; không tự động theo khung giờ/ngày |
| M10 | Trạng thái ghế realtime | P | P | P | Lấy qua REST `/api/showtimes/{id}/seats`; không push |
| M11 | Giữ ghế (SeatHold) | I | I | I | Unique index một phần `uq_booking_seats_live`; hết hạn lazy + job 30s |
| M12 | Đơn đặt vé (Booking) | I | I | I | `booking/BookingService.java` |
| M13 | Danh mục bắp nước | I | I | I | `concession/ConcessionController.java` |
| M14 | Bắp nước trong đơn (FoodOrder) | P | P | P | Chỉ gắn vào booking; không có đơn F&B độc lập, không trạng thái chuẩn bị/đã nhận |
| M15 | Cổng thanh toán | P | P | P | MoMo **test** + simulator demo mở cho mọi khách (F-001) |
| M16 | Đối soát thanh toán | N | N | N | `momo_orders.NOT_APPLIED` có ghi nhận nhưng không có màn hình/quy trình xử lý (F-010) |
| M17 | Vé điện tử / mã QR | I | I | I | Mã ngẫu nhiên 18 byte, `tickets.code UNIQUE` |
| M18 | Soát vé (check-in) | P | P | P | VALID→USED nguyên tử; không chặn soát quá sớm, không theo rạp (F-013) |
| M19 | Huỷ đơn | I | I | I | Khách huỷ đơn PENDING; đơn CONFIRMED chỉ đi qua hoàn tiền |
| M20 | Hoàn tiền | P (chỉ admin) | I | I | NEMA không có hoàn tiền cho khách; cả ba đều **mô phỏng**, không gọi API hoàn tiền của MoMo |
| M21 | Voucher | N | I | P | LOTTE ghi lượt dùng từ lúc PENDING và không trả lượt (F-003) |
| M22 | Chiến dịch khuyến mãi (nội dung) | N | P | I | LOTTE có bảng `promotions`; LUMIO `/api/promotions` chỉ là danh sách voucher công khai |
| M23 | Loại vé / đối tượng ưu đãi | N | P | N | LUMIO `ticket_types`; không chặn vé trẻ em cho phim T16/T18 (F-008) |
| M24 | Thành viên & điểm | N | I | P | LUMIO: hạng theo chi tiêu năm, có dùng điểm; LOTTE: chỉ tích điểm, không dùng được |
| M25 | Thông báo | N | P | N | LUMIO bảng `notifications` trong app; không email/push |
| M26 | Tìm rạp / bản đồ | I | I | I | `geo/*` proxy Photon/OSRM |
| M27 | Tìm kiếm & lọc | I | I | I | Lọc phim theo trạng thái/từ khoá, suất theo phim/rạp/ngày |
| M28 | Đánh giá/bình luận phim | N | N | N | — |
| M29 | Bán vé tại quầy (POS) | N | N | N | Staff chỉ soát vé |
| M30 | Ca thu ngân (CashierSession) | N | N | N | — |
| M31 | Hỗ trợ khách hàng (SupportRequest) | N | N | N | — |
| M32 | Báo cáo / thống kê | P | P | P | `AdminStatsController`: doanh thu 7 ngày, tỉ lệ lấp đầy; LOTTE thêm `/api/admin/reports/revenue` |
| M33 | Nhật ký audit | I | I | I | `audit_logs` + `AuditService` |
| M34 | Nhân viên theo chi nhánh | N | N | N | Staff/Admin có quyền toàn cục (F-014) |
| M35 | Huỷ suất chiếu & bồi hoàn | N | N | N | Chỉ ẩn được suất; không hoàn tiền hàng loạt (F-012) |
| M36 | Nhập dữ liệu / nguồn gốc dữ liệu | P | P | I | LOTTE: `data_sources`, `import_records`, `/api/admin/import`; NEMA/LUMIO: migration `R__public_catalog.sql` |
| M37 | Cấu hình hệ thống | P | P | P | Chỉ qua `application.yml`/biến môi trường (`app.hold-minutes`, `app.momo.*`); không có màn cấu hình |

Tổng hợp: lõi đặt vé (M04–M12, M17, M19) có ở cả ba. Các vùng thiếu lớn: đối soát và hoàn tiền thật (M16, M20), vận hành rạp (M29–M31, M34–M35).

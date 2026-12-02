# Cần bạn quyết định
Tài liệu nghiệp vụ không có quy tắc; code giữ nguyên hành vi cũ. Test tương ứng giữ nguyên assertion và `@Disabled("POLICY…")`.

| Mã | Rạp | Hiện tại | Lựa chọn | Đề xuất | Ảnh hưởng |
|---|---|---|---|---|---|
| F-004 / SD-07 | LOTTE | Không giới hạn lượt/khách | giữ / 1 lượt / cấu hình | Cột `per_user_limit`, mặc định 1 | Voucher, migration |
| F-007 | CGV, LOTTE | Mã bị tắt sau khi áp vẫn giảm | cam kết tới hết hạn giữ / kiểm lại khi trả | Cam kết tới hết hạn giữ | Doanh thu |
| F-008 / SD-08 | CGV | CHILD mua được T18 | chặn T16+T18 / chặn T18 / cảnh báo | Chặn theo bảng phân loại bạn chốt | Pháp lý |
| Đơn toàn CHILD | CGV | Cho phép | cấm / cảnh báo | Cảnh báo, kiểm ở quầy | UX |
| F-012 / SD-10 | 3 | Tắt phòng, ẩn suất, khoá ghế đã bán | chặn / luồng huỷ suất + hoàn | Chặn trước, làm luồng huỷ suất sau | Vận hành |
| F-013 / SD-11 | 3 | Soát bất kỳ lúc nào trước khi hết suất | 30' / 60' / cùng ngày | 60' | Soát vé |
| F-014 / MR-05 | 3 | Nhân viên thấy mọi rạp | bảng phân công / giữ | Bảng `staff_cinemas` | Phân quyền, đối soát |
| F-016 / SD-04 | CGV, LOTTE | Kẹp 0 | âm điểm / trừ tiền hoàn / chấp nhận | Trừ vào tiền hoàn | Điểm |
| SD-05 | CGV | Hoàn không hạ hạng ngay | hạ / giữ tới hết kỳ | Hạ theo `annual_spend` | Hạng |
| F-021 / SD-15 | 3 | Bán được phim ARCHIVED | chặn bán mới / giữ | Chặn bán mới | Bán vé |
| F-015 | 3 | REFUND/REFUNDED, dấu ± | chuẩn hoá một kiểu | `REFUND`, số dương | Báo cáo |
| Mốc ngừng thanh toán | 3 | Hết suất | giờ bắt đầu / hết suất | Giờ bắt đầu | Bán vé |
| Đơn 1đ–999đ | CGV, LOTTE | MoMo từ chối (<1.000đ) | làm tròn / cho 0đ | Làm tròn xuống 0đ | Thanh toán |
| Hoàn một phần | 3 | Không hỗ trợ | giữ / thêm | Giữ | Hoàn |

# 24 — Thiếu yêu cầu (chức năng cần có cho hệ thống đặt vé vận hành thật)

Không phải lỗi của code hiện tại, mà là phần chưa được làm. Mức ưu tiên đề xuất; chính sách cụ thể cần stakeholder.

| ID | Yêu cầu | Project | Ưu tiên | Ghi chú |
|---|---|---|---|---|
| MR-01 | Hoàn tiền qua cổng thật (MoMo refund API) + trạng thái refund bất đồng bộ | cả 3 | P1 | Hiện chỉ mô phỏng |
| MR-02 | Đối soát thanh toán: job hỏi đơn CREATED, màn NOT_APPLIED, sổ giao dịch | cả 3 | P1 | F-010, F-011 |
| MR-03 | Huỷ suất chiếu kèm hoàn/bồi hoàn hàng loạt + thông báo | cả 3 | P1 | F-012, M35 |
| MR-04 (=F-022) | Khách tự hoàn vé | NEMA | P2 | LUMIO/LOTTE đã có |
| MR-05 | Nhân viên theo chi nhánh, vai trò quản lý rạp | cả 3 | P1 | F-014 |
| MR-06 | Quy tắc ghế đôi (đặt cả cặp) và chống ghế trống lẻ | cả 3 | P2 | F-018; cần chốt mô hình dữ liệu ghế đôi |
| MR-07 | Kiểm tra độ tuổi theo phân loại phim (ít nhất cảnh báo khi đặt + soát) | cả 3 | P2 | BR-26 |
| MR-08 | Email/SMS xác nhận vé và hoàn tiền | cả 3 | P2 | LUMIO chỉ có in-app |
| MR-09 | Quên mật khẩu, xác minh email | cả 3 | P2 | M01 |
| MR-10 | Bán vé tại quầy (POS) và ca thu ngân | cả 3 | P3 | M29, M30 |
| MR-11 | Yêu cầu hỗ trợ khách hàng | cả 3 | P3 | M31 |
| MR-12 | Reset chi tiêu năm / chu kỳ hạng thành viên | LUMIO | P2 | DB-10 |
| MR-13 | Dùng điểm | LOTTE | P3 | Hiện chỉ tích điểm |
| MR-14 | Nhận combo tại quầy (đánh dấu đã nhận) | cả 3 | P3 | M14 |
| MR-15 | Màn cấu hình chính sách (mốc hoàn, thời gian giữ ghế, thời gian dọn) | cả 3 | P3 | M37 |
| MR-16 | Rate limit cho giữ ghế và soát vé | cả 3 | P2 | S-15, F-013 |

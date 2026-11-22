# Hướng dẫn làm việc trong dự án MiMi

## Phạm vi và lựa chọn đã chốt

- Hiện tại làm frontend và UI/UX trước; backend giữ trống cho đến khi người dùng yêu cầu triển khai. Các luồng đăng nhập, voice, đơn và thanh toán hiện là demo; không trình bày như đã tích hợp thật.
- Người dùng yêu cầu tắt ponytail. Không tự áp dụng skill/workflow ponytail.
- Khi thiết kế, sửa hoặc đánh giá UI/UX, sử dụng `design-taste-frontend` nếu skill có sẵn. Áp dụng theo brief ứng dụng MiMi; các quy tắc dành cho landing page không được thay thế nhận diện và bố cục ứng dụng đã duyệt.

## Chuẩn UI/UX cần đọc

Trước khi đổi giao diện, đọc [chuẩn UI/UX MiMi](docs/design/ui-ux-standard.md) và [nhận diện thương hiệu](docs/design/brand-direction.md). Khi thêm hình, xem [danh mục asset](docs/design/assets.md). Tổ chức code theo [quy ước kiến trúc](docs/architecture.md).

- Giữ custom brand identity MiMi: artwork logo/mascot gốc, lavender–hồng–tím, 3D mềm, kính mờ và chi tiết quỹ đạo/sóng âm. Mức trang trí phục vụ tác vụ và khả năng đọc.
- Tổ chức từng màn theo việc người dùng cần làm. Không nhân một mẫu header/banner ra mọi màn; không mặc định dành cột quảng bá mascot cho bước chọn ghế hoặc thanh toán.
- Viewport-fit là lựa chọn theo tác vụ và không gian, không phải yêu cầu ép toàn bộ nội dung của mọi màn vừa một màn hình. Nội dung dài phải cuộn và truy cập được đầy đủ. Không thu nhỏ toàn giao diện để đạt mục tiêu vừa khung.
- Không đặt nút sticky đè lên biểu mẫu hay sơ đồ. Nút submit nằm sau thông tin cần kiểm tra. Nếu dùng thanh hành động cố định ở màn khác, phải dành chỗ và kiểm tra không che nội dung/focus.
- Màn chọn ghế đã được người dùng duyệt là ví dụ chuẩn về bố cục và độ rõ: xem ảnh tham chiếu trong chuẩn UI/UX. Không coi đó là template bắt buộc cho màn khác.

## Hoàn tất thay đổi giao diện

- Kiểm tra trạng thái có/không có dữ liệu và tương tác liên quan; xem render thực tế ở desktop và mobile. Với màn có biểu mẫu, kiểm tra nội dung phía dưới, lỗi, focus và CTA không bị che.
- Chạy `npm run check` và các bài kiểm thử phù hợp. Chỉ thêm test cho hành vi hoặc rủi ro có ý nghĩa; không viết test chỉ để chép lại markup.
- Xem ảnh sau khi asset/font tải xong; dùng reduced motion khi chụp để không đánh giá nhầm trạng thái giữa animation.
- Ghi lại thay đổi đáng kể và kết quả kiểm tra trong `docs/design/ui-review.md`. Báo đúng phạm vi kiểm tra; không tuyên bố toàn bộ taste gate đạt khi chưa chạy hoặc còn lỗi.
- Khi người dùng duyệt một hướng thiết kế mới, cập nhật tài liệu chuẩn nếu hướng đó thay đổi quy ước chung. Góp ý mới nhất của người dùng được ưu tiên.

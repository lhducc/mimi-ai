# Hướng dẫn làm việc trong dự án MiMi

## Phạm vi và lựa chọn đã chốt

- Backend nghiệp vụ local đã được người dùng yêu cầu triển khai: xem [backend nghiệp vụ](docs/backend-business.md). Tách Controller → Service → Repository, entity/DTO riêng; MiMi sở hữu tài khoản, địa chỉ, reminder, consent và phiên. Catalog thuộc service đối tác, chỉ đọc qua adapter sandbox; đơn chỉ tạo/xem/hủy theo điều kiện, không sửa/xóa tùy ý. FE hiện vẫn chạy demo local, voice/đối tác/thanh toán chưa tích hợp thật; không trình bày như đã hoàn tất kết nối.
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

- Được chụp và giữ screenshot trong lúc chỉnh giao diện để xem render, so sánh và tham chiếu. Bật `MIMI_CAPTURE_UI=1` khi cần chụp; test thông thường không cần lưu hàng loạt. Khi người dùng chốt final để deploy, dọn ảnh QA có thể tạo lại trong `artifacts/ui`, không phải xóa ngay sau mỗi lần xem. Giữ asset runtime, ảnh tham chiếu đã duyệt trong `docs/design/references` và file người dùng yêu cầu bàn giao; chỉ giữ thêm ảnh QA tiêu biểu nếu thực sự cần tham chiếu. Dùng `captureUi` trong test thay vì gọi `page.screenshot` trực tiếp.

- Phản hồi do ứng dụng kiểm soát phải dùng nhận diện MiMi. Dùng `Form` và `FieldError` từ `frontend/src/shared/ui/Form.tsx` cho mọi form; mỗi trường có `name`, nhãn truy cập rõ, lỗi inline và focus tới lỗi đầu tiên. Giữ validation nghiệp vụ; không chỉ tắt kiểm tra mặc định rồi bỏ kiểm tra dữ liệu.
- Không dùng `alert`/`confirm`/`prompt`, `reportValidity()` hoặc thuộc tính DOM `title` làm thông báo/hướng dẫn. Tái sử dụng toast và dialog MiMi hiện có; lỗi ngay tại ô, trạng thái tác vụ tại vùng liên quan. ESLint chặn các cách dùng mặc định này và `<form>` ngoài thành phần chung.
- Các hộp cấp quyền/cài đặt do trình duyệt hoặc hệ điều hành sở hữu (GPS, microphone, cài ứng dụng) không thể thay giao diện: chỉ gọi sau thao tác chủ động và dùng phản hồi MiMi cho trạng thái/kết quả. Không giả lập hộp cấp quyền hoặc tuyên bố đã cấp quyền khi chưa có.

- Kiểm tra trạng thái có/không có dữ liệu và tương tác liên quan; xem render thực tế ở desktop và mobile. Với màn có biểu mẫu, kiểm tra nội dung phía dưới, lỗi, focus và CTA không bị che.
- Chạy `npm run check` và các bài kiểm thử phù hợp. Chỉ thêm test cho hành vi hoặc rủi ro có ý nghĩa; không viết test chỉ để chép lại markup.
- Xem ảnh sau khi asset/font tải xong; dùng reduced motion khi chụp để không đánh giá nhầm trạng thái giữa animation.
- Ghi lại thay đổi đáng kể và kết quả kiểm tra trong `docs/design/ui-review.md`. Báo đúng phạm vi kiểm tra; không tuyên bố toàn bộ taste gate đạt khi chưa chạy hoặc còn lỗi.
- Khi người dùng duyệt một hướng thiết kế mới, cập nhật tài liệu chuẩn nếu hướng đó thay đổi quy ước chung. Góp ý mới nhất của người dùng được ưu tiên.

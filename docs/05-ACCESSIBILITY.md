# 05. Khả năng tiếp cận

## Vấn đề

Thêm nút micro chưa đủ phục vụ người khiếm thị. Người dùng cần biết bước hiện tại, lựa chọn và cách sửa/xác nhận khi voice không dùng được.

## Cách tiếp cận

Chế độ trợ năng tái dùng surface/dữ liệu chế độ thường. Micro, ngắt lời, kết thúc phiên có vai trò riêng; nhập chữ/thao tác tay là đường thay thế. Có nhãn truy cập, focus, live region và đọc lại từ bản nháp hiện tại.

Đọc lại không nên suy diễn từ lịch sử hội thoại. Ứng dụng lấy lựa chọn đang có; người dùng vẫn quyết định tiếp tục.

## Trạng thái

Có frontend và tests có phạm vi bằng DOM/layout/Chrome với fixture. Chưa đánh giá bằng người khiếm thị, VoiceOver/TalkBack hay chứng nhận WCAG. Đặt vé hoàn toàn không cần nhìn và thanh toán thật chưa được xác nhận end-to-end.

Không dùng ảnh UI/số lượng test để khẳng định khả năng tiếp cận trong thực tế.

## Nguồn

- [Thiết kế và giới hạn trợ năng](../mimi-ai/docs/accessibility-mode.md).
- [Source trang trợ năng](../mimi-ai/frontend/src/pages/accessibility).
- [Rà soát UI](../mimi-ai/docs/design/ui-review.md), [bảng trạng thái](IMPLEMENTATION_STATUS.md).

[Về mục lục](README.md)


# Phạm vi các module đối tác trong bản demo

Quyết định sản phẩm ngày 2026-11-23:

| Module | Trạng thái hiện tại | Phạm vi dự kiến |
| --- | --- | --- |
| Vé xem phim | UI và dữ liệu demo | Một trong hai phạm vi dự kiến xin API MoMo |
| Highlands | Menu đồ uống, giỏ và lưu đơn demo | Phạm vi thứ hai dự kiến xin API MoMo |
| Jollibee | Đang phát triển, chưa có menu/đặt món | Minh họa định hướng mở rộng sang module đối tác khác |

Đây là phạm vi do người dùng chốt, không phải xác nhận MoMo/Highlands/Jollibee đã cung cấp API hoặc hợp tác chính thức. Không gửi email trong tác vụ UI này.

Home có lối vào thương hiệu riêng; Jollibee đi tới #jollibee với trạng thái đang phát triển và lối thử Highlands/vé phim. Highlands đi tới #highlands; #food cũ vẫn mở đúng Highlands để không làm hỏng deep link. Companion, landing và lối vào từ thư viện đều dẫn Highlands. Catalog đang cho đặt demo chỉ chứa Highlands; id burger/combo cũ trong localStorage không được tính tiền hoặc lưu vào đơn mới. Lịch sử demo đã lưu trước đây không bị xóa. Yêu cầu Jollibee trong phiên Voice trả trạng thái đang phát triển thay vì gợi ý sai dịch vụ.

Cấu trúc module có route/page và artwork riêng; chưa có backend, adapter đối tác hoặc API thật. Jollibee thể hiện hướng mở rộng sản phẩm trong demo, không được trình bày là chức năng đặt món đã hoàn thành. Nội dung giải thích phạm vi xin API/thể lệ dự thi thuộc tài liệu sản phẩm, không đưa vào luồng người dùng.

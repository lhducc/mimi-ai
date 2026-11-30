# Kịch bản FE đa dịch vụ MiMi

Cập nhật29/11/2026: đã có [API nghiệp vụ local](backend-business.md) cho tạo/xem/hủy đơn sandbox và reminder; FE dưới đây vẫn dùng demo localStorage, chưa nối API. Catalog không có CRUD trong MiMi; chưa tích hợp đối tác/thanh toán thật.

Đây là demo bằng nhập/chạm. Backend, nhận giọng nói, đối tác và MoMo chưa kết nối. Các giá, chuyến, chỗ và tiến trình đều là dữ liệu mô phỏng.

## Vé xe

Từ Home chọn Vé xe khách, hoặc bật Gọi MiMi rồi nhập “Mình muốn đặt vé xe”. Chọn TP. Hồ Chí Minh → Đà Lạt/Vũng Tàu, ngày mai và số hành khách. Tìm chuyến, chọn chỗ trống đủ số người, kiểm tra liên hệ rồi lưu vé xe demo. Ví tiện ích giữ thông tin chuyến, thời gian, chỗ và tổng dự kiến.

Các tuyến còn lại minh họa chưa có chuyến; chuyến18:00 hết chỗ. Có nút thử lỗi tải và thử lại. Không chọn được chỗ đã có người, chuyến đã qua hoặc lưu khi chưa đủ chỗ. Đăng nhập giữa chừng giữ lựa chọn review.

## Highlands và Ví tiện ích

Chọn món, ghi chú, kiểm tra đơn. Thử nhận tại quầy hoặc giao đến địa chỉ; giao hàng có phí mẫu15.000đ. Kiểm tra thông tin nhận món, lưu đơn demo rồi mở chi tiết trong Ví tiện ích. Dùng nút Thử bước để lần lượt minh họa xác nhận, pha chế, sẵn sàng nhận/đang giao, đã nhận. Đây không phải tracking thời gian thực.

Ví có Tất cả, Vé phim, Vé xe, Đồ ăn & thức uống. Đơn/vé cũ vẫn đọc được. Có thể hủy lựa chọn demo trước bước cuối, không có giao dịch hoàn tiền.

## Trợ lý ở mọi màn

Mở mic trên topbar hoặc Hỏi MiMi ngay trong card tím. Chạm “Lịch trình sắp tới của tôi”, “Đơn Highlands của tôi”, “Thông tin cá nhân” hoặc “Danh sách công việc”; câu trả lời ở thanh phiên trong bố cục trang, giữ màn đang làm và vẫn thao tác được. Không mở popup. Gọi MiMi và thanh hỏi Home cũng bật phiên tại chỗ; nhập yêu cầu dịch vụ mới để chuyển Stinger sang Calling.

Thử nhập “Mình muốn đặt vé xe đi Vũng Tàu cho2 người ngày mai”: chuyển cảnh Stinger đưa vào Calling, điền điểm đến/số người/ngày để kiểm tra. Yêu cầu đặt phim hoặc Highlands cũng mở đúng dịch vụ; Jollibee trả lời sắp mở. Bộ phân loại có giới hạn, không phải AI hiểu ngôn ngữ tự do.

Mở Việc cần nhớ rồi chọn Thêm việc cần nhớ, chọn thời gian tương lai, lưu, đánh dấu hoàn thành hoặc xóa. Dữ liệu tách theo tài khoản trên trình duyệt. Chưa có nhắc việc nền hoặc push notification. Đăng xuất xóa phiên/draft; đăng nhập lại tài khoản sẽ lấy lại danh sách việc và đơn đã lưu.

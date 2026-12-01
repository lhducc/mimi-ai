
# Phạm vi các module đối tác trong bản demo

## Trạng thái FE mới nhất — 01/12/2026

Phim, FUTA và Highlands có luồng FE local preview. Highlands dùng v2 như mô tả trong [nghiên cứu order đồ uống](highlands-ordering-research.md), chưa nối API nghiệp vụ/đối tác/thanh toán. Jollibee vẫn chưa hỗ trợ đặt món. Các đoạn Plan 2 và quyết định cũ bên dưới là lịch sử, không phản ánh số luồng FE đã có hiện tại. Không suy ra trạng thái sandbox đối tác từ các fixture FE.

## Plan 2 — cập nhật 24/11/2026

Người dùng chốt thứ tự ưu tiên dựng sandbox: **vé xem phim → vé xe khách → Highlands Coffee → Jollibee**. BTC không cung cấp API/SDK/sandbox; đội tự chuẩn bị dữ liệu mô phỏng và khai báo nguồn, phạm vi, quyền sử dụng trong README. Đây là kế hoạch triển khai, chưa phải bốn sandbox đã hoạt động. Tác vụ hiện tại chỉ cập nhật FE; chưa xây backend hoặc thư viện Dynamic UI mới.

Home hiển thị 14 dịch vụ theo thứ tự ảnh người dùng: Du lịch - Đi lại, Vé máy bay, Vé tàu hỏa, Vé xe khách, Mua vé Metro, Đặt phòng khách sạn, Mua vé xem phim, Vietlott SMS, Mua hộ vé số, Mã thẻ Google Play, App Store Card, Jollibee Vietnam, Highlands Coffee, Starbucks. Thứ tự hiển thị độc lập với thứ tự ưu tiên sandbox.

Mười dịch vụ ngoài phạm vi bốn sandbox có artwork dịu màu và nhãn Đang phát triển, không có hành động đặt dịch vụ. Bốn dịch vụ ưu tiên giữ artwork đủ màu. Vé xe chưa có luồng FE: nhãn Sắp có, bấm hiển thị toast MiMi đúng trạng thái; Jollibee cũng Sắp có và giữ trang đang phát triển hiện tại. Vé phim và Highlands mở các luồng FE mô phỏng đã có. Không thêm chức năng đặt vé xe, menu Jollibee hay tích hợp đối tác thật.

Các quyết định dưới đây là lịch sử trước Plan 2; phạm vi mới ở trên được ưu tiên.

Quyết định sản phẩm ngày 2026-11-23:

| Module | Trạng thái hiện tại | Phạm vi dự kiến |
| --- | --- | --- |
| Vé xem phim | UI và dữ liệu demo | Một trong hai phạm vi dự kiến xin API MoMo |
| Highlands | Menu đồ uống, giỏ và lưu đơn demo | Phạm vi thứ hai dự kiến xin API MoMo |
| Jollibee | Đang phát triển, chưa có menu/đặt món | Minh họa định hướng mở rộng sang module đối tác khác |

Đây là phạm vi do người dùng chốt, không phải xác nhận MoMo/Highlands/Jollibee đã cung cấp API hoặc hợp tác chính thức. Không gửi email trong tác vụ UI này.

Home có lối vào thương hiệu riêng; Jollibee đi tới #jollibee với trạng thái đang phát triển và lối thử Highlands/vé phim. Highlands đi tới #highlands; #food cũ vẫn mở đúng Highlands để không làm hỏng deep link. Companion, landing và lối vào từ thư viện đều dẫn Highlands. Catalog đang cho đặt demo chỉ chứa Highlands; id burger/combo cũ trong localStorage không được tính tiền hoặc lưu vào đơn mới. Lịch sử demo đã lưu trước đây không bị xóa. Yêu cầu Jollibee trong phiên Voice trả trạng thái đang phát triển thay vì gợi ý sai dịch vụ.

Cấu trúc module có route/page và artwork riêng; chưa có backend, adapter đối tác hoặc API thật. Jollibee thể hiện hướng mở rộng sản phẩm trong demo, không được trình bày là chức năng đặt món đã hoàn thành. Nội dung giải thích phạm vi xin API/thể lệ dự thi thuộc tài liệu sản phẩm, không đưa vào luồng người dùng.

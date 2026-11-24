# Landing page MiMi — Product Showcase

Kind: software. MiMi là người bạn AI cho nhu cầu hằng ngày; luồng đặt vé là ví dụ cho năng lực sản phẩm.

Brief ngày 23/11/2026: giữ lavender–hồng–tím, Be Vietnam Pro, mascot gốc, kính mờ và quỹ đạo. Nội dung giới thiệu sản phẩm chính thức; bỏ nhãn demo/mô phỏng trên giao diện. Backend giữ nguyên. Tài khoản hiện lưu trên thiết bị; Voice và thanh toán đang phát triển; Jollibee chưa có menu/đặt món. Không tuyên bố các tích hợp chưa có đã hoạt động.

## Mạch nội dung

1. Hero: slogan đã duyệt, everyday AI companion, Web/PWA; giữ thẻ cài trong cột nội dung. Không mở đầu bằng yêu cầu tìm ghế.
2. Multi-platform: screenshot trang chủ desktop và điện thoại trong khung thiết bị. Web responsive/PWA; không tuyên bố native app hay đồng bộ giữa thiết bị.
3. MiMi AI: hội thoại tiếng Việt, ngữ cảnh trong hành trình, nhập/chạm và cá tính MiMi. Screenshot Calling thật; giọng nói ghi đang phát triển.
4. Dynamic UI: lựa chọn hiện theo từng bước; sơ đồ ghế tương tác là một ví dụ. Người dùng chỉnh và xác nhận.
5. Hệ dịch vụ: vé phim, Jollibee, Highlands; screenshot từng module, trạng thái Jollibee rõ. Mở rộng thêm dịch vụ trong tương lai, không bịa đối tác.
6. Quyền quyết định, FAQ và CTA Bắt đầu cùng MiMi.

## Hình sản phẩm và motion

Sáu ảnh WebP từ ứng dụng thật tại frontend/public/showcase/. Script frontend/scripts/capture-landing.mjs chụp Chrome với reduced motion, chờ font/ảnh; PNG nguồn tại artifacts/showcase/. MIMI_CAPTURE_URL trỏ Vite local. Cần Playwright Chrome và Python Pillow. Không dùng AI vẽ lại UI/chữ/mascot.

Hero entrance giữ nguyên. Section reveal qua IntersectionObserver, chỉ bật sau khi JS khởi tạo; không có observer vẫn hiện nội dung. Thiết bị nổi nhẹ, quỹ đạo thở, sao xoay chậm bằng keyframes; card hover/press. Reduced motion tắt reveal và vòng lặp; không scroll-jacking.

## Kiểm tra

Responsive 1440/1366/1024/768/390/320; ảnh sau font/asset tải với reduced motion. Kiểm tra riêng motion bình thường và thay đổi reduced motion, điều hướng/focus, FAQ, preview ghế, menu, install và các luồng có đổi nhãn. Kết quả ghi trong ui-review.md. Không coi build thành công là full taste gate hoặc đã có backend production.

## Cập nhật viewport và copy — 24/11/2026

Giữ nhận diện/hero đã duyệt; không đổi palette hoặc font theo bộ mẫu khác. Voice: gần gũi, có lời mời và chất MiMi; giải thích bằng điều người dùng làm được. Từ ngữ quen thuộc: trò chuyện, chạm chọn, đổi giờ, ghế cạnh nhau, thêm vào màn hình chính. Không dùng PWA, Voice First hay Dynamic UI làm lời giới thiệu cho người chưa biết IT. Không tuyên bố giọng nói hoặc giao dịch đã tích hợp.

Mỗi chương desktop chiếm phần màn hình dưới header: hero, thiết bị, trò chuyện, lựa chọn theo nhu cầu, dịch vụ, FAQ. Header sticky; điều hướng chỉ cuộn vùng landing đến đúng vị trí dưới header và chuyển focus. Không khóa cuộn theo từng nấc. Desktop kiểm tra 1920×1080, 1440×900, 1366×768, 1024×768. Mobile/tablet dọc ưu tiên đọc và thao tác, được dài hơn một màn; FAQ/thẻ cài mở rộng có thể tăng chiều cao.

Thiết bị dùng ảnh app mới sau khi khôi phục lời chào/companion/banner homepage. Chỉ xóa lời dẫn lặp ở màn tác vụ. Hero nói sản phẩm bằng ví dụ buổi xem phim và ly nước, giữ slogan đã duyệt và trạng thái giọng nói đang phát triển.

## Bổ sung trình diễn — 24/11/2026

Giữ bố cục viewport-fit, tăng lại tiêu đề hero và phần kết theo ảnh cũ. Khối thiết bị chiếm diện tích lớn hơn bằng cách chồng phone lên desktop và dùng bề rộng tính theo chiều cao chương. Không cân viewport bằng thu nhỏ toàn bộ.

Motion có mục đích: hero đưa mắt từ lời chào đến hành động, mascot/quỹ đạo gợi sự hiện diện MiMi, hai thiết bị xuất hiện lệch nhịp để làm rõ hai bố cục. Hiệu ứng dùng transform/opacity, không thay geometry/cuộn; reduced motion hiện nội dung tĩnh. Giữ menu/focus/FAQ và nội dung hiện tại.

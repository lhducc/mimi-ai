# MiMi Accessibility Mode

## Mục tiêu và phạm vi

Định hướng theo context người dùng cung cấp ngày 01/12/2026: cùng agent, dữ liệu và nghiệp vụ với Standard Mode; ưu tiên hội thoại nhưng giữ lối thao tác độc lập bằng bàn phím/trình đọc màn hình. Không coi hỗ trợ giọng nói hiện có là chứng nhận khả dụng cho người khiếm thị.

UI giữ nhận diện MiMi: logo/mascot gốc, lavender–hồng–tím, quỹ đạo và waveform. Sau review của người dùng, màn bắt đầu bỏ khối lời chào, eyebrow, câu hỏi và mô tả bản xem trước. Cụm điều khiển là nội dung chính; nhập chữ mở theo nhu cầu. Trạng thái và lỗi xuất hiện theo trạng thái thực tế, không dùng mô tả phát triển làm nội dung mặc định.

## Thiết kế và cách dùng

- Bật từ nút Chế độ trợ năng của giao diện thường, hoặc route `#accessibility`. Lựa chọn chế độ và nguồn đọc lưu trên thiết bị. Cài đặt luôn có đường chuyển về giao diện thường.
- Desktop chưa có tác vụ: card hội thoại ngang, mascot bên trái, điều khiển bên phải. Khi có tác vụ: nội dung nghiệp vụ bên trái, card tím bên phải. Mobile xếp một cột; vùng điều khiển đứng trước trong cả DOM và thị giác. 320×640 ưu tiên thấy đủ nút, giảm vùng artwork thay vì thu nhỏ chữ/nút.
- Nút Bắt đầu trò chuyện, Tắt micro, Ngắt lời và Kết thúc phiên có vai trò riêng. Tắt micro dừng thu/không nghe tiếp, không hủy phản hồi đang phát; Ngắt lời dừng phản hồi và mở lượt nghe nếu khả dụng; Kết thúc đóng phiên, không xóa lựa chọn nghiệp vụ chưa hoàn tất.
- Tự bắt đầu chỉ khi người dùng bật tùy chọn, kết nối STT/LLM sẵn sàng, trang đang hiển thị và Permissions API xác nhận micro đã được cấp. Không yêu cầu quyền tự động ở trạng thái prompt/denied. Nếu không tự mở được, dừng attempt và cung cấp nút bắt đầu chủ động; không thể vượt chính sách autoplay/getUserMedia của nền tảng.
- Không dùng màu/pose làm dấu hiệu duy nhất: có tên trạng thái bằng chữ, live region phù hợp và tên truy cập cho điều khiển. Hình trang trí không tham gia thứ tự đọc.
- Sau vào nội dung chính, Tab tới nút bắt đầu trước; nút bị vô hiệu không chen vào thứ tự Tab. Mở ô nhập thì focus tới ô, đóng cài đặt trả focus về nút mở. Dialog giữ Tab/Shift+Tab bên trong và đóng bằng Escape.
- Nhập yêu cầu và tự chọn là lối thay thế khi không dùng voice. Tái sử dụng CinemaBookingSurface, BusTaskSurface và HighlandsTaskSurface, không có backend hoặc bộ dữ liệu riêng. Review/thanh toán vẫn cần xác nhận chủ động.

## Phân phối giọng đọc

Cài đặt hiển thị một công tắc **Giọng trả lời của MiMi: Bật/Tắt**. Không trình bày VoiceOver/TalkBack như một nguồn phải chọn thay thế MiMi và không tự bật/phát hiện trình đọc của hệ điều hành. Nội bộ giữ `output=reader/mimi` để tương thích preference đã lưu; khi tắt, câu trả lời có văn bản và live region, khi bật không tự đọc trùng nội dung phản hồi qua live region. Semantics của nút/trường và khả năng điều hướng bằng trình đọc màn hình luôn được giữ.

Khi giọng MiMi tắt, chỉ công bố câu trả lời đã hoàn tất, không đọc từng token; dừng nghe tiếp sau khi chốt một lượt để không thu lại âm thanh của trình đọc màn hình. Không dự đoán thời gian trình đọc màn hình đọc xong. Khi bật, dùng pipeline TTS hiện có. Không tuyên bố kiểm soát được mọi âm thanh do hệ điều hành sở hữu.

Nút Đọc lại thông tin ở review của ba dịch vụ lấy nội dung trực tiếp từ draft hiện tại, bao gồm lựa chọn, giá, nơi nhận và thông tin đã điền. Đây là thao tác đọc, không tạo đơn hoặc xác nhận thanh toán. Vé & đơn đọc dữ liệu đã lưu không phụ thuộc LLM; nếu TTS MiMi sẵn sàng thì dùng TTS, nếu không có mạng/voice có thể dùng giọng vi của thiết bị theo thao tác chủ động và báo lỗi khi không có. Chưa kiểm chứng chất lượng giọng hệ thống trên thiết bị thật.

Vé & đơn có bộ lọc Tất cả/Vé phim/Vé xe/Đồ ăn & thức uống. Desktop dùng nút có trạng thái chọn và số lượng; mobile dùng select native vùng chạm lớn. Đổi lọc giữ focus, thu gọn chi tiết cũ, thông báo số kết quả. Lọc rỗng có Xem tất cả; không cần đi qua AI để tìm vé.

## Trạng thái triển khai

| Hạng mục | Trạng thái | Giới hạn |
| --- | --- | --- |
| Giao diện, chọn chế độ, nguồn đọc và tùy chọn tự bắt đầu | Đã triển khai FE | Lưu preference local, chưa đồng bộ backend tài khoản |
| Trạng thái hội thoại, micro, pause/interrupt/end và phục hồi kết nối | Đã triển khai FE trên pipeline hiện có | Test Chrome micro giả và WebSocket fixture, không phải hội thoại người thật |
| Quản lý vé truy cập trực tiếp, đọc/xem dữ liệu đã lưu | Đã triển khai FE | Dữ liệu demo local, không tạo vé/QR hợp lệ |
| Bàn phím, live region, focus, vùng chạm và responsive | Đã triển khai và kiểm thử có phạm vi | Chưa đánh giá bằng VoiceOver/TalkBack hoặc người khiếm thị |
| Hội thoại đặt vé/đơn không cần nhìn xuyên suốt | Một phần | Schema AI v1 chưa điều khiển đầy đủ lựa chọn v2; chưa có accessibility-aware agent prompt đầy đủ, chưa đọc/xác nhận toàn bộ nghiệp vụ tự động |
| Thanh toán, vé/QR đối tác thật | Chưa tích hợp | Không hỏi PIN/OTP; bước tích hợp sau qua hệ thống thanh toán chính thức |
| Chứng nhận WCAG, kiểm thử người dùng, thiết bị vật lý | Chưa đánh giá | Không suy ra đạt chuẩn từ test DOM/layout |

## Nguồn kỹ thuật

- [WAI: Dialog Modal Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): focus, Tab/Shift+Tab và Escape của modal.
- [WAI: Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html): thông báo thay đổi trạng thái mà không giành focus, tránh làm gián đoạn không cần thiết.
- [MDN: getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia): quyền truy cập micro và giới hạn nền tảng.

Xem thêm ui-review.md cho phạm vi kiểm tra và ảnh QA. Việc mô phỏng không nhìn màn hình chỉ giúp tìm lỗi ban đầu, không thay thế kiểm thử với người khiếm thị.


## Bố cục tác vụ hiện hành — 01/12/2026

Giữ thiết kế card tím MiMi người dùng đã duyệt. Desktop căn card cùng đỉnh và cho chiều cao thích ứng vùng tác vụ, giới hạn theo viewport để không kéo dài theo biểu mẫu/danh sách. Không thu nhỏ mascot/nút toàn cục để ép fit. Mobile giữ tỷ lệ artwork riêng và cuộn tự nhiên.

Tên dịch vụ vẫn là h1 cho semantics nhưng ẩn thị giác khi surface đang có tiêu đề bước h2. Đổi dịch vụ đi vào action slot của ServiceHeader ngay cùng hàng; mobile giữ button 44px có nhãn truy cập đầy đủ. Không còn một hàng tên dịch vụ lớn lặp phía trên. Nhập yêu cầu dùng một nút có icon chat/chevron và aria-expanded/controls cùng Form MiMi, áp dụng cả trước và trong tác vụ; không dùng disclosure mặc định. Khi mở focus vào textarea; gửi ở bên phải desktop.

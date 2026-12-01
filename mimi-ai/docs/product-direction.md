# Định hướng sản phẩm và thứ tự hoàn thiện — 01/12/2026

## Ưu tiên mới nhất — landing trước, video sau (01/12/2026)

Người dùng xác nhận đang gần hạn: chuyển sang hoàn thiện landing page, sau đó Product Launch Video + Product Demo. Personal Assistant hiểu lịch trình/sở thích/ngữ cảnh xuyên dịch vụ sẽ phát triển sau; không mở rộng tính năng này hoặc backend/agent chỉ vì tài liệu vừa được bổ sung. Không tự quay lại mở rộng UI nghiệp vụ nếu không có yêu cầu mới hoặc lỗi cản trở công việc hiện tại.

Bản context gốc đã được lưu tại [tầm nhìn Personal Assistant](personal-assistant-vision.md). Điểm cốt lõi: MiMi là Everyday AI Companion, kết nối nhu cầu với lịch trình, sở thích và dịch vụ được người dùng cho phép; chủ động phù hợp, người dùng giữ quyền quyết định. Dùng làm nền cho câu chuyện sản phẩm, không trình bày toàn bộ năng lực tương lai như đã sẵn sàng sử dụng.

### Brief landing đã trao đổi

- Giới thiệu MiMi ở cấp sản phẩm, không bó vào ba dịch vụ hoặc trạng thái catalog hiện tại. Chữ cô đọng nhưng đủ hiểu: mỗi phần một ý, tiêu đề khoảng 1–2 dòng, câu bổ sung chỉ khi cần; hình ảnh/tương tác truyền tải thông tin chính, không trang trí cho đầy.
- Giữ hero và nhận diện đã được duyệt. Người dùng yêu cầu bỏ Sắp có ở nhãn trò chuyện bằng giọng nói. Có ý tưởng nghe giọng MiMi qua mascot; cách bấm để nghe, hover chỉ phản ứng nhẹ là đề xuất của assistant, chưa phải chi tiết tương tác đã được người dùng chốt. Voice mẫu không được ngụ ý là hội thoại live.
- Phần đa thiết bị: người dùng muốn hai wallpaper mascot riêng cho màn desktop/mobile thay ảnh homepage có nhiều dịch vụ chưa phát triển; bố trí điện thoại không che chi tiết quan trọng của hình desktop.
- Làm lại phần giải thích hội thoại/Dynamic UI đang khó hiểu và dài chữ. Dùng cảnh nói → lựa chọn hiện ra → chạm chỉnh thay vì nhiều đoạn giải thích và screenshot toàn màn khó đọc.
- Bỏ ba card dịch vụ riêng; kể nhiều nhu cầu mỗi ngày qua hình ảnh tổng thể. Bổ sung góc nhìn hiểu người dùng/ngữ cảnh từ tài liệu mới, nhưng tính năng thật sẽ làm sau. Cảnh lịch hẹn và suất phim là ví dụ kể chuyện được đề xuất, chưa chốt storyboard hay xác nhận khả năng hiện tại.
- Phần cuối nền tím nhìn chung được duyệt, riêng cụm mascot nhỏ + lời nhắn dưới CTA bị nhận xét rời rạc. Cần cân lại bố cục; các câu headline mới/mạch section cụ thể assistant đưa ra vẫn là phương án bàn, chưa phải copy final.
- Sau lượt bàn và lưu context, người dùng đã yêu cầu triển khai landing. Tiếp tục hoàn thiện landing trước video. Feedback mới nhất: lời nghe thử random giữa “Xin chào! Hôm nay MiMi có thể giúp gì cho bạn?” và “Bạn cứ nói, MiMi lo!” (Xin chào đọc bình thường, không kéo dài); wallpaper không lặp dáng dang tay và không tự tạo body mới. Dùng artwork bán thân gốc (suy nghĩ/lắng nghe), chỉ dàn nền và quỹ đạo. Các bản sinh ảnh toàn thân đã bị loại, không dùng trong sản phẩm.

## Các quyết định nền và lịch sử ưu tiên

- Sandbox cho ba hệ thống rạp Cinestar/CGV/Lotte Cinema, vé xe Phương Trang FUTA và Highlands đã được đội chuẩn bị. Việc sẵn có sandbox không đồng nghĩa FE hiện đã nối API: kiểm tra code và ghi đúng trạng thái tích hợp.
- Thứ tự ban đầu (đã chuyển sang giai đoạn landing theo cập nhật phía trên): hoàn thiện UI/nghiệp vụ ba dịch vụ và hai chế độ trải nghiệm → chỉnh landing page → làm Product Launch Video và Product Demo bằng Remotion trên repo. Không tự chuyển trọng tâm sang chiến thuật thi/chung kết, nâng backend/agent hoặc làm video khi UI còn đang chốt.
- Product Launch giới thiệu MiMi ở cấp sản phẩm tổng thể: nhiều nhu cầu/dịch vụ hằng ngày, voice-first, Dynamic UI và trợ năng. Không đóng khung thông điệp chỉ có ba dịch vụ đã hoàn thiện.
- Danh mục sản phẩm vẫn hiển thị dịch vụ tương lai, có nhãn Đang phát triển/Sắp ra mắt rõ và không cho đặt như dịch vụ đã hỗ trợ. Hình quảng cáo thao tác thành công dùng khả năng đang hoạt động; không khiến người xem hiểu mọi dịch vụ đã đặt được.
- Product Demo chọn một luồng vé phim hoặc vé xe để chứng minh core feature. Người dùng đã có chiến thuật demo và sẽ trao đổi sau nếu vào chung kết; chưa chốt phim/xe hay kịch bản quay ở đây.
- Launch dự kiến 60–90 giây; launch + demo tổng phải ≤ 3 phút vì phần sau giới hạn không được xem. Phân bổ 75+90+10=175 giây chỉ là gợi ý, chưa phải timeline được duyệt.
- UI phải là giao diện sản phẩm dùng thật: brand details, nhận diện MiMi, căn chỉnh và thứ bậc rõ; không dựa vào copy phát triển/bản xem trước hoặc lời chào trang trí. Viewport-fit tại zoom100% theo tác vụ, không scale cả UI; ưu tiên mobile và người dùng Việt Nam.

## Hoàn thiện nghiệp vụ UI

Dùng chung dữ liệu và business flow giữa thủ công, Calling và Accessibility. Rà các đường chọn/sửa/xác nhận, dữ liệu phụ thuộc khi đổi lựa chọn, guest/login, lưu xong bắt đầu lượt mới và phục hồi lỗi. Phần chưa kết nối đối tác/thanh toán phải được phân biệt trong tài liệu và trạng thái giao dịch thực tế, không thêm disclaimer triển khai để lấp màn hình.

Accessibility bổ trợ VoiceOver/TalkBack có sẵn; không xây lại trình đọc màn hình. Đổi cài đặt nguồn đọc thành Giọng trả lời của MiMi bật/tắt, tránh ngụ ý chọn MiMi thì mất VoiceOver/TalkBack hoặc MiMi có thể bật trình đọc của hệ điều hành. Khi giọng MiMi tắt, câu trả lời vẫn có văn bản/semantics; khi bật không tự đọc trùng qua live region. Điều hướng và dữ liệu vé vẫn tiếp cận bằng screen reader theo cài đặt thiết bị.

Các việc UI cần chốt: bộ lọc và mục Vé & đơn bao quát Highlands; đọc lại lựa chọn của cả ba nghiệp vụ từ dữ liệu hiện tại, cho sửa và xác nhận chủ động; rà các trạng thái thiếu dữ liệu/không kết quả/lỗi; giữ đường truy cập khi AI không hoạt động. Hội thoại không cần nhìn hoàn toàn vẫn cần tích hợp schema agent/đối tác và kiểm thử thật, không coi UI xong là tính năng đó hoàn tất.


## Landing: bỏ nội dung gợi nhớ — quyết định mới nhất 01/12/2026

Theo yêu cầu người dùng, bỏ hẳn section gợi ý theo lịch/ngữ cảnh và FAQ “MiMi đã hiểu lịch trình của mình chưa?”. Landing dùng giọng giới thiệu sản phẩm hoàn chỉnh, không đưa nhãn demo/đang phát triển hay ghi chú tiến độ vào nội dung quảng bá. Không thay bằng khẳng định tính năng ghi nhớ đang hoạt động; phần này không còn nằm trong câu chuyện landing. Nghiệp vụ/tích hợp thực và định hướng Personal Assistant bên trong tài liệu kỹ thuật giữ phạm vi riêng.

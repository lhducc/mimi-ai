# MiMi — Custom brand identity

Định hướng do người dùng chốt: toàn bộ sản phẩm có nhận diện riêng của MiMi. Các ảnh mockup đã cung cấp và các màn được duyệt sau đó là chuẩn tham chiếu; bộ asset là chuẩn nhận diện. Bố cục được điều chỉnh theo tác vụ và kích thước màn hình, bám [chuẩn UI/UX đã chốt](ui-ux-standard.md). Không tự đổi hướng nghệ thuật khi triển khai.

## Những đặc điểm cần giữ

- Logo sử dụng artwork MiMi đã cung cấp. Không thay bằng chữ nghiêng từ font hệ thống kèm một ngôi sao rời.
- Mascot là nhân vật trung tâm của trải nghiệm voice: giữ thiết kế, tỷ lệ, chất liệu và biểu cảm thống nhất giữa các màn hình.
- Bố cục theo hướng mắt/cử chỉ của từng pose, không mặc định mascot luôn ở một phía. Pose nhìn sang phải đặt bên trái nội dung; pose nhìn sang trái đặt bên phải; pose chính diện có thể căn giữa hoặc chọn theo tác vụ. Chừa khoảng thở về phía nhân vật nhìn để dẫn mắt vào thông điệp. Không lật artwork/logo để chữa bố cục. Banner README ngày 02/12 dùng mascot trái, logo và chữ phải theo yêu cầu người dùng.
- Hệ màu lavender, tím và hồng; chất liệu 3D mềm, bề mặt bóng, lớp kính mờ và ánh sáng óng ánh theo ảnh mẫu.
- Dấu hiệu riêng gồm quỹ đạo quanh logo, sao bốn cánh, tai mèo phát sáng, huy hiệu M và ngôn ngữ sóng âm.
- Nút voice, thanh điều hướng, thẻ kết quả và các trạng thái tương tác phải được thiết kế cùng một hệ, bám các mockup đã duyệt.
- Tiếng Việt thân thiện, ngắn và cụ thể; giọng MiMi nhất quán trong lời chào, tiến trình, lỗi và xác nhận.
- Chuyển động gắn với trạng thái thực tế: đang nghe, đang xử lý, đang nói, hoàn tất. Tôn trọng tùy chọn giảm chuyển động của người dùng.

## Áp dụng khi dựng UI

- Xây component và design tokens từ mẫu MiMi. Nếu dùng thư viện cho hành vi hoặc accessibility, phần hiển thị vẫn theo thiết kế MiMi.
- Giữ chữ, giá, lựa chọn ghế và hành động chính dễ đọc; độ phát sáng và trang trí không được che thông tin hoặc trạng thái.
- Desktop giữ cùng nhận diện và logic tương tác, bố trí phù hợp không gian rộng.
- Asset còn thiếu được tạo bằng skill imagegen với ảnh tham chiếu hiện có; kiểm tra đồng bộ trước khi đưa vào UI.
- Không sao chép phong cách của ví dụ đối chiếu thành một hướng thiết kế mới. Ví dụ giúp làm rõ mức độ nhận diện riêng mà người dùng mong muốn.

## Kiểm tra thiết kế

1. Logo và mascot có dùng đúng artwork được cung cấp không?
2. Các nút, icon, hình khối, chất liệu và chuyển động có cùng ngôn ngữ MiMi không?
3. Màn hình có khớp bố cục và phong cách của ảnh mẫu liên quan không?
4. Có giữ được khả năng đọc, thao tác và hiểu trạng thái trên mobile lẫn desktop không?

Xem [danh mục asset](assets.md) và [quy ước frontend](../architecture.md).


## Mascot và lời chào landing — 01/12/2026

- Lời nghe thử hiện hành chọn ngẫu nhiên mỗi lần bấm giữa “Xin chào! Hôm nay MiMi có thể giúp gì cho bạn?” và “Bạn cứ nói, MiMi lo!”. Xin chào đọc bình thường, không kéo dài chàooo. Phần chữ và audio phải khớp nhau; bấm khi đang phát là dừng, không phát chồng.
- Wallpaper desktop/mobile tránh lặp mascot dang tay. Dùng nguyên artwork bán thân suy nghĩ/lắng nghe; không tự thêm chân, dáng ngồi hoặc body mới. Các ảnh toàn thân sinh thử đã bị người dùng loại và không được dùng làm reference cho những lần sau.
- Nền, quỹ đạo và chi tiết sao có thể dàn bằng CSS quanh artwork gốc; không bóp/lật hoặc biến đổi thiết kế nhân vật. Hero đã được duyệt giữ artwork hiện hành trừ khi có yêu cầu mới.

- Bố cục wallpaper hiện hành: cả desktop và mobile căn giữa theo trục dọc, mascot phía trên, logo phía dưới. Giữ khoảng thở quanh cả cụm; không dùng lại bố cục logo trái/mascot phải đang bị nhận xét lệch.

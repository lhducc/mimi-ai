# MiMi — Custom brand identity

Định hướng do người dùng chốt: toàn bộ sản phẩm có nhận diện riêng của MiMi. Các ảnh mockup đã cung cấp và các màn được duyệt sau đó là chuẩn tham chiếu; bộ asset là chuẩn nhận diện. Bố cục được điều chỉnh theo tác vụ và kích thước màn hình, bám [chuẩn UI/UX đã chốt](ui-ux-standard.md). Không tự đổi hướng nghệ thuật khi triển khai.

## Những đặc điểm cần giữ

- Logo sử dụng artwork MiMi đã cung cấp. Không thay bằng chữ nghiêng từ font hệ thống kèm một ngôi sao rời.
- Mascot là nhân vật trung tâm của trải nghiệm voice: giữ thiết kế, tỷ lệ, chất liệu và biểu cảm thống nhất giữa các màn hình.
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

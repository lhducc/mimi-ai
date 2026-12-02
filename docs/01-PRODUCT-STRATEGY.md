# 01. Sản phẩm và hướng phát triển

## Vấn đề

Đặt vé thường cần tự tìm chức năng, đọc danh sách, so sánh rồi nhập lại thông tin. Hội thoại chỉ có ích nếu nối được với thông tin và lựa chọn đang hiển thị.

## Cách tiếp cận

MiMi ghép hội thoại tiếng Việt với màn tác vụ: nói điều kiện, xem phương án và chạm sửa lựa chọn. Model không tự tạo giá/tồn ghế; dữ liệu và quy tắc nằm ở nghiệp vụ/UI. Gợi ý vẫn chờ người dùng quyết định.

Cinema là luồng ưu tiên để hoàn thiện tích hợp và kiểm chứng. Vé xe, đồ uống, trợ năng có [trạng thái riêng](IMPLEMENTATION_STATUS.md).

## Giá trị cần đánh giá

Giảm chuyển qua lại giữa lời nói và thao tác, giúp so sánh và giữ quyền quyết định. Chưa có nghiên cứu người dùng để khẳng định tiết kiệm bao nhiêu thao tác/thời gian.

Khả năng thay model là hướng nghiên cứu. Personal Assistant hiểu lịch trình/sở thích xuyên dịch vụ và tích hợp AI MoMo là định hướng, chưa phải tính năng đã xác nhận.

## Đọc sâu hơn

- [Định hướng sản phẩm](../mimi-ai/docs/product-direction.md).
- [Tầm nhìn Personal Assistant](../mimi-ai/docs/personal-assistant-vision.md): đầu vào sản phẩm, không phải bằng chứng hoàn tất.
- [Phạm vi dịch vụ](../mimi-ai/docs/partner-modules.md).
- [Nghiên cứu](07-RESEARCH-BENCHMARK.md).

[Về mục lục](README.md)

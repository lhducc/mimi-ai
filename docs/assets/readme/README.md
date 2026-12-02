# Nhận diện README

Banner dùng logo/mascot gốc đã được duyệt, nền lavender và quỹ đạo tím hồng. SVG tự chứa ảnh nguồn để mở trên GitHub hoặc sau giải nén; không tải asset từ dịch vụ banner bên ngoài.

Mascot đặt bên trái, logo và nội dung bên phải theo hướng nhìn của pose đang dùng. Giữ nguyên chiều artwork; chuyển vị trí cả cụm quỹ đạo cùng nhân vật thay vì lật ảnh.

Chuyển động chỉ là chi tiết trang trí bằng SVG, không dùng JavaScript; nội dung vẫn hiển thị khi không chạy animation. `prefers-reduced-motion` ẩn chi tiết chuyển động. Nội dung trạng thái và kết quả benchmark nằm trong Markdown, không được biến thành huy hiệu “đã đạt” khi chưa kiểm chứng.

Tái tạo từ gốc repo: `node docs/tools/build_readme_assets.mjs`. Script nhúng nguyên byte artwork PNG, bố cục/cắt khung nhìn bằng SVG, không sửa hoặc sinh lại ảnh gốc. [sources.json](sources.json) lưu đường dẫn và SHA-256 ảnh đã dùng; quyền nguồn theo [khai báo tài sản](../../../THIRD_PARTY_NOTICES.md).

[Về README sản phẩm](../../../README.md)

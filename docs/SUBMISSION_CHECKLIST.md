# Chuẩn bị bài nộp

Yêu cầu dưới đây dựa trên ảnh thể lệ nhóm cung cấp. Tài liệu nghiên cứu trong source ZIP là cách tổ chức của nhóm, không thay thế thành phần bắt buộc. Bước này dựng cấu trúc và liên kết, chưa chốt nội dung/đóng gói toàn bài.

| Thành phần | Yêu cầu | Việc còn cần chốt |
| --- | --- | --- |
| Hướng dẫn sản phẩm | PDF tối đa một trang A4; link dùng trực tuyến, tài khoản thử nếu cần | URL/khả năng truy cập, tài khoản và kịch bản ngắn theo bản deploy cuối |
| Mã nguồn | ZIP toàn bộ mã nguồn; README có cách chạy, công nghệ, tài sản có sẵn, thư viện mở, AI đã dùng | Rà notices, đầy đủ source/manifests và thử giải nén/chạy |
| Mô tả | PDF tối đa mười slide; vấn đề và giải pháp; không sửa sau nộp | Cùng nhóm duyệt nội dung, số liệu và bản final |
| Video | MP4 tối đa ba phút; quay sản phẩm chạy thật | [Nguồn video đã chốt](../mimi-ai/video/README.md); xác nhận file nộp cuối |

## Những việc phụ làm trước

- [x] Giữ service/code/tài liệu gốc đúng vị trí.
- [x] Bổ sung README, mục lục, Engineering Highlights và tám chuyên đề ngắn.
- [x] Có bảng trạng thái triển khai, tách local/sandbox/production.
- [x] Tách hai lượt sơ bộ, dẫn báo cáo và bằng chứng có thể đọc sau giải nén.
- [ ] Nhóm rà câu chuyện sản phẩm và phần đóng góp thành viên.
- [ ] Xác nhận quyền artwork, giọng tham chiếu, model, nhãn hiệu và các nguồn dữ liệu.
- [ ] Hoàn tất kiểm kê dependency/license bắc cầu, media/âm nhạc và mọi AI hỗ trợ nhóm thực sự đã dùng.
- [ ] Rà tài liệu gốc còn hướng dẫn đường dẫn máy cũ/cổng trùng trước khi giao bộ source chạy lại.

## Task chính làm sau

Thiết kế nghiên cứu có đối chứng và ngân sách dự phòng trước khi gọi thêm API. Nội dung tám chuyên đề/slide/hướng dẫn một trang thảo luận với nhóm; không thêm báo cáo nghiên cứu chưa chạy. Khi chốt, kiểm sự nhất quán giữa tài liệu, video, UI và code.

## Khi đóng băng bài nộp

Ghi phiên bản commit và danh sách file bàn giao. Kiểm mọi link tương đối, ảnh/PDF/evidence sau giải nén; giữ manifests/lockfiles/migrations/scripts cần thiết. Loại secrets, database người dùng, cache và dependency đã cài; model/media cần quyền truy cập riêng phải có chỉ dẫn tái tạo rõ. Không suy ra ZIP benchmark là toàn bộ source sản phẩm.

Chỉ đánh dấu mục đã kiểm tra thực tế, không đánh dấu hoàn thành từ một tài liệu kế hoạch hoặc một file cấu hình deploy.

[Về mục lục](README.md)

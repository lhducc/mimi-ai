# Làm việc trong repository chung

- Mỗi service sở hữu code, dependencies, lockfile, cấu hình và tài liệu trong thư mục riêng. Không tạo repo Git lồng nhau.
- MiMi hiện nằm trong `mimi-ai/`. Trước khi sửa MiMi, đọc [hướng dẫn MiMi](mimi-ai/AGENTS.md) và [kiến trúc](mimi-ai/docs/architecture.md). Đường dẫn trong hướng dẫn MiMi tính từ `mimi-ai/`.
- Người dùng yêu cầu tắt ponytail; không tự áp dụng skill/workflow ponytail.
- Backend nghiệp vụ theo [backend nghiệp vụ](mimi-ai/docs/backend-business.md). Cập nhật 03/12: FE tài khoản/hồ sơ/địa chỉ/lịch đã nối API, dịch vụ yêu cầu đăng nhập; xem [lịch cá nhân](mimi-ai/docs/personal-calendar.md). Không suy ra toàn bộ ví/đơn đã đồng bộ theo tài khoản, voice mic người thật hoặc thanh toán production đã hoàn tất. Phân biệt khả năng đã kiểm thử với định hướng trong [voice architecture](mimi-ai/docs/voice-architecture.md).
- Chạy lệnh MiMi từ `mimi-ai/`: `npm run check` và các test phù hợp. Giữ nguyên thay đổi đang có của người dùng.
- Cập nhật 02/12/2026: Highlands/FUTA đã tích hợp sandbox và UI theo ngữ cảnh, có kiểm thử DeepSeek/voice tổng hợp. Xem `mimi-ai/docs/highlands-futa-integration.md` để biết phạm vi thực tế; không suy thành auth đối tác, mic người thật hoặc thanh toán production đã hoàn tất.

## Bố cục cinema — 02/12/2026

- Sandbox CGV/CINESTAR/LOTTE và các tài liệu/seed/QA liên quan nằm trong `cinema/`. Xem `cinema/README.md`; đường dẫn trong tài liệu cinema cũ tính từ thư mục này. MiMi vẫn nằm riêng tại `mimi-ai/`.
- MiMi đọc API cinema sandbox; giữ ghế Cinestar có opt-in local, CGV/LOTTE chưa nối giữ/đặt/thanh toán qua MiMi. Không suy ra vé hoặc thanh toán production.

## Tài liệu chính thức

- Giữ cấu trúc tám trụ cột ở `docs/` gốc theo nhánh `docs/revamp`; tài liệu triển khai/API/QA chi tiết vẫn thuộc service. Cập nhật trạng thái mới tại đúng trụ cột và giữ nguyên nguồn/commit của benchmark lịch sử.

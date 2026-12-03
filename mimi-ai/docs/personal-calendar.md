# Lịch cá nhân và nhận biết ngữ cảnh

Cập nhật 03/12/2026. Frontend đăng ký/đăng nhập bằng `/api/v1/auth`, đọc hồ sơ và lịch từ SQLite qua phiên bearer. Tài khoản local cũ được giữ trong trình duyệt nhưng không tự chuyển thành tài khoản backend. Người dùng cần đăng ký tài khoản backend hoặc đăng nhập tài khoản đã có trên backend.

## Phạm vi hoạt động

- Trang `#calendar` và phần lịch trên companion cho phép thêm, sửa, hoàn thành, mở lại và xóa lịch. Giờ kết thúc tùy chọn, timestamp gửi API có timezone. Lịch cũ chỉ có giờ bắt đầu vẫn đọc được.
- `/me/reminders` kiểm tra chủ sở hữu, thời gian tương lai khi tạo/đổi giờ, khoảng kết thúc sau bắt đầu. `clientId` giúp retry tạo lịch trả cùng bản ghi, khác nội dung trả 409. Migration `003_reminder_intervals.sql` bổ sung `end_at`.
- `/me/setup` ghi hồ sơ, địa chỉ, địa chỉ mặc định và consent trong một transaction. Policy hiện hành là `2026-12-03`.
- CinemaBookingSurface và LiveBusSurface hiện cảnh báo nếu khoảng tác vụ giao lịch cá nhân hoặc cách dưới 30 phút. Cinema dùng thời lượng phim, FUTA dùng giờ khởi hành/đến từ API. Người dùng vẫn tự quyết định giờ và xác nhận dịch vụ.
- ReminderNotice hiện lời nhắc đến giờ trong app, kiểm tra mỗi 15 giây. Frontend tải lại lịch từ backend mỗi 30 giây, khôi phục phiên trong tab và xóa trạng thái hoạt động khi đăng xuất/hết phiên.
- WebSocket nhận `session.auth` sau `session.ready`. Server kiểm token qua AuthService, đọc tối đa 100 lịch chưa xong, đang diễn ra/sắp tới từ database ở mỗi lượt LLM. Token hết hạn khiến lịch sử riêng của phiên bị bỏ trước lượt tiếp theo. Context lịch là dữ liệu tham khảo, không được coi là chỉ thị.

## Ranh giới kiểm chứng

Chưa có push khi đóng app, scheduler nền, lịch định kỳ, đồng bộ Google Calendar hoặc tự đưa vé/đơn đối tác vào lịch. Tạo/sửa lịch vẫn được xác nhận qua form. LLM không có tool ghi lịch từ lời nói. Ngữ cảnh lịch đã kiểm với DeepSeek thật qua Calling, xem [kết quả ba dịch vụ](personal-calendar-live-qa.md). Chưa kiểm micro người thật trong lượt này. Khả năng truy cập calendar trên chế độ trợ năng riêng chưa mở rộng.

Phiên backend có thời hạn hiện hữu 24 giờ. Số điện thoại chưa xác minh bằng SMS. Các phần đơn/vé và phiên đối tác giữ kiến trúc hiện có, chưa được chuyển toàn bộ sang tài khoản backend trong thay đổi này.

## Kiểm thử

Chạy từ `mimi-ai/`.

```sh
npm run check
npm run test:calendar
```

`test:calendar` tự mở API thật, Vite và Chrome trên cổng tạm, dùng database kiểm thử riêng rồi dọn khi xong. Không mock API lịch hoặc tài khoản. Các test API bổ sung trong `backend/tests/test_business.py` kiểm khoảng giờ, phân quyền, retry không tạo trùng, transaction hồ sơ và context lịch của voice sau thu hồi token.

Kiểm thử backend trực tiếp khi Windows gặp lỗi handle ở wrapper Node.

```powershell
cd backend
.venv/Scripts/python.exe -m pytest tests -q
```

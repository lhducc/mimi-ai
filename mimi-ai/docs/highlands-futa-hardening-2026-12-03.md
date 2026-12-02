# Rà độ bền Highlands/FUTA — 03/12/2026

Tiếp tục theo yêu cầu chạy công việc dài sau lượt tích hợp đầu tiên. Giữ nguyên thay đổi cinema/benchmark của người dùng, không merge/commit hoặc reset dữ liệu. Các ca HTTP live dùng hai sandbox H2 QA và SQLite riêng ở `tmp/partner-night.sqlite3`.

## Lỗi đã tái hiện và sửa

1. **Giỏ Highlands bị mất:** sau 404, endpoint đọc giỏ gọi `.get` trên `None` và trả 500. Nay trả giỏ rỗng với revision mới; có thể dựng lại và không thể gửi đơn từ giỏ đã mất.
2. **Phiên hết hạn:** promise cache giữ scope cũ nên mở lại vẫn lỗi. Nay bỏ cache khi nhận `PARTNER_SESSION_EXPIRED`, mở lại tạo phiên mới; không tự phát lại mutation thất bại.
3. **Đăng xuất và khởi tạo phiên:** init xếp hàng có thể chạy sau logout và tạo phiên ngoài ý muốn. Nay kiểm generation trước init và không để lỗi từ generation cũ xóa cache mới.
4. **Hủy AI khi server vừa đổi giỏ:** UI bỏ response nhưng giỏ server vẫn đổi. Nay khôi phục snapshot trước bằng endpoint có revision; không ghi đè thay đổi mới của tab khác hoặc sửa đơn đã gửi. Nếu rollback không thể xác minh, xác nhận đơn vẫn kiểm ID giỏ để chặn gửi nhầm cấu hình cùng giá.
5. **Review Highlands bị từ chối:** một lần đồng bộ giỏ rỗng vẫn tăng revision trong server nhưng UI giữ revision cũ. Nay rollback trước khi trả lỗi; thao tác tiếp theo không mắc `STALE_REVISION`.
6. **Hold FUTA ẩn:** review thiếu điểm đón/trả vẫn tạo hold rồi báo lỗi. Nay kiểm điểm trước; hold từ lượt hủy/báo giá lỗi được nhả theo revision của chính hold. Revision báo giá tách khỏi revision hold để báo giá hoàn tất muộn không cản việc nhả; tab chọn hold mới vẫn được bảo vệ.
7. **Gợi ý ghế:** thuật toán loại nhóm dựa cả trên nhóm đã bị loại, có thể bỏ sót phương án không trùng. Nay chỉ so với nhóm đã chọn, vẫn tối đa ba phương án và không đi qua tầng/lối trống/ghế đã bán. Ca hàng sáu vị trí là test biên, không khẳng định seed hiện tại có loại xe này.
8. **Số lượng Highlands:** editor và schema live nhận tối đa 20 phần/cấu hình theo sandbox; tránh không sửa được dòng đã được server gộp lên 20. Tham chiếu ly hỗ trợ tối đa 400 cho giới hạn MiMi 20 dòng; fixture cũ vẫn có validator riêng. Không mở rộng MiMi lên toàn bộ 30 dòng sandbox hỗ trợ.
9. **Test Java sau rebrand:** kỳ vọng tên món trong ca đặt lại vẫn dùng tên cũ. Cập nhật đúng Trà Ô Long Hạt Sen; toàn bộ 52 test Java Highlands đạt.
10. **ACK số khách ở fixture:** fixture v2 suy số khách từ ghế, không có ô count. Nay công bố `passengerCountMode=seats` và từ chối action count thay vì ACK thành công mà không làm gì; guard khớp số ghế/count chỉ áp dụng form live.
11. **Đọc đơn trợ năng trả chậm:** phản hồi đơn A có thể ghi đè đơn B vừa được yêu cầu. Hủy request trước và kiểm signal trước khi đọc/báo lỗi; abort cả khi đổi bộ lọc hoặc unmount. Ca tái hiện thất bại trước sửa và đạt sau sửa.
12. **JSON đối tác sai cấu trúc:** cities chứa null/thiếu tên/rỗng hoặc outbound khác object có thể gây500. Adapter trả `INVALID_PARTNER_RESPONSE` có kiểm soát; không đưa dữ liệu rỗng giả lên UI.

## Rà thêm luồng hiện có

- Cập nhật 8 ca `multi-service.spec.ts` từ selector/flowv1 sang v2, vẫn kiểm Ví, lịch trình inline, chuyển dịch vụ và đăng nhập giữa Calling; cả8 đạt. Không đổi UI để làm sống lại nút demo cũ.
- Nhóm `ai-ui-actions,ai-session`:26 đạt/6 live opt-in skip. Action count fixture có kiểm ACK lỗi rõ ràng; các ca cinema và reconnect vẫn đạt.
- Nhóm account/accessibility/global-assistant-input:32 đạt trước sửa readout. Sau sửa,20 ca accessibility cùng1 ca race mới đạt. Chưa công bố full suite frontend.
- DeepSeek thật mở từ Home, hỏi quán trước, thêm2 ly đúng quán rồi tìm FUTA3 khách, giữ nguyên giỏ:1 hội thoại3 lượt đạt. Các ca voice tổng hợp đã đạt ở lượt tích hợp trước; không coi test WebSocket kịch bản là voice thật.
- Tách output trace của cấu hình fixture và partner để chạy không xóa artifact lẫn nhau. Lượt đầu chạy song song từng gặp `ENOENT` artifact; đã sửa cấu hình và chạy lại46 ca hồi quy đạt.
- Test live thu hồi đúng phiên cookie của chính browser test ở afterEach để không chiếm pool128 phiên/để lại hold sau nhiều vòng QA; không reset dữ liệu sandbox chung.

## Bằng chứng hành vi

Các lỗi 1, 2, 3, 6, 7 đều được chạy test thất bại trước bản sửa rồi đạt sau sửa. Lỗi 4/5 có test trình duyệt dùng WebSocket có kịch bản và HTTP sandbox thật: giữ response sau PUT/hold, bấm Dừng phản hồi, thả response và kiểm trạng thái server; Highlands kiểm lại cả sau reload. Không coi các ca này là kiểm nhận dạng tiếng nói.

Đã chạy build cả frontend Highlands và FUTA, đều đạt. Các bundle bản đồ vẫn có cảnh báo kích thước từ Vite; không đổi thư viện bản đồ trong đợt này.

Hợp đồng xác nhận Highlands bổ sung `cartId` của giỏ đang hiển thị. Frontend và backend cần cập nhật cùng phiên bản. Không tự retry tạo đơn, không tự thanh toán hoặc gọi admin/simulate qua MiMi.

Giới hạn khôi phục: nếu mạng bị cắt trước khi nhận được response, MiMi không thể biết ngay remote đã xử lý hay chưa. Revision/ID giỏ chặn xác nhận nhầm; hold vẫn có TTL. Cần mở lại dịch vụ để đọc trạng thái mới khi nhận lỗi khôi phục; không cam kết giao dịch phân tán nguyên tử.

Lượt rà tiếp theo: kiểm tra toàn bộ bộ test MiMi và luồng live sau các sửa mới, sau đó rà tiếp các đường lỗi có bằng chứng. Kết quả tổng hợp nằm trong [tài liệu tích hợp](highlands-futa-integration.md).

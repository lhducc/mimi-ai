# Sản phẩm chạy được — nhưng đã chứng minh giá trị cho người dùng chưa?

**MiMi · Product Validation**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

> **Cập nhật kiểm chứng 03/12/2026:** bản tích hợp mới có 306 backend test đạt (1 live opt-in skip), build/typecheck/lint đạt và các nhóm browser/API có phạm vi cụ thể. Đây vẫn là verification, không phải số người dùng, tỷ lệ thành công hội thoại tự nhiên hay validation sản phẩm.

Các ca hồi quy mới gồm giữ phim/ngày khi tìm rạp khác, đối chiếu mã ghế theo tầng xe, một ô ghế đôi tính đủ hai người, VIP phía phải, yêu cầu chọn H2 không hỏi lại số người và UI chuyển bước thật sau chốt rạp/phim. [Build status](../../mimi-ai/docs/ai-build-status.md) phân biệt ca dùng DeepSeek thật với provider giả; [QA lịch cá nhân](../../mimi-ai/docs/personal-calendar-live-qa.md) ghi phạm vi ba dịch vụ. Chưa xác nhận mọi tổ hợp lời nói hoặc micro người thật cho các bản sửa mới.

## 1. Hai câu hỏi không nên đánh đồng

Một ca kiểm thử xác nhận người dùng có thể hỏi giá ngày khác mà không mất suất đang chọn. Điều đó chứng minh một hành vi phần mềm trong điều kiện kiểm thử. Nhưng nó chưa cho biết người dùng thực tế có thấy việc so sánh dễ hơn, hiểu rõ mình đang chọn gì hoặc muốn sử dụng MiMi thường xuyên hơn hay không.

Nhóm phân biệt hai lớp kiểm chứng:

- **Verification:** hệ thống có làm đúng điều được thiết kế và kiểm tra không?
- **Validation:** giải pháp có thực sự đáp ứng nhu cầu của người sử dụng không?

MiMi hiện có evidence kỹ thuật, demo và QA theo phạm vi cụ thể. Việc đánh giá tác động với người dùng mục tiêu còn là hướng cần thực hiện.

![Từ hành vi đúng đến giá trị thực tế](assets/evidence-ladder.svg)

*Hình 1. Các lớp evidence hiện có và lớp đánh giá người dùng chưa hoàn thành; không phải thang điểm chất lượng.*

## 2. Kiểm chứng những giả thuyết nào?

| Giả thuyết sản phẩm | Evidence hiện có | Chưa thể kết luận |
| --- | --- | --- |
| Người dùng có thể tham khảo mà không mất lựa chọn | Test cinema giữ suất khi xem giá ngày khác, sau đó chạm chọn suất mới | Giảm bao nhiêu thao tác hoặc thời gian so với giao diện thường |
| Nói và chạm có thể bổ trợ trong cùng tác vụ | Test phương án ghế, cập nhật context, loại lựa chọn cũ | Người dùng tự nhiên chuyển phương thức thuận tiện đến mức nào |
| Trợ lý có thể phục vụ nhiều miền dịch vụ | QA Cinema, Highlands, FUTA trong sandbox | Tỷ lệ hoàn thành ở nhiều dịch vụ production |
| Người dùng giữ được quyền kiểm tra và sửa | Test review, xác nhận, cancellation và readout | Mức độ tin tưởng hoặc hiểu thông tin trên thực tế |
| Voice và trợ năng có thể giảm rào cản | UI, keyboard/focus, fallback, readout | Hiệu quả với người khiếm thị và screen reader thực tế |

Các giả thuyết trên là cách tổ chức biên tập từ tầm nhìn sản phẩm và evidence. Không phải giả thuyết đã được đăng ký trước trong một nghiên cứu người dùng.

## 3. Một ca chứng minh được gì?

### Ca A — Tham khảo giá nhưng giữ quyết định

Trong browser test cinema, hệ thống chọn suất 20 giờ ngày mai, nhận action xem giá ngày kia, hiển thị suất có giá 60.000đ từ fixture và giữ sessionId ban đầu. Sau khi chạm suất mới, ngày và sessionId mới được cập nhật.

Điều được xác nhận: giao diện tham khảo và lựa chọn có thể được tách trong ca này. Test dùng action theo kịch bản, không phải phép đo khả năng hiểu giọng nói hoặc suy luận của model.

[Ca kiểm thử](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/ai-ui-actions.spec.ts#L224-L234) · [Giải thích Dynamic UI](../02-product-innovation/dynamic-ui/README.md).

### Ca B — Phục hồi khi không dùng được voice

Test kiểm tra micro bị từ chối hoặc mất kết nối, và khả năng truy cập dữ liệu vé local đã lưu khi không có AI hoặc mạng. Điều này phù hợp với mục tiêu không buộc người dùng phụ thuộc duy nhất vào hội thoại.

Điều chưa được xác nhận: một người khiếm thị có thể hoàn tất toàn bộ quy trình đặt dịch vụ, hiểu các thông báo và thanh toán bằng công nghệ hỗ trợ thực tế.

[Micro/reconnect test](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/accessibility-mode.spec.ts#L184) · [Quản lý vé local](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/accessibility-mode.spec.ts#L122) · [Accessibility](../02-product-innovation/accessibility/README.md).

### Ca C — Nghiệp vụ nhiều dịch vụ

Tài liệu tích hợp ghi nhận các lượt DeepSeek thật và QA âm thanh tổng hợp ở Highlands/FUTA; cùng surface manual, Calling và Accessibility. Hardening còn ghi một hội thoại ba lượt mở từ Home, hỏi quán, thêm hai ly đúng quán rồi tìm FUTA ba khách, giữ nguyên giỏ.

Đây là bằng chứng tích hợp trong điều kiện xác định. Không coi ba lượt hội thoại là ba người dùng, không dùng số ca đạt để tính retention hay tỷ lệ hài lòng.

[Highlands/FUTA integration](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-integration.md) · [Hardening](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-hardening-2026-12-03.md).

## 4. Đề xuất cách đánh giá giá trị sản phẩm

Để kiểm tra lợi ích thực tế, một nghiên cứu tiếp theo có thể so sánh hai phương thức trên cùng dữ liệu và nhiệm vụ: thao tác thông thường và MiMi. Giữ độ khó, thiết bị, dữ liệu và tiêu chí tương đương; hoán đổi thứ tự trải nghiệm để hạn chế hiệu ứng học trước.

| Nhiệm vụ đề xuất | Quan sát cần thu thập | Tiêu chí |
| --- | --- | --- |
| Tìm suất phù hợp với giờ và ngân sách | Thời gian, bước điều hướng, lỗi, yêu cầu làm rõ | Chọn đúng theo điều kiện và hiểu giá |
| So sánh ngày khác, giữ suất cũ | Lựa chọn bị đổi ngoài ý muốn, khả năng tự kiểm tra | Giữ đúng lựa chọn đến khi người dùng quyết định |
| Sửa món/ghế sau hội thoại | Số lần sửa, context cũ, khả năng tiếp tục | Trạng thái cuối phản ánh ý định đã xác nhận |
| Dùng chế độ trợ năng | Mức độc lập, hiểu thông báo, đường phục hồi | Người tham gia kiểm tra và sửa được lựa chọn |
| Micro hoặc kết nối lỗi | Bỏ cuộc, thời gian phục hồi, sự rõ ràng | Có thể tiếp tục bằng phương thức khác |

Không đặt mục tiêu giảm thao tác bằng mọi giá: thao tác xác nhận có thể là cần thiết để giữ quyền kiểm soát. Thời gian nhanh hơn cũng không phải cải thiện nếu người dùng nhận thông tin sai hoặc vô tình thay lựa chọn.

Chỉ tiến hành nghiên cứu với người tham gia đồng ý, kịch bản không thu tiền thật, thu thập dữ liệu tối thiểu và lưu bằng chứng theo phạm vi được phép. Cần xác định trước tiêu chí hoàn thành, cách xử lý ca bỏ cuộc và mẫu số.

Đây là kế hoạch đề xuất, **chưa thực hiện**. Không công bố điểm khảo sát, số người tham gia, phần trăm hài lòng hay kết quả so sánh khi chưa có dữ liệu được xác nhận.

## 5. Từ kết quả kiểm chứng đến quyết định phát triển

- Nếu tác vụ thất bại vì context cũ: ưu tiên kiểm tra đồng bộ và revision.
- Nếu người dùng không hiểu thông tin đang tham khảo: cải thiện presentation và cách đọc.
- Nếu nhận dạng tên riêng gây lỗi: nghiên cứu STT và cơ chế xác nhận tên.
- Nếu voice gây cản trở hơn thao tác trực tiếp: giữ lựa chọn phương thức, không bắt buộc hội thoại.

Các quyết định này là hướng phản ứng đề xuất theo loại phát hiện; không phải kết quả của một user study đã chạy.

---

**Giá trị sản phẩm cần được kiểm chứng bằng khả năng người dùng hiểu, lựa chọn và hoàn thành điều họ thực sự muốn làm.**

[Research & Benchmark](../04-research-benchmark/README.md) · [Product Strategy](../01-product-strategy/README.md) · [Product Presentation](../08-product-presentation/README.md)

*Đối chiếu nền 4302399. Chưa có dữ liệu khảo sát hoặc nghiên cứu người dùng đại diện được xác nhận trong handover; không thực hiện nghiên cứu mới khi biên soạn.*

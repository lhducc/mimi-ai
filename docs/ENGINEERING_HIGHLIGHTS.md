# Những bài toán kỹ thuật của MiMi

“Quan sát được” chỉ nói về bằng chứng hiện có, không phải cam kết chất lượng cho mọi môi trường.

## 1. Thay model thì trải nghiệm có giữ được không?

**Bài toán:** không muốn độ chính xác chỉ phụ thuộc một LLM. **Cách tiếp cận:** model hiểu yêu cầu; nghiệp vụ/UI tính thông tin, kiểm lệnh và trả trạng thái thực.

**Quan sát:** lượt sơ bộ thứ hai, Flash/Pro cùng đạt kết quả cuối 8/8 lượt nhập chữ; có lệnh thiếu thông tin được chặn rồi hỏi lại. Pro thất bại ở một lượt chọn ghế qua thoại. Chưa tách được đóng góp riêng của kiến trúc.

[Kết quả và giới hạn](research/01-llm-interchangeability/README.md).

## 2. Vì sao hỏi giá tuần từng làm nổi bật sai suất?

**Bài toán:** lời đáp có thể đúng giá nhưng UI chỉ so sánh một ngày. **Cách tiếp cận:** phạm vi ngày/tuần rõ ràng; UI tính mọi suất đồng giá từ cùng dữ liệu, tách thông tin tham khảo khỏi suất đã chọn.

**Quan sát:** ca giá tuần lượt sơ bộ mới kiểm lời đáp, suất và highlight DOM; cả hai model đạt hai lần lặp. Chưa đo mọi phim/rạp hoặc dữ liệu thay đổi trong production.

[Dynamic UI](04-DYNAMIC-UI.md) · [Hàm tính thông tin](../mimi-ai/frontend/src/features/cinema/cinemaContext.ts).

## 3. Người dùng vừa chạm đổi ghế, AI có đọc lựa chọn cũ không?

**Bài toán:** lịch sử hội thoại dễ chậm hơn thao tác mới. **Cách tiếp cận:** công bố revision/trạng thái mới, kiểm lượt trước khi commit, chờ xác nhận UI.

**Quan sát:** bỏ một ghế bằng click thật rồi hỏi lại đạt hai lần cho mỗi model. Ca này bắt đầu từ lựa chọn dựng sẵn; chưa thay cho hội thoại dài/thao tác đồng thời nhiều kiểu.

[Kiến trúc](02-SYSTEM-ARCHITECTURE.md) · [Controller frontend](../mimi-ai/frontend/src/features/assistant/useAiAssistant.ts).

## 4. Điều gì ngăn AI hành động khi thiếu thông tin?

**Bài toán:** chưa biết số người nhưng model yêu cầu gợi ý ghế. **Cách tiếp cận:** UI từ chối, trả kết quả để model hỏi lại.

**Quan sát:** Flash có hai lượt, Pro một lượt như vậy trong phần chữ mới. Ngược lại, Pro kết hợp số phương án với danh sách ghế bị từ chối ba lần rồi dừng: bảo vệ trạng thái có hoạt động nhưng phục hồi lỗi chưa đủ tốt.

[Độ tin cậy](08-QUALITY-SECURITY.md) · [Bộ kiểm lệnh](../mimi-ai/backend/mimi/ui_actions.py).

## 5. Chọn ghế có nghĩa ghế đã được giữ chưa?

**Bài toán:** một lựa chọn trên UI chưa ngăn người khác giữ ghế. **Cách tiếp cận:** giữ ghế Cinestar local qua API riêng sau xác nhận chủ động, tách bản nháp khỏi trạng thái sandbox.

**Quan sát:** kiểm riêng thấy giữ ghế, từ chối browser thứ hai, hủy và hết hạn sau năm phút đúng trạng thái. Không phải thử tải, thanh toán/vé rạp thật.

[Bằng chứng local](research/04-ai-reliability/evidence/cinestar-holds.json) · [Gateway](../mimi-ai/backend/mimi/cinema_holds.py).

## 6. Cần đo những mốc nào trong một cuộc hội thoại?

**Bài toán:** LLM nhanh chưa chắc người dùng nghe được nhanh. **Cách tiếp cận:** tách nhận giọng, điều phối, UI, sinh/phát audio; tái dùng worker và chia câu cho TTS.

**Hiện có:** pipeline local, QA và số đo có phạm vi; STT còn sai tên riêng. Chưa có nghiên cứu đối chứng mới hoặc đánh giá rộng bằng mic người thật.

[Voice](03-AI-VOICE-PIPELINE.md) · [Phạm vi nghiên cứu](research/02-voice-pipeline/README.md).

## 7. Khi không dùng được voice thì sao?

**Bài toán:** kết nối, micro hoặc STT có thể không khả dụng. **Cách tiếp cận:** giữ nhập chữ/thao tác tay, trạng thái rõ ràng và chế độ trợ năng trên cùng surface.

**Hiện có:** UI/tests có phạm vi; chưa kiểm người khiếm thị, VoiceOver/TalkBack hoặc chứng nhận WCAG.

[Accessibility](05-ACCESSIBILITY.md) · [Trạng thái](IMPLEMENTATION_STATUS.md).

[Về mục lục](README.md)

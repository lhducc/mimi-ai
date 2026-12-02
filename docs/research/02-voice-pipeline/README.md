# Pipeline voice: nguồn hiện có và phạm vi tiếp theo

**Trạng thái:** có triển khai, QA và số đo lịch sử; chưa chạy nghiên cứu mới trong bước tổ chức tài liệu.

## Câu hỏi

Thời gian chờ nằm ở endpoint/STT, LLM, UI hay TTS? Thay một cơ chế có làm người dùng nghe phản hồi sớm hơn mà không giảm độ chính xác không?

## Nguồn đã có

- [Tiến độ AI và số đo cũ](../../../mimi-ai/docs/ai-build-status.md): cần đọc đúng phương pháp/môi trường/cỡ mẫu.
- [Voice architecture](../../../mimi-ai/docs/voice-architecture.md), [QA cinema](../../../mimi-ai/docs/voice-cinema-qa-2026-12-02.md).
- [Thu/đánh giá STT](../../../mimi-ai/backend/training/README.md), [model manifest](../../../mimi-ai/backend/model-manifest.json).
- [Hai lượt sơ bộ](../01-llm-interchangeability/README.md): thoại tổng hợp, không thay cho đánh giá mic người thật.

## Việc làm sau

Chọn một câu hỏi hẹp, kiểm phương pháp replay local và tách mốc thời gian. Chỉ dùng API khi câu hỏi cần LLM thật. Cần định nghĩa mẫu âm thanh, transcript chuẩn, cold/warm, phần cứng và cách đo trước khi so sánh; chưa có `report.pdf` mới.

[Về nghiên cứu](../README.md)

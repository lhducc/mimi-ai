# Context-aware UI: nguồn hiện có và phạm vi tiếp theo

**Trạng thái:** có code, QA và ca trong benchmark sơ bộ; chưa có nghiên cứu tách đóng góp từng cơ chế.

## Câu hỏi

Khi người dùng đổi ý hoặc chạm thay lựa chọn trong lúc hội thoại, cơ chế công bố context/revision có giúp lời đáp và UI cùng dùng trạng thái mới không?

## Nguồn đã có

- [Thiết kế cinema](../../../mimi-ai/docs/cinema-context-aware.md).
- [Controller AI](../../../mimi-ai/frontend/src/features/assistant/useAiAssistant.ts), [tính thông tin UI](../../../mimi-ai/frontend/src/features/cinema/cinemaContext.ts).
- [Kết quả giá tuần và bỏ ghế bằng tay](../01-llm-interchangeability/README.md).

## Việc làm sau

Đối chứng một cơ chế, giữ dữ liệu/công cụ và các bảo vệ bắt buộc tương đương; kiểm rõ lịch sử trước/sau và điều kiện stale context. Phần state/revision có thể kiểm deterministic không phí API. Kế hoạch/model budget cần nhóm rà trước; chưa có báo cáo thực nghiệm mới.

[Về nghiên cứu](../README.md)

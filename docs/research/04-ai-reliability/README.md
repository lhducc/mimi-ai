# Độ tin cậy: kiểm tra thành phần và lỗi tự nhiên

**Trạng thái:** có tests, lỗi tự nhiên trong hội thoại và hai bằng chứng local chọn để đọc lại; chưa có nghiên cứu tổng hợp mới.

## Câu hỏi

Hệ thống có ngăn lệnh sai thay đổi trạng thái và có giúp hoàn thành yêu cầu sau lỗi không? Tỷ lệ chặn và tỷ lệ phục hồi cần mẫu số riêng.

## Bằng chứng hiện có

| Kiểm tra | Quan sát | Giới hạn |
| --- | --- | --- |
| [Giữ ghế Cinestar](evidence/cinestar-holds.json) | API observer thấy giữ; browser hai bị từ chối; hủy/hết hạn năm phút giải phóng | Một kiểm tra local, không phải thử tải hoặc đối tác thật |
| [Idle WebSocket 65 giây](evidence/idle-65s.json) | Cùng phiên; phản hồi giao thức sau idle; không gọi LLM | Chưa đo độ bền dài hạn/mất mạng nhiều kiểu |
| [Benchmark sơ bộ mới](../01-llm-interchangeability/README.md) | Có lệnh thiếu thông tin được chặn rồi hỏi lại; có lỗi không phục hồi | Lỗi tự phát sinh từ model, mẫu nhỏ |

## Nguồn và bước sau

[Bộ kiểm lệnh](../../../mimi-ai/backend/mimi/ui_actions.py), [tests backend](../../../mimi-ai/backend/tests), [tests frontend](../../../mimi-ai/frontend/tests) là điểm bắt đầu. Nếu đưa lệnh sai có chủ đích để kiểm validator/revision, ghi rõ là fault injection, không cộng vào lỗi model tự nhiên.

Chưa thêm báo cáo nghiên cứu mới; giữ các kiểm tra này riêng với điểm Flash/Pro và bằng chứng service trong cinema.

[Về nghiên cứu](../README.md)

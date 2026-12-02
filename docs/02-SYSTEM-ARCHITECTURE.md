# 02. Kiến trúc hệ thống

## Vấn đề

Model có thể trả lời đúng nhưng màn hình không đổi, hoặc UI đã đổi mà model vẫn dựa vào lịch sử cũ. Cần trao đổi trạng thái thực thay vì chỉ nối ô chat với LLM.

## Chia trách nhiệm

```text
Người dùng: nói / nhập chữ / chạm
    ↕
Frontend MiMi: surface nghiệp vụ + bản nháp + revision
    ↕ WebSocket: context → lệnh → xác nhận → trạng thái mới
Backend MiMi: điều phối phiên + kiểm lệnh + adapter LLM
    ├─ DeepSeek: ý định, lệnh có cấu trúc, lời đáp
    ├─ Worker local: VAD / STT / TTS
    └─ Adapter HTTP → sandbox dịch vụ
```

Frontend dùng chung surface cinema cho thủ công và Calling. Backend kiểm schema/dữ liệu trước khi gửi lệnh; frontend kiểm lại phạm vi/revision trước commit. Kết quả áp dụng hoặc từ chối quay lại phiên AI.

Giữ ghế Cinestar sandbox qua gateway riêng sau thao tác chủ động. API tài khoản/đơn local tồn tại riêng; FE chưa tự động nối các API đó.

## Quan sát và giới hạn

Hai lượt sơ bộ kiểm hành vi trên cấu hình cụ thể. Chưa có đối chứng bỏ từng cơ chế để định lượng đóng góp. Không suy ra API đối tác thật, worker công khai hoặc thanh toán đã được triển khai từ sơ đồ này.

## Nguồn

- [Kiến trúc gốc](../mimi-ai/docs/architecture.md).
- [Điều phối](../mimi-ai/backend/mimi/session.py), [kiểm lệnh](../mimi-ai/backend/mimi/ui_actions.py).
- [Controller](../mimi-ai/frontend/src/features/assistant/useAiAssistant.ts), [surface registration](../mimi-ai/frontend/src/shared/hooks/useAiSurface.ts), [WebSocket client](../mimi-ai/frontend/src/shared/lib/aiSession.ts).
- [Backend nghiệp vụ](../mimi-ai/docs/backend-business.md), [deployment](../mimi-ai/docs/deployment.md).

[Về mục lục](README.md)

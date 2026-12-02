# 03. AI và pipeline giọng nói

## Vấn đề

Hội thoại có nhiều thời gian chờ: phát hiện hết câu, nhận giọng, gọi model, áp dụng UI, sinh/phát giọng. Tốc độ LLM chưa mô tả đủ trải nghiệm.

## Luồng hiện có

Micro → PCM → Silero VAD → STT → điều phối/DeepSeek → lệnh/UI xác nhận → lời đáp → d3 TTS → audio trình duyệt.

PhoWhisper được chọn bởi `backend:voice`; VietASR vẫn là mặc định cấu hình code để có đường lựa chọn khác. Worker/model chạy local; Flash cho phiên chính, Pro cho so sánh. DeepSeek cần key, quota, opt-in trả phí.

PhoWhisper chép câu sau endpoint, không có native streaming partial. Audio có chunk không đồng nghĩa hội thoại full-duplex; tự ngắt lời theo tiếng người dùng khi MiMi đang nói chưa hoàn chỉnh.

## Quan sát và giới hạn

Có QA WAV tổng hợp → micro ảo → STT/LLM/UI/TTS; người dùng đã thử mic thật ở một số tình huống. Transcript còn sai tên riêng; hỗ trợ model bằng alias/context không phải cải thiện WER của STT.

Benchmark mới chỉ có hai lượt thoại tổng hợp/model. Số đo STT/TTS cũ có phạm vi riêng, không gộp thành nghiên cứu mới/production. Chưa đánh giá rộng giọng vùng miền, tiếng ồn hoặc độ trễ người dùng cảm nhận.

## Nguồn

- [Voice architecture](../mimi-ai/docs/voice-architecture.md), [số đo lịch sử](../mimi-ai/docs/ai-build-status.md).
- [QA cinema](../mimi-ai/docs/voice-cinema-qa-2026-12-02.md).
- [Hướng dẫn backend](../mimi-ai/backend/README.md), [model manifest](../mimi-ai/backend/model-manifest.json).
- [Đánh giá STT](../mimi-ai/backend/training/README.md).
- [Nghiên cứu tiếp theo](research/02-voice-pipeline/README.md).

[Về mục lục](README.md)

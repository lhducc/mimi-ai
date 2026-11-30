# Định hướng voice MiMi

Ghi nhận ngày 25/11/2026 từ brief người dùng và phần benchmark đọc được bằng computer use trong [trao đổi Thiết kế pipeline AI](https://chatgpt.com/g/g-p-6b028468f7208191b4562cc8abc1eeb3-momo-techcontest/c/6b069e35-69d8-83ec-aa5c-520662aa824d). Đã bổ sung nguồn STT từ chat “Kiến trúc Voice AI” qua công cụ lịch sử ngày 29/11/2026; tài liệu không coi là bản tổng hợp toàn bộ chat.

## Trạng thái và luồng dự kiến

Cập nhật 29/11 sau tối ưu: STT/TTS preload và tái sử dụng worker, LLM → TTS chia lời đáp theo câu để chạy đồng thời, không đổi model. Có số đo offline và một lượt greeting tổng hợp gửi theo thời gian thực qua server thật; chưa benchmark micro người thật. Chi tiết số đo, test và giới hạn tại [tiến độ AI](ai-build-status.md). Luồng vẫn half-duplex; tối ưu này không thêm tự ngắt lời khi MiMi đang phát tiếng.

Đã có backend local, adapter DeepSeek Flash/Pro và kết nối frontend text bật riêng từ 29/11/2026. OpenAI bị loại khỏi luồng gọi theo yêu cầu người dùng. Silero ONNX và d3 ONNX fp32 đã chạy smoke test độc lập; d3 sinh được bốn file audio streaming offline, người dùng đã duyệt mẫu đầu tiên và chốt giữ d3. Đã nối VietASR vào phiên local, thêm micro bật riêng và thử chuỗi WAV tổng hợp → STT → DeepSeek → d3. Chưa có benchmark hội thoại micro người thật; Calling vẫn dùng controller demo. Xem [báo cáo triển khai](ai-build-status.md).

```text
User microphone
  → VAD Silero
  → VietASR (Silero phân đoạn, partial/final; giải mã theo câu)
  → Điều phối MiMi + DeepSeek Flash / DeepSeek V4 Pro
      ├── tool calling → các sandbox service độc lập
      ├── sự kiện có cấu trúc → Dynamic UI
      └── nội dung lời nói → TTS Blaze d3 (fine-tune VieNeu v3 Turbo) → audio cho người dùng
```

Ưu tiên streaming ở các lớp để giảm thời gian chờ khi giao tiếp. Cần kiểm chứng streaming thực tế của từng model trước khi chốt tích hợp; không đồng nhất stream token của LLM với khả năng stream tool arguments hoặc audio.

## Lựa chọn TTS đã chốt — 25/11/2026

- Ưu tiên duy nhất trong lượt thử đầu: `blaze-voice-ai/vienue-v3-turbo-enhanced`, bản d3. Nguồn: [model card](https://huggingface.co/blaze-voice-ai/vienue-v3-turbo-enhanced).
- Dùng file gốc người dùng cung cấp `E:/Donwload/MiMi_Voice.wav` làm nguồn chọn đoạn tham chiếu; không sửa hoặc ghi đè file gốc.
- Không tải và thử A/B bản VieNeu gốc ngay từ đầu. Nếu người dùng nghe hài lòng và kiểm tra kỹ thuật đạt thì giữ d3. Chỉ thử `pnnbao-ump/VieNeu-TTS-v3-Turbo` khi chất lượng hoặc khả năng chạy d3 chưa đạt; báo rõ khi cần đổi, không fallback âm thầm.
- Đánh giá trên giọng MiMi: độ giống và ngữ điệu do người dùng nghe/chốt; kiểm tra phát âm, nhiễu, audio streaming, thời gian ra audio đầu tiên, RTF và RAM/VRAM trên máy thực tế. Kết quả tác giả công bố không thay thế kết quả kiểm thử của MiMi.
- Theo model card: CPU dùng `onnx_update/` fp32 và phải chỉ định `onnx_dir` để không tải nhầm ONNX bản gốc; GPU dùng fp32. Kiểm tra revision và checksum trước khi ghi nhận kết quả. Không giả định streaming đã hoạt động chỉ từ khả năng của model gốc.
- Model gated: quyền đọc riêng repo bằng token local đã hoạt động; model tải xong và checksum khớp ngày 29/11/2026. Không đưa token vào chat, code, log hoặc Git. TTS chạy offline; mẫu đầu tiên đã được người dùng nghe duyệt, chưa đánh giá toàn bộ hội thoại thực tế.

## Ranh giới kiến trúc dự kiến

- MiMi sở hữu điều phối phiên, ngữ cảnh, trạng thái tác vụ, catalog Dynamic UI và quy tắc nghiệp vụ. LLM đề xuất tool/UI và lời trả lời thông qua giao diện chung; đổi provider không yêu cầu viết lại UI hay nghiệp vụ.
- Ranh giới adapter cho phép mở rộng sau này; runtime hiện chỉ nhận `deepseek-flash` và `deepseek-v4-pro`, dùng chung key và quota. Cả hai đã chạy thử một tác vụ catalog có tool; report ghi model thực tế từ response. OpenAI bị chặn trước HTTP.
- Sandbox service sở hữu dữ liệu/nghiệp vụ của mình và trả kết quả qua hợp đồng API/tool. Không để frontend xác nhận giao dịch chỉ từ văn bản LLM.
- Payload tool và Dynamic UI phải được kiểm tra runtime trước khi áp dụng. Nội dung nói gửi TTS cần tách khỏi JSON/tool arguments, ghép theo đoạn phù hợp để phát liên tục.
- Khi triển khai cần xử lý partial/final transcript, kết thúc lượt nói, ngắt lời (barge-in), hủy lượt cũ và audio đang phát, timeout, mất kết nối và thứ tự sự kiện để UI không nhận phản hồi từ lượt đã hủy.

Các mục này là kiến trúc đích. Backend local hiện thực một phần giao thức phiên/tool; khả năng thực sự đã kiểm tra được ghi riêng trong báo cáo triển khai, không suy ra từ sơ đồ.

## Mục tiêu benchmark

Giả thuyết: cùng kiến trúc điều phối MiMi, các LLM khác nhau vẫn có thể đạt chất lượng trải nghiệm đủ cao và gần nhau, với chi phí khác nhau. Giá trị cần kiểm chứng nằm ở kiến trúc trải nghiệm, điều phối, ngữ cảnh và Dynamic UI, đồng thời cho phép tận dụng model/hạ tầng sẵn có của doanh nghiệp.

Khi chạy benchmark, giữ cùng tập tác vụ, dữ liệu sandbox, hợp đồng tool/UI, STT/TTS và điều kiện đo; ghi rõ model/version, cấu hình, số lần chạy và lỗi. So sánh tỷ lệ hoàn tất tác vụ, tính đúng nghiệp vụ/tool/UI, số lần sửa, độ trễ đầu ra và end-to-end (p50/p95), thời gian đến audio đầu tiên và chi phí trên tác vụ hoàn tất. Tách chi phí LLM khỏi tổng chi phí pipeline. Có thể thêm đối chứng điều phối đơn giản để đánh giá đóng góp của kiến trúc MiMi.

Chênh lệch nhỏ chỉ hỗ trợ giả thuyết khi các model đều đạt chất lượng đủ cao. Nếu chênh lệch lớn, báo đúng kết quả và chọn model theo tác vụ. Các con số minh họa trong chat không phải kết quả đo; so sánh Flash/Pro trong cùng DeepSeek không chứng minh một provider hoặc model chưa được thử (bao gồm model nội bộ của doanh nghiệp) chắc chắn đạt cùng chất lượng.

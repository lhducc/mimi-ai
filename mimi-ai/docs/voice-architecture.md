# Định hướng voice MiMi

Ghi nhận ngày 25/11/2026 từ brief người dùng và phần benchmark đọc được bằng computer use trong [trao đổi Thiết kế pipeline AI](https://chatgpt.com/g/g-p-6b028468f7208191b4562cc8abc1eeb3-momo-techcontest/c/6b069e35-69d8-83ec-aa5c-520662aa824d). Lịch sử cũ hơn đang báo tải khi đọc; tài liệu không coi là bản tổng hợp toàn bộ chat.

## Trạng thái và luồng dự kiến

Hiện chỉ có frontend/demo, backend vẫn trống. Chưa tích hợp microphone, VAD, STT, LLM hoặc TTS thật; chưa có benchmark thực nghiệm. Tên model dưới đây là lựa chọn dự kiến theo brief, chưa xác minh phiên bản/API hay đặc tính streaming.

```text
User microphone
  → VAD Silero
  → STT VietASR Streaming
  → Điều phối MiMi + LLM có thể thay thế (GPT / DeepSeek / provider khác)
      ├── tool calling → các sandbox service độc lập
      ├── sự kiện có cấu trúc → Dynamic UI
      └── nội dung lời nói → TTS Vietneu turbo v3 streaming → audio cho người dùng
```

Ưu tiên streaming ở các lớp để giảm thời gian chờ khi giao tiếp. Cần kiểm chứng streaming thực tế của từng model trước khi chốt tích hợp; không đồng nhất stream token của LLM với khả năng stream tool arguments hoặc audio.

## Ranh giới kiến trúc dự kiến

- MiMi sở hữu điều phối phiên, ngữ cảnh, trạng thái tác vụ, catalog Dynamic UI và quy tắc nghiệp vụ. LLM đề xuất tool/UI và lời trả lời thông qua giao diện chung; đổi provider không yêu cầu viết lại UI hay nghiệp vụ.
- Các provider LLM được thay bằng cấu hình/adapter. Tên model và phiên bản cụ thể sẽ chốt khi triển khai, không giả định nhãn “Flash” là một model/API đã được xác nhận.
- Sandbox service sở hữu dữ liệu/nghiệp vụ của mình và trả kết quả qua hợp đồng API/tool. Không để frontend xác nhận giao dịch chỉ từ văn bản LLM.
- Payload tool và Dynamic UI phải được kiểm tra runtime trước khi áp dụng. Nội dung nói gửi TTS cần tách khỏi JSON/tool arguments, ghép theo đoạn phù hợp để phát liên tục.
- Khi triển khai cần xử lý partial/final transcript, kết thúc lượt nói, ngắt lời (barge-in), hủy lượt cũ và audio đang phát, timeout, mất kết nối và thứ tự sự kiện để UI không nhận phản hồi từ lượt đã hủy.

Các mục này là định hướng thiết kế, chưa tạo bộ khung backend hay thư mục service giả.

## Mục tiêu benchmark

Giả thuyết: cùng kiến trúc điều phối MiMi, các LLM khác nhau vẫn có thể đạt chất lượng trải nghiệm đủ cao và gần nhau, với chi phí khác nhau. Giá trị cần kiểm chứng nằm ở kiến trúc trải nghiệm, điều phối, ngữ cảnh và Dynamic UI, đồng thời cho phép tận dụng model/hạ tầng sẵn có của doanh nghiệp.

Khi chạy benchmark, giữ cùng tập tác vụ, dữ liệu sandbox, hợp đồng tool/UI, STT/TTS và điều kiện đo; ghi rõ model/version, cấu hình, số lần chạy và lỗi. So sánh tỷ lệ hoàn tất tác vụ, tính đúng nghiệp vụ/tool/UI, số lần sửa, độ trễ đầu ra và end-to-end (p50/p95), thời gian đến audio đầu tiên và chi phí trên tác vụ hoàn tất. Tách chi phí LLM khỏi tổng chi phí pipeline. Có thể thêm đối chứng điều phối đơn giản để đánh giá đóng góp của kiến trúc MiMi.

Chênh lệch nhỏ chỉ hỗ trợ giả thuyết khi các model đều đạt chất lượng đủ cao. Nếu chênh lệch lớn, báo đúng kết quả và chọn model theo tác vụ. Các con số minh họa trong chat không phải kết quả đo; benchmark GPT/DeepSeek không chứng minh một model chưa được thử (bao gồm model nội bộ của doanh nghiệp) chắc chắn đạt cùng chất lượng.

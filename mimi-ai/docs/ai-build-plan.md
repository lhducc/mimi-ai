# Kế hoạch triển khai AI MiMi

Ngày lập: 29/11/2026. Đây là kế hoạch, chưa phải báo cáo tích hợp thành công.

Đã bắt đầu thực hiện theo yêu cầu người dùng. Kết quả và các phần chờ quyền/model ID được cập nhật trong [báo cáo triển khai](ai-build-status.md).

## Kết quả cần bàn giao

MiMi nhận lời nói tiếng Việt, hiểu yêu cầu, gọi tool nghiệp vụ sandbox, cập nhật Dynamic UI và trả lời bằng giọng MiMi. Theo quyết định mới ngày 29/11/2026, dùng DeepSeek Flash làm mặc định và DeepSeek V4 Pro làm đối chứng, đổi qua cấu hình mà không sửa nghiệp vụ/giao diện. Bỏ gọi OpenAI trong phạm vi hiện tại. Giữ các luồng demo để kiểm tra hồi quy; hiển thị rõ chế độ đang chạy.

Phạm vi đầu là chạy local. Chưa bao gồm huấn luyện model mới, triển khai production, tài khoản backend thật, đối tác hoặc thanh toán thật.

## Lựa chọn model và mức độ chắc chắn

| Lớp | Lựa chọn | Việc phải xác minh trước khi tích hợp |
| --- | --- | --- |
| VAD | Silero VAD | Pin phiên bản, runtime, sample rate và tham số kết thúc lượt sau kiểm thử |
| STT | `dangvansam/viet-asr`, INT8, SDK 0.1.0 | Đã tìm nguồn trong lịch sử chat, pin checkpoint/hash và chạy partial/final offline; cần đánh giá tên riêng, giọng người thật |
| LLM mặc định | DeepSeek Flash — `deepseek-flash` | Đã gọi thật; ghi model/usage thực tế trong từng lần chạy |
| LLM đối chứng | DeepSeek V4 Pro — `deepseek-v4-pro` | Dùng cùng key DeepSeek; đã gọi thật và thử tool cùng Flash |
| TTS | `blaze-voice-ai/vienue-v3-turbo-enhanced`, bản d3 | Pin revision, checksum, quyền tải và runtime phù hợp máy |

Blaze d3 là bản fine-tune của `pnnbao-ump/VieNeu-TTS-v3-Turbo`. Dùng d3 ở lượt đầu; không tải A/B VieNeu gốc hoặc âm thầm đổi model. CPU phải chỉ định `onnx_update/`; GPU dùng fp32. Giọng tham chiếu: `E:/Donwload/MiMi_Voice.wav`; giữ nguyên file gốc. Nghe duyệt giọng khi người dùng quay lại.

Đã đọc lại chat “Kiến trúc Voice AI” và “Thiết kế pipeline AI”: VietASR đã chọn là `dangvansam/viet-asr`. Manifest khóa checkpoint `46adacf22d379e3d6b860d5d08e9fb02cbc122ea`. SDK hiện giải mã theo câu/VAD và cập nhật partial; không đánh đồng với encoder streaming có state tăng dần. Xem báo cáo triển khai cho phép thử thực tế và lỗi tên riêng.

## Hiện trạng ban đầu trước khi triển khai

- Backend mới có `.gitkeep` và file bí mật local; npm workspace hiện chỉ có frontend.
- `backend/.env.local` giữ nguyên các key local. Luồng LLM hiện chỉ nạp `DEEPSEEK_API_KEY`; key OpenAI không được dùng. D3 đã tải và kiểm checksum; bốn câu mẫu offline đã chạy, chờ người dùng nghe duyệt.
- `useVoiceTask.ts` và `resolveRequest.ts` hiện xử lý intent bằng luật local, chưa có LLM/STT/TTS thật.
- File giọng tham chiếu tồn tại. Ổ E còn khoảng 23 GiB ở thời điểm kiểm tra.
- Node hiện là 22.15.0; Python mặc định là 3.13.11. Chưa kết luận tương thích thư viện model.
- Truy vấn RAM/GPU bằng CIM bị chặn; phải xác minh phần cứng trước khi chọn CPU/GPU. Chưa có benchmark local.
- Repo có nhiều thay đổi đang làm; giữ nguyên các thay đổi đó, không reset hoặc ghi đè.

## Thứ tự triển khai và điều kiện hoàn tất

### 1. Xác minh môi trường và khóa manifest model

- Đọc lại brief, tìm đúng repo/checkpoint STT. Hai model LLM hiện đã chốt là Flash/Pro; không cần model ID GPT. Dùng computer use khi cần theo quyền đã được cấp.
- Kiểm tra CPU, RAM, GPU/VRAM, driver, dung lượng tải và dung lượng sau giải nén. Không suy ra GPU chỉ từ tên máy.
- Chọn Python tương thích sau khi xem dependency chính thức; tạo môi trường riêng trong service, không thay Python toàn hệ thống.
- Ghi manifest gồm nguồn, revision/model ID, runtime, checksum, license đi kèm và cấu hình suy luận. Không đưa key vào manifest.
- Kiểm tra thông tin/quyền truy cập trước; chỉ chạy thử tính phí khi đã có model ID và giới hạn chi phí được chốt.

Đạt khi mỗi model có nguồn và cấu hình tái lập được. Thiếu thông tin của model nào thì chặn riêng model đó, tiếp tục phần độc lập.

### 2. Chạy từng khối voice độc lập

- TTS d3: tải đúng artifact, kiểm checksum; tạo bản tham chiếu dẫn xuất khi cần. Sinh bộ câu mẫu ngắn/dài, tên riêng, số tiền, ngày giờ và cách nói thường gặp của MiMi.
- VAD: thử tiếng nói, khoảng lặng, tiếng ồn, câu rất ngắn và ngắt nghỉ; giữ state riêng mỗi phiên.
- STT: sau khi khóa đúng checkpoint, chạy file audio trước rồi thử luồng chunk có trạng thái. Kiểm tra partial/final, số, địa danh và tên phim; không coi cắt file rồi nhận dạng batch là streaming thật.
- Đo thời gian nạp, CPU/RAM/VRAM, thời gian có đầu ra đầu tiên, RTF và lỗi. Tách lượt chạy nóng/lạnh.
- Xác minh riêng khả năng audio streaming của d3; nếu chỉ suy luận theo câu thì mô tả đúng giới hạn đó.

Đạt khi từng khối chạy lại được bằng lệnh có tài liệu và có kết quả đo trên máy này. TTS còn chờ người dùng duyệt độ giống giọng/ngữ điệu.

### 3. Backend điều phối và hợp đồng phiên

- MiMi sở hữu backend trong `backend/`, bao gồm dependencies, lockfile/cấu hình phù hợp runtime và tài liệu chạy. Chỉ tách worker model khi dependency hoặc vòng đời cần tách; không dựng service rỗng.
- Dùng kết nối hai chiều cho audio/sự kiện. Chốt định dạng PCM, sample rate từng biên, resampling, giới hạn chunk, hàng đợi và backpressure.
- Sự kiện có phiên bản schema, `sessionId`, `turnId`, thứ tự và loại: trạng thái nghe, transcript partial/final, nội dung trả lời, tool, UI, audio, lỗi, kết thúc/hủy lượt.
- Có timeout, hủy lượt, dọn tài nguyên và reset khi đổi tài khoản. Từ chối sự kiện trễ của lượt đã hủy.
- Key chỉ được backend nạp; log che bí mật. Giới hạn phiên, kích thước audio, số lượt gọi tool và retry; lỗi quyền truy cập không retry vô hạn.

Đạt khi test được hủy lượt, mất kết nối, payload sai, audio quá lớn và phiên độc lập mà không cần model trả lời thật.

### 4. LLM và tool nghiệp vụ bằng text trước

- Dùng một adapter DeepSeek cho Flash/Pro. Chỉ cho phép hai model ID đã chốt; chặn cấu hình/gửi request OpenAI trước HTTP. Ghi model, usage, chế độ suy luận và giới hạn output để đo; không fallback model âm thầm.
- LLM đề xuất thao tác; backend kiểm schema, quyền và điều kiện nghiệp vụ rồi mới gọi tool. Chỉ nhận tool trong danh sách cho phép.
- Dùng dữ liệu sandbox và hợp đồng giống nhau cho hai model; bắt đầu với cinema, sau đó bus và Highlands. Catalog đọc qua adapter đối tác dùng chung nghiệp vụ. Profile, đơn, reminder dùng fixture trong test; không tự gửi toàn bộ dữ liệu cá nhân lên provider.
- Tool tìm kiếm/đề xuất tách khỏi thao tác xác nhận; chống gọi lặp khi retry bằng định danh thao tác. Thiếu dữ kiện thì yêu cầu bổ sung, không bịa ghế, giá, suất hoặc kết quả thanh toán.
- Tách văn bản nói khỏi JSON/tool arguments. Chỉ phát sự kiện UI sau kiểm tra hợp lệ; không parse JSON chưa hoàn chỉnh để thực hiện nghiệp vụ.

Đạt khi cùng bộ tác vụ text chạy được qua từng model, schema sai bị từ chối, dữ liệu không tồn tại không được dựng thành kết quả thật.

### 5. Nối frontend và hoàn thiện hội thoại voice

- Nối phiên vào kiến trúc app hiện có; API của feature đặt tại feature, cơ chế kết nối dùng chung mới đặt ở shared. Giữ chiều phụ thuộc đã quy định.
- Tái sử dụng catalog Dynamic UI, `VoicePage` và các surface cinema/bus/Highlands. Chỉ thêm những trạng thái cần cho nghe, xử lý, phát tiếng và lỗi; giữ nhận diện MiMi.
- Mic bắt đầu từ thao tác chủ động; có nhập text khi không dùng được mic. Hỗ trợ trình duyệt từ chối quyền, thiết bị mất kết nối và autoplay bị chặn.
- Barge-in: khi người dùng nói chen, dừng phát audio, hủy sinh/phát lượt cũ, xóa hàng đợi và mở lượt mới. Kiểm tra echo từ loa không tạo lượt giả.
- Đổi route/tác vụ, sửa lựa chọn và đổi tài khoản không để ngữ cảnh hoặc phản hồi cũ áp dụng nhầm.

Đạt khi hoàn tất một tác vụ bằng giọng nói với Dynamic UI, sửa lựa chọn và ngắt lời hoạt động; lỗi từng tầng có phản hồi đúng. Kiểm tra desktop/mobile và bàn phím theo chuẩn UI/UX repo.

### 6. Đánh giá và bàn giao

- Chạy `npm run check` từ `mimi-ai/`, test backend/model phù hợp và test hồi quy các luồng bị ảnh hưởng. Không dùng mock test để tuyên bố model thật đã đạt.
- Bộ tác vụ cố định gồm thành công, thiếu thông tin, đổi ý, không có dữ liệu, tool lỗi, timeout, hủy lượt và dữ liệu không hợp lệ. Chạy thử nhỏ trước khi tăng số lần lặp.
- So Flash/Pro trên cùng fixture, prompt, hợp đồng tool/UI, STT/TTS và phần cứng. Lượt đầu dùng cùng non-thinking và max output 512 token/request. Ghi cấu hình, số mẫu, cache, lỗi và lượt thất bại; không bỏ lượt lỗi khỏi báo cáo. Quota HTTP dùng chung cho cả hai model, tính cả vòng tool.
- Đo tỷ lệ hoàn tất, đúng nghiệp vụ/UI, số lần sửa, độ trễ p50/p95 từng tầng và toàn luồng, thời gian đến audio đầu tiên, usage và chi phí/tác vụ hoàn tất. Mẫu ít thì không kết luận mạnh từ p95.
- Lưu audio nghe thử, manifest, hướng dẫn chạy/dừng, kết quả kiểm tra và câu hỏi chưa giải quyết. Ghi thay đổi UI vào `docs/design/ui-review.md` nếu có.

Đạt khi có bản local tái lập được, báo cáo trung thực và danh sách giới hạn. Benchmark kiểm chứng giả thuyết; không điều chỉnh kết quả để ép Flash/Pro tương đương. So sánh cùng nhà cung cấp chỉ chứng minh thay model; không coi là bằng chứng đã chuyển được giữa các provider.

## Quy tắc khi người dùng vắng mặt

Tự xử lý chi tiết kỹ thuật có thể đảo ngược trong phạm vi đã chốt. Dùng computer use khi cần mà không hỏi lại quyền dùng công cụ. Thiếu quyết định sản phẩm hoặc model thì ghi bằng chứng/câu hỏi và chuyển sang phần độc lập; không tự chọn thay.

Đã được phép triển khai Flash/Pro và kiểm tra live nhỏ. Mặc định gọi trả phí vẫn tắt; lần thử được giới hạn bằng quota của tiến trình, không bật chạy không giới hạn. Benchmark diện rộng cần chốt ngân sách trước. Checkpoint STT đã khóa và tích hợp, d3 đã được duyệt mẫu đầu tiên; còn đánh giá nhận dạng tên riêng và hội thoại micro người thật. Không tự thuê GPU hoặc mở dịch vụ tính phí định kỳ. Chưa có benchmark voice nên chưa cam kết độ trễ end-to-end.

## Nguồn đối chiếu

- [Kiến trúc MiMi](architecture.md) và [brief voice](voice-architecture.md).
- [Trao đổi pipeline gốc](https://chatgpt.com/g/g-p-6b028468f7208191b4562cc8abc1eeb3-momo-techcontest/c/6b069e35-69d8-83ec-aa5c-520662aa824d): chỉ xác minh được phần benchmark đang tải được, chưa phải toàn bộ lịch sử.
- [Silero VAD chính thức](https://github.com/snakers4/silero-vad).
- [Model card Blaze d3](https://huggingface.co/blaze-voice-ai/vienue-v3-turbo-enhanced).
- [DeepSeek model ID và cấu hình hiện tại](https://api-docs.deepseek.com/quick_start/pricing/).
- [DeepSeek tool calls](https://api-docs.deepseek.com/guides/tool_calls).

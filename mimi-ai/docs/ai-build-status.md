# Tiến độ triển khai AI MiMi — cập nhật 30/11/2026

## Calling đúng dịch vụ và bỏ quota local — 30/11/2026

Calling nhận dịch vụ từ proposal AI đã validate, không phân loại lại transcript lúc handoff. Trước đây resolver FE ưu tiên từ khóa hành trình có thể ghi đè proposal cinema/highlands thành bus. Backend kiểm tra thêm các cụm đặt dịch vụ rõ ràng: đề xuất show_service trái yêu cầu bị trả SERVICE_INTENT_MISMATCH cho LLM sửa lại, không phát UI sai. Câu phủ định/đa dịch vụ chưa rõ không bị tự đoán hoặc ép đổi tuyến. Đây không phải sửa độ chính xác STT; cần đối chiếu transcript nếu người nói vẫn bị nhận sai.

Theo yêu cầu người dùng, cấu hình local `MIMI_LLM_MAX_CALLS=-1` bỏ giới hạn số request. Giá trị 0 vẫn tắt gọi, số dương vẫn hỗ trợ benchmark hữu hạn; paid opt-in và danh sách model DeepSeek giữ nguyên. Không đổi key hoặc model; không bỏ giới hạn dữ liệu/timeout từng tác vụ.

Kiểm tra: `npm run check` đạt, 60 backend tests đạt. Sau khi sửa selector test và giữ lịch sử handoff demo, 16 test AI session/đa dịch vụ đạt; 6 test Calling/voice đã đạt trong lượt chạy trước (22 ca riêng biệt). Có regression cho proposal cinema dù câu nói nhắc Đà Lạt, bus dù có chữ phim, Highlands dù có hành trình; backend thử 8 request fixture không bị quota khi -1 và chặn proposal bus trái yêu cầu đặt vé phim để LLM sửa. Backend/FE đã bật lại cho người dùng thử.

## Tối ưu kiến trúc thoại, giữ nguyên model — 29/11/2026

DeepSeek Flash vẫn non-thinking; không thay checkpoint STT, TTS, giọng tham chiếu hoặc key. STT/TTS dùng process tồn tại qua nhiều lượt, preload nền khi backend chạy. D3 enroll giọng MiMi trước và dùng cache tham chiếu của SDK. Mỗi lượt STT mở stream riêng trên pipeline đã nạp. Hủy tác vụ đang chạy sẽ kill worker, lần sau khởi tạo sạch; shutdown giải phóng worker. Khoảng lặng đã chốt final không cần nạp lại STT.

LLM → TTS xử lý đồng thời theo ranh giới câu/đoạn có giới hạn. Không chờ toàn bộ phản hồi hoặc hết vòng tool rồi mới khởi tạo TTS. Audio sequence xuyên các câu, một audio.end/lượt; queue và tổng chữ đọc vẫn bị giới hạn. Tool fragments không được đọc hoặc thực thi; UI proposal vẫn validate. `turn.end.metrics` đo text/audio đầu và LLM hoàn tất từ lúc bắt đầu LLM, chưa đo thời điểm người thật dứt lời.

Đã chạy `npm run check`, 52 backend tests, smoke HTTP/WebSocket/nghiệp vụ không gọi API, 12 FE tests về session/audio/Calling/hủy/quyền micro. Có test khóa producer để chứng minh audio phát trước LLM hoàn tất, test sequence qua nhiều câu, lỗi provider/hủy đồng thời và tái sử dụng/khởi tạo lại worker. Chưa đánh giá chất lượng giọng bằng người nghe sau cách chia câu.

Số đo cùng máy và model trong `backend/artifacts/latency/run-1795964588850955400/report.json`: TTS audio đầu cold 5,173 s; hai lượt warm 0,169/0,173 s (cùng PID). STT cùng file tổng hợp chạy không pacing: cold 1,915 s; warm 0,303 s, cùng PID. Đây là phép đo nhỏ từng thành phần, không phải p50/p95 hay độ trễ micro thật. Pipeline dùng LLM giả lập chậm 2 giây có audio đầu 180 ms, LLM hoàn tất 2008 ms, không gọi API.

Một lượt thật qua server với input tổng hợp “Xin chào MiMi”, gửi PCM theo thời gian thực: `backend/artifacts/latency/live-1795964785141352100/report.json`. Một request DeepSeek Flash, 1242 input/44 output token, 0 OpenAI, không lỗi. Tính từ đầu gửi: chunk nguồn cuối 1198 ms; transcript final 2368 ms; audio đầu nhận qua WebSocket 3018 ms (khoảng 1,82 giây sau chunk nguồn cuối, không phải đo chính xác âm tiết cuối). STT vẫn nhận sai thành “Xin chào mừng My.”; tối ưu kiến trúc chưa giải quyết lỗi tên riêng. Lượt này LLM hoàn tất trước audio đầu khoảng 18 ms; không dùng nó làm bằng chứng audio luôn sớm hơn final. Bản FE cần F5 sau restart backend; giữ quota thử hữu hạn 6 request lúc khởi động, lượt smoke dùng 1, còn 5 ngay sau đo.

## Lịch sử triển khai và số đo trước tối ưu

Các phần sau lưu diễn biến kiểm thử theo thời điểm; trạng thái mới nhất ở đầu tài liệu. Voice đã được người dùng thử trực tiếp; chưa có benchmark nhiều người dùng/giọng vùng miền.

## Cập nhật card tím và Calling tự chốt câu

- Bỏ thanh trợ lý phía dưới theo yêu cầu người dùng; giữ card tím và UI Calling gốc. Trạng thái nghe/nghĩ/nói thay hai dòng mô tả, chiều cao cố định; ô chat ở cuối card thay dòng xác nhận thanh toán. Không đổi tiêu đề/mascot của card khi vào phiên.
- Phiên AI chuyển lên App, dùng chung giữa card và Calling. Intent `show_service` hợp lệ chạy Stinger ngay; phần suy luận/đọc tiếp tục trong cùng WebSocket, không hủy context hay nạp phiên AI khác khi chuyển màn. Cùng dịch vụ hiện tại không tự reset tác vụ.
- VAD Silero trong VietASR tự nhận hết câu; frontend nhận `input.end` để nhả micro và sau phản hồi nghe tiếp. Không cần nút Gửi lời nói. Mỗi đoạn tối đa 29 giây; khoảng lặng không có lời nói không gọi LLM. Có kết thúc bằng giọng (“MiMi, kết thúc cuộc nói chuyện”) khi đang nghe, chặn trước LLM; kết thúc/đổi tài khoản/dữ liệu sai giải phóng micro.
- Đã chạy tự chốt câu trên bốn WAV d3 thật mà không gửi lệnh kết thúc thủ công; report `backend/artifacts/stt/automatic-report.json`. Test WebSocket dùng STT thật + LLM fixture cũng chốt được câu; không gọi API trả phí trong kiểm tra này. Backend 47 test đạt. 31 bài frontend khác nhau đạt qua các lượt kiểm tra/retest; npm run check đạt. Đã xem ảnh card trước/sau ở desktop, không dịch phần nội dung chính hoặc tăng chiều cao mô tả.
- Chưa kiểm thử giọng người thật xuyên suốt FE và chưa có đánh giá người khiếm thị. Cơ chế hiện nghe theo lượt; chưa tự phát hiện lời nói xen khi TTS đang phát. Điều khiển Ngắt lời trong Calling hủy phản hồi và nghe lại. UI nghiệp vụ vẫn sandbox/demo, chưa nối API đối tác/thanh toán thật.

## Lịch sử: tích hợp STT ban đầu

- Đọc lại hai chat “Kiến trúc Voice AI” và “Thiết kế pipeline AI” qua công cụ lịch sử: nguồn STT đã chọn là `dangvansam/viet-asr`, không phải dự án trùng tên. Khóa SDK `viet-asr==0.1.0` và checkpoint `46adacf22d379e3d6b860d5d08e9fb02cbc122ea`; tải bốn file INT8, kiểm SHA-256 theo manifest chính thức. Nguồn: [repo](https://github.com/dangvansam/viet-asr), [model card](https://huggingface.co/dangvansam/viet-asr).
- SDK Windows cài trong venv riêng; worker CPU offline nạp module `model_dir` tường minh, không tự chọn model embedded hay tải ngầm. Mỗi lượt dùng subprocess, hủy cứng khi cancel/timeout; queue âm thanh tối đa 64 chunk, quá tải hủy thay vì tích vô hạn. Audio micro chỉ ở bộ nhớ, không lưu xuống file.
- SDK hiện phân đoạn Silero, giải mã lại câu đang nói để trả partial và chốt final; không gọi đó là encoder streaming có state tăng dần. Bốn WAV d3 đã được nhận dạng: khoảng 2,71–3,16 giây gồm khởi tạo và xử lý, không pacing theo thời gian thực. Nhận được giờ/giá vé, nhưng “MiMi” → “My”, “Cinestar” → “Xin”; chưa có đánh giá giọng người thật hoặc tiếng ồn.
- Chuỗi WAV tổng hợp → STT → DeepSeek Flash → d3 chạy thật hai lần, tổng 3 request DeepSeek, 0 OpenAI. Lần đầu gọi catalog thành công nhưng lời đáp có bảng và quá dài (35,63 giây audio); đã thêm hướng dẫn trả văn xuôi tối đa ba câu. Lần sau STT nghe nhầm “phim” thành “xem”, LLM hỏi làm rõ, audio 11,99 giây; không coi lượt này là hoàn tất tác vụ catalog. Audio đầu khoảng 8,80 giây tính từ lúc gửi file vào phiên, không phải latency micro realtime. Report cũ được giữ riêng để không bỏ dữ liệu lỗi.
- Thanh “MiMi bên bạn” có nút micro khi backend báo STT/LLM sẵn sàng: chỉ xin quyền sau thao tác bấm, gửi PCM16 mono 16 kHz, transcript cập nhật, bấm ✓ gửi lời nói, tự dừng tối đa 29 giây. Dừng/đóng/đổi tài khoản giải phóng micro; từ chối quyền vẫn nhập chữ được. Chưa tự kết thúc lượt theo im lặng, chưa tự nghe liên tục; Calling vẫn là controller demo.
- Kiểm tra: 41 test backend đạt; HTTP/API nghiệp vụ/WebSocket loopback đạt; 11 test frontend AI đạt, gồm micro giả ở 320/390/1440 px, PCM/sequence, dừng/đóng, từ chối quyền và quyền đến muộn sau hủy. Đã xem screenshot ba kích thước, không tràn ngang. `npm run check` đạt. Chưa thử người dùng nói vào micro thật, chưa benchmark chất lượng tổng quát.
- Hướng dẫn chạy ở [README backend](../backend/README.md). Mặc định các cờ STT/TTS/trả phí vẫn tắt; key local giữ nguyên. Các mục checkpoint chưa rõ bên dưới là lịch sử đã được xử lý ở cập nhật này.

## Cập nhật Hugging Face và d3

- Tài khoản đã được duyệt model. Sau bước xác thực do người dùng thực hiện và xác nhận quyền đọc riêng repo cho token `mimi-model-download`, tải d3 thành công; không cấp quyền ghi hoặc inference trả phí, không thay key.
- Đã tải 12 artifact thuộc revision `bb7d6f8e33b464bda42330b57673d82d31d23ede`, đối chiếu `SHA256SUMS` và hash backbone đã pin. Chạy đúng `onnx_update/` fp32, không tải VieNeu gốc làm fallback.
- Sửa bộ kiểm tra codec dùng cache riêng `backend/.cache/huggingface/hub` thay vì cache toàn máy. Có test hồi quy bảo đảm kiểm codec offline ở đúng thư mục.
- `npm run voice:smoke-tts` đạt: bốn câu mẫu, audio PCM mono 48 kHz, 6–10 chunk/câu, dài 2,24–4 giây. Audio đầu lần lượt 5,881 / 5,133 / 5,054 / 5,023 giây; tổng 8,155 / 9,229 / 8,318 / 9,137 giây. Bao gồm nạp model, kiểm hash và pacing, không phải độ trễ/RTF suy luận thuần.
- File nghe thử: `backend/artifacts/tts/mimi-d3-01.wav` đến `mimi-d3-04.wav`; số đo trong `report.json`. Người dùng đã nghe duyệt mẫu `mimi-d3-01.wav` ngày 29/11/2026 và chốt giữ d3; chưa đánh giá riêng ba mẫu còn lại hoặc voice end-to-end. TTS có thể bật riêng bằng `MIMI_TTS_ENABLED=1`.
- Backend: 36 test đạt; `npm run check` đạt (typecheck, lint, production build). Bốn WAV đúng mono 48 kHz, có tín hiệu, peak dưới mức clipping PCM. Chưa nối microphone → STT → LLM → TTS hoàn chỉnh; checkpoint STT vẫn chưa chốt. Các ghi nhận lỗi gated dưới đây là lịch sử trước khi đã cấp quyền.

## Cập nhật hiện tại: chỉ dùng DeepSeek

- Theo yêu cầu bỏ OpenAI: cấu hình chỉ cho phép DeepSeek/disabled, adapter chặn provider khác trước HTTP. Không sửa hoặc xóa key local; key OpenAI không được sử dụng.
- Flash là mặc định, Pro dùng cùng `DEEPSEEK_API_KEY`. Hai ID được phép: `deepseek-flash`, `deepseek-v4-pro`; cùng non-thinking và output tối đa 512 token/request. Gọi trả phí mặc định vẫn tắt, quota 0.
- Pro trả đúng `MIMI_OK`: tổng khoảng 1,28 giây, token đầu khoảng 1,133 giây, 870 input + 4 output token.
- Chạy cùng một tác vụ `cinema-catalog`, phiên mới cho mỗi model: cả hai gọi đúng tool catalog và kết thúc không lỗi. Flash: 2 request, 2,324 giây, 2553 input/224 output token. Pro: 2 request, 4,120 giây, 2577 input/191 output token. Quota chung 6 request, dùng 4; không có request OpenAI.
- Report: `backend/artifacts/benchmarks/deepseek-1795938558390427400.json` (Git ignore). Runner lưu model thực tế, usage, lỗi, độ trễ và hash task/fixture; có test bảo đảm quota không bị cấp lại khi đổi model.
- Đây là một lần thử text/tool trong cùng provider, chưa chấm chất lượng thủ công, chưa có p95 hoặc kết luận model tốt hơn/tương đương. Chưa nối STT/TTS.
- Kiểm tra sau thay đổi: 35 test backend đạt; server HTTP/API nghiệp vụ/WebSocket loopback đạt, không gọi API ngoài. `npm run check` đạt (typecheck, lint, production build); doctor xác nhận `openaiCallsAllowed: false`, gọi trả phí tắt và quota 0.

## Đã làm

- Cài môi trường Python riêng cho backend, khóa phiên bản dependency và thêm các lệnh npm chạy/test/chẩn đoán.
- Build backend FastAPI local và WebSocket: kiểm schema, quản lý phiên/lượt, hủy, timeout, chặn dữ liệu quá lớn/sai thứ tự và giới hạn origin local.
- Adapter DeepSeek Flash/Pro dùng HTTP streaming và tool calling, có giới hạn số lần gọi toàn tiến trình. Mặc định tắt gọi trả phí; OpenAI bị chặn trước HTTP theo yêu cầu người dùng.
- Tool sandbox đọc danh mục cinema/bus/Highlands, lịch chiếu, gợi ý ghế và đề xuất mở dịch vụ; không giữ ghế, phát hành đơn hay thanh toán.
- Frontend/backend đọc cùng fixture `fixtures/services.json`, giữ dữ liệu và hành vi demo đã có.
- Nối thanh “MiMi bên bạn” với backend theo chế độ bật riêng. Có text streaming, lỗi kết nối, hủy lượt, bỏ phản hồi cũ, đề xuất dịch vụ đã kiểm tra và audio playback có giới hạn hàng đợi.
- Truy vấn cá nhân được resolver hiện tại nhận diện tiếp tục xử lý local; payload AI chỉ gửi câu nhập, không kèm toàn bộ profile/orders/reminders.
- Sửa lỗi StrictMode khiến yêu cầu đầu vào Calling đứng ở trạng thái xử lý sau chuyển màn.
- Tải và khóa Silero ONNX cùng codec ONNX MOSS phụ trợ cho d3; không tải VieNeu gốc.
- Chuẩn bị downloader/verification và worker d3 có hard cancellation. Có script tạo audio nghe thử khi quyền model đã đủ.

## Model thật đã chạy

Silero VAD chạy trên file giọng MiMi dài 26,72 giây. Một lần đo: khoảng 0,079 giây xử lý, RTF khoảng 0,003, nạp khoảng 0,017 giây. Phát hiện tiếng nói và không nhận khoảng lặng thử là tiếng nói. Đây là smoke test trên một file, **không phải đánh giá độ chính xác tổng quát**.

Tạo `backend/artifacts/reference.wav` dài 6 giây, bắt đầu ở giây 10,304; chọn bằng mật độ tiếng nói, chưa nghe duyệt thẩm mỹ. Hash file nguồn trước/sau giữ nguyên.

Môi trường: CPU Intel x64, 16 logical cores, RAM 15,71 GiB, RTX 2050 4 GB, driver 551.76. Chạy CPU ONNX; không đổi driver/cài CUDA. Python 3.13.11, VieNeu SDK 3.8.3, ONNX Runtime 1.32.0. Dependency/manifest ghi trong backend.

## Chưa thể hoàn tất

1. **Voice end-to-end chưa tích hợp.** D3 đã qua kiểm tra kỹ thuật và người dùng duyệt mẫu nghe; cần nối pipeline và đánh giá trên hội thoại thực tế.
2. **Độ chính xác STT cần đánh giá thêm.** Đã xác định đúng checkpoint và tích hợp; tên riêng còn sai, chưa kiểm tra giọng vùng miền/tiếng ồn bằng micro người thật.
3. **Chưa có benchmark chất lượng diện rộng.** Đã chuyển sang Flash/Pro, không cần chốt GPT. Hai model đã qua một tác vụ thật; cần thêm đánh giá thủ công và ngân sách hữu hạn cho tập tác vụ lớn hơn.

Đã thử chuỗi bằng file audio tổng hợp và nối nút micro riêng ở trợ lý local; **chưa đánh giá end-to-end bằng micro người thật**. Calling vẫn dùng controller demo sau khi mở tác vụ. Nối frontend hiện ở thanh trợ lý nhập chữ, bật riêng bằng query dev hoặc biến môi trường.

## Kiểm tra

- Backend unit/integration: 20 bài đạt, gồm schema, origin, hủy lượt/subprocess TTS, timeout, tool invalid, quota provider, lỗi HTTP/stream đứt và state Silero độc lập.
- Server HTTP/WebSocket thật trên loopback: đạt, kiểm lỗi model chưa bật; server tự dừng sau smoke test.
- Frontend AI: test browser với WebSocket fixture, desktop/mobile, truy vấn cá nhân local, hủy, dữ liệu sai và chuyển tác vụ. Không coi đây là test model thật.
- Hồi quy frontend: 29 bài đạt (AI session, multi-service, voice interaction, global assistant/input, form feedback), gồm desktop/mobile và màn 320 px ở các luồng liên quan. Bổ sung một bài PCM playback/cancel đạt; lần chạy cuối nhóm AI session đạt 6/6. Tổng 30 bài frontend khác nhau đã chạy đạt.
- `npm run check` đạt: typecheck, lint và production build. Python compile check đạt.
- Đã xem screenshot AI desktop 1440 và mobile 390; giữ bố cục MiMi, thông báo dừng không bị kẹt ở trạng thái đang xử lý. Không chạy hoặc tuyên bố full taste gate cho toàn app.
- Quét 186 file nguồn/tài liệu và file JS/HTML build: không tìm thấy giá trị ba key local. Env, venv, model và audio output được Git bỏ qua. Không commit/deploy.

Xem [hướng dẫn chạy](../backend/README.md), [plan](ai-build-plan.md), [manifest](../backend/model-manifest.json). Không có key trong những tài liệu này.

## Gọi thử LLM thật theo yêu cầu — 29/11/2026

- DeepSeek `deepseek-flash`: một request generation qua adapter streaming hiện có đã đạt, trả đúng `MIMI_OK`. Tổng 0,712 giây; token đầu khoảng 0,607 giây; usage 837 input + 4 output = 841 token. Có gửi schema tool để kiểm tra tương thích adapter, nhưng câu thử yêu cầu không gọi tool. Đây là kiểm tra kết nối, chưa phải benchmark chất lượng hoặc hoàn tất nghiệp vụ.
- OpenAI: đọc `/v1/models` trả HTTP 401, `invalid_api_key` / `invalid_request_error`. Đã xác nhận dùng đúng key trong file local, không bị biến môi trường ghi đè hoặc có khoảng trắng bên trong. Chưa gửi request generation GPT vì xác thực thất bại; model ID GPT vẫn chưa chốt.
- Không in key hoặc error message có thể chứa key. Chi tiết không bí mật lưu tại `backend/artifacts/llm-smoke/` (Git ignore). Không đổi cấu hình mặc định để bật API trả phí lâu dài; lần thử chỉ cấp quota một request DeepSeek trong tiến trình thử.

Đây là lịch sử kiểm tra trước khi người dùng yêu cầu bỏ gọi OpenAI; runtime hiện không gọi OpenAI nữa.

## Tiếp tục sau backend nghiệp vụ — 29/11/2026

- Tool AI chuyển sang đọc catalog, phiên cinema và chuyến xe qua `business.sandbox.Sandbox`, cùng adapter mà nghiệp vụ dùng để báo giá. Không đọc SQLite/tài khoản hoặc tạo/hủy đơn qua AI.
- Bỏ bản logic lịch/ghế/chuyến bị lặp trong tool. Đầu ra đánh dấu `availabilityScope: fixture-only`, `reservationChecked: false`; hướng dẫn LLM không hứa giữ/còn chỗ khi chưa qua kiểm availability nghiệp vụ.
- Test kiểm tra dữ liệu tool khớp adapter nghiệp vụ cho các phim/rạp/suất và ba catalog. Tổng 31 test backend hiện tại đạt (bao gồm nhóm nghiệp vụ mới trong repo); `npm run check` đạt.
- Kiểm tra lại browser: trang d3 vẫn yêu cầu “Agree and access repository”, nêu rõ chia sẻ email chính/username với tác giả. Đang chờ xác nhận cụ thể của người dùng trước bước đó; chưa thay quyền token hoặc tải được d3.

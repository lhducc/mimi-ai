# MiMi local backend

## Backend nghiệp vụ

Đã có API `/api/v1` theo ba tầng Controller → Service → Repository, entity riêng và SQLite có migration: tài khoản/hồ sơ, địa chỉ, consent, reminder, tạo/xem/hủy đơn sandbox. Catalog đối tác chỉ đọc; không có API sửa/xóa vé hoặc tự cập nhật thanh toán. Frontend hiện vẫn dùng dữ liệu demo local, chưa nối API nghiệp vụ.

Chạy `npm run backend` từ `mimi-ai/`; xem Swagger tại `http://127.0.0.1:8765/api/docs`. Database mặc định `backend/data/mimi.sqlite3`; có thể đổi `MIMI_DATABASE_PATH`. Không cần model/key để chạy nghiệp vụ. Xem [kiến trúc, API và quy tắc nghiệp vụ](../docs/backend-business.md).

Backend Python điều phối phiên và tool sandbox; frontend vẫn là React/Vite. Chạy các lệnh npm bên dưới từ `mimi-ai/`.

## Trạng thái

Cập nhật tối ưu kiến trúc 29/11: giữ nguyên DeepSeek Flash (non-thinking), VietASR INT8 và d3 ONNX fp32/giọng tham chiếu. Backend nạp trước STT/TTS trong nền; worker và mã giọng tham chiếu được dùng lại giữa các lượt. Khi hủy lúc đang suy luận, worker bị dừng cứng để bỏ trạng thái cũ; lượt sau nạp lại. Khi backend tắt, worker được đóng. `/api/health` có `modelsLoaded` để phân biệt đã cấu hình với đã nạp xong.

Lời đáp LLM được đưa sang TTS theo câu trong lúc LLM còn sinh tiếp; queue bị giới hạn, tổng lời đọc tối đa 500 ký tự như trước. Tool arguments không đưa vào TTS; chỉ proposal đã kiểm tra mới đổi UI. Audio có sequence liên tục qua các câu và một `audio.end` cho cả lượt. `turn.end.metrics` ghi `firstTextMs`, `firstAudioMs`, `llmCompleteMs` tính từ khi bắt đầu xử lý LLM (không gồm STT hay thời gian người dùng nói).

Đo offline bằng `backend/.venv/Scripts/python.exe backend/scripts/measure_latency.py` (không API). `backend/scripts/smoke_live_latency.py --live` chạy một lời chào tổng hợp với tốc độ thời gian thực qua server local đã bật quota: có gọi DeepSeek thật, không thu microphone. Report tách từng lần ở `backend/artifacts/latency/`, không ghi đè mẫu giọng đã duyệt. Số đo và giới hạn xem [báo cáo](../docs/ai-build-status.md).

- Chạy được HTTP health, WebSocket có phiên bản/schema, hủy lượt, timeout và giới hạn dữ liệu.
- Có adapter HTTP streaming cho DeepSeek Flash/Pro, kiểm tra tool runtime và quota số lần gọi trong một tiến trình. OpenAI bị chặn trước HTTP. Cả hai model đã qua kiểm tra kết nối và một tác vụ catalog dùng tool; chưa kiểm chứng chất lượng tổng quát hoặc voice end-to-end.
- VietASR INT8 đã chạy offline, trả partial/final qua worker có thể hủy. Micro ở trợ lý AI local gửi PCM 16 kHz sau thao tác bật của người dùng; đã kiểm bằng thiết bị giả Chrome, chưa nghe thử micro người thật.
- D3 ONNX fp32 đã tải, kiểm checksum và chạy offline thành công bốn câu mẫu. Worker trả audio streaming và được hủy bằng subprocess; người dùng đã duyệt mẫu `mimi-d3-01.wav` và chốt giữ d3.
- Frontend nối text/micro qua thanh “MiMi bên bạn” khi bật riêng. Chuỗi WAV tổng hợp → STT → DeepSeek → d3 đã chạy thật; màn Calling tiếp tục dùng controller demo sau khi chuyển dịch vụ.
- Tool AI chỉ đọc catalog qua adapter sandbox dùng chung với nghiệp vụ, không có quyền truy cập tài khoản hay tạo/hủy đơn. Kết quả tồn chỗ được ghi rõ `fixture-only`, chưa kiểm claim của đơn local; cần kiểm availability nghiệp vụ trước khi tạo đơn. API nghiệp vụ riêng có phiên bearer và đơn sandbox; chưa gọi đối tác hoặc thanh toán thật.

Xem [báo cáo triển khai](../docs/ai-build-status.md) và [plan](../docs/ai-build-plan.md).

## Cài đặt

Môi trường đã kiểm tra: Windows, Python 3.13.11, CPU ONNX. Không cần PyTorch/CUDA cho đường này.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.lock.txt
npm run ai:doctor
```

`requirements.txt` khóa dependency trực tiếp; `requirements.lock.txt` ghi toàn bộ phiên bản đã cài trên Windows/Python 3.13. Máy khác cần kiểm tra wheel tương thích. Venv/cache/models/output ở trong backend và bị Git bỏ qua.

Giữ key trong `backend/.env.local`. Tham khảo tên biến tại `config.example.env`; chép từng cấu hình cần dùng, không ghi đè file chứa key hiện có. Biến môi trường tiến trình được ưu tiên. Không đặt bí mật trong biến `VITE_*`.

## Chạy local

Hai terminal, cùng thư mục `mimi-ai/`:

```powershell
npm run backend
```

```powershell
npm run dev
```

Backend chỉ bind `127.0.0.1:8765`; Vite proxy `/api` tới backend. Origin WebSocket được phép là `http://localhost:5173` và `http://127.0.0.1:5173`. Đây là cấu hình local, không phải hướng dẫn public deployment.

- Mở app bình thường: giữ luồng demo hiện có.
- Mở `http://localhost:5173/?ai=local#home` khi dev: bật kết nối AI ở thanh MiMi.
- Hoặc đặt `VITE_MIMI_AI_ENABLED=1` ở môi trường frontend. Production cần reverse proxy hỗ trợ WebSocket `/api/session`; preview Vite chưa được cấu hình proxy.
- Chưa cấu hình model: giao diện báo AI chưa bật; không giả trả lời từ model.
- Các truy vấn hồ sơ/đơn/reminder được resolver hiện tại nhận diện vẫn xử lý local. Không tự gửi profile/orders/reminders trong payload AI; người dùng vẫn cần tránh nhập thông tin nhạy cảm vào yêu cầu gửi model.

Đóng trợ lý/đổi tài khoản hủy phiên và audio. Ngắt kết nối không tự gửi lại request để tránh gọi API lặp. Nhấn Ctrl+C để dừng server.

## Chuẩn bị voice

```powershell
npm run models:vad
npm run voice:smoke-vad
npm run models:codec
npm run models:tts
npm run voice:smoke-tts
npm run models:stt
npm run voice:smoke-stt
```

- Downloader pin revision và checksum trong `model-manifest.json`; không tải VieNeu gốc làm fallback.
- Quyền đọc riêng repo d3 đã hoạt động từ 29/11/2026; không cần bật quyền đọc mọi gated repo. Downloader dùng token local, chỉ tải revision đã pin rồi kiểm checksum. Không đổi key.
- Codec MOSS là dependency ONNX phụ trợ của d3. Cache riêng ở `backend/.cache/huggingface`; script pin ref offline `main` của dependency theo revision đã lưu vì SDK 3.8.3 dùng tên ref đó.
- `voice:smoke-vad` tạo `backend/artifacts/reference.wav` dài 6 giây từ nguồn gốc; ghi offset/checksum trong `backend/artifacts/vad-smoke.json`. Không sửa nguồn `E:/Donwload/MiMi_Voice.wav`.
- Worker TTS chạy offline, buộc ONNX d3 fp32, kiểm hash trước suy luận và yêu cầu decoder streaming thật. Không có decoder phù hợp thì báo lỗi thay vì gắn nhãn streaming cho audio batch.
- Mỗi yêu cầu TTS tạo subprocess để hủy native inference được chắc chắn. Đây là đánh đổi tăng thời gian nạp; chưa tối ưu worker giữ nóng khi chưa có benchmark d3.
- `voice:smoke-tts` xuất WAV và report khi đủ model. Số đo bao gồm nạp model, kiểm hash và nhịp truyền audio; không gọi đó là RTF suy luận thuần. Độ giống/ngữ điệu chờ người dùng nghe duyệt.

Bốn file mẫu và số đo nằm ở `backend/artifacts/tts/`. Lần chạy CPU hiện tại: audio đầu khoảng 5,02–5,88 giây, audio dài 2,24–4 giây/câu. Muốn bật endpoint TTS cho một phiên backend local, chạy `$env:MIMI_TTS_ENABLED='1'` rồi `npm run backend` trong cùng terminal. Riêng `turn.speak` không cần bật LLM trả phí; thử hội thoại micro cần bật cả STT và LLM như bên dưới. Mặc định TTS vẫn tắt; người dùng đã duyệt mẫu đầu tiên, chưa đánh giá voice end-to-end.

### Thử micro ở trợ lý AI local

VietASR là `dangvansam/viet-asr`, SDK `viet-asr==0.1.0`, checkpoint INT8 và SHA-256 nằm trong manifest. Worker chỉ dùng model đã xác minh ở `backend/models/vietasr`, `VIETASR_OFFLINE=1`, `download=false`; không lấy model embedded thay cho checkpoint đã pin. SDK phân đoạn bằng Silero, giải mã lại câu đang nói để cập nhật partial và chốt final; đây không phải encoder streaming có state tăng dần.

Để thử như cấu hình local đã chốt, không giới hạn số request DeepSeek, chạy trong terminal backend (đặt số dương thay -1 nếu cần benchmark hữu hạn):

```powershell
$env:MIMI_STT_ENABLED='1'
$env:MIMI_TTS_ENABLED='1'
$env:MIMI_ENABLE_PAID_API='1'
$env:MIMI_LLM_MAX_CALLS='-1'
npm run backend
```

Chạy frontend như trên, mở `http://localhost:5173/?ai=local#home`. Trên desktop, bấm **Hỏi MiMi ngay** trong card tím và cho phép micro. MiMi tự chốt câu khi VAD nhận người dùng ngừng nói, trả lời bằng giọng rồi nghe tiếp; không cần bấm Gửi sau mỗi câu. Trong phiên gọi, vùng slogan/mô tả hiển thị trạng thái, transcript và phản hồi trong cùng chiều cao; ngoài phiên giữ slogan gốc. Ô nhắn chữ ở cuối card, không mở thanh trợ lý phía dưới.

Khi LLM gọi `show_service` hợp lệ, Stinger mở UI Calling cũ; phiên AI được giữ ở App nên không mất micro/ngữ cảnh qua chuyển màn. Điều hướng **Gọi MiMi** vẫn mở màn Calling trực tiếp, với nút bắt đầu/kết thúc thoại khi bật AI. Bấm kết thúc hoặc Escape ở card để dừng; có thể nói **“MiMi, kết thúc cuộc nói chuyện”** khi đang ở lượt nghe. Phiên hiện nghe theo lượt: chốt câu → xử lý/đọc → nghe tiếp; chưa tự phát hiện người nói xen lúc audio đang phát. Nút Ngắt lời trong Calling hủy phản hồi và trở lại nghe.

Mỗi đoạn thu tối đa 29 giây để giữ giới hạn tài nguyên, nhưng người dùng không cần thao tác gửi: hết thời gian tự chốt. Khoảng lặng không có lời nói không gọi LLM. Không tự gửi profile/orders/reminders kèm audio.

STT còn nghe sai một số tên riêng (“MiMi”, “Cinestar”); chưa có benchmark giọng vùng miền/tiếng ồn. Không lưu micro của người dùng xuống file. File thử kỹ thuật tổng hợp và report riêng nằm ở `backend/artifacts/stt/` và `backend/artifacts/voice/`; không coi chúng là benchmark micro thật.

`node backend/run.mjs smoke-voice --live` thử một lượt bằng WAV tổng hợp qua cả ba lớp, yêu cầu opt-in trả phí và quota 1–3 request; không thu microphone. Mặc định STT/TTS và gọi trả phí đều tắt, không sửa key local.

## LLM và giới hạn gọi thật

Cập nhật theo yêu cầu 30/11/2026: bản local dùng `MIMI_LLM_MAX_CALLS=-1` để **không giới hạn số request AI**. Thiết lập này đã lưu trong `.env.local`; vẫn cần `MIMI_ENABLE_PAID_API=1` và key DeepSeek hiện có để bật gọi thật. `0` tắt gọi; số dương đặt quota hữu hạn khi benchmark. Các giới hạn timeout, kích thước dữ liệu, output/token và vòng tool vẫn là giới hạn từng tác vụ, không phải quota số lượt. Lệnh test/benchmark riêng vẫn yêu cầu quota dương để mỗi lần chạy có điểm dừng.

Khi bật bản test đang dùng:

```powershell
$env:MIMI_ENABLE_PAID_API='1'
$env:MIMI_LLM_MAX_CALLS='-1'
$env:MIMI_STT_ENABLED='1'
$env:MIMI_TTS_ENABLED='1'
npm run backend
```

Các đoạn quota hữu hạn bên dưới mô tả cấu hình mặc định/benchmark trước đó, không phải giới hạn bản local đã bật theo yêu cầu mới.

Mặc định chọn `MIMI_LLM_PROVIDER=deepseek`, `MIMI_LLM_MODEL=deepseek-flash`, nhưng tắt gọi thật bằng `MIMI_ENABLE_PAID_API=0`, `MIMI_LLM_MAX_CALLS=0`.

Hai ID được phép là `deepseek-flash` và `deepseek-v4-pro`, cùng dùng `DEEPSEEK_API_KEY`, non-thinking và giới hạn output 512 token. Không cần tạo key riêng cho Pro. Để gọi thật, đặt `MIMI_ENABLE_PAID_API=1` và quota hữu hạn cho tiến trình thử. OpenAI không được phép gọi dù key cũ còn trong file local.

**Quota là số request HTTP trên toàn tiến trình**, tính cả vòng tool, reset khi server khởi động lại. Không phải giới hạn tiền theo USD. Mỗi response bị giới hạn output, số tool và số vòng. Không tự retry lỗi provider. Dùng thêm giới hạn tài khoản của provider nếu cần kiểm soát chi phí thực tế.

```powershell
# Không chạy gọi thật nếu thiếu một trong các cấu hình bảo vệ.
node backend/run.mjs benchmark --live --compare --limit 1
```

Bộ tác vụ nằm ở `benchmarks/tasks.json`. `--compare` chạy cùng tác vụ với phiên mới cho mỗi model; quota HTTP dùng chung cả hai, tính cả vòng tool. Report ghi model thực tế, usage, lỗi, độ trễ và hash task/fixture. Đây là so sánh text trong cùng provider, chưa có STT/TTS, chưa tự chấm chất lượng hoặc suy ra giá tiền. Một lần chạy không đủ kết luận p95 hoặc chất lượng tương đương.

## Giao thức

WebSocket `/api/session`, JSON tối đa 20 KB/frame. Client gửi `version: 1`, `type`, `turnId` duy nhất trong cửa sổ chống lặp của phiên.

- `turn.text`: `text` 1–2000 ký tự.
- `turn.cancel`: hủy lượt tương ứng.
- `turn.speak`: câu TTS tối đa 500 ký tự, chỉ hữu dụng khi d3 sẵn sàng.
- `audio.start/chunk/end`: mono PCM s16le, 16 kHz, base64, sequence liên tục, tối đa 8192 byte/chunk và 30 giây audio/lượt. Khi bật STT, stream vào VietASR qua queue tối đa 64 chunk; quá tải báo lỗi và hủy. Khi chưa bật/chuẩn bị model, start trả `STT_CHECKPOINT_NOT_CONFIGURED`.

Server gửi `sessionId`, `turnId`, `sequence` đơn điệu, version và loại sự kiện. Audio output dùng `audioSequence` riêng, mono PCM s16le 48 kHz. Payload tool/UI phải qua kiểm tra; frontend không thực thi code từ model.

Idle connection bị giới hạn 60 giây; lượt đang xử lý timeout 60 giây. Client cần mở lại phiên sau khi mất kết nối. Tối đa 4 phiên local; không có xác thực production hoặc lưu lịch sử server bền vững.

## Kiểm tra

```powershell
npm run test:backend
npm run test:backend-server
npm run check
npm run test --workspace @mimi/frontend -- ai-session.spec.ts
```

`test:backend-server` khởi động server thật trên cổng loopback tạm, kiểm HTTP/WebSocket, rồi tự tắt. Không có API tính phí. Các test provider/frontend dùng fixture; không chứng minh chất lượng model thật.

Trên sandbox Windows hiện tại, Chrome/Vite và ONNX qua tiến trình Node cần quyền thực thi ngoài sandbox để kiểm thử. Đây là giới hạn môi trường kiểm thử; không cần đổi driver hoặc bảo vệ Windows.

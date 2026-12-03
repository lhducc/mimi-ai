# Tiến độ triển khai AI MiMi — cập nhật 30/11/2026

Cập nhật 03/12/2026 — frontend tài khoản/hồ sơ/lịch đã nối API backend. Xem [lịch cá nhân](personal-calendar.md) cho phạm vi, phiên xác thực, UI theo ngữ cảnh và giới hạn kiểm chứng. Các mô tả FE tài khoản chỉ dùng localStorage bên dưới là lịch sử trước thay đổi này.

## Hồi quy happy case và chuyển ngữ cảnh — 03/12/2026

Tìm phim/ngày trên các cinema sandbox phát một presentation chỉ đọc từ kết quả API qua WebSocket, chờ UI ACK trước khi xác nhận. UI hiển thị đúng phim, ngày, rạp và giờ đã kiểm tra; chọn một rạp mở bước suất, không tự chọn suất/ghế. Không hiển thị bộ chọn phim cũ phía dưới kết quả. Nguồn lỗi/thiếu dữ liệu được nêu rõ, không đổi sang ngày khác. Payload presentation do backend tạo, không có trong tool schema cho model tự điền.

Ý định “Tìm chuyến từ Thành phố Hồ Chí Minh đi Đà Lạt ngày mai” ưu tiên service bus, chặn chọn nhầm Cinestar Đà Lạt từ ngữ cảnh cũ. Chọn chuyến theo số trên UI hoặc giờ cụ thể đối chiếu ID hiện hành rồi mở sơ đồ, không chọn chỗ. VIP/phía phải ghi đè ưu tiên ghế đôi trước đó ngay lượt đầu. Highlands nhận size nhỏ/S/cỡ nhỏ, chỉ ánh xạ size được sản phẩm hỗ trợ; yêu cầu ghép nhiều thao tác vẫn qua executor đầy đủ, không bỏ đá/đường hoặc phần chọn ghế còn lại.

Kiểm chứng: `npm run check` đạt; toàn bộ backend đạt 325 ca, 1 skipped; 11 ca Playwright API/UI và 3 ca đơn vị FE (VIP, ghế đôi, alias size) đạt. Một hội thoại trình duyệt qua backend thật + DeepSeek + cinema/FUTA sandbox đạt lần lượt tìm Mẹ Mìn hôm nay → chuyển tuyến xe TP.HCM–Đà Lạt ngày mai → chọn chuyến số 2, chưa chọn chỗ; dùng đúng 4 model completions với trần 4. Evidence local: `artifacts/happy-case-live.json`, ảnh `artifacts/ui/cinema-live-search.png`; các file QA có thể tạo lại và không phải dữ liệu runtime. STT/TTS đã nạp lại, health báo sẵn sàng; đợt hồi quy này nhập text, chưa xác nhận lại mic người thật hoặc bao phủ mọi tổ hợp ngôn ngữ. Không kiểm thanh toán/phát hành vé production.

## QA voice cinema với sandbox — 02/12/2026

Đã sửa yêu cầu đầu tiên đến trước khi mount UI và tải catalog/showtime/ghế đúng chain trước khi áp dụng nguyên tử. Handler đang tải bị loại nếu người dùng chạm đổi bản nháp, hủy lượt hoặc đổi surface. Thêm `npm run backend:voice` để opt-in chạy PhoWhisper/DeepSeek/d3. Cinestar qua 3 lượt audio tổng hợp/micro ảo với model và UI thật; CGV qua 4 lượt text gồm đổi ngày; LOTTE qua một lượt text sau chỉnh prompt. Raw STT còn sai tên riêng; người dùng đã thử mic thật và xác nhận UI chạy đúng. Đã sửa CINESTAR viết hoa bị d3 đánh vần bằng cách chuẩn hóa riêng text TTS thành Cinestar; chờ nghe duyệt phát âm. Không phải benchmark hoặc xác nhận giao dịch thật. Xem [báo cáo QA và evidence](voice-cinema-qa-2026-12-02.md).


## Tích hợp cinema sandbox — 02/12/2026

Đã gộp main `46a0d58` với code MiMi mới, giữ sửa ngày/giờ rảnh, inventory gợi ý ghế, FUTA/Highlands và video. Sandbox cinema cùng seed-data, đặc tả, QA và báo cáo đã gom vào `../cinema/`; xem [hướng dẫn](../../cinema/README.md).

FE đọc API rạp/phim/suất/ghế/bắp nước qua proxy Vite; backend voice đọc catalog sandbox và kiểm ID live + context UI. Context WebSocket được giới hạn 128 KB (các message khác vẫn 20 KB) thay vì loại context cinema lớn. HTTP adapter/tool chạy ngoài event loop; kiểm lại context sau validation để không áp dụng action cũ. Calendar, inventory và gợi ý lấy từ surface đang mở. ID live không dùng suất/ghế fixture trong lúc API chưa có dữ liệu.

Đây là tích hợp **đọc dữ liệu sandbox**; FE tài khoản, lưu lựa chọn và thanh toán vẫn local. Chưa nối API giữ ghế/phát hành vé/thanh toán đối tác. Proxy Vite là dev; deployment cần reverse proxy HTTP/WebSocket tương ứng. Chưa kiểm micro người thật hoặc benchmark production trong lượt này.


## Kiểm chứng phục vụ phim product — 02/12/2026

Đã chạy hội thoại ghi âm Gia Huy qua microphone ảo → PhoWhisper local → DeepSeek → tool → UI ack → d3 local. Không inject transcript, response hoặc action vào các ca ghi hình. Luồng phim đã gợi ý D5/D6, đổi hàng E5/E6 rồi chọn sau đồng ý; xe đề xuất22:00 theo điều kiện tới nơi buổi sáng; nước điền bạc xỉuM/ít ngọt/ít đá/Nguyễn Huệ. Đây là các happy case có dữ liệu FE local, không phải benchmark mic người thật hoặc xác nhận tích hợp đối tác. Raw transcript giữ nguyên, còn lỗi tên riêng/âm tiếng Việt. Bản dựng được cắt khoảng chờ và ghi lại EDL, không dùng làm thước đo latency.

Kiểm tra code: npm run check đạt;133 backend tests đạt;2 FE tests trọng tâm Highlands và suggestion/selection cinema đạt. Chứng cứ và kịch bản tại video/docs/rebuild, raw voice trace tại video/public/voice-proof. Chưa kiểm toán mọi tổ hợp ngôn ngữ/catalog hoặc giao dịch thật.

## Điều kiện giờ rảnh và nhu cầu gà rán — 30/11/2026

Người dùng xác nhận Calling/PhoWhisper đã dùng ổn và yêu cầu sửa tự suy diễn chọn suất. `request_policy` phân biệt điều kiện giờ với lựa chọn/giao chọn rõ ràng; executor từ chối time hoặc nhảy ghế chưa chọn suất trong lượt chỉ nói giờ rảnh. Prompt yêu cầu gợi ý rồi chờ chọn; token có tool của các lượt này được giữ tới kiểm tool để không nói đã chọn trước. Local demo FE cũng kiểm điều kiện trước nhánh đọc giờ HH:mm, giữ lựa chọn đang có.

Nhu cầu ăn gà rán/gà chiên được tách đồ ăn khỏi đồ uống; lượt rõ gà rán không mở Highlands và không tự hứa đặt Jollibee. Trạng thái MiMi hiện tại: Jollibee đang phát triển, chưa có menu/đặt món. LLM được cung cấp trạng thái này, executor chặn UI tool sai dịch vụ; không xây/thêm catalog Jollibee trong thay đổi này. Chat chữ generic gà rán chuyển tới LLM thay vì trả lời tắt theo regex; TTS/phiên Calling giữ nguyên. Highlands qua “muốn uống nước” vẫn mở menu như trước.

Kiểm tra: npm run check đạt, 123 backend tests đạt, 22 FE voice/global/ai-voice và 8 ai-ui-actions đạt (4 fixture +4 DeepSeek thật). Ca browser thật mới mở Dune/Quốc Thanh ở bước suất, “rảnh sau20 giờ” giữ bước đó và không có action time, “chọn21:15” mới mở ghế. Bốn lượt DeepSeek riêng cũng kiểm giờ rảnh/chọn rõ/gà rán/uống nước; báo cáo private backend/artifacts/intent-policy-live.json. Không đổi STT, checkpoint, key hoặc layout. Đã áp dụng backend với PhoWhisper/cuda như trước.

Kiểm voice WebSocket thật với câu gà rán đã có PCM d3 và không phát UI action/proposal. Sau QA, chỉnh thêm prompt để không mời Highlands/vé khác thay nhu cầu đồ ăn khi người dùng chưa hỏi; DeepSeek riêng trả lời ghi nhận gà rán và giới hạn Jollibee, không nhắc Highlands, backend123 tests chạy lại đạt. Không biến việc nhận ý định đồ ăn thành tuyên bố Jollibee đã có nghiệp vụ đặt món.

## Bản thử PhoWhisper-small — 30/11/2026

Người dùng chấp nhận trade-off và yêu cầu thay PhoWhisper để test. Đã tải checkpoint vinai/PhoWhisper-small chính thức pin a86b604c346caf7148c37512eafe783a16420adb, chuyển local CTranslate2 INT8, chạy GPU RTX2050 qua venv riêng. Không fine-tune trọng số hoặc upload audio. Factory chọn backend bằng MIMI_STT_BACKEND; code mặc định VietASR giữ rollback. Silero chốt lượt, input.end đến UI trước khi chép cả câu; PhoWhisper chưa có chữ tạm streaming. TTS/LLM và UI giữ nguyên.

Đã đo bằng worker thật, giữ test chưa dùng. Dev12 cùng giọng: raw normalized WER25,86% (VietASR) so với23,28% (PhoWhisper bản cuối no-repeat-ngram3); mean thời gian từ endpoint đến transcript102,90ms so với291,31ms. Phép thử trước chống lặp có WER21,55% nhưng đầu ra lặp dấu câu, không phải bản đang chọn. Số liệu feed file nhanh, chưa phải latency micro/LLM/TTS hay bằng chứng thống kê. MiMi ở dev2/2 nhận được, Highlands ở dev vẫn sai, Jollibee ở train vẫn sai; chưa giải quyết dứt điểm tên riêng.

104 backend tests đạt, gồm checksum/cách chọn worker riêng, giữ âm đầu, silence không decode, input.end một lần trước final và bỏ chunk đang trên đường khi đã endpoint. Chi tiết cài đặt/pin/rollback/giới hạn ở backend/README.md. Model/source/venv/report nằm ngoài Git; chưa thay base VietASR gốc.

Đã bật localhost8765 với phowhisper/cuda; DeepSeek Flash thinking tắt và d3 giữ nguyên. WebSocket end-to-end thật dùng WAV train-contrast-01 feed đúng nhịp: transcript “mình đang ở nhà.”, LLM phản hồi và d3 phát PCM, không lỗi. Từ input.end đến final transcript khoảng379,5ms, đến audio đầu khoảng1782,4ms trong một lượt; đây là tín hiệu endpoint sau khoảng nghỉ, không phải thời điểm âm tiết cuối. Báo cáo private export/phowhisper-e2e.json. Backend health công bố sttBackend; người dùng cần tải lại FE sau đổi server. Chưa có kiểm thử micro người thật trực tiếp sau đổi model.

Kiểm cuối: npm run check đạt; browser ai-voice/global-assistant/ai-ui-actions có18 đạt và3 live UI opt-in skip. Phép thử WAV end-to-end ở trên dùng DeepSeek/TTS thật riêng; không gộp nó thành ba live UI đã skip. Health xác nhận cả PhoWhisper và TTS đang loaded để người dùng test.

## Thử decoder hotwords: chưa đạt cả ba tên — 30/11/2026

Người dùng tiếp tục báo MiMi/Highlands/Jollibee không được STT nhận đúng. Đã kiểm thử cùng trọng số VietASR bằng Sherpa trong môi trường riêng, không đổi backend đang chạy. Tên MiMi cải thiện ở tập train/dev, nhưng Highlands/Jollibee vẫn không được phục hồi trong các bản thu được thử; ưu tiên quá mạnh gây lặp tên. Không triển khai decoder mới vào Calling và không báo đã sửa xong STT. Chi tiết cấu hình, cách chấm (raw và tương đương cách viết Mi Mi), số mẫu và giới hạn ở backend/training/README.md. Giữ test chưa dùng, không gửi audio lên cloud. 99 backend tests đạt sau thêm công cụ benchmark và kiểm đường token/chấm tên.

## Hồi quy lời gọi “hello MiMi” — 30/11/2026

Người dùng báo STT hiện “Hello nghe mày”. Gợi ý cũ chỉ phủ My/Mi trong lời chào tiếng Việt, chưa phủ trường hợp này; transcript hiển thị vẫn là raw nên không thể coi lớp context đã sửa chính STT. Bổ sung gợi ý MiMi cho đúng câu ngắn `hello nghe may` sau chuẩn hóa, dựa trên xác nhận của người dùng; không mở rộng sang “hello, nghe mày nói chuyện” hoặc thay từ mày/mình nói chung. Thêm ngữ cảnh chào hello/hi trước My/Mi. Không thay transcript, trọng số hay dataset train/dev/test.

97 test backend đạt. DeepSeek thật với nguyên văn “Hello nghe mày” đáp “Chào bạn, MiMi đây…” và không mở tác vụ. Đây là kiểm cách hiểu lời chào từ text STT báo lỗi, chưa phải bằng chứng VietASR chép đúng audio tiếng Anh. UI sẽ tiếp tục hiện raw để giữ khả năng đối chiếu; giới hạn nhận giọng gốc vẫn còn.

## Giữ VietASR, hỗ trợ tên riêng theo ngữ cảnh — 30/11/2026

Người dùng thu xong 83 câu s01, bỏ train-cinema-06: 59 train/12 dev/12 test, 342,18 giây. Đã xuất và lưu snapshot manifest/hash; không upload audio hoặc đưa lên Git. Raw dev WER chuẩn hóa 25,86%, CER 20,32% (chưa quy đổi chữ số/cách đọc số); giữ test chưa đánh giá. Chưa fine-tune trọng số vì chưa xác minh được checkpoint trainable tương thích; người dùng chọn tiếp tục giữ VietASR.

Lớp stt_context tạo gợi ý tên từ catalog, giữ nguyên user text/raw STT, truyền trong system context của lượt LLM hiện có. Gợi ý tên gần đúng hoặc mất âm cần xác nhận, executor chặn thao tác UI cho lượt chưa rõ; không đổi “mình” hoặc tự phục hồi từ bị mất hoàn toàn. Alias lỗi quan sát từ train được giới hạn theo ngữ cảnh/tên còn tồn tại. Catalog đổi phim/rạp không bị khóa theo 84 câu thu. Trên dev cùng người đọc: ứng viên phủ 7/13 mention catalog so với 3/13 khớp trực tiếp, không có ứng viên ngoài mention chuẩn trong phép đo nhỏ này. Đây không phải cải thiện raw WER hoặc tỷ lệ đặt vé thành công.

96 backend tests và npm run check đạt. Ba lượt DeepSeek riêng đúng phản hồi gọi tên/hỏi lại/không nhầm số lần; 7 ca ai-ui-actions đạt gồm 3 lượt DeepSeek thật kiểm xe, rạp/phim/suất và khám phá phim. Backend localhost8765 đã khởi động lại với DeepSeek Flash, STT/TTS bật, quota local -1 như trước, áp dụng cả cache câu voice cố định. Chưa kiểm lại bằng micro người thật. Chi tiết/báo cáo riêng ở backend/training/README.md và backend/data/stt-training/export.

Smoke TTS qua WebSocket thật, cùng câu cảm ơn public hai lượt: sau worker cold, audio đầu 8201,3 ms; cache hit 1,3 ms, cùng 18 chunk. Đây là một mẫu cold/cache, không phải benchmark trung bình hoặc độ trễ trả lời LLM. Báo cáo local `export/tts-cache-smoke.json`; không có upload audio hoặc gọi LLM ở phép thử này.

## Chuẩn bị fine-tune STT — 30/11/2026

Người dùng yêu cầu fine-tune trọng số STT và xác nhận chưa có audio người thật/transcript, chọn chuẩn bị bộ thu. Đã kiểm thư mục VietASR local: chỉ encoder/decoder/joiner INT8 ONNX + tokens/record pin, không có checkpoint trainable; nguồn Hugging Face đang công khai cùng dạng INT8. Chưa tìm thấy recipe/checkpoint train tương thích, không thay model hoặc cài training dependency vào venv inference. Máy có RTX 2050 4 GB; chưa xác nhận cấu hình huấn luyện khả thi và chưa thuê GPU.

Đã dựng recorder localhost:8770 riêng khỏi UI sản phẩm: 84 câu (60 train/12 dev/12 test), có tên riêng và câu đối chứng “mình”. Micro chỉ mở khi bấm sau đồng ý lưu local; nghe lại + xác nhận transcript mới lưu WAV PCM16 mono16 kHz. Audio và manifest giữ ở backend/data/stt-training (ignore Git), không upload cloud. Retake giữ file cũ; exporter dùng lần mới nhất theo speaker/prompt, chặn trùng audio/nhãn giữa splits. Có lệnh đo raw baseline WER/CER bằng model hiện tại, không sửa catalog trước khi chấm; chưa có audio người thật nên chưa có baseline/delta huấn luyện.

Kiểm tra collector/dataset bằng dữ liệu tổng hợp trong thư mục tạm riêng, không đưa vào dataset người dùng; 87 backend tests đạt, 2 bài browser recorder đạt (micro giả, kiểm consent/playback/review/save và mobile), JS syntax đã kiểm. Công cụ này là chuẩn bị dữ liệu, **chưa chạy fine-tune và chưa có model STT mới**. Hướng dẫn đầy đủ tại backend/training/README.md.

## Hỏi danh sách phim trước khi chọn — 30/11/2026

Câu “Có những bộ phim nào đang được chiếu” và các biến thể khám phá được tách khỏi đặt vé: đọc catalog cinema trước, giới thiệu phim rồi hỏi sở thích, không yêu cầu sẵn tên phim/rạp hoặc tự mở/đổi UI. Tool trong lượt khám phá chỉ gồm catalog/cinema_sessions; proposal/action không được yêu cầu bị chặn ở executor. Không áp dụng giới hạn này cho yêu cầu đặt/mua vé hoặc chọn ghế. Dữ liệu vẫn là danh mục sandbox, không được khẳng định lịch chiếu thực tế của đối tác.

Backend 81 test đạt; npm run check đạt. Browser thử đúng câu trên Home với DeepSeek thật đã liệt kê Dune, Những mảnh ghép cảm xúc 2 và Deadpool, không phát proposal/action hoặc rời Home. Cả 7 ca ai-ui-actions đạt trong lượt chạy có opt-in: 4 fixture + 3 gọi thật, giữ các kiểm tra thao tác xe/cinema trước đó. Không thay model, trọng số STT hoặc key.

## Hội thoại cập nhật UI theo context — 30/11/2026

Calling có tool `update_ui`, không còn chỉ mở màn: xe đổi điểm đi/đến/ngày/số khách, tìm chuyến và chọn chuyến/chỗ/xem lại; cinema chọn rạp/phim/suất/ghế/số người và xem lại; Highlands cập nhật số lượng món/cách nhận/xem lại. Controller dùng chung state với thao tác bấm; UI context chỉ gửi các ID/lựa chọn và revision, không gửi profile/token/địa chỉ giao hàng. Client kiểm schema, catalog, chỗ và thứ tự bước; server chờ ack áp dụng trước khi LLM xác nhận. Context cũ, action sai, thao tác sau hủy hoặc lựa chọn hết chỗ không ghi đè trạng thái mới. Không thêm tool tạo đơn/thanh toán. FE vẫn localStorage, chưa nối API nghiệp vụ.

Đối chiếu tên theo catalog bằng chuẩn hóa dấu, alias và khớp tên đặc trưng duy nhất; “Lạc Quốc Thanh”/“Cinetar Quốc Thanh” → Cinestar Quốc Thanh, Sài Gòn/TP HCM/Hồ Chí Minh → tên catalog. Nhiều ứng viên thì hỏi lại. Raw transcript được giữ nguyên: **chưa fine-tune hoặc đổi trọng số VAD/STT**, chưa benchmark cải thiện WER giọng người thật. Đây là cải thiện hiểu thực thể sau STT, không phải tuyên bố STT đã nghe đúng mọi từ. Tool tra chuyến dùng cùng bộ chuẩn hóa; chiều Đà Lạt → TP. Hồ Chí Minh cập nhật form nhưng hiển thị không có chuyến sandbox, không đổ lỗi ngày xa.

Đã kiểm thử DeepSeek thật bằng nhập chữ trong browser: hai lượt điền Đà Lạt → Sài Gòn/ngày/số khách rồi đổi 2 → 3 khách mà giữ ngày; một lượt dùng “Lạc Quốc Thanh” chọn đúng Cinestar Quốc Thanh/Dune/20:30/hai người và mở sơ đồ ghế trống. Các lần này không thu mic, không tạo đơn và không đổi model/key. Bài cinema đầu phát hiện model chọn step=times dù đã chọn giờ; đã sửa quy tắc tiến bước và retest đạt. Ảnh QA: artifacts/ui/ai-live-bus-form.png, ai-live-cinema-selection.png.

Kiểm tra: npm run check đạt; backend 71 bài đạt; nhóm FE session/action/voice/đa dịch vụ 32 bài fixture đạt, thêm 2 bài UI DeepSeek thật đạt (34 ca riêng biệt). File ai-ui-actions.spec.ts có 4 ca fixture và 2 ca gọi thật opt-in bằng MIMI_LIVE_UI=1. Giữ nghe theo lượt/half-duplex; chưa thêm tự ngắt lời bằng giọng khi TTS đang phát. Lời lập kế hoạch trước tool trong tác vụ UI được giữ lại, không phát như xác nhận; khi UI đã ack, phản hồi tiếp tục streaming. VAD/STT/d3 và DeepSeek Flash giữ nguyên.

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

## Context-aware cinema — 02/12/2026

Đã thêm góc nhìn giá, chỗ trống, giờ chiếu/kết thúc, ghế liền nhau và ba phương án ghế đánh số. FE tính dữ liệu từ API; model dùng cùng snapshot qua UI acknowledgement. Xem ngày khác không đổi booking; chọn phương án bằng giọng/chạm áp dụng cùng danh sách hiện hành, đổi scope loại phương án cũ. Chỉ triển khai cinema; FUTA/Highlands chờ tích hợp và test. `npm run check` đạt, backend 142 tests đạt; AI UI 11 đạt/4 live opt-in cũ skip, booking/Calling 28 đạt. Live Cinestar + DeepSeek Flash năm lượt text đạt; chưa phải benchmark hai model hoặc production. Chi tiết: [cinema-context-aware.md](cinema-context-aware.md).

Live thoại tổng hợp context-aware cũng đạt năm lượt qua micro ảo/PhoWhisper/DeepSeek/d3, chọn đúng phương án 2 E6/E7; không có lỗi, tất cả action được UI xác nhận. Chưa thử lại mic người thật với phần mở rộng này.

## Tiếp tục sau backend nghiệp vụ — 29/11/2026

- Tool AI chuyển sang đọc catalog, phiên cinema và chuyến xe qua `business.sandbox.Sandbox`, cùng adapter mà nghiệp vụ dùng để báo giá. Không đọc SQLite/tài khoản hoặc tạo/hủy đơn qua AI.
- Bỏ bản logic lịch/ghế/chuyến bị lặp trong tool. Đầu ra đánh dấu `availabilityScope: fixture-only`, `reservationChecked: false`; hướng dẫn LLM không hứa giữ/còn chỗ khi chưa qua kiểm availability nghiệp vụ.
- Test kiểm tra dữ liệu tool khớp adapter nghiệp vụ cho các phim/rạp/suất và ba catalog. Tổng 31 test backend hiện tại đạt (bao gồm nhóm nghiệp vụ mới trong repo); `npm run check` đạt.
- Kiểm tra lại browser: trang d3 vẫn yêu cầu “Agree and access repository”, nêu rõ chia sẻ email chính/username với tác giả. Đang chờ xác nhận cụ thể của người dùng trước bước đó; chưa thay quyền token hoặc tải được d3.


## Chốt rạp/phim phải chuyển bước thật — 03/12/2026

Sửa CinemaBookingSurface: theater/movieId/time tạo bước tối thiểu movie/time/seat kể cả ID lặp hoặc model gửi step=theaters cũ. Chỉ đổi step không kèm lựa chọn vẫn cho quay về picker trước. Chọn rạp nạp catalog cần thiết và bỏ movieId không thuộc chuỗi mới; không tự chọn giờ/ghế. Session nhận diện lựa chọn rạp rõ từ tên chi nhánh catalog (Quốc Thanh/Sinh Viên), kết hợp phim/ngày đã biết trong UI hoặc truy vấn tìm rạp, áp dụng patch đã validate và chờ UI ACK trước lời đáp. STALE_UI_CONTEXT do surface vừa mount/tải catalog được thử lại trên revision mới tối đa3 lần, không cần gọi LLM để lặp tool. Nếu lựa chọn chưa hiện trên bước đúng thì navigation_error chặn lời xác nhận.

Với yêu cầu chỉ chốt rạp/phim đã áp dụng đủ, lời xác nhận lấy trực tiếp từ snapshot bước thật (không phát sinh request LLM) để tránh lặp tool hoặc phát cú pháp gọi tool thành lời. Yêu cầu kèm giờ/ghế cụ thể vẫn đi các tool/guard tương ứng; trường hợp tên không nhận diện chắc vẫn hỏi/tra bằng AI, không tuyên bố hiểu mọi câu nói. Không suy việc mở bước thành giữ chỗ/đặt vé.

Backend306 passed,1 skipped, npm run check đạt. Browser thật + API cinema sandbox: chọn Sinh Viên từ Home mở Phim; “Mình chốt phim Mẹ Mìn ở Quốc Thanh hôm nay… chưa chọn suất hay ghế” mở Suất ngày03/12 với18:15, ghế trống. Test replay qua websocket giả lập xác nhận cùng ID/chuyển rạp/step mặc định cũ vẫn tiến bước, bước quay lại riêng vẫn hoạt động. Test backend có ACK stale rồi thành công và chặn bước chưa hiện. Evidence artifacts/cinema-navigation-live.json và artifacts/ui/cinema-live-navigation-times.png. Các lượt QA trước sửa từng chạm quota và một lượt DeepSeek phát DSML khi không có tool; đường xác nhận cuối không còn phụ thuộc model, lượt cuối không có llm.usage. Chưa kiểm mic người thật.

## Tra cứu phim/ngày xuyên rạp và mã ghế xe theo tầng — 03/12/2026

Thêm cinema_find_showtimes đọc API tất cả chuỗi, đối sánh phim theo tên chuẩn hóa hoa/thường/dấu để dùng movieId riêng của mỗi chuỗi, lọc đúng ngày Việt Nam và suất chưa bắt đầu/chưa soldOut. Không giới hạn theo rạp đang mở. Đọc đồng thời tối đa6 rạp, dùng cache adapter hiện có; trả complete/unavailableTheaters để phân biệt không có suất với chưa lấy được API. Tra cứu không chọn rạp, giữ ghế hoặc đặt vé. Không có bộ đo khoảng cách và chưa lọc thành phố tự động khi người dùng chỉ nói “rạp nào”.

Session giữ yêu cầu movie/date cho lượt “rạp khác”, hỗ trợ hôm nay/ngày mai và ngày dd/mm hoặc ISO được nói rõ. Câu “chỉ tìm, chưa chọn rạp” không làm mất ngày. Câu tìm phim/ngày được chuẩn bị kết quả từ backend trước khi model trả lời; không dùng lịch rạp hiện tại thay kết quả tìm toàn chuỗi. Chặn update_ui tự đổi ngày hoặc chọn tuple rạp/phim/suất ngoài kết quả; lời trả ngày/giờ sai được yêu cầu sửa trước khi phát. Tool vẫn nhận truy vấn phim/ngày không được parser nhận ra, không tuyên bố hiểu mọi cách diễn đạt.

Thêm bus_lookup_seat đối chiếu code/number + deck label + row tùy chọn từ snapshot chuyến đang mở. FE bổ sung seatDecks và passengerCountMode=seats. A2 khớp A02 cùng tiền tố, số2 có thể khớp mã số hoặc hậu tố; nhiều tầng cùng số thì báo mơ hồ, không suy A=tầng dưới. Không thấy tầng/ghế hoặc đã bị đặt thì trả lỗi rõ. Session chuẩn bị kết quả cho câu chỉ định ghế và chặn model chọn sai ghế/tầng trước khi gửi action; không bắt số ghế hiện chọn bằng count mặc định ở chế độ đếm theo ghế. Việc chọn vẫn phải qua UI ACK và giữ/quote phía API khi tiến bước.

Kiểm backend304 passed,1 skipped gồm rạp đang mở chỉ có ngày mai nhưng rạp khác có hôm nay, ID cùng phim khác chuỗi, tên viết hoa/thường, API một rạp mất kết nối, giữ phim/ngày qua follow-up, chặn sai ngày trước text/UI, ghế số2 mơ hồ, A2/A02, mã02 trên xe45 chỗ, sai tầng/ghế đã đặt và Session sửa thao tác sai. npm run check đạt.

Smoke DeepSeek thật với API sandbox và Session QA (UI ACK giả lập, không browser/mic người thật): tìm Mẹ Mìn hôm nay ra suất các rạp khác; lượt tìm rạp khác sau sửa giữ đúng 03/12 và loại Cinestar Sinh Viên; ghế số2 tầng dưới chọn đúng A02 theo inventory chuyến Đà Lạt. Evidence artifacts/search-scope-live.json. Tổng đợt QA này8 completion trả phí,164729 token; có lượt lỗi stdout Windows và lượt follow-up chưa đạt trước khi sửa dedup tên phim. Các test tổ hợp khác dùng provider giả lập, không gọi AI trả phí.

## Gợi ý theo loại ghế và phía sơ đồ — 03/12/2026

CinemaLens/update_ui bổ sung seatKind=vip/standard/any và seatSide=left/right/center/any, chỉ dùng với contextView=seats. Session giữ điều kiện theo lời người dùng, truyền sang phương án mới kể cả model quên gửi; yêu cầu mới về VIP/phía phải phải cập nhật lens trước khi nói về phương án. Chỉ gợi ý, không thay ghế đang chọn. UI lọc loại ghế và nửa trái/phải của từng hàng theo số cột trên sơ đồ nhìn lên màn hình, loại occupied và ô không đủ điều kiện; xếp hạng trong tập phù hợp, không nới điều kiện khi không có cụm. Nhãn lý do và trạng thái trống nêu loại/phía đang lọc. Chưa phải mô hình góc nhìn thực tế hoặc lối đi của rạp.

DeepSeek thật + cinema sandbox kiểm nguyên câu “Hãy cho mình phương án khác mình không thích ngồi giữa phòng mình thích ngồi ghế vip nhưng hướng về phía bên phải”: UI phát lens VIP/right, trả E9–E10, F9–F10, E7–E8 từ inventory thật; test đối chiếu từng mã thuộc VIP, AVAILABLE, số ghế lớn hơn trung điểm hàng, giữ H3 đang chọn. Kiểm panel mobile390 tại artifacts/ui/cinema-vip-right-mobile.png, evidence artifacts/calendar-live/cinema.json. Hai test thuật toán FE đạt cho VIP/right/hết chỗ/khác loại/ghế đôi. Backend297 passed,1 skipped; npm run check đạt. Kiểm text qua AI thật, chưa kiểm mic người thật.

## Chọn mã ghế không phụ thuộc số người — 03/12/2026

Phân biệt “Chọn giúp mình ghế H2” với giao tìm phương án nhóm: không hỏi số người trước khi chọn mã cụ thể, không suy nhóm từ H2 và giữ nhóm đã biết. Lượt chọn cụ thể kết thúc trạng thái chờ trả lời số người. Nếu model gọi nhầm tool tìm nhóm/contextView thì trả EXPLICIT_SEAT_SELECTION_REQUIRED để sửa sang seats trước khi hỏi lượng người. Schema/inventory/UI ACK vẫn kiểm mã ghế và khả dụng, chưa đồng nghĩa giữ/đặt vé.

Unit kiểm không biết số người và nhóm5 đều chọn H2 được, không mất nhóm5; câu hỏi gợi ý vẫn đi luồng tư vấn. DeepSeek thật + cinema API: sau “nhóm mình đi năm người”, câu nguyên bản “Chọn giúp mình ghế H2” thực hiện seats=[H2], xác nhận ghế đôi hai chỗ và nhóm5 còn thiếu3 chỗ, không hỏi lại số người. Evidence artifacts/calendar-live/cinema.json. Kiểm bằng text, chưa mic người thật.

Bổ sung kiểm lời đáp với nguyên câu lỗi “hệ thống chưa ghi nhận số người là hai… muốn ngồi ghế đôi H2 hay H4 cạnh H3”: khi partySize đã biết, chặn khẳng định hệ thống chưa ghi nhận hoặc yêu cầu xác nhận lại số người; khi H3 đủ sức chứa, chặn mời thêm ô bên cạnh dù không dùng từ “thêm”. Yêu cầu chọn mã ghế cụ thể cũng chặn câu hỏi “mấy/bao nhiêu người/ghế” trước text/TTS. Model được yêu cầu sửa lời từ snapshot, không sửa UI để hợp thức hóa câu nói.

## Mở dịch vụ trước khi hỏi dữ kiện — 03/12/2026

Session phát ui.proposal và chờ context/catalog trước lần gọi model đầu cho yêu cầu đặt vé xe, đặt vé phim, đặt nước/đồ uống rõ nghĩa. Không cần tuyến/ngày/rạp/món để mở form. Không mở lại form mặc định khi model gọi lặp show_service, giữ bản nháp/bước đang có. Bổ sung biến thể “đặt cho mình vé xe”, “chưa biết…” và “chưa chọn rạp/ghế…” không phủ định ý đặt dịch vụ; yêu cầu phủ định hoặc nhiều dịch vụ vẫn không tự chọn một.

DeepSeek thật qua Home, chỉ nhập “Đặt vé xe”, “Đặt vé phim”, “Đặt nước”: ba test đạt, ui.proposal đúng dịch vụ xuất hiện trước llm.usage, rồi tiếp tục dùng API sandbox cinema/FUTA/Highlands. Tài khoản/database QA tách biệt, không gửi thông tin tài khoản người dùng. Backend294 passed,1 skipped; npm run check đạt.

## Giữ sức chứa sau khi chọn ghế đôi — 03/12/2026

Bổ sung selectedSeatDetails (id/kind/capacity) từ inventory đang mở vào snapshot cả sau khi lens/phương án bị xóa. Backend tính riêng số ô và tổng số người chứa được, so với số người đã xác nhận mỗi vòng model. H3 capacity=2 cho nhóm hai người tạo enoughForParty=true và additionalPeopleCapacityNeeded=0; thiếu dữ liệu không suy sức chứa từ tên hàng. Bộ kiểm lời đáp chặn đề nghị thêm H2/H4 hoặc thêm ghế khi đủ chỗ, yêu cầu model sửa trước text/TTS. Không thay lựa chọn để hợp thức hóa lời đáp.

Kiểm câu lỗi người dùng cung cấp, kiểm giữ sức chứa khi không còn options và kiểm Session loại lời sai trước khi phát. Backend279 passed,1 skipped. DeepSeek thật + API sandbox qua Calling, hỏi tiếp sau chọn H3: “Mình đi với người yêu là hai người. Ghế đôi vừa chọn đã đủ cho tụi mình ngồi cùng nhau chưa, hay cần chọn thêm ghế?” trả lời H3 đủ hai người, không cần thêm, không phát ui.action và giữ UI hai chỗ. Evidence artifacts/calendar-live/cinema.json. Kiểm bằng văn bản qua luồng AI thật, chưa kiểm mic người thật.

## Cặp đôi và số người khi tư vấn ghế — 03/12/2026

Sửa xung đột giữa parser số người, phương án ghế và bộ kiểm lời đáp. Câu ngôi thứ nhất đi với người yêu/bạn gái/bạn trai/vợ/chồng được hiểu là hai người khi không có phủ định, giả định hoặc nhóm đi thêm; số lượng nói rõ vẫn ưu tiên. “Chưa chọn ghế” không phủ định số người. Session giữ ưu tiên ghế đôi trong phiên cinema và chuyển sang ghế liền nhau khi khách yêu cầu. Schema update_ui có seatPreference=couple/adjacent trong contextView=seats cho partySize=2. Gợi ý đọc đúng ô kind=couple, capacity=2, chưa occupied; nếu không có thì trả phương án ghế đơn liền nhau. Mỗi phương án có capacity/kind để một ô ghế đôi được kiểm là hai người khi chọn optionIndex; lời đáp không còn chặn ghế đôi thật như ghế đơn bị gọi sai tên. Gợi ý không chọn/giữ/đặt ghế.

Kiểm backend 277 passed, 1 skipped; kiểm riêng thuật toán FE ghế đôi/ghế đã đặt/fallback/nhóm khác đạt. npm run check đạt. DeepSeek thật qua Calling + API cinema sandbox, database QA tách biệt: hỏi “Mình đi với người yêu… chỉ gợi ý, chưa chọn ghế”, nhận ba ô đôi hàng H, sau đó “Chọn phương án số một” áp dụng một ô cho hai chỗ. Test kiểm panel desktop/mobile390 và lựa chọn qua giọng dạng văn bản; chưa kiểm mic người thật. Bằng chứng artifacts/calendar-live/cinema.json. Hai bài UI fixture cũ ai-ui-actions desktop/mobile chưa chạy qua vì fixture không đăng nhập, không tìm thấy MiMi bên bạn; không coi đó là lỗi đã giải quyết trong thay đổi này.

## Kiểm tra suất sát giờ trước khi chọn — 03/12/2026

Session dùng giờ Việt Nam hiện tại cho mỗi lượt AI và kiểm tra độc lập ở backend trước update_ui hoặc show_service mở ghế. Suất còn dưới 30 phút yêu cầu cảnh báo số phút còn lại và xác nhận ở lượt người dùng tiếp theo; xác nhận chỉ áp dụng đúng rạp/phim/ngày/giờ. Suất đã bắt đầu bị chặn. Mốc 30 phút là khoảng đệm lập kế hoạch, chưa phải ETA đường đi; không khẳng định không kịp khi chưa có dữ liệu tuyến đường. Phạm vi là thao tác do AI thực hiện, chưa thêm hộp cảnh báo cho chọn tay.

Kiểm thử hồi quy cố định 10:03 → 10:05 xác nhận không phát ui.action trước cảnh báo và chỉ phát sau lượt xác nhận. Bao phủ đổi phim/rạp/suất, phủ định, xác nhận cùng lượt và suất đã bắt đầu. Toàn bộ backend: 268 passed, 1 skipped. npm run check đạt. Bài kiểm thử Session dùng provider giả để kiểm tra chốt backend, chưa kiểm giọng mic người thật hoặc chất lượng câu nói từ DeepSeek cho ca này.

## Phát âm LOTTE — 03/12/2026

Đầu vào TTS d3 chuẩn hóa từ LOTTE (không phân biệt hoa/thường, theo ranh giới từ) thành “lót te”. Giữ nguyên transcript, tên catalog và nội dung UI. Không áp dụng cho chuỗi ghép như LOTTEWORLD, XLOTTE hay LOTTE123. Kiểm thử hồi quy TTS cache/normalization đạt 7 ca. Đã tổng hợp mẫu giọng local tại backend/artifacts/tts/lotte-pronunciation.wav để người dùng nghe; chưa xác nhận cảm nhận giọng bằng người nghe. Backend voice được nạp lại để áp dụng.


## Gợi ý rạp theo địa chỉ, bỏ thiên vị chuỗi — 03/12/2026

Catalog cinema bỏ cắt 30 rạp theo thứ tự Cinestar/CGV/LOTTE, giữ đủ rạp và địa chỉ, thứ tự tên chỉ để liệt kê. Khi câu hỏi rạp gần khu vực, backend tra lại toàn bộ địa chỉ ba chuỗi, không giới hạn theo branchId đang chọn. Context CinemaLocation chứa địa chỉ khớp khu vực và quy tắc không khẳng định khoảng cách/độ gần khi chưa có điểm xuất phát cụ thể. Đối sánh khu vực là từ khóa địa chỉ chuẩn hóa dấu, chưa phải định tuyến hay phép đo khoảng cách GPS.

Đã kiểm DeepSeek thật qua Calling khi UI đang chọn Cinestar, hỏi nguyên câu “Mình ở Thủ Đức thì rạp nào gần mình?”. Model nêu CGV Gigamall (Phạm Văn Đồng), CGV Vincom Thủ Đức (Võ Văn Ngân), LOTTE Cinema Thủ Đức (QL1A, Linh Xuân), hỏi phường/đường/mốc để thu hẹp, không đổi lựa chọn UI. Bằng chứng tại artifacts/calendar-live/cinema.json. Backend đạt 264 test, 1 skip; npm run check đạt. Đã nạp lại backend voice local. Phạm vi kiểm vị trí bằng chữ, chưa đo đường đi hoặc GPS người thật.

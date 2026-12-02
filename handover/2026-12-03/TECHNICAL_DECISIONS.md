# MiMi — Technical Decisions

Nền bàn giao: **`43023997d5564946410685360b7c5133044dc778`**, 03/12/2026. Đường dẫn tính từ gốc repo. Mục này chỉ gán lý do khi có tài liệu/test/lịch sử hỗ trợ; cấu trúc code tự nó không chứng minh phương án đã được bàn hoặc bị loại.

## 1. LLM là adapter, nghiệp vụ và UI do MiMi kiểm soát

- **Bài toán:** lời nói/tool/UI có thể khác trạng thái; model có thể đề xuất ID không tồn tại hoặc coi gợi ý là lựa chọn.
- **Lựa chọn hiện thực:** provider tạo tool arguments; `ui_actions.py` và FE parser kiểm field/runtime; surface sở hữu state và trả ACK; Session đọc context mới trước phản hồi tiếp. Catalog/tool dùng nguồn cùng UI. Tính giá/xếp hạng nằm trong code và đối tác, không để LLM tự tạo.
- **Lý do có nguồn:** `mimi-ai/docs/voice-architecture.md`, `architecture.md`, `cinema-context-aware.md` yêu cầu MiMi sở hữu điều phối và dữ liệu đối tác làm chuẩn.
- **Trade-off:** nhiều vòng API/ACK và guard phức tạp; model đúng chưa đủ nếu UI/guard sai. Chưa có ablation chứng minh đóng góp riêng của kiến trúc.
- **Chưa xác minh:** không có ADR đầy đủ so sánh framework agent, workflow engine hay các kiến trúc thay thế. Không nói nhóm đã thử và loại mọi phương án đó.

## 2. DeepSeek Flash/Pro, loại OpenAI khỏi runtime

- **Bằng chứng:** `config.py` allowlist hai model; `providers.py` dùng DeepSeek, `thinking=disabled`; `model-manifest.json`; `voice-architecture.md` ghi OpenAI bị loại theo yêu cầu người dùng.
- **Phương án có nhắc:** mở rộng provider sau này là ranh giới thiết kế; không phải tích hợp hiện tại. Flash/Pro đã được so sánh sơ bộ, không phải bằng chứng thay model bất kỳ đều không giảm chất lượng.
- **Lý do:** yêu cầu dùng DeepSeek và không gọi OpenAI được ghi nhận. **Chưa xác minh** toàn bộ cơ sở kinh tế/chất lượng dẫn tới chọn provider; không suy rằng benchmark chứng minh DeepSeek tối ưu toàn thị trường.
- **Cấu hình:** Flash default; paid opt-in/quota trước HTTP, non-thinking chung cho phép so sánh. Production adapter mặc định 512 output tokens, benchmark có cấu hình riêng; không so latency/cost thiếu điều kiện này.
- **Tồn tại:** quota local theo process không thay hạn mức tài khoản/cloud; model lỗi vẫn cần phục hồi. V3/v4 thay thứ hạng theo harness/guard nên chưa có quyết định tự động đổi default từ điểm benchmark.

## 3. Giữ TTS Blaze d3; không mặc định A/B VieNeu gốc

- **Nguồn quyết định:** `voice-architecture.md`, mục TTS đã chốt 25/11. Người dùng yêu cầu ưu tiên d3 và giữ nếu nghe/kiểm kỹ thuật đạt; chỉ thử VieNeu gốc khi cần. Mẫu đầu đã nghe duyệt, không phải MOS toàn tập.
- **Hiện thực:** pin checkpoint, ONNX fp32 đúng thư mục model, giọng tham chiếu local, worker tái sử dụng, phát PCM theo đoạn. Code và chuẩn bị ở `tts.py`, `tts_worker.py`, `speech.py`, `scripts/prepare_models.py`.
- **Trade-off:** phụ thuộc model gated/giọng tham chiếu và quyền tài sản; phát âm tên riêng cần xử lý riêng (CINESTAR → Cinestar cho TTS). Không coi chuẩn hóa phát âm là thay checkpoint hoặc sửa transcript STT.
- **Chưa xác minh:** không có A/B mù, MOS đa người hoặc kết luận d3 hơn tất cả TTS khác.

## 4. VietASR → thử PhoWhisper, không gọi là fine-tune

- **Bài toán:** nhận sai MiMi, Highlands, tên rạp và nhãn riêng; hotword không đủ.
- **Phương án đã thực nghiệm:** baseline VietASR, gợi ý tên theo catalog, decoder bias/hotword ở môi trường riêng, PhoWhisper-small CT2. `backend/training/README.md` ghi rõ kết quả và quyết định; dữ liệu tổng hợp trong [stt-metrics](evidence/stt-metrics.json).
- **Quyết định có nguồn:** giữ VietASR và tối ưu context trước; decoder bias chưa đưa vào Calling vì hai thương hiệu chưa đạt, bias lớn gây lặp. Sau đó người dùng chấp nhận trade-off để thử PhoWhisper. Code vẫn giữ selector/rollback VietASR.
- **Lý do chưa train:** snapshot VietASR local được ghi nhận chỉ có INT8 ONNX/tokens, chưa tìm thấy checkpoint trainable/recipe tương thích; dữ liệu mới là một giọng, có holdout. Không suy việc thu âm/chuyển CT2/đổi rules là fine-tune.
- **Trade-off đã đo:** dev12 cùng giọng, WER raw chuẩn hóa 25,86% → 23,28%, mean sau endpoint 102,90 → 291,31ms trên cấu hình đánh giá khác CPU/GPU. Không là kết luận phần cứng/cỡ model độc lập hoặc latency hội thoại.
- **Tồn tại:** tên riêng vẫn sai; chưa đánh giá test cuối, nhiều giọng/ồn/thiết bị. Context hints giữ raw transcript và hỏi xác nhận khi mơ hồ; không tự thay tên bị mất hoàn toàn.

## 5. Half-duplex và worker preload thay vì tuyên bố full-duplex

- **Bài toán ghi nhận:** cold start, STT/TTS khởi tạo lại, chờ toàn bộ câu trước khi nghe audio.
- **Giải pháp:** preload/tái dùng worker, LLM–TTS theo câu chạy chồng một phần, cancellation và sequence/generation chống audio/lượt cũ. `ai-build-status.md`, `worker.py`, `speech.py`, `aiSession.ts`.
- **Trade-off:** quản lý vòng đời/mất kết nối phức tạp; PhoWhisper không có partial streaming giống VietASR. Tối ưu không thêm acoustic echo cancellation hoặc tự ngắt khi người dùng nói chen.
- **Chưa xác minh:** chưa có đối chứng tổng thể nhiều người/thiết bị/cold-warm đủ để quy mức cải thiện ổn định; không dùng video đã cắt khoảng chờ làm số đo.

## 6. Tách góc nhìn so sánh khỏi mutation booking

- **Bài toán đã có evidence:** câu rảnh sau một giờ bị tự chọn suất; hỏi giá/ngày khác hoặc gợi ý ghế làm thay lựa chọn; model nhầm phương án số 2 thành hai người.
- **Giải pháp:** `contextView`, `comparisonScope`, `focusDate/focusTime` tách `date/time`; numbered options gắn scope snapshot; số người tin cậy lưu trong Session từ người dùng. Highlands/FUTA có `partnerView`, chỉ số chuyến/dòng/ly thuộc danh sách hiện tại.
- **Nguồn lý do:** `ai-build-status.md`, `cinema-context-aware.md`, `highlands-futa-integration.md`; regression `test_cinema_party_policy.py`, `test_cinema_response.py`, `partner-context.spec.ts`.
- **Trade-off:** schema/regex bảo thủ có false positives. V4 có guard chặn null/mảng rỗng và ca không xác nhận được lời đáp; không gọi lớp guard là đảm bảo mọi câu tiếng Việt.
- **Sau v3:** bổ sung kiểm lời đáp trước text/TTS thay vì đổi UI để hợp thức hóa lời model; không sửa lại điểm v3. Chi phí vòng sửa phải tính vào benchmark.

## 7. Backend nghiệp vụ SQLite và FE local tiếp tục tách biệt

- **Quyết định triển khai có nguồn:** `backend-business.md`: Controller → Service → Repository, entity/DTO riêng, transaction nhiều repository; MiMi sở hữu account/address/reminder/consent/session, catalog thuộc đối tác.
- **Cơ chế:** WAL, FK, unique constraints, BEGIN IMMEDIATE, migration versioned, scrypt và hash token; test database tạm. Order snapshot bất biến tránh catalog đổi làm đổi lịch sử.
- **Ranh giới:** FE chưa nối account API; không âm thầm nhập account/mật khẩu demo local vào DB. Ledger ghế local không giữ ghế đối tác.
- **Chưa xác minh:** lý do chọn SQLite thay PostgreSQL trong MiMi, hoặc có từng đánh giá microservice database khác hay chưa. Không tự gán lý do chi phí/scale nếu không có quyết định được ghi lại.
- **Trade-off:** triển khai local thuận tiện quan sát; chưa có phân tán auth/limiter, backup/restore production, scheduler reminder hoặc migration rollback tự động.

## 8. Highlands/FUTA gateway với xác nhận ngoài LLM

- **Giải pháp và lý do được ghi:** `highlands-futa-integration.md`, `partner_booking.py`, `002_partner_sessions.sql`. Cookie phiên browser, adapter URL/route định sẵn; catalog/tool/validator cùng live source; API lỗi không fallback fixture. Xác nhận giá/revision/cartId từ snapshot người dùng đã thấy; LLM không có tool tạo đơn/payment.
- **Phương án cụ thể:** dựng lại toàn bộ giỏ Highlands thay retry add-item để tránh cộng dồn khi timeout; revision chống tab cũ. Đổi lại có thể còn giỏ nháp remote chưa checkout.
- **Idempotency:** Highlands dùng key đối tác. FUTA chưa có idempotency tạo booking: ghi pending trước POST, serialize, replay kết quả đã lưu; timeout chặn request ID cũ lẫn attempt mới trong phiên. Không tự retry để tránh tạo hai vé.
- **Trade-off:** an toàn hơn với trạng thái chưa rõ nhưng cần đối soát; chưa có exactly-once/cơ chế khôi phục tự động sau crash giữa hai hệ thống. Auth partner/cross-device và webhook chưa nối.
- **Quyết định UI:** web checkout sandbox do người dùng thao tác, MiMi chỉ đọc lại status. Không suy mở checkout = đã paid; không để tool AI gọi simulate/admin.

## 9. Hủy action cần xử lý cả remote state

- **Lỗi và evidence:** báo cáo `highlands-futa-hardening-2026-12-03.md` ghi tái hiện trước sửa: UI bỏ response nhưng PUT giỏ/hold đã xảy ra; review thiếu điểm vẫn tạo hold; init xếp hàng chạy sau logout.
- **Giải pháp:** rollback snapshot giỏ theo revision, kiểm cartId ngay cả cùng giá; kiểm điều kiện trước hold; release theo revision riêng của hold, độc lập revision quote; session generation vô hiệu init cũ; abort/readout bỏ response đến muộn.
- **Trade-off:** rollback có thể không xác minh được khi mất mạng; không ghi đè tab mới hoặc đơn đã gửi; TTL hold vẫn cần. Không tuyên bố mutation từ xa có thể hủy nguyên tử mọi lúc.
- **Nguồn tests:** `test_partner_booking.py`, `partners-live.spec.ts`, `partners-session.spec.ts`, `partner-readout.spec.ts`.

## 10. Giữ ghế Cinestar là gateway opt-in riêng

- **Hiện thực:** synthetic sandbox customer/cookie jar riêng, browser cookie HttpOnly; khóa trong memory, reconciliation khi POST chưa rõ; chỉ Cinestar local. `cinema_holds.py` và `CinemaHoldPanel.tsx`.
- **Nguồn phạm vi:** `docs/research/04-ai-reliability/README.md` và evidence observer độc lập. Không chuyển contact/password MiMi cho LLM.
- **Chưa xác minh:** có đánh giá nhiều thiết kế auth/hold trước khi chọn hay chưa. **Giới hạn:** memory restart, sandbox customer không thay liên kết tài khoản production, không phát hành vé/thanh toán.

## 11. Dùng lại surface cho manual/Calling/Accessibility

- **Nguồn:** `architecture.md`, `accessibility-mode.md`: tránh flow nghiệp vụ khác nhau giữa các chế độ; host ghép cùng surface/controller. Đọc review từ draft mới nhất, không dùng LLM làm nguồn dữ liệu.
- **Trade-off:** shared component phải bảo vệ editor/payment/saved và host lifecycle; không tự chứng minh UX không nhìn hoàn toàn. Reader/device speech fallback phụ thuộc thiết bị.
- **Chưa xác minh:** chưa có study so sánh accessibility framework hoặc kiểm người dùng mục tiêu.

## 12. Giữ evidence theo phiên bản, sửa protocol sau lỗi đo

- V1 bị trần chi phí làm độ phủ lệch; v2 có quota/request làm recovery bị cắt; v3 tách lỗi tự nhiên/fault injection nhưng input lịch sử O khác; v4 thêm oracle/review và trusted party size nhưng vẫn có protocol deviations.
- Quyết định được ghi trong protocol/audit: không thay outcome bằng paid retry tốt hơn, không sửa source/harness đang đo, không hồi tố nới tiêu chí input equality. Giữ nguyên báo cáo cũ; raw source mỗi lần đo tách frozen source.
- **Trade-off:** kết quả không đơn giản thành một bảng xếp hạng; nhiều mốc tài liệu cũ còn nội dung trước phép đo. Kết luận phải gắn đúng phiên bản và mẫu số; xem [RESEARCH_CONTEXT](RESEARCH_CONTEXT.md).

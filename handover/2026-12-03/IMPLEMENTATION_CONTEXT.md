# MiMi — Implementation Context

## Mốc và cách đọc

- Ngày bàn giao: **03/12/2026, Asia/Saigon**. Đây là tài liệu nội bộ cho AI agent, không phải nội dung nộp thi.
- Repository nền: `lhducc/mimi-ai`, commit **`43023997d5564946410685360b7c5133044dc778`**, main sau [PR #12](https://github.com/lhducc/mimi-ai/pull/12). Nhánh tài liệu: `codex/engineering-context-handover`.
- Tất cả đường dẫn code/evidence dạng inline trong bộ này tính từ **gốc repository**, trừ khi nói khác. Link Markdown tương đối được tính từ file đang đọc.
- Rà soát bắt đầu ở `0d948ce996c7a044fbac9228e23d3144c1578ccb` với nhiều thay đổi local. Theo yêu cầu tiếp theo của người dùng, code/test/tài liệu kỹ thuật và output benchmark đã commit, push và merge trước khi hoàn tất handover. Không gán các phép đo cũ cho commit main mới: mỗi benchmark có frozen source/manifest riêng.
- `implemented`: có đường thực thi trong code; `partially implemented`: mới một phần luồng/phạm vi; `evaluated`: có phép đo/QA được lưu với điều kiện cụ thể; `planned`: định hướng chưa có bằng chứng thực thi. Các nhãn có thể cùng áp dụng; implemented không đồng nghĩa production-ready.
- Nguồn và phạm vi kiểm: [FEATURE_EVIDENCE_MAP](FEATURE_EVIDENCE_MAP.md). Số đo: [RESEARCH_CONTEXT](RESEARCH_CONTEXT.md). File hash/khả năng truy xuất: [manifest](evidence/source-manifest.json).
- Đọc tiếp: [quyết định và lý do](TECHNICAL_DECISIONS.md), [giới hạn và thông tin còn thiếu](KNOWN_LIMITATIONS.md), [chênh lệch vision–triển khai](PRODUCT_CONTEXT_DIFF.md). Có đúng sáu tài liệu chính; JSON đi kèm chỉ phục vụ truy xuất bằng chứng.

## Kiến trúc thực tế

Repository chung có các service độc lập: `mimi-ai/`, `cinema/CGV/`, `cinema/CINESTAR/`, `cinema/LOTTE/`, `highland/`, `futa-bus/`. Mỗi service giữ dependencies/config riêng; không phải một backend production hợp nhất. `mimi-ai/video/` chứa nguồn Remotion, recording và bản dựng sản phẩm, không phải đường thực thi nghiệp vụ.

```text
Browser React/PWA
  ├─ App: routing, account/demo orders/reminders localStorage
  ├─ Manual / Calling / Accessibility: cùng booking surfaces
  ├─ Cinema: HTTP catalog/showtime/seatmap qua /partner-cinema/*
  ├─ Highlands/FUTA: /api/v1/partners → FastAPI gateway
  └─ AiSession WebSocket /api/session: text hoặc PCM
        → Silero + STT worker → Session → DeepSeek/tool validation
        → UI proposal/action → frontend áp dụng → ACK/context mới
        → phản hồi được kiểm trong phạm vi guard → TTS d3 → PCM

FastAPI cùng tiến trình
  ├─ business API → Service → Repository → SQLite
  ├─ PartnerBookings → SQLite phiên/attempt + PartnerServices HTTP
  └─ CinestarHolds opt-in → khách sandbox tổng hợp + cookie jar

Sandbox độc lập: Highlands / FUTA / ba rạp
  → catalog, inventory và nghiệp vụ mô phỏng của nhóm
```

Nguồn: `mimi-ai/frontend/src/app/App.tsx`, `shared/lib/aiSession.ts`, `features/assistant/useAiAssistant.ts`, `mimi-ai/backend/mimi/{app,session,tools,ui_actions,partner_booking,partner_services,cinema_holds}.py`; quy ước tại `mimi-ai/docs/architecture.md`.

### Bốn miền trạng thái cần giữ riêng

1. **FE tài khoản/đơn local**: App, kiểu `DemoOrder`, localStorage và draft v2. Login/onboarding này chưa chuyển sang bearer API nghiệp vụ.
2. **Backend nghiệp vụ local**: SQLite account/address/consent/session/reminder/order, scrypt, ownership, ledger ghế fixture. Có API và tests; FE tài khoản chưa dùng nó. `/me/orders` không phát hành đơn đối tác.
3. **Phiên Highlands/FUTA sandbox**: cookie HttpOnly/SameSite Strict, SQLite hash phiên/giỏ/hold/attempt/đơn; session theo browser, chưa gắn tài khoản đối tác. Không đồng bộ xuyên thiết bị hoặc đảm bảo lịch sử sau logout.
4. **Phiên hội thoại**: history/context trong `Session`; kết thúc Calling tạo phiên mới, không tự xóa draft nghiệp vụ. Context giao diện không phải bộ nhớ cá nhân dài hạn.

## Tính năng và luồng

| Năng lực | Trạng thái tại nền bàn giao | Luồng thực tế và ranh giới |
|---|---|---|
| Landing, Home, danh mục, PWA | Implemented, evaluated bằng FE tests/build | Landing có tương tác/audio mẫu; CTA tính năng đi qua login/onboarding. Cài PWA không mang backend/model xuống thiết bị. |
| Tài khoản, hồ sơ, địa chỉ, consent | FE local implemented; API local implemented riêng; tích hợp còn partial | Đăng nhập SĐT/mật khẩu, onboarding và dữ liệu theo account local. Không xác minh SMS/quyền sở hữu số điện thoại production. |
| Reminder/trợ lý tại chỗ | Implemented phạm vi local, partial so với vision | Rule resolver đọc dữ liệu đã lưu/mở dịch vụ, thêm/xong/xóa reminder. Chưa scheduler/push/bộ nhớ lịch định kỳ xuyên dịch vụ. |
| Cinema đọc dữ liệu | Implemented, evaluated sandbox | Chọn rạp → phim → ngày/suất → ghế/bắp nước → review. CGV/Cinestar/Lotte đọc sandbox; giá/ghế là snapshot. |
| Cinema UI theo hội thoại | Implemented; QA và benchmark có giới hạn | Hỏi giá/lịch/số ghế/giờ kết thúc tạo góc nhìn; gợi ý tối đa ba nhóm ghế; người dùng chọn phương án mới áp dụng. So sánh không tự đổi booking. |
| Giữ ghế cinema | Partial, evaluated riêng Cinestar local | `CinemaHoldPanel` + `cinema_holds.py`, bật `MIMI_CINESTAR_HOLDS_ENABLED=1`, có xác nhận, giữ/hủy/đọc lại/hết hạn. Chưa triển khai tương đương qua MiMi cho CGV/Lotte; chưa thanh toán/phát hành vé thật. |
| Highlands | Implemented sandbox, evaluated | Chọn nhận/quán → menu/options/size → giỏ server → review/contact → xác nhận → tạo đơn → checkout web sandbox → người dùng kiểm trạng thái. AI sửa nháp, không có tool gửi đơn/thanh toán. |
| FUTA | Implemented sandbox, evaluated | Tuyến/ngày/1–5 khách → chuyến → ghế/tầng → điểm đón/trả → hold/quote → xác nhận guest booking → checkout sandbox → đọc trạng thái. Chưa auth khách hàng FUTA/khứ hồi/đổi-hủy vé đăng nhập. |
| Ví tiện ích / Vé & đơn | Implemented hai loại dữ liệu | Đơn fixture giữ nghĩa local; đơn live dùng liên kết đối tác và `PartnerOrderPanel` đọc trạng thái server. Không tự đổi local thành paid. |
| Calling | Implemented text/voice local, evaluated một số hội thoại | Cùng surface với manual, có cancellation/reconnect/ACK. Audio QA tổng hợp và một số xác nhận người dùng không phải benchmark mic đa người. |
| Accessibility | Partial, FE implemented và tested | Chrome riêng, semantics/live region/readout, cùng surface nghiệp vụ. Chưa chứng nhận WCAG/VoiceOver/TalkBack hoặc nghiên cứu người khiếm thị. |
| Personal Calendar/Memory/Proactive Assistant | Planned | Vision có mô tả nhưng không phải năng lực đã triển khai đầy đủ. |
| MoMo/đối tác production | Planned/not implemented | Không có bằng chứng auth đối tác, giao dịch tiền thật hoặc vận hành production E2E. |

### Hợp đồng UI và xác nhận

`update_ui` nhận field được allowlist, có schema runtime backend và frontend. Session dùng context UI đang mở, proposal/ACK và generation/revision để loại lượt cũ. Tool không được tự đưa giá hoặc inventory tùy ý lên UI. `cinemaContext.ts`, `busContext.ts`, `highlandsContext.ts` tính presentation từ dữ liệu thực tế của surface, tách highlight/gợi ý khỏi lựa chọn.

Cinema lưu số người được người dùng xác nhận riêng với giá trị do model/UI suy ra; câu chưa đủ thông tin đi nhánh hỏi lại. `cinema_response.py` kiểm một tập khẳng định trước text/TTS; **không** là bộ hiểu ngôn ngữ đầy đủ. Benchmark v4 vẫn thấy false positive và lời đáp lệch UI.

Highlands xác nhận bằng request ID + revision + expected total + **cartId** + `confirmed=true`. FUTA ghi attempt trước POST và khóa trạng thái chưa rõ; timeout không được tự retry bằng request mới. Đây là bảo vệ sandbox, không phải giao dịch phân tán exactly-once.

## Công nghệ và cấu hình có thể xác minh

| Lớp | Nguồn và lựa chọn |
|---|---|
| Frontend MiMi | React/ReactDOM, TypeScript, Vite, CSS Modules, Lucide, Be Vietnam Pro, vite-plugin-pwa; npm workspace trong `mimi-ai/package.json`, version thực resolve ở `mimi-ai/package-lock.json`. Không lấy range trong manifest làm installed version. |
| Backend | Python/FastAPI/Uvicorn/HTTPX/WebSocket, Pydantic DTO, SQLite WAL/migrations; `backend/requirements*.txt` và lock tương ứng. Tests pytest, FE Playwright/Chrome. |
| LLM | Runtime chỉ `deepseek-flash` và `deepseek-v4-pro`, thinking disabled. Default code Flash; provider adapter HTTP streaming. OpenAI bị chặn trước HTTP theo cấu hình/hợp đồng hiện tại. |
| Quyền gọi model | `Settings`: paid opt-in mặc định false, max calls mặc định 0; cần bật rõ. Không đọc/copy secrets trong `.env.local` để viết handover. Cấu hình process đang chạy không được xác minh lại bằng cách xuất môi trường. |
| STT | Code default `vietasr`; `backend:voice` mặc định opt-in `phowhisper` nếu không override. PhoWhisper-small CT2 là ứng viên đã đánh giá và dùng trong QA. CPU/CUDA chọn bằng config; không nói mọi máy đều dùng CUDA. |
| VAD/TTS | Silero ONNX 16kHz; Blaze d3 ONNX fp32, VieNeu SDK, PCM output 48kHz. `model-manifest.json` pin repo/revision/checksum. Không có fine-tune trọng số STT do nhóm hoàn tất. |
| Sandbox | Java/Spring Boot/Maven, persistence/migration từng service; dữ liệu cinema nhóm ở `cinema/seed-data/`. Highlands đã rebrand package sang `com.mimi.highlands`, migration V8 giữ ID/đơn. |
| Dev network | MiMi web/API 5173/8765; Highlands 5175/8080; FUTA 5174/8081; Cinestar/CGV/Lotte API 8088/8089/8091. Vite proxy chỉ dùng dev; production cần HTTP/WebSocket routing tương ứng. |

Pin quan trọng: d3 `bb7d6f8e33b464bda42330b57673d82d31d23ede`; VietASR `46adacf22d379e3d6b860d5d08e9fb02cbc122ea`; PhoWhisper-small `a86b604c346caf7148c37512eafe783a16420adb`. Đây là pin trong manifest, không phải kiểm checksum lại toàn bộ weights trong lượt handover.

## Kiểm tra trong lượt chuẩn bị main

`npm run check` đạt; backend **253 passed / 1 live opt-in skipped**; nhóm fixture/context/session/readout FE **47 passed**; Highlands Java **52 tests, 0 failures/errors**, frontend Highlands build đạt (còn cảnh báo bundle bản đồ lớn). Không chạy paid benchmark mới. Backend test trong sandbox lỗi nạp SQLite DLL; chạy lại ngoài sandbox đạt. Playwright đạt cả ca nhưng cleanup Windows cần dừng đúng Vite QA đã xác minh; sau đó exit 0. Không suy ra full frontend suite/live partner suite đã chạy lại.

GitHub PR #12 đã merged; main local đồng bộ SHA nền ở trên. Vercel preview của nhánh tích hợp có `readyState=BLOCKED`, CLI không trả nguyên nhân hoặc build log. **Chưa xác minh production deployment của main mới.** Lịch sử deploy trong `mimi-ai/docs/deployment.md` là bằng chứng tại thời điểm cũ, không là kiểm tra uptime hiện tại.

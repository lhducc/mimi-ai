# QA voice cinema — 02/12/2026

Phạm vi: mục 1–2 trước hạn nộp, kiểm chứng luồng voice với sandbox và sửa lỗi chặn trải nghiệm. Đây không phải benchmark Flash/Pro, kiểm thử tải hoặc đánh giá production. Bản nền `073f6a1` cộng thay đổi local của lượt QA này; chưa coi main đã có các sửa mới nếu chưa push.

## Lỗi và thay đổi

### Đổi sang bộ SQL dump của nhóm — 02/12/2026

Các phép QA trước đó dùng PostgreSQL thật nhưng profile `embedded` chỉ chứa fixture phim giả lập. Chúng chứng minh đường truyền/API/tool/UI, không chứng minh đã dùng bộ phim/poster nhóm cập nhật. Đã thay ba backend 8088/8089/8091 bằng profile mặc định, import `cinema/seed-data/sql` vào cluster PostgreSQL riêng cổng 54342, giữ DB QA cũ. Xem `cinema/README.md` và `seed-data/scripts/run-public.ps1` tại thư mục cinema.

Cinestar đọc 29 phim đang chiếu, CGV 21, Lotte 8. Cinestar có `cinestar:53` MẸ MÌN: GIAO KÈO VỚI QUỶ với poster từ dump; Quỹ Đạo Cuối Cùng không còn trong danh sách đang chiếu. Đây là bản dữ liệu công khai đã thu thập trong repo; suất/giá/tồn chỗ vẫn mô phỏng sandbox, không gọi rạp thật.

Sửa nút bắt đầu cinema gửi “Mình muốn đặt vé xem phim”, bỏ câu ẩn “Tìm phim cho 2 người”. Bỏ mặc định partySize=2 trong góc nhìn; thiếu số người thì từ chối gợi ý nhóm ghế với PARTY_SIZE_REQUIRED và hướng dẫn AI hỏi khách. Catalog cho prompt/tool dùng chung một hàm, ưu tiên danh sách partner đang hiện trên UI; khi runtime live không đọc được API thì trả thiếu dữ liệu, không âm thầm thay bằng phim fixture. Context chưa chọn chain không công bố danh sách phim mẫu làm ngữ cảnh AI.

Kiểm chứng với DeepSeek + API/UI/d3 thật trên dump: chọn Mẹ Mìn tại Cinestar Quốc Thanh ngày 03/12 18:15 (`cinestar:7556`), rồi hỏi giá cả tuần. UI giữ suất cũ, làm nổi bật đúng 07/12 13:20 và 08/12 15:05 giá từ 75.000đ; không mặc định số người. Evidence: `backend/artifacts/cinema-voice-qa/1796201385867-cinestar-text/evidence.json`. Ca khám phá phim thật trên Home cũng đạt; không yêu cầu rạp trước, không tự thêm hai người. Các ca này dùng text, chưa thử lại mic người thật trên bộ dump.

1. Khởi động thông thường chưa bật STT/TTS/DeepSeek: thêm `npm run backend:voice` làm lệnh opt-in rõ ràng, dùng PhoWhisper và d3 đã chuẩn bị. Không sửa secret, không đổi model LLM hoặc âm thanh tham chiếu. Bản đang chạy local dùng PhoWhisper CUDA, DeepSeek Flash non-thinking, d3 và quota không giới hạn theo xác nhận của người dùng.
2. Một yêu cầu đã nêu đủ rạp/phim/ngày/suất có thể đến trước khi cinema mount: backend mở surface hiện có và chờ context trước khi gửi action.
3. UI kiểm movie ID theo chain cũ, trong khi catalog/showtime/ghế của chain được yêu cầu chưa tải: handler chờ dữ liệu đúng namespace rồi áp dụng bản nháp một lần; lỗi API không tạo lựa chọn hoặc ghế mẫu. Context ack đọc cùng snapshot đã dùng để áp dụng.
4. Thao tác chạm/đóng/đổi surface/hủy lượt trong khi fetch chưa xong: kiểm lựa chọn mới nhất và vòng đời handler/lượt trước khi commit, tránh tác vụ cũ ghi đè.
5. Tên logo `CINESTAR` viết hoa làm d3 đánh vần: chuẩn hóa toàn bộ từ này thành `Cinestar` ngay trước khi gửi worker TTS, không đổi văn bản hiển thị, raw STT, key cache hoặc các acronym khác.
6. Một lượt LOTTE chỉ tra lịch rồi hỏi mở UI dù yêu cầu đã đủ: bổ sung chỉ dẫn gần context hiện tại để model dùng update_ui trước khi xác nhận. Đây là cải thiện prompt; chưa chứng minh mọi cách nói đều thành công.

## Kết quả thực nghiệm

Ba backend cinema chạy profile `embedded`, PostgreSQL QA riêng. Đây là API sandbox thật với fixture/public seed tương ứng, không phải kiểm chứng đối tác hoặc giao dịch thật. Frontend/browser, WebSocket, DeepSeek, STT và TTS không bị mock trong các ca live dưới đây.

| Ca | Đầu vào | Kết quả | Evidence local |
| --- | --- | --- | --- |
| Cinestar, 3 lượt | Text → DeepSeek/d3 | Chọn Quỹ Đạo Cuối Cùng/CINESTAR Campus/ngày 03/12/18:00; gợi ý F5/F6 tách khỏi chọn; chỉ chọn sau đồng ý | `backend/artifacts/cinema-voice-qa/1796196428777-cinestar-text/evidence.json` |
| Cinestar, 3 lượt | d3 WAV tổng hợp → micro ảo → PhoWhisper → DeepSeek → tool/UI ack → d3 | Đúng rạp/phim/ngày/suất; gợi ý rồi đồng ý chọn F5/F6 và mở xem lại; không có error; chờ phát xong và mic tự nghe tiếp | `backend/artifacts/cinema-voice-qa/1796196824889-cinestar-voice/evidence.json` |
| CGV, 4 lượt | Text → DeepSeek/d3 | Kẻ Hồi Sinh/CGV Campus/ngày 03/12/18:35; gợi ý/chọn F5/F6; đổi 04/12 giữ phim/rạp và xóa suất/ghế cũ | `backend/artifacts/cinema-voice-qa/1796196660113-cgv-text/evidence.json` |
| LOTTE, 1 lượt sau chỉnh prompt | Text → DeepSeek/d3 | Kiến Lé Phiêu Lưu Ké/LOTTE Cinema Cantavil/ngày 03/12/18:55; mở chọn ghế, chưa tự chọn ghế | `backend/artifacts/cinema-voice-qa/1796197198209-lotte-text/evidence.json` |

Lượt đầu Cinestar tái hiện `UI_NOT_ACTIVE`, `UNKNOWN_MOVIE`, sau đó `UI_CONTEXT_CHANGED`; giữ evidence `1796196175918-cinestar-text`. Lượt đầu LOTTE không áp dụng UI được giữ tại `1796196994060-lotte-text`.

Một lần chạy audio cùng lúc với phiên QA khác gặp `TTS_BUSY` ở lượt thứ ba (`1796196591869-cinestar-voice`). Đã chạy lại tuần tự và đạt. Worker d3 hiện dùng chung với khóa chống truy cập đồng thời; không suy ra đã hỗ trợ nhiều phiên voice đồng thời.

Audio đầu vào của ca micro ảo được tạo bằng d3 local từ câu QA/catalog. Không inject transcript, phản hồi AI hay action; không dùng profile/liên hệ để tạo yêu cầu. Raw transcript còn sai cách viết tên rạp (ví dụ âm gần “CINESTAR Campus”); không chỉnh raw STT và không coi thao tác đúng là STT đã chép đúng.

## Kiểm tra code

- `npm run check`: đạt typecheck, lint, build.
- `npm run test:backend`: 139 bài đạt.
- `ai-ui-actions.spec.ts`: 8 bài fixture đạt; 4 bài DeepSeek cũ opt-in bỏ qua. Những lần gọi thật của lượt QA này dùng harness live ở trên, không tính các bài skip thành pass.
- `ai-session.spec.ts`, `ai-voice.spec.ts`, `booking-v2.spec.ts`, `calling-booking.spec.ts`: 45 bài đạt, gồm desktop/mobile, hủy/đóng phiên, phát PCM, cấp quyền mic trễ/bị từ chối, và các surface dùng chung.
- Regression mới kiểm yêu cầu đầu tiên chứa đủ lựa chọn khi API đang tải; thao tác chạm trong khi tải không bị ghi đè; API lỗi không áp dụng một phần; action đầu tiên chờ UI mount; cancellation test có timeout để không treo suite.

## Chưa kiểm chứng và giới hạn

- **Mic người thật: người dùng xác nhận UI chạy đúng sau khi thử**. Người dùng phát hiện tên CINESTAR viết hoa bị TTS đánh vần. Đã chuẩn hóa riêng đầu vào worker thành Cinestar, giữ UI/catalog/raw transcript nguyên gốc; thêm regression và tạo mẫu d3 thật tại `backend/artifacts/cinema-pronunciation-fixed-20261202/source-0.wav`. Chờ người dùng nghe duyệt phát âm sau sửa. Chưa đánh giá nhiều thiết bị, giọng vùng miền hoặc tiếng ồn.
- Voice nhiều phiên đồng thời, barge-in bằng giọng, mọi tổ hợp ngôn ngữ/catalog và production: chưa đánh giá trong lượt này.
- Chưa giữ ghế, tạo booking, phát hành vé hoặc thanh toán qua API cinema. Các ca QA dừng ở chọn/xem lại; không tạo giao dịch thật.
- Chưa benchmark Flash/Pro hoặc kết luận về chất lượng/latency tổng quát từ các happy case này.

## Thử mic thật

Giữ các server local đang chạy, mở `http://127.0.0.1:5173/?ai=local#voice`. Bấm **Bắt đầu cuộc nói chuyện**, cấp quyền mic, nói yêu cầu theo phim/rạp/suất có trong sandbox. Thử gợi ý hai ghế, đồng ý, đổi ngày và chạm đổi lựa chọn giữa hội thoại. Nếu có lỗi, đối chiếu câu đã nói, raw transcript, phản hồi nghe được và lựa chọn thực tế trên UI. Ứng dụng không lưu audio mic người dùng xuống file.

## Quy tắc gọi tên Highlands — cập nhật theo người dùng

Hội thoại thường dùng tên ngắn Highlands trong prompt. Khi người dùng yêu cầu đọc/phát âm/nhắc nguyên văn Highlands Coffee, phản hồi giữ đầy đủ tên và không mở tác vụ đặt món. Không cắt Coffee ở tầng TTS vì tầng này không có ngữ cảnh yêu cầu. Regression TTS 6 bài đạt; chưa nghe duyệt phát âm đầy đủ. Cần khởi động lại backend để nạp prompt mới.

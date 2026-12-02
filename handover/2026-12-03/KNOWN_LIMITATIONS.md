# MiMi — Known Limitations

Nền: **`43023997d5564946410685360b7c5133044dc778`**, 03/12/2026. Đây là giới hạn triển khai/xác minh, không phải danh sách lỗi production đã xảy ra. Source/config và evidence hẹp được dẫn ở [FEATURE_EVIDENCE_MAP](FEATURE_EVIDENCE_MAP.md).

## 1. Sandbox, fixture và tích hợp thực

| Miền | Đã có | Chưa được khẳng định |
|---|---|---|
| Cinema | Catalog/phim/suất/ghế/bắp nước đọc API ba sandbox; Cinestar có giữ/hủy/expiry opt-in riêng | Không phải inventory thương mại; không giữ CGV/Lotte qua MiMi, không phát hành vé/thu tiền thật. |
| Highlands | API sandbox giỏ/đơn/checkout/status; MiMi yêu cầu xác nhận | Không phải hệ thống chính thức của Highlands; không auth/loyalty/voucher cá nhân production. |
| FUTA | Tìm chuyến/hold/quote/guest booking/checkout sandbox | Không khứ hồi, auth khách hàng, đổi/hủy/e-ticket qua /me; không API vận hành thật. |
| Fixture cũ | Giữ để regression/config opt-in | Không fallback tự động khi live lỗi; không chuyển draft/đơn mẫu thành giao dịch thật. |
| Tài khoản FE | Login/hồ sơ/địa chỉ/consent/demo orders localStorage | Chưa dùng đầy đủ API account backend, không SMS/KYC, không đồng bộ đa thiết bị. |
| Backend business | Auth/CRUD address/reminder/order local, ledger fixture | Không ledger đối tác; local saved/cancelled không phải paid/issued. |
| Thanh toán | Checkout web riêng mô phỏng kết quả, MiMi đọc status | Không MoMo SDK/payment production, hoàn tiền, settlement hoặc đối soát hóa đơn thật. |

Nguồn: `mimi-ai/docs/backend-business.md`, `highlands-futa-integration.md`, `cinema-context-aware.md`, `mimi-ai/backend/mimi/cinema_holds.py`. Các đoạn cũ “chưa tích hợp đối tác” cần đọc cùng ngày và scope: mới nhất Highlands/FUTA **đã tích hợp sandbox**, production **chưa**.

## 2. Lỗi/giới hạn cinema còn cần xử lý

- V4 ghi guard false positive với null/mảng rỗng; có ca lời nói không phản ánh đổi ngày UI. Không sửa source đang đo, không thay điểm bằng rerun. Chưa có evidence trong handover xác nhận mọi lỗi này đã được giải quyết trên bản nền.
- Giả thuyết kiểm context quá sớm sau ACK khiến preparation không kết thúc chỉ là giả thuyết hậu kiểm. Không ghi thành root cause đã xác minh.
- `cinema_response.py` chỉ kiểm một tập định dạng/khẳng định. Guard có thể bỏ sót paraphrase, phủ định hoặc tên riêng; nói đúng ghế chưa chứng minh giá/giờ/ý định mọi câu đúng.
- Trusted party size dùng nhận diện bảo thủ tiếng Việt; không có benchmark đầy đủ về mọi kiểu diễn đạt số người/thay đổi/phủ định. Nhánh policy hỏi lại không gọi model không được tính là một lần model thành công.
- Inventory/gợi ý theo snapshot có scope. Đọc sơ đồ để so nhóm ghế có giới hạn số suất/concurrency/deadline trong `cinema-context-aware.md`; dữ liệu thiếu giữ unknown. Không bảo đảm availability tại thời điểm giao dịch thật.
- Cinestar hold dùng session/cookie jar memory, synthetic customer và local API cố định. Chưa persistence/restart recovery production; không chuyển thành auth khách hàng thật. Observer expiry5 phút là một ca local, không thử tải cạnh tranh quy mô lớn.

## 3. Reliability Highlands/FUTA

- FUTA remote chưa có idempotency tạo booking: timeout/crash giữa POST và lưu kết quả có thể không biết remote đã xử lý. MiMi chặn retry/attempt mới trong phiên để tránh tạo trùng; cần tra client request ID/idempotency/đối soát phía đối tác để khôi phục tự động. Không hứa exactly-once.
- Rollback giỏ sau hủy action phụ thuộc nhận biết snapshot/revision; mất mạng trước response vẫn có cửa sổ không rõ. Không ghi đè tab mới hoặc sửa đơn đã gửi để “khôi phục”. Giá/cartId/revision và hold TTL giảm rủi ro, không tạo transaction nguyên tử xuyên hệ thống.
- Dựng lại giỏ Highlands tránh cộng dồn retry nhưng có thể để giỏ remote chưa checkout. Giới hạn MiMi20 dòng khác giới hạn sandbox30; option/quantity theo hợp đồng từng mode, không áp validator fixture cho live.
- Phiên browser24h/tối đa128 theo gateway; không phải account sync. Logout/hết phiên không tự có lịch sử trên thiết bị khác, không tự hủy các đơn remote đã tạo. Mất kết nối lúc logout cần xử lý phiên cũ khi mở lại.
- Chưa webhook/push/order reconciliation nền; người dùng kiểm trạng thái chủ động. FUTA guest lookup ở server không cho phép thao tác cần token đối tác chưa tích hợp.
- UI/editor/manual/cancellation được test nhưng guard tiếng Việt không bảo đảm mọi câu hỏi/negation đều bị phân loại đúng. AI không có tool thanh toán/gửi đơn; HTTP confirmation vẫn là lớp cần thiết.

Các lỗi đã sửa trong hardening report (giỏ404 gây500, cache phiên hết hạn, init sau logout, hidden hold, overlapping seat groups, readout race, partner JSON malformed) là bằng chứng tiến triển; không gọi chúng là lỗi hiện còn tái hiện nếu regression đã đạt. Cũng không suy regression một ca nghĩa là không thể có lỗi tương tự khác.

## 4. Voice, model và nghiên cứu

- Pipeline half-duplex. Chưa tự barge-in đầy đủ/AEC; cancellation UI không bằng hiểu tiếng nói chồng TTS. PhoWhisper không cung cấp partial streaming như nhánh VietASR.
- STT tên riêng còn sai. Dataset một giọng83 câu; dev12, test holdout chưa đo trong report. Chưa đa vùng, ồn, trẻ em/người cao tuổi, nhiều mic/OS, nối mạng yếu hoặc nhiều người nói.
- Không có fine-tune STT do nhóm hoàn tất. Chuyển CT2, bias/rules/catalog và thu âm không phải training trọng số. Khả năng train/checkpoint/recipe/GPU còn cần xác minh.
- TTS được nghe duyệt một số mẫu; chưa MOS mù, phát âm toàn catalog hoặc quyền phân phối mọi voice asset đã rà đầy đủ. Model tải được không đồng nghĩa có quyền redistributing weights/giọng.
- LLM runtime allowlist DeepSeek Flash/Pro; kiến trúc adapter chưa chứng minh provider/model bất kỳ cắm vào sẽ giữ chất lượng. Paid config opt-in vẫn cần quota/cost control thực tế theo môi trường vận hành.
- V1–v4 có sample size nhỏ, harness/source khác nhau, một số confound; review Codex không mù/độc lập. Không gộp thành một tỷ lệ chất lượng hoặc xếp hạng tổng quát. Không có benchmark mới trong lượt bàn giao.

## 5. Trợ năng, Personal Assistant và sản phẩm

- Accessibility FE tái dùng nghiệp vụ, có semantics/readout/live region; chưa kiểm chứng người khiếm thị, VoiceOver/TalkBack hoặc WCAG độc lập. Chưa xác nhận mọi bước đặt/gửi đơn hoàn toàn không nhìn qua voice.
- Reminder local/API chưa scheduler/push/lịch nền. Không có personal calendar recurring đầy đủ, conflict detection theo thời gian di chuyển, long-term semantic memory, automatic booking-to-calendar sync hoặc proactive briefing xuyên dịch vụ.
- Danh mục nhiều dịch vụ là định hướng/entry “sắp ra mắt” ở các phần chưa hỗ trợ; không đồng nghĩa mọi dịch vụ có API nghiệp vụ. Kịch bản landing tương tác và lời nghe thử không phải hội thoại AI live.
- Video có case thật theo môi trường ghi hình nhưng đã dựng/cắt khoảng chờ. Không dùng video như benchmark end-to-end latency hoặc proof mọi người dùng đều thành công.

## 6. Vận hành và phát hành

- Frontend Vercel là deploy tĩnh; không chứa FastAPI/worker/model/partner DB. Vite proxy dev không tồn tại tự động trên production. Chưa có backend deployment công khai đã kiểm chứng cho main nền này.
- Preview PR #12 `BLOCKED`, không có nguyên nhân trong CLI/build log đọc được; main đã merged theo yêu cầu nhưng chưa xác minh main mới đã production READY. Domain/DNS/uptime trong deployment docs là lịch sử, không phải phép đo hiện tại.
- Backend local loopback/TrustedHost/origin guard không phải gói vận hành public hoàn chỉnh. Chưa chứng minh tải, failover, multi-instance session/limiter, backup-restore, DR, crash reconciliation, quan sát production/SLO hoặc capacity GPU/RAM trên máy khác.
- SQLite/migration và session hữu hạn có giới hạn vận hành riêng; chưa đánh giá thời gian lưu dữ liệu/ẩn danh hóa khi có giao dịch thật. Xóa account local không thay quy trình lưu giữ/hủy đơn đối tác theo nghĩa vụ thực tế.
- Chưa rà độc lập mọi giấy phép transitive/model/brand/data. `THIRD_PARTY_NOTICES.md` và CREDITS là bản kê để nhóm kiểm, không là chứng nhận pháp lý.
- Kiểm mới nhất không phải full-suite frontend hay live model benchmark: check/build, backend253+skip1, FE47, Java52. Còn cảnh báo map bundle Highlands lớn. Lỗi nạp DLL/cleanup test của môi trường Windows đã xử lý cho lượt chạy, không có bằng chứng đó là lỗi logic sản phẩm.

## 7. Thông tin ChatGPT không thể tự xác minh từ repository

1. Quyết định/tầm nhìn/chiến thuật thi trong các chat riêng chưa xuất vào repo, các thay đổi ngoài lịch sử được lưu và bản brief cuối được người dùng duyệt.
2. Tính năng ưu tiên sau demo, lịch trình triển khai/cam kết với ban giám khảo và trạng thái hồ sơ nộp thi thực tế.
3. Quyền truy cập/contract/SLA và xác nhận hợp tác chính thức với MoMo, Highlands, FUTA hoặc các rạp; thông tin backend production không nằm trong repo.
4. Quyền sử dụng giọng, mascot nguồn, nhạc/poster/ảnh/nhãn hiệu; phạm vi đồng ý của người tham gia ghi âm và tài sản được phép công khai.
5. Cấu hình tiến trình đang chạy, secrets/quota/billing thực tế, hóa đơn provider, model response còn nguyên trên provider hoặc production metrics. Không yêu cầu người dùng gửi secret để lấp khoảng trống.
6. Nguyên nhân Vercel BLOCKED và trạng thái deployment/domain production mới nhất nếu không có quyền/log nền tảng tương ứng; merge SHA không chứng minh deploy.
7. Raw audio/transcript cá nhân và toàn bộ logs ignored chưa có trong evidence ZIP. Aggregate/hash cho biết nguồn đã đọc, không phục dựng được nội dung bị loại.
8. Hiệu quả/độ hài lòng ngoài các ca ghi nhận, mic thật đa người, trợ năng với người dùng mục tiêu, WER test cuối, latency/load/soak production.
9. Nguyên nhân nhân quả các lỗi v4 chưa tái hiện riêng; ảnh hưởng riêng từng guard/feedback/model và tính khái quát thống kê.
10. Lý do gốc của quyết định chưa có ADR/ghi nhận (ví dụ chọn SQLite so database khác, loại mọi framework agent). Không được điền bằng suy đoán hợp lý từ code.

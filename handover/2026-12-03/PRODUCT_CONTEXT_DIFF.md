# MiMi — Product Context Diff

Nền kỹ thuật: **`43023997d5564946410685360b7c5133044dc778`**, 03/12/2026. “Ban đầu” ở đây chỉ là định hướng **đã được ghi trong repo/lịch sử truy cập được**, không đại diện toàn bộ thảo luận ChatGPT. Không đổi nội dung README hoặc docs nộp thi trong bước handover.

## Tầm nhìn so với khả năng hiện tại

| Định hướng / mốc nguồn | Triển khai tại commit nền | Thay đổi, thu hẹp hoặc phần thiếu |
|---|---|---|
| Everyday AI Companion nhiều nhu cầu hằng ngày (`personal-assistant-vision.md`, `product-direction.md`) | Danh mục rộng, ba miền nghiệp vụ hoạt động ở phạm vi sandbox/local | Không phải toàn catalog dịch vụ đã đặt được. Jollibee/khách sạn/hóa đơn và dịch vụ tương lai không được suy từ artwork/intent recognition thành API thực. |
| Voice-first với ít thao tác màn hình | Có text/voice local, tool/UI chung, gợi ý rồi chạm/sửa/xác nhận | Chưa hoàn toàn không nhìn; các bước contact/confirmation/checkout vẫn có UI và quyền người dùng. Chưa full-duplex. |
| Context-aware nhiều cấp: lịch/sở thích/thói quen/giao dịch/thời gian | Hội thoại + active UI snapshot, catalog/giá/ghế, constraints người dùng trong phiên | “Context-aware” đã triển khai chủ yếu là tác vụ hiện hành. Không đồng nghĩa personal intelligence dài hạn xuyên dịch vụ. |
| Personal Memory và Calendar | Profile/address/orders/reminders local và API backend riêng | Chưa recurring event CRUD đầy đủ/semantic memory hoặc calendar backend nối FE. Không gán calendar scene trên landing là tính năng thật. |
| Automatic service awareness | Có snapshot/references đơn đối tác, Ví đọc status | Chưa tự đồng bộ vé thành lịch, đổi/hủy cập nhật calendar, chống trùng sự kiện xuyên dịch vụ. |
| Proactive assistance / daily briefing / conflict detection | Resolver local đọc dữ liệu giới hạn; UI chủ động mở theo người dùng | Chưa scheduler, push, kiểm xung đột lịch theo travel time, briefing cá nhân hoặc recommendation dùng sở thích lâu dài. |
| Human-in-the-loop | Gợi ý tách chọn, confirmation cụ thể, không tool AI gửi đơn/payment | Nguyên tắc được hiện thực một phần bằng schema/revision/API; ngôn ngữ tự nhiên vẫn có giới hạn, không đảm bảo mọi câu phủ định được hiểu. |
| Trợ năng bổ trợ VoiceOver/TalkBack | AccessibilityShell/readout/semantics, cùng booking surfaces | Không dựng lại screen reader hệ điều hành; chưa user study/certification/flow voice hoàn toàn không nhìn. |
| Tích hợp hệ sinh thái MoMo/đối tác | Sandbox do nhóm chuẩn bị và adapter live local | Chưa MoMo/partner production auth, payment, refund hoặc vận hành thương mại. |

Nguồn vision: `mimi-ai/docs/personal-assistant-vision.md` là context người dùng lưu01/12, ghi rõ phát triển sau. `product-direction.md` ghi ưu tiên gần hạn chuyển **landing trước → launch/demo tổng≤3 phút**, Personal Assistant đầy đủ để sau. Không suy backlog từ vision thành yêu cầu đã triển khai.

## Những chuyển dịch có lịch sử và evidence

### Từ frontend demo sang backend và sandbox thực thi local

- Ban đầu FE dùng mock booking/order và resolver rules; shared surface được ghép manual/Calling, chưa có SDK voice/payment. Các phần đó vẫn tồn tại cho fixture/regression.
- Backend nghiệp vụ local bổ sung29/11: account/address/consent/reminder/order/seat ledger, tách lớp. **Không chuyển tài khoản FE sang API**; hai miền lưu trữ vẫn riêng.
- Cinema được nối catalog/showtime/seatmap sandbox, ID live từ UI; UI inventory cho tool. Sau đó thêm gateway Cinestar hold opt-in, không mở rộng claim sang cả ba rạp.
- Highlands/FUTA02–03/12 chuyển mặc định sang live sandbox, cùng surface ở manual/Calling/Accessibility; server cart/hold/attempt/quote/checkout/status thay phần local trong đường live. Fixture cần flag riêng, lỗi live không tự fallback.
- Đơn fixture, `/me/orders` local và đơn partner reference không được gộp nghĩa. Đây là thay đổi nghiệp vụ đáng kể nhưng vẫn **sandbox**, không nâng thành transaction production.

Nguồn: `mimi-ai/docs/architecture.md`, `backend-business.md`, `highlands-futa-integration.md`, `highlands-futa-hardening-2026-12-03.md`, source/tests map.

### Model và pipeline

- Voice architecture ghi nhận ưu tiên Blaze d3 thay vì tự A/B nhiều TTS, mẫu đầu người dùng duyệt; giữ model pin. Không phải kết luận benchmark TTS toàn thị trường.
- Runtime LLM chỉ DeepSeek Flash/Pro; OpenAI loại khỏi đường gọi theo yêu cầu được ghi lại. Flash default, Pro dùng thử/đối chiếu. Không tự đổi default vì một bảng điểm nhỏ.
- VietASR giữ default code/rollback; trước hết tối ưu gợi ý tên theo catalog và thử decoder bias. Sau đó người dùng cho thử PhoWhisper-small; `backend:voice` chọn PhoWhisper mặc định nếu không override. Đây là đổi backend/checkpoint có opt-in, không phải fine-tune.
- Tối ưu preload/worker tái dùng và LLM→TTS theo câu giảm một số chờ trong QA, nhưng pipeline vẫn half-duplex; chưa tự barge-in.

Lý do có nguồn và phần chưa xác minh được tách trong [TECHNICAL_DECISIONS](TECHNICAL_DECISIONS.md). Không suy định hướng cũ “streaming” thành stateful STT streaming hoặc full-duplex đã hoàn thành.

### Dynamic UI từ điền form sang hỗ trợ quyết định

Cinema bổ sung góc nhìn price/schedule/availability/endTime, so tuần và numbered seat options; Highlands/FUTA thêm panel theo snapshot. Đổi presentation không đổi booking; optionIndex/referenceIndex/lineIndex/unitIndex gắn danh sách hiện tại. Sau các lỗi benchmark, nguồn số người tin cậy và kiểm lời đáp cuối được bổ sung. Mục tiêu sản phẩm vẫn là người dùng quyết định; code hiện tại cho thấy lớp bảo vệ còn có false positives.

Đây là context từ dữ liệu tác vụ hiện hành, **không** là calendar/personalization engine. So giờ phim kết thúc không tự biết giờ về nhà hoặc thời gian đi lại của người dùng.

### Landing/video và cách diễn đạt khả năng

`product-direction.md` ghi cập nhật01/12: bỏ section gợi nhớ và FAQ tương ứng; không đưa nhãn demo/tiến độ vào nội dung quảng bá, đồng thời không thay bằng claim memory đã hoạt động. Dịch vụ chưa hỗ trợ vẫn cần entry trạng thái phù hợp, không CTA đặt giả. Không lấy việc thiếu disclaimer marketing làm bằng chứng đã tích hợp.

Launch kể sản phẩm rộng hơn ba flow; demo chọn case để chứng minh core. Video trong repo đã có source/recording/EDL và media được LFS quản lý. Case ghi hình có môi trường cụ thể, cắt khoảng chờ; không dùng thay benchmark chất lượng/latency.

## Mốc Git để ChatGPT tra cứu

| Commit / PR | Điều có thể truy trong Git | Điều không được suy |
|---|---|---|
| `5519345`, `704e261` | Realtime voice/local backend (commit/merge #5) | Commit title không chứng minh production end-to-end. |
| `a31f131` | Hoàn thiện UI/accessibility/voice handoff | Không chứng nhận WCAG/người khiếm thị. |
| `95282f3` | Live data CGV/Lotte/Cinestar tới UI/tools | Đọc data không tự có booking/payment. |
| `0248c3d` | Voice context và seat suggestion validation | Không phải Personal Calendar context. |
| `4bede2d` | Archive launch/voice demo và LFS media | Video không là phép đo latency. |
| `f7a2da9` | Cinema voice UI, local holds, benchmark tooling | Chỉ phạm vi sandbox/opt-in được code hỗ trợ. |
| `3b590c4` | Tổ chức bộ docs/evidence sơ bộ | Có docs không nghĩa mọi kế hoạch đã chạy. |
| `0d948ce` | Chuẩn hóa tên Highlands trong docs; base của nhiều local run | Benchmark dùng dirty/frozen source riêng, không chỉ cây tại commit này. |
| `b2e5432`, `35cd8ad` | Highlands rebrand service / merge #11 | Không xác nhận quan hệ chính thức với thương hiệu. |
| `22e831b`, `c267d10` | Commit bản local mới: partner live/hardening/cinema guards/v3-v4; merge main giải xung đột | Không phải paid benchmark mới hoặc sửa lại báo cáo cũ. |
| `43023997d5564946410685360b7c5133044dc778` | Merge #12, nền handover, code và output mới có trên main | Merge không xác nhận deployment production READY. |

Short SHA chỉ để tra lịch sử; full base SHA được cố định ở đầu mỗi tài liệu. Không có biên bản đầy đủ mọi quyết định trong commit message; lý do vắng nguồn vẫn phải ghi chưa xác minh.

## Các điểm cần hòa giải khi ChatGPT viết tài liệu sau này

1. Đặt thuật ngữ “đã tích hợp” kèm **API sandbox local**, tách rõ production và từng dịch vụ.
2. Cập nhật trạng thái nội dung từ source/evidence mới nhất, giữ báo cáo v1–v4 nguyên bản; không lấy số185/215/246 từ các mốc khác rồi gọi là test của SHA mới.
3. Không gộp “UI theo ngữ cảnh” với “hiểu lịch trình/sở thích dài hạn”.
4. Không đổi lời marketing/README trong handover này; phần viết lại là nhiệm vụ ChatGPT sau khi người dùng chốt nguồn/claim.
5. Các quyết định thi/vision chưa lưu, quyền tài sản, hợp tác chính thức và số đo người dùng còn thiếu được liệt kê cuối [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md).

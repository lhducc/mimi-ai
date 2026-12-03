# Khi một yêu cầu bị timeout, đặt lại có thể là quyết định sai

**MiMi · Quality & Production Readiness**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

## Cập nhật tích hợp 03/12/2026

Phần dưới giữ phân tích và evidence nền `4302399`. Snapshot tích hợp mới đã nối API tài khoản/hồ sơ/địa chỉ/lịch, kiểm quyền sở hữu và chặn dùng dịch vụ khi chưa đăng nhập; bổ sung hồi quy tra cứu rạp, chọn ghế và chuyển bước Dynamic UI. [Phạm vi lịch](../../mimi-ai/docs/personal-calendar.md) và [trạng thái AI](../../mimi-ai/docs/ai-build-status.md) ghi rõ hành vi nào được kiểm với model thật, provider giả, browser hay API.

| Kiểm tra trên bản hợp nhất | Kết quả/phạm vi |
| --- | --- |
| `npm run check` tại `mimi-ai/` | Typecheck, ESLint và production build đạt |
| `python -m pytest tests -q` tại backend | 306 passed, 1 live opt-in skipped; không gọi LLM trả phí |
| Browser + API sandbox có tài khoản QA | Điều hướng rạp→phim→suất; ID lặp/step cũ; layout FUTA desktop/mobile và count từ ghế; phạm vi riêng trong tài liệu QA |
| DeepSeek live QA | Đã kiểm các ca trọng tâm theo [build status](../../mimi-ai/docs/ai-build-status.md); không phải benchmark đầy đủ hoặc mọi tổ hợp hội thoại |
| CI / EC2 | Giữ workflow/frontend/backend checks và auto-deploy từ `main`; merge không tự chứng minh kết quả deploy |

Các ca mới chưa xác nhận mic người thật, toàn bộ frontend suite, nghiên cứu người dùng đại diện, load/soak hoặc thanh toán production. Hai test fixture UI cũ cần cập nhật đăng nhập vẫn được ghi nhận trong trạng thái kỹ thuật; không coi build đạt là toàn bộ UI test đạt. Lịch riêng chỉ nhắc trong app, chưa có push khi đóng app. Khoảng đệm30 phút không phải thời gian đi đường đo được.

Tài liệu chạy mới: [EC2 deployment](../../deploy/ec2/README.md). Các con số và phát hiện bên dưới là evidence lịch sử, không cộng dồn thành số ca độc lập của bản mới.

## 1. Không nhận được kết quả không có nghĩa yêu cầu thất bại

Hãy hình dung người dùng đã xác nhận đặt vé xe. MiMi gửi yêu cầu đến sandbox FUTA. Server có thể đã tạo booking, nhưng mạng mất trước khi MiMi nhận được phản hồi.

Nếu ứng dụng hiểu timeout là “chưa đặt được” và tự gửi lại một yêu cầu mới, có thể phát sinh hai booking. Nếu khẳng định đã đặt thành công, người dùng lại nhận thông tin chưa được xác minh.

Vấn đề ở đây là **trạng thái chưa rõ (unknown outcome)**, không chỉ lỗi kết nối.

![Trạng thái tạo booking khi timeout](assets/unknown-outcome.svg)

*Hình 1. Logic giản lược của cơ chế chống gửi trùng ở gateway FUTA sandbox.*

## 2. Tại sao không retry giống nhau ở mọi dịch vụ?

Highlands có Idempotency-Key của đối tác: gửi lại cùng một attempt có thể sử dụng cùng key. FUTA chưa có idempotency tạo booking phía remote. Vì thế cùng một chiến lược retry không phù hợp.

| Bước | Highlands | FUTA |
| --- | --- | --- |
| Trước khi gửi | Kiểm revision, expected total, cartId và xác nhận | Kiểm revision, quote và xác nhận; lưu attempt pending |
| Khi đã có kết quả | Lưu đơn/phiên; tách tạo payment | Phát lại kết quả attempt đã lưu |
| Khi không biết remote đã xử lý | Không tự tạo attempt mới để lách trạng thái | Chặn retry cũ và attempt mới trong phiên bằng BOOKING_STATUS_UNKNOWN |
| Giới hạn | Có thể còn giỏ nháp remote chưa checkout | Chưa có cơ chế đối soát tự động đầy đủ sau crash giữa hai hệ thống |

Idempotency là xử lý lặp lại cùng yêu cầu mà không tạo thêm hiệu ứng không mong muốn. Việc lưu attempt ở MiMi giảm rủi ro nhưng không biến API remote thành idempotent. Nhóm không tuyên bố exactly-once xuyên hai hệ thống.

Nguồn: [Partner integration](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-integration.md), [PartnerBookings](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/mimi/partner_booking.py).

## 3. Dừng phản hồi không có nghĩa hành động từ xa chưa xảy ra

Trong QA Highlands, một action cập nhật giỏ có thể đã đến server nhưng UI chưa nhận response. Nếu người dùng bấm Dừng phản hồi, bỏ response chỉ giải quyết phần nhìn thấy; giỏ remote vẫn có thể đã đổi.

Nhóm phát hiện và sửa các trường hợp này trong hardening ngày 03/12. Rollback snapshot có revision để không ghi đè tab khác hoặc đơn đã gửi. Khi không xác minh được rollback, kiểm cartId ở bước xác nhận giúp chặn việc gửi nhầm giỏ có cùng giá.

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant F as MiMi UI
    participant P as Gateway / sandbox
    F->>P: Cập nhật giỏ
    P->>P: Remote đã thay đổi
    U->>F: Dừng phản hồi
    P-->>F: Kết quả đến muộn
    F->>P: Khôi phục snapshot nếu revision còn hợp lệ
    P-->>F: Kết quả hoặc trạng thái chưa rõ
```

*Hình 2. Tình huống giản lược, không cam kết rollback luôn thành công khi mạng đứt.*

Tương tự, FUTA từng tạo hold khi thiếu điểm đón/trả. Bản sửa kiểm điều kiện trước hold và tách revision hold khỏi revision quote để nhả đúng hold bị hủy. TTL là lớp bảo vệ bổ sung, không phải cơ chế hủy nguyên tử.

### Một số lỗi đã tái hiện trong quá trình hardening

| Trước bản sửa | Cách xử lý | Phạm vi evidence |
| --- | --- | --- |
| Giỏ Highlands 404 dẫn tới 500 | Trả giỏ rỗng với revision mới | Test fail-before/pass-after |
| Phiên hết hạn vẫn tái sử dụng cache | Bỏ cache, mở lại tạo phiên mới, không replay write | Test hồi quy |
| Init đến sau logout | Kiểm session generation | Test hồi quy |
| Hủy action nhưng giỏ/hold đã đổi | Rollback/release theo revision thích hợp | Browser với WS kịch bản + HTTP sandbox |
| Đọc đơn A đến muộn ghi đè B | Hủy request cũ, kiểm signal | Test readout race |
| JSON partner thiếu trường | INVALID_PARTNER_RESPONSE, không bịa dữ liệu | Guard adapter |

Nguồn: [Hardening 03/12](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-hardening-2026-12-03.md) · [Backend tests](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/tests/test_partner_booking.py) · [Partner live tests](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/partners-live.spec.ts) · [Readout test](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/partner-readout.spec.ts).

Không coi lỗi đã được regression kiểm tra là lỗi hiện đang tái hiện; cũng không suy rằng mọi biến thể tương tự đã hết.

## 4. Chọn ghế khác với giữ ghế

Hai người dùng có thể cùng nhìn thấy một ghế trống. Một lựa chọn trên UI không ngăn người khác chọn ghế đó. Giữ chỗ cần trạng thái riêng ở hệ thống sở hữu inventory.

MiMi có gateway Cinestar local opt-in: xác nhận chủ động, giữ, hủy và hết hạn. Evidence local ghi nhận browser thứ hai bị từ chối khi ghế đang được giữ; hủy hoặc hết hạn năm phút giải phóng ghế. Có observer độc lập trong phạm vi test.

Đây không phải thử tải cạnh tranh và không chứng minh giữ chỗ CGV/Lotte qua MiMi. Cookie jar và lock Cinestar local còn trong memory; chưa có đảm bảo restart recovery production.

Nguồn: [Evidence giữ ghế](../research/04-ai-reliability/evidence/cinestar-holds.json) · [Gateway](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/mimi/cinema_holds.py).

## 5. Chất lượng được kiểm ở những lớp nào?

| Loại kiểm chứng | Phạm vi |
| --- | --- |
| Schema / unit | Dữ liệu sai kiểu, policy, ownership, revision, transaction local |
| Integration / HTTP | Contract, giỏ, hold, quote, xác nhận, trạng thái sandbox |
| Browser | Tương tác, DOM, state, cancellation, reconnect và readout |
| Model / voice QA | Luồng có model thật hoặc audio tổng hợp, tách khỏi fixture |
| Fault injection | Phục hồi lỗi chủ động đưa vào, không tính là lỗi tự nhiên |
| Deployment | Cần xác nhận version, URL, backend routing và điều kiện vận hành riêng |

Khi chuẩn bị PR #12, handover ghi nhận check/build/lint/typecheck đạt; backend **253 passed, 1 live opt-in skipped**; nhóm frontend fixture/context/session/readout **47 passed**; Highlands Java **52 tests, 0 failures/errors**. Không cộng các con số này với báo cáo cũ thành tổng test độc lập. Không phải full frontend suite hay lượt live model benchmark mới.

Partner report trước đó ghi 16 API live đạt, 11 browser đạt/13 skip có chủ đích; các ca này không được chạy lại trong handover. Idle 65 giây không gọi LLM là evidence kiểm phiên local, không phải soak test.

Nguồn: [Integration report](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-integration.md), [idle evidence](../research/04-ai-reliability/evidence/idle-65s.json), [PR #12](https://github.com/lhducc/mimi-ai/pull/12). Số test mới lấy từ bản bàn giao ngày 03/12.

## 6. Production readiness — đã có code không đồng nghĩa đã vận hành

| Hạng mục | Hiện trạng theo nền 4302399 | Điều cần xác nhận trước production |
| --- | --- | --- |
| Frontend/PWA | Có build; tài liệu deployment lịch sử ghi Vercel READY | Xác minh đúng bản main mới và URL cho giám khảo |
| Backend voice | Local, worker model và WebSocket | Hosting, TLS/routing, capacity, timeout, quan sát |
| Partner sandbox | HTTP local và checkout mô phỏng | Contract/auth chính thức, đối soát, refund/payment |
| Data | SQLite, migration, session/ownership trong phạm vi local | Backup/restore, retention, multi-instance, recovery |
| Reliability / security | Regression và QA phạm vi hẹp | Load/soak, SLO, failover, pentest độc lập |
| Accessibility | Giao diện và test frontend | Người dùng mục tiêu, screen reader thật |

Preview PR #12 ghi BLOCKED tại thời điểm handover, chưa rõ nguyên nhân; merge main không xác nhận deploy production. Vercel frontend tĩnh không tự chứa FastAPI, worker, model và database đối tác; proxy dev không tự tồn tại trên production.

Nguồn: [Deployment](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/deployment.md). Trạng thái mới chưa được kiểm lại trong lượt viết tài liệu này.

---

**Độ tin cậy không chỉ là làm cho luồng thành công chạy được, mà còn là biết hệ thống nên làm gì khi chưa thể xác nhận kết quả.**

[Engineering Excellence](../03-engineering-excellence/README.md) · [Compliance & Responsible AI](../05-compliance-responsible-ai/README.md) · [Research & Benchmark](../04-research-benchmark/README.md)

*Phạm vi commit 4302399. Không chạy lại tests, không xác nhận production hoặc pentest trong lượt biên soạn.*

# AI hỗ trợ lựa chọn, không thay người dùng quyết định

**MiMi · Compliance & Responsible AI**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

## 1. Một lời nói chưa phải là một giao dịch

Bạn hỏi “Chuyến nào rẻ nhất tối nay?”. Nếu trợ lý tự đặt chuyến có giá thấp nhất, nó đã biến câu hỏi tham khảo thành một giao dịch mà bạn chưa đồng ý.

Trong một hệ sinh thái tài chính và dịch vụ, hiểu sai ý định không chỉ làm trải nghiệm kém đi: nó có thể thay đổi lựa chọn, chiếm inventory hoặc tạo đơn ngoài mong muốn.

MiMi tách quyền đề xuất của AI khỏi quyền thực hiện giao dịch. Người dùng cần có khả năng xem, sửa và xác nhận thông tin trước những bước có ảnh hưởng nghiệp vụ.

![Ranh giới quyền của AI và người dùng](assets/decision-boundary.svg)

*Hình 1. Mô hình quyền ở cấp độ thiết kế. Checkout hiện là sandbox, không có giao dịch tiền thật.*

## 2. Human-in-the-loop: quyền quyết định được hiện thực hóa ra sao?

| Hành động | Vai trò của AI | Lớp kiểm soát |
| --- | --- | --- |
| Hỏi giá, lịch, chỗ trống | Đề xuất góc nhìn, điều kiện | Tính toán từ dữ liệu ứng dụng/sandbox; không tự chọn |
| Chọn phương án | Đề xuất lệnh có cấu trúc khi người dùng chọn | Kiểm scope, revision, dữ liệu và ACK |
| Review đơn | Hỗ trợ diễn giải hoặc đọc lại | Draft và giá hiện hành, người dùng có thể sửa |
| Gửi đơn Highlands/FUTA | Không có tool AI tạo đơn | Xác nhận HTTP chủ động, kiểm giá/revision và cartId với Highlands |
| Checkout | Không có tool AI thanh toán | Web checkout riêng của sandbox, người dùng thao tác và kiểm lại status |

Ví dụ, hai giỏ hàng có thể có cùng tổng tiền nhưng khác món. Chỉ so số tiền là chưa đủ để biết người dùng đang xác nhận đúng giỏ. Hợp đồng Highlands kiểm thêm cartId và revision; khi dữ liệu thay đổi, cần review/xác nhận lại.

Nguồn: [UI schema](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/mimi/ui_actions.py), [Partner integration](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-integration.md), [hardening](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-hardening-2026-12-03.md).

Các lớp bảo vệ này không chứng minh model hiểu mọi câu phủ định, không bảo đảm giao dịch phân tán exactly-once. Các giới hạn reliability được trình bày tại [Quality & Production Readiness](../06-quality-production/README.md).

## 3. Dữ liệu nào cần đến AI?

Để gợi ý suất chiếu, MiMi cần biết phim, lịch, giá và lựa chọn hiện tại. Không cần gửi toàn bộ hồ sơ hoặc thông tin xác thực chỉ để trả lời câu hỏi đó.

Trong luồng Highlands/FUTA, context UI gồm ID, catalog, lựa chọn, inventory, giá và mã issue cần thiết. Tài liệu tích hợp ghi nhận địa chỉ, tọa độ, contact, hold token, cookie và checkout token không được đưa vào context LLM của luồng này.

Backend nghiệp vụ local dùng scrypt cho mật khẩu và lưu hash token phiên. Gateway phiên sandbox dùng cookie HttpOnly/SameSite Strict, kiểm Origin cho mutation và lưu hash cookie. Key của provider nằm ở backend; biến VITE_* không phải nơi lưu secrets.

Điều cần phân biệt: frontend account hiện vẫn dùng localStorage; backend account API và phiên đối tác là các miền riêng. Không suy ra quy trình lưu trữ, xóa dữ liệu hoặc bảo mật production hoàn chỉnh từ một lớp bảo vệ local.

Đối với tầm nhìn Personal Assistant, nguyên tắc đề xuất là chỉ khai thác dữ liệu được phép và cần cho tác vụ; cho người dùng biết, sửa và xóa thông tin ghi nhớ. Đây là yêu cầu thiết kế tương lai, chưa phải năng lực đã triển khai đầy đủ.

Nguồn: [Backend business](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/backend-business.md), [Partner integration](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-integration.md), [Personal Assistant Vision](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/personal-assistant-vision.md).

## 4. Sandbox: phát triển giải pháp mà không giả định quyền truy cập đối tác

Các sandbox của nhóm cho phép thử contract, catalog, inventory và trạng thái nghiệp vụ. Tên thương hiệu giúp mô tả bối cảnh dịch vụ, không phải xác nhận quan hệ hợp tác.

| Nguồn/phạm vi | Cách sử dụng được ghi nhận | Căn cứ/việc cần xác nhận |
| --- | --- | --- |
| Cinema | Seed data, poster/catalog, lịch/giá/ghế mô phỏng | [Nguồn dữ liệu](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/cinema/seed-data/README.md), rà quyền artwork và phạm vi sử dụng |
| Highlands | Sandbox đồ uống và ảnh minh họa | [CREDITS](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/highland/backend/src/main/resources/static/images/CREDITS.md), kiểm từng ảnh/attribution |
| FUTA | Sandbox chuyến xe và ảnh minh họa | [CREDITS](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/futa-bus/backend/src/main/resources/static/images/CREDITS.md), kiểm độ khớp và quyền |
| Mascot, giọng, video, nhạc | Nhận diện, mẫu giọng và nội dung trình bày | Xác nhận quyền ảnh gốc, tham chiếu, recording, giọng và media |
| Model, font, thư viện | Runtime, build, test và video | Manifest/lockfile, license đúng phiên bản, quyền phân phối |

Bản kê chính thức trong repository là [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md). Tài liệu này không thay thế bản kê, không cấp quyền sử dụng và không phải kết luận pháp lý. Việc dữ liệu công khai hoặc model có thể tải được không tự động đồng nghĩa được quyền phân phối.

Không tuyên bố API/SDK MoMo hoặc đối tác thương mại đã được cấp, hay các thương hiệu đã xác nhận hợp tác. Tích hợp production là công việc tương lai cần thỏa thuận, contract và quy trình phù hợp.

## 5. Minh bạch về AI đã sử dụng

| Vai trò | Công cụ/model được ghi nhận |
| --- | --- |
| Runtime LLM | DeepSeek Flash mặc định, V4 Pro trong cấu hình/đối chiếu |
| Voice | Silero VAD, VietASR/PhoWhisper, Blaze d3/VieNeu |
| Hỗ trợ phát triển và nghiên cứu | ChatGPT, Codex |
| Artwork bổ sung | ImageGen theo khai báo tài sản |

Không suy ra OpenAI được gọi trong runtime chỉ vì nhóm sử dụng ChatGPT/Codex khi phát triển. Danh sách AI hỗ trợ cần được thành viên rà để không bỏ sót công cụ đã dùng. Không công bố key, token, audio cá nhân hoặc log nhạy cảm để chứng minh việc sử dụng AI.

## 6. Những điều phải xác nhận trước khi phát hành

Bốn nhóm công việc chưa được xác nhận đầy đủ: quyền sử dụng tài sản và nhãn hiệu; license bắc cầu/model/media; kiểm kê AI thực tế của các thành viên; rà secrets và dữ liệu cá nhân trong toàn bộ ZIP cuối.

Về AI, cần đánh giá thêm hành vi từ chối, câu phủ định, thông tin sai, quyền riêng tư, luồng xác nhận và kiểm thử người dùng. Về hệ thống thanh toán, cần tích hợp qua cơ chế chính thức; không yêu cầu PIN/OTP trong hội thoại AI.

Đây là các điều kiện cần xem xét, không phải báo cáo tuân thủ đã hoàn tất. Nhóm chưa có xác nhận pháp lý độc lập, pentest hoặc chứng nhận production.

---

**AI được thiết kế để mở rộng khả năng lựa chọn của người dùng, không phải để lấy đi quyền lựa chọn đó.**

[Product Strategy](../01-product-strategy/README.md) · [Quality & Production Readiness](../06-quality-production/README.md) · [Khai báo tài sản và AI](../../THIRD_PARTY_NOTICES.md)

*Phạm vi đối chiếu: commit 4302399; không có rà soát pháp lý hoặc kiểm thử mới trong lượt biên soạn.*

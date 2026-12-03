# Khi AI hiểu đúng vẫn chưa đủ để hệ thống hoạt động đúng

**MiMi · Engineering Excellence**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

> **Cập nhật tích hợp 03/12/2026:** tài khoản/hồ sơ/địa chỉ/lịch đã nối backend API; các nguồn ghim `4302399` trong phần dưới là nền kiến trúc và evidence lịch sử. Xem thêm [trạng thái hiện tại](../../mimi-ai/docs/ai-build-status.md).

> **Hồi quy happy case 03/12:** kết quả tìm phim/ngày được trình bày trên UI trước khi trả lời; yêu cầu tuyến xe mới ưu tiên hơn ngữ cảnh rạp cũ. Tham chiếu chuyến đang hiển thị, đổi VIP/vị trí ghế và alias size được đối chiếu dữ liệu rồi chờ ACK. Xem [phạm vi kiểm chứng](../../mimi-ai/docs/ai-build-status.md#hồi-quy-happy-case-và-chuyển-ngữ-cảnh--03122026); không thay thế benchmark lịch sử bên dưới.

## 1. Từ câu trả lời đúng đến hành động đúng

Bạn yêu cầu MiMi chọn phương án ghế số hai. Model hiểu đúng câu nói. Nhưng nếu phương án đó thuộc suất chiếu trước, hoặc người dùng vừa đổi phim trên màn hình, việc chọn đúng số hai vẫn có thể dẫn đến một lựa chọn sai.

Bài toán của MiMi vì vậy không chỉ là Natural Language Understanding. Đó còn là bài toán **đồng bộ ý định, trạng thái giao diện và dữ liệu nghiệp vụ**.

Nhóm lựa chọn để LLM đề xuất lệnh, còn ứng dụng chịu trách nhiệm kiểm tra và áp dụng. Trạng thái sau khi áp dụng được trả về phiên hội thoại; lời nói không được coi là bằng chứng thao tác đã thành công.

![Các lớp trách nhiệm của MiMi](assets/architecture.svg)

*Hình 1. Kiến trúc logic tại phạm vi local/sandbox; sơ đồ không biểu thị một cụm production đã triển khai.*

## 2. Ai chịu trách nhiệm cho điều gì?

| Thành phần | Trách nhiệm | Không được coi là |
| --- | --- | --- |
| React / TypeScript / Vite PWA | Surface nghiệp vụ, bản nháp, thao tác trực tiếp, kiểm lệnh và ACK | Nguồn tồn kho chính thức của đối tác |
| FastAPI / Session / WebSocket | Điều phối phiên, cung cấp context, kiểm tool, quản lý lượt và phản hồi | Một LLM tự do thực hiện mọi giao dịch |
| DeepSeek adapter | Hiểu yêu cầu, đề xuất tool arguments, diễn đạt kết quả | Nguồn giá, ghế trống hoặc trạng thái thanh toán |
| Worker VAD / STT / TTS | Chuyển đổi giữa âm thanh và ngôn ngữ | Cơ chế tự quyết định nghiệp vụ |
| Partner adapter / sandbox | Catalog, inventory, giỏ, hold, quote và trạng thái theo contract | API thương mại chính thức của các thương hiệu |

Các service sandbox có backend, frontend và dependencies riêng. MiMi kết nối qua adapter HTTP. PWA không mang theo backend, model hay database đối tác xuống thiết bị.

Nguồn: [Kiến trúc gốc](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/architecture.md), [Session](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/mimi/session.py), [UI actions](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/mimi/ui_actions.py).

## 3. Vòng điều phối: đề xuất → kiểm tra → áp dụng → xác nhận

Một lệnh như “chọn phương án hai” cần chỉ đến phương án thuộc danh sách đang được công bố, không chỉ một con số trong lịch sử hội thoại.

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant F as Frontend
    participant S as MiMi Session
    participant L as DeepSeek
    U->>F: Nói hoặc nhập yêu cầu
    F->>S: Context của tác vụ hiện tại
    S->>L: Yêu cầu và công cụ
    L-->>S: Lệnh có cấu trúc
    S->>S: Kiểm schema và điều kiện
    S->>F: Lệnh đã qua kiểm tra
    F->>F: Kiểm scope / revision, áp dụng
    F-->>S: ACK và context mới
    S->>L: Kết quả thực thi
    L-->>S: Lời đáp
    S-->>F: Phản hồi sau kiểm tra theo phạm vi
```

*Hình 2. Luồng thành công giản lược; nhánh lỗi có thể trả kết quả từ chối, yêu cầu sửa hoặc dừng lượt.*

ACK (acknowledgement) là xác nhận ứng dụng đã xử lý lệnh. Nó cho phiên AI biết việc gì thực sự xảy ra, thay vì suy luận từ lời model vừa nói.

Revision là phiên bản trạng thái. Nếu người dùng vừa đổi lựa chọn, kết quả từ lượt cũ không nên được ghi đè lên bản nháp mới. Scope xác định phạm vi hợp lệ của dữ liệu như rạp, phim, ngày và suất.

Cơ chế này có chi phí: thêm vòng giao tiếp, kiểm tra và xử lý bất đồng bộ. Benchmark V4 vẫn ghi nhận guard chặn nhầm và ca lời đáp không khớp UI. Vì thế nhóm không tuyên bố ACK tự nó giải quyết mọi lỗi đồng bộ.

Đọc [Dynamic UI](../02-product-innovation/dynamic-ui/README.md) để xem ca phân tách ngày tham khảo và ngày đặt; [controller frontend](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/src/features/assistant/useAiAssistant.ts), [WebSocket client](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/src/shared/lib/aiSession.ts) và [ca kiểm thử UI](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/ai-ui-actions.spec.ts#L224-L234).

## 4. Giọng nói: trải nghiệm không chỉ phụ thuộc tốc độ LLM

Một người dùng dừng nói, nhưng chưa nghe thấy phản hồi. Khoảng chờ có thể xuất hiện ở nhiều nơi: nhận biết hết câu, nhận dạng, gọi model, áp dụng lệnh giao diện, kiểm lời đáp và phát âm thanh.

| Công đoạn | Cách hiện thực hóa |
| --- | --- |
| VAD — nhận biết đoạn có tiếng nói | Silero ONNX, đầu vào 16 kHz |
| STT — chuyển giọng nói thành chữ | VietASR là default cấu hình code; lệnh backend:voice mặc định chọn PhoWhisper nếu không override |
| Điều phối | Session và DeepSeek Flash/Pro; Flash mặc định, non-thinking |
| Thực thi UI | Tool có cấu trúc, validator, ACK, context mới |
| TTS — chuyển chữ thành giọng nói | Blaze d3 ONNX fp32 qua VieNeu, PCM đầu ra 48 kHz |

Nhóm tái sử dụng worker và preload để tránh khởi tạo lại model ở mỗi lượt; LLM và TTS có thể chồng một phần theo câu. Đây là cách giảm những khoảng chờ không cần thiết, chưa phải số đo cải thiện end-to-end có đối chứng.

PhoWhisper xử lý câu sau endpoint và không có native partial streaming như nhánh VietASR. Pipeline hiện tại vẫn half-duplex; có nút ngắt lời và cancellation nhưng chưa tự nhận biết đầy đủ lời người dùng nói chen khi TTS đang phát, chưa có AEC hoàn chỉnh.

Nguồn: [Voice architecture](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/voice-architecture.md), [model manifest](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/model-manifest.json), [STT experiments](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/training/README.md). Số liệu và lựa chọn STT được diễn giải tại [Research & Benchmark](../04-research-benchmark/README.md).

## 5. Tách những miền trạng thái dễ bị nhầm lẫn

| Miền | Nơi quản lý | Ranh giới |
| --- | --- | --- |
| Tài khoản, hồ sơ, địa chỉ, lịch cá nhân | API FastAPI, SQLite, quyền sở hữu theo token | FE đã nối API; số điện thoại chưa xác minh SMS |
| Bản nháp lựa chọn và vé/đơn theo luồng hiện hữu | State/localStorage và phiên đối tác theo loại nghiệp vụ | Không coi đây là đồng bộ toàn bộ ví/đơn theo tài khoản |
| Nghiệp vụ local | FastAPI, service/repository, SQLite | Account, reminder, ledger fixture không phải đơn đối tác thật |
| Phiên Highlands/FUTA | Cookie phiên browser, SQLite, API sandbox | Không phải tài khoản đối tác liên kết hoặc đồng bộ đa thiết bị |
| Hội thoại | Session, context UI và lịch được phép đọc từ backend | Không phải bộ nhớ sở thích dài hạn; chưa có tool ghi lịch từ lời nói |

Ví dụ: chọn ghế trên giao diện chỉ thay bản nháp. Giữ ghế là thao tác riêng có ảnh hưởng inventory sandbox. Đặt đơn và thanh toán lại là những bước khác.

Backend local dùng migration, WAL, foreign key, unique constraints và transaction; không suy ra tính nguyên tử xuyên nhiều hệ thống từ transaction SQLite. Lý do chọn SQLite thay các DB khác chưa có ADR đầy đủ, nên không gán cho nhóm một quyết định so sánh chưa được ghi nhận.

Nguồn: [Backend business](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/backend-business.md), [Partner integration](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/highlands-futa-integration.md).

## 6. Thiết kế cho khả năng thay đổi, không hứa kết quả bất biến

Runtime cho phép DeepSeek Flash và V4 Pro qua adapter; giới hạn gọi trả phí được kiểm trước HTTP. Nghiệp vụ và giao diện không nằm trong model weights. Điều này tạo ranh giới thuận lợi để thử model khác mà không thay toàn bộ flow.

Nhưng khả năng thay thế về interface không đồng nghĩa chất lượng tương đương. Các lỗi tool arguments, số vòng sửa, độ trễ và cách diễn đạt vẫn phụ thuộc cả model lẫn hệ thống. V3/V4 cho thấy chính harness và validator cũng ảnh hưởng kết quả.

Nhóm giữ nguyên evidence theo phiên bản và coi tính linh hoạt của model là câu hỏi nghiên cứu, không phải chứng nhận model-agnostic.

## 7. Những quyết định kỹ thuật có trade-off

| Quyết định | Giá trị thiết kế | Chi phí / giới hạn |
| --- | --- | --- |
| Structured tool + validator | Giảm lệnh ngoài contract | Guard có thể chặn nhầm |
| ACK và revision | Phản hồi dựa trên trạng thái mới | Nhiều vòng điều phối, race cần xử lý |
| Worker local được tái sử dụng | Hạn chế cold start lặp lại | Quản lý vòng đời và tài nguyên |
| Surface dùng chung | Không tách nghiệp vụ theo chế độ tương tác | Cần bảo vệ lifecycle và kiểm khả năng tiếp cận |
| Adapter sandbox | Kiểm contract và lỗi từ xa | Chưa có auth/SLA/payment production |

Đọc [Quality & Production Readiness](../06-quality-production/README.md) cho các ca timeout, giỏ hàng và hold; [Research & Benchmark](../04-research-benchmark/README.md) để xem bằng chứng đo.

---

**Điều nhóm muốn kiểm soát không chỉ là AI nói gì, mà là ứng dụng thực sự làm gì sau câu nói đó.**

*Phạm vi: commit [4302399](https://github.com/lhducc/mimi-ai/commit/43023997d5564946410685360b7c5133044dc778). Không có phép đo hay kiểm thử mới trong lần biên soạn này.*

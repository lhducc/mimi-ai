# Phương án tích hợp Highlands và FUTA — 02/12/2026

Trạng thái: đã triển khai luồng sandbox và UI theo ngữ cảnh; xem [triển khai, cách chạy và phạm vi kiểm chứng](highlands-futa-integration.md). Phần khảo sát bên dưới ghi lại thời điểm trước triển khai; package và tên hiển thị Highlands đã được cập nhật. Các phần auth đối tác/loyalty/đổi vé/đối soát tự động trong kế hoạch chưa hoàn tất.

## Cơ sở khảo sát

- Workspace đang ở `codex/mimi-realtime-sandbox`, có thay đổi chưa commit của người dùng tại backend cinema và tài liệu. Không checkout, merge hoặc ghi đè những thay đổi này.
- `origin/main` đã fetch tại `35cd8ad`, có `highland/`, `futa-bus/` và đổi tên Bamboo Bean sang Highlands. Workspace vẫn còn package Java `com.mimi.bamboobean`; khi triển khai phải đối chiếu main, không dựng adapter dựa vào tên package cũ.
- Hai báo cáo integration issues kiểm commit `073f6a1`. Không mặc định mọi lỗi còn nguyên: code hiện tại đã bỏ `count` khỏi BusArgs, ưu tiên `availableTrips` của UI và có chờ mount surface trong Session.
- Ngày khảo sát, GET health ở `127.0.0.1:8080` và `127.0.0.1:8081` đều bị từ chối kết nối. Chưa kiểm runtime, số lượng seed, model voice hoặc các kết quả test do phía sandbox báo cáo.

Nguồn: `backend/mimi/{tools,ui_actions,session,partner_cinema,cinema_holds}.py`, `backend/mimi/business/`, các surface và mock frontend; `../../highland/docs/mimi-integration.md`, `../../highland/docs/api-v2-contract.md`, `../../futa-bus/docs/MIMI-API.md`, `../../futa-bus/docs/api-contract.md` và controller/service Java tương ứng. Nếu tài liệu mâu thuẫn, đối chiếu controller, service và OpenAPI của tiến trình thực sự chạy.

## Kiến trúc đề xuất

```text
Thủ công / Calling / Accessibility
              |
              v
BusTaskSurface / HighlandsTaskSurface
              |
     API cùng origin của MiMi
              |
   controller -> service -> partner adapter
              |                   |
      lưu liên kết giao dịch       +-- Highlands :8080
                                  +-- FUTA :8081

Voice tools -> cùng service/adapter + snapshot UI đang mở
```

FE gọi các endpoint có kiểu rõ ràng của MiMi. Backend MiMi gọi sandbox server-to-server; không dựng proxy tùy ý nhận URL/path từ client hoặc LLM. Dùng lại `httpx` đã có, HTTP có timeout và giới hạn response, client đóng theo vòng đời app. Không cần thêm framework hoặc database service mới.

Ưu tiên cách này thay vì thêm hai đường FE gọi trực tiếp sandbox: một nơi chuẩn hóa dữ liệu, giá, lỗi và quyền sở hữu giỏ/hold/đơn; token đối tác ở server; không phụ thuộc CORS của sandbox. Cinema hiện có proxy FE riêng, không bắt buộc refactor cinema trong đợt này. Proxy Vite `/api` đã chuyển tiếp tới MiMi; môi trường triển khai cần routing `/api` và WebSocket tương ứng.

Giữ dependency `app -> pages -> features -> shared`. Hai surface dùng chung ở cả ba chế độ; API/hook nghiệp vụ đặt trong feature tương ứng, HTTP/types chung chỉ đưa vào shared khi thực sự dùng chung. Không thay thiết kế đã duyệt.

## Một nguồn dữ liệu cho UI và AI

- Adapter Python dự kiến: `backend/mimi/partner_highlands.py`, `partner_bus.py`. Controller/service nghiệp vụ mới tách khỏi lớp HTTP đối tác, lắp vào app hiện có.
- Endpoint mới đề xuất dưới `/api/v1/partners/highlands` và `/api/v1/partners/futa`; không thay ý nghĩa các API đơn local hiện có. Cập nhật catalog công khai để trả nguồn partner khi bật tích hợp; test fixture chỉ chạy khi cấu hình rõ ràng.
- Base URL đọc từ cấu hình server, mặc định loopback 8080/8081. Chế độ live lỗi phải trả trạng thái lỗi/retry, **không tự thay bằng fixture**.
- Chuẩn hóa `snake_case` của đối tác sang DTO MiMi; giữ nguyên ID gốc tại adapter, không suy ID từ tên. Ảnh `/images/...` đi qua route ảnh giới hạn cho từng partner, không trả URL localhost để thiết bị khác phải gọi.
- UI context chỉ có ID, lựa chọn, catalog đang hiển thị, tổng do partner tính, trạng thái và revision. Không gửi contact, địa chỉ, tọa độ, hold token hoặc bearer token vào prompt.
- Tool đọc catalog/tìm chuyến gọi cùng service. Khi đọc snapshot UI, kiểm scope tuyến/ngày/số khách hoặc quán/giỏ và revision. Không đọc snapshot khác scope; không giữ bộ catalog fixture riêng để AI báo giá.
- Mỗi request phụ thuộc lựa chọn phải có cơ chế bỏ kết quả cũ. Đổi tuyến/ngày/quán, thao tác tay, đổi service hoặc kết thúc phiên làm vô hiệu request AI cũ. ACK chỉ xác nhận state đã áp dụng thành công.

## Highlands

1. Đọc `/beverage/stores`, `/categories`, `/products` và chi tiết sản phẩm. Lựa chọn quán dựa trên `supports_pickup`, `supports_delivery`, giờ mở cửa và trạng thái API; bỏ hai cửa hàng và hai món fixture khỏi đường live.
2. Editor dùng `sizes` và `option_groups` của đúng món, giữ ID option. Không ép mọi món có size M, đá và đường; validate nhóm bắt buộc, mặc định, giới hạn chọn và topping theo response. Các literal `ice`, `sugar`, `size` trong schema hiện tại cần mở rộng tương ứng; không chỉ đổi catalog rồi giữ validator cũ.
3. Tạo `/beverage/carts` sau khi có nơi nhận phù hợp. Thêm/sửa/xóa món và đổi quán/hình thức nhận qua API giỏ. Dùng cart/item ID của server; serialize mutation trong cùng giỏ, bỏ response cũ và đọc lại khi kết quả không rõ.
4. Giá dòng, phí giao, giảm giá và tổng lấy từ `CartDto.pricing`; dừng dùng `foodTotals()` và `linePrice()` để chốt giá live. Khi đổi quán/địa chỉ, server tính lại; hiện `issues[]` tại bước liên quan.
5. Bản đầu hỗ trợ pickup đầy đủ. Delivery chỉ mở checkout khi có `address_line`, `latitude`, `longitude` hợp lệ do người dùng cung cấp/xác nhận. DTO partner bắt buộc tọa độ; chuỗi địa chỉ FE hiện tại chưa đủ, không tự gán tọa độ cửa hàng hoặc điểm giả. Trường hợp chưa có tọa độ phải yêu cầu bổ sung hoặc chọn pickup.
6. Review đọc lại giỏ, yêu cầu `ready_to_checkout=true`. Người dùng xác nhận bản tóm tắt hiện tại rồi controller tạo `/beverage/orders` với `expected_total` và `Idempotency-Key` ổn định cho lần gửi đó. Giá/giỏ thay đổi phải xác nhận lại; retry cùng request dùng cùng key.
7. Payment được tạo theo lựa chọn chủ động và trả checkout URL đã kiểm host/path. Người dùng thao tác trên checkout sandbox. MiMi đọc lại đơn để biết trạng thái; không đưa endpoint simulate vào tool LLM. Khởi đầu dùng polling có giới hạn, chỉ thêm webhook khi cần và đã xác minh chữ ký.

Dữ liệu cũ trong localStorage giữ nguyên. Draft live có namespace riêng và không tự chuyển món `coffee`/`latte`, option hay giá fixture thành đơn đối tác.

## FUTA

1. Đọc `/bus/cities`, `/bus/routes`, tìm `/bus/trips?origin=&dest=&date=&passengers=`. Bỏ điều kiện tuyến ghi cứng; API quyết định chuyến và chiều có hỗ trợ. Đọc danh sách tại `outbound.items`, không giả định response là mảng.
2. Số khách là yêu cầu độc lập với ghế đã chọn. Thêm trường số khách ở search, cho phép AI cập nhật và yêu cầu số ghế khớp khi xác nhận. Chọn giới hạn tối đa **5**, theo `SeatService.MAX_SEATS`; FE/schema/business local đang lần lượt có các giới hạn khác nhau, phải đồng bộ trong đường live. Phân biệt chưa biết số khách với số ghế đang bằng 0; không tự chọn ghế để hợp thức hóa count.
3. Khi chọn chuyến, đọc `/bus/trips/{id}`. Render sơ đồ, tầng, vị trí, giá và điểm đón/trả của chuyến; bỏ `busLayout()` tạo ghế và `points` fixture trong đường live. Dùng `depart_at`/`arrive_at` có timezone, hiển thị giờ Việt Nam và ngày đến; không ghép ngày tìm kiếm với giờ mặc định.
4. Người dùng tiếp tục sau chọn ghế thì giữ `/trips/{id}/hold`. Lưu hold token ở server theo phiên, công bố `expires_at` cho UI; đổi ghế cập nhật hold, đổi chuyến hoặc bỏ luồng nhả hold. Khi hết hạn/tranh ghế phải tải lại inventory, không báo đang giữ nếu chỉ chọn trên FE.
5. Gọi `/bus/quote` với chuyến, ghế, điểm đón/trả và lựa chọn bổ sung. Review đọc giá/`issues` từ quote, không lấy tổng tính bằng cộng các ghế FE. Gửi `expected_total` khi tạo `/bookings`; xử lý `PRICE_CHANGED` bằng review/xác nhận lại.
6. `TripController` hiện không đòi đăng nhập khi hold; `BookingController` dùng `Auth.optional()` để tạo booking. Không cần lấy tài khoản demo dùng chung cho tất cả người dùng. Tuy nhiên `/me/...` cần bearer partner: bản guest tra đơn bằng code + phone ở server, không hứa có lịch sử/hủy/đổi/e-ticket có xác thực nếu chưa liên kết tài khoản đối tác.
7. `BookingService.create` hiện chưa thấy nhận Idempotency-Key. MiMi cần lưu attempt và khóa gửi đồng thời trong database, lưu mã/response thành công trước khi trả client. **Không retry POST tạo vé tự động sau timeout hoặc restart ở trạng thái chưa rõ**. Dedupe ở MiMi không thể bảo đảm exactly-once qua hai hệ thống; để tự phục hồi đầy đủ cần bổ sung idempotency hoặc endpoint tra cứu theo client request ID phía FUTA. Đây là phần cần phối hợp với đội sandbox, không thể giải quyết chỉ bằng khóa nút FE.
8. FUTA tạo payment cùng booking. Dùng checkout URL từ response; đọc lại payment/booking để lấy kết quả. Không coi mở trang checkout hoặc lưu DemoOrder là đã thanh toán/phát hành vé.

Tài liệu `MIMI-API.md` vẫn ghi một số endpoint cần token khác controller hiện tại. Runtime/OpenAPI và test trên bản chạy phải xác nhận lại trước khi bật mutation.

## Hợp đồng AI–UI và lưu giao dịch

- FE parser hiện không yêu cầu `surface` trong `ui.action`: không thêm trường chỉ để chữa triệu chứng. Proposal mở dịch vụ, patch `step` chuyển bước; thống nhất danh sách bước theo service và chờ handler/catalog sẵn sàng. Phân biệt lỗi chưa mount, đang tải, revision cũ, thiếu dữ liệu và nghiệp vụ bị từ chối.
- Lệnh mở review không được bỏ qua điều kiện giỏ/ghế/đón trả/contact. AI có thể điều hướng đến điểm cần bổ sung; chỉ báo đã cập nhật khi ACK ok.
- Sửa validator bus để dùng cities/trips live; Highlands dùng products/stores/options live. Không hợp nhất ID fixture vào tập ID live hợp lệ.
- Tool LLM được đọc và sửa draft/giỏ trong phạm vi phiên. Tạo đơn/payment/hủy cần xác nhận gắn với snapshot hiện hành; việc sửa hoặc tải lại giá làm mất hiệu lực xác nhận cũ. Không dùng một câu xác nhận chung cho các đơn khác nhau.
- FE hiện lưu `DemoOrder` local; không dùng trạng thái `saved` đó làm kết quả đối tác. Thêm bản ghi liên kết partner vào backend MiMi (migration mới), gồm owner/session, partner, remote ID/code, attempt, amount/status và thời điểm cập nhật. Không sửa/xóa tùy ý đơn; tài khoản này không đọc giỏ/hold/đơn tài khoản khác. Không tự gửi dữ liệu người dùng cũ sang đối tác.
- FE vẫn chưa nối auth API MiMi: trước khi lưu giao dịch theo account cần nối auth/onboarding hiện có, hoặc dùng session sandbox riêng được phân biệt rõ. Không tin account ID/phone do client gửi để chứng minh quyền sở hữu. Logout đóng phiên, dọn quyền thao tác và nhả hold phù hợp; không hủy đơn đã tạo chỉ vì logout.

## Các đợt thực hiện và điều kiện hoàn thành

| Đợt | Thay đổi | Điều kiện kiểm chứng |
|---|---|---|
| 1 — dữ liệu | Hai adapter + API đọc + FE dùng dữ liệu live + tool/schema/context cùng nguồn | Highlands có ID/size/options/quán từ API; FUTA tìm cả chiều ngược, số chuyến/giá AI khớp UI; API tắt hiện lỗi, không fallback fixture |
| 2 — draft nghiệp vụ | Giỏ Highlands, số khách/ghế/đón trả FUTA, hold và quote | Tổng Highlands trùng server; FUTA giữ/nhả/hết hạn đúng, tối đa 5 ghế, quote khớp review; đổi lựa chọn nhanh không nhận response cũ |
| 3 — giao dịch | Xác thực hoặc session sở hữu, migration liên kết đơn, xác nhận, tạo đơn/checkout và đọc trạng thái | Không trùng khi double-click; timeout có trạng thái chưa rõ; không tự retry bus; payment thất bại/hủy/thành công lấy từ partner; hai phiên không đọc đơn của nhau |
| 4 — hội thoại/QA | Các luồng thủ công/Calling/Accessibility, sửa test selector cũ và tài liệu chạy | Chuỗi người dùng nói -> tool -> UI ACK -> lời đáp cùng dữ liệu; không nhận thành công khi thiếu quán/số khách/quote; không có tool simulate/admin |

Triển khai đợt 1 cho cả hai trước, tiếp theo giỏ Highlands và hold/quote FUTA, rồi mới bật giao dịch. Không cần đợi liên kết loyalty, điểm, round-trip, đổi vé hay tracking bản đồ để hoàn thành luồng cơ bản.

## Chạy local và kiểm tra

- API: MiMi 8765, Highlands 8080, FUTA 8081. Web đề xuất: MiMi 5173, FUTA 5174, Highlands 5175. Đổi cấu hình web Highlands và frontend URL của checkout nếu cần, không chỉ đổi Vite port.
- Backend MiMi gọi server-to-server không yêu cầu thay CORS sandbox. Cập nhật CORS MiMi nếu dùng phương thức PATCH qua browser khác origin; request cùng origin qua `/api` không chịu hạn chế này.
- Dùng H2 profile cho QA tạm khi phù hợp hoặc DB sandbox riêng; không xóa/nạp lại dữ liệu PostgreSQL hiện có để chạy test. Kiểm date range seed trước khi chọn ngày test, không hard-code lịch 2026-12-07 mãi.
- Kiểm adapter bằng response hợp đồng và các trường hợp sai schema/lỗi mạng. Kiểm tích hợp live bằng API đọc trước; test mutation chỉ trên dữ liệu QA tách biệt.
- Từ `mimi-ai/` chạy `npm run check`, backend tests phù hợp và Playwright cho cả hai surface. Kiểm desktop/mobile và screen reader semantics khi đổi editor/sơ đồ/số khách. Live DeepSeek/STT/TTS là đợt kiểm riêng, ghi rõ model, cấu hình và bằng chứng; test fixture đạt không thay thế kiểm voice live.

Tài liệu này không khẳng định API đã chạy hoặc các tiêu chí trên đã đạt. Hai file báo cáo bên ngoài là đầu vào khảo sát; không đổi script voice, test hay code sandbox chỉ vì báo cáo có đề nghị.

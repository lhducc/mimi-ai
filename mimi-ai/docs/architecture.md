# Quy ước frontend MiMi

Cập nhật 03/12/2026 — frontend tài khoản/hồ sơ/lịch đã nối API backend. Xem [lịch cá nhân](personal-calendar.md) cho phạm vi, phiên xác thực, UI theo ngữ cảnh và giới hạn kiểm chứng. Các mô tả FE tài khoản chỉ dùng localStorage bên dưới là lịch sử trước thay đổi này.

## Highlands/FUTA live sandbox — 02/12/2026

03/12: xác nhận Highlands buộc đúng `cartId`, không chỉ đúng giá/revision. Hủy AI sau khi PUT đã hoàn tất có thể khôi phục snapshot giỏ trước bằng revision, không sửa đơn đã gửi hoặc ghi đè tab mới. Review không hợp lệ cũng hoàn tác bản nháp chưa áp dụng. FUTA chỉ giữ ghế sau khi kiểm đủ điểm cho bước review; hold từ action bị hủy được nhả theo revision riêng của hold, giữ nguyên qua các lần quote. Cache phiên bị bỏ khi hết hạn và init xếp hàng bị vô hiệu sau logout. Xem [báo cáo độ bền](highlands-futa-hardening-2026-12-03.md).

Ngữ cảnh dùng `busContext.ts`/`highlandsContext.ts` để tính phần trình bày từ snapshot API/UI; model yêu cầu góc nhìn bằng `partnerView`, không cung cấp giá hoặc tự tô thành đã chọn. Chuyến và phương án ghế dùng số thứ tự thuộc danh sách hiện tại. Highlands phân biệt `lineIndex` (cả dòng) và `unitIndex` (một ly), có thể tách dòng nhiều ly trước khi server chuẩn hóa lại. Schema cấm trộn presentation với mutation; `partner_policy.py` chặn thay lựa chọn từ câu hỏi/phủ định và yêu cầu panel hiện trước câu trả lời so sánh. Guard tiếng Việt có giới hạn, không thay thế xác nhận gửi đơn ở API.

Hai surface chọn đường live mặc định; fixture cũ chỉ dùng khi `VITE_MIMI_PARTNER_MODE=fixture`. LiveHighlandsSurface/LiveBusSurface dùng `/api/v1/partners` của MiMi, cùng ghép trong thủ công, Calling và Accessibility. Python PartnerBookings sở hữu phiên browser, giỏ/hold/attempt/đơn và xác nhận; PartnerServices gọi HTTP sandbox định sẵn. Có migration mới, không đổi nghĩa đơn local hoặc tự chuyển draft v2 thành giao dịch. Catalog/tool/validator đọc cùng nguồn live, lỗi không fallback fixture. Highlands theo nhóm option của món; bus theo inventory chuyến và số khách tối đa5. Ví dùng liên kết đối tác + status server, không cho giả chuyển trạng thái. Xem [triển khai và kiểm chứng](highlands-futa-integration.md) cho ranh giới phiên sandbox, timeout FUTA, checkout và các phần chưa nối.

## Context-aware cinema — 02/12/2026

Chuẩn bị v4: `cinema_selection_error` chặn thay lựa chọn từ câu hỏi so sánh/phủ định và chặn `suggestedSeats` thay danh sách đánh số hiện hành. `cinema_response.py` tính thứ/ngày và kiểm các khẳng định cụ thể theo snapshot cuối trước text/TTS. Lời bị chặn được log cùng lý do, model được yêu cầu sửa trong giới hạn vòng hiện có; không đổi UI để hợp thức hóa lời đáp. Bộ kiểm tra không phải bộ hiểu ngôn ngữ đầy đủ. Bộ chấm offline và điều kiện đóng băng đầu vào/review mô tả trong [protocol v4](benchmark-v4-protocol.md); chưa chạy phép đo v4.

Sau benchmark v3, `Session` bổ sung số người đã được người dùng xác nhận, độc lập với lựa chọn của model/UI. `request_policy.py` chặn thao tác gợi ý nhóm ghế có số lượng chưa xác nhận hoặc sai với yêu cầu; chưa biết thì hỏi lại. Đây là bản sửa sau phép đo, không làm thay đổi kết quả v3 đã lưu. Xem `backend/tests/test_cinema_party_policy.py` và [phạm vi kiểm chứng](cinema-context-aware.md).

Controller AI xoá context khi handler đang sở hữu surface unregister, chỉ khi context vẫn thuộc dịch vụ đó. Về màn chọn dịch vụ không còn công bố cinema đã unmount; không xoá bản nháp booking. Backend chặn câu trả lời cuối cho yêu cầu mở dịch vụ rõ ràng nếu surface tương ứng chưa được công bố. Nếu model bỏ qua tool, bộ điều phối gửi proposal cho đúng dịch vụ đã được nhận diện rõ từ yêu cầu, chờ UI context tối đa2 giây rồi lấy lời đáp dựa trạng thái mới; timeout không được xác nhận thành công. Text bị chặn không phát ra assistant/TTS. Discovery/hỏi lại tên mơ hồ giữ policy riêng.

CinemaMoviePicker sở hữu tab, kích thước lưới và số trang trong bộ nhớ; nhận danh mục/lựa chọn từ CinemaBookingSurface, không tự gọi API hoặc sửa booking khi đổi trang. Scope phân trang gồm danh mục/tab/lựa chọn/kích thước trang để lựa chọn từ AI hoặc manual hiện đúng vị trí khi thay đổi. Sắp chiếu chỉ hiển thị thông tin. Giữ bộ sắp xếp phim có suất của surface. Starter cinema dùng câu trung tính, local resolver kiểm ranh giới từ để “vé xem phim” không khớp “vé xe”.

Catalog cinema cho prompt và tool dùng chung `tools.cinema_catalog`. Khi adapter live bật, lỗi API trả catalog rỗng/cảnh báo thay vì fallback fixture; ưu tiên danh sách phim có ID đối tác đang hiển thị trên UI. Nút bắt đầu cinema không gán số người; `CinemaLens.partySize` không có mặc định, cần số rõ ràng trước khi gợi ý nhóm ghế. Sandbox local dùng SQL dump của nhóm qua profile mặc định và PostgreSQL riêng 54342; profile embedded dành cho fixture QA. Xem báo cáo QA cho phân biệt dữ liệu cũ/mới.

CinemaBookingSurface giữ góc nhìn hội thoại trong bộ nhớ, tách khỏi booking draft. `cinemaContext.ts` tính so sánh suất và tối đa ba phương án ghế từ dữ liệu đối tác; cùng snapshot được render và gửi trong ack/UI context. Model chỉ chọn góc nhìn/điều kiện hoặc số phương án, không tạo số liệu. `focusDate`/`focusTime` không chọn suất; option hết hiệu lực khi đổi scope. Schema mở rộng chỉ cho cinema, không áp dụng FUTA/Highlands. Xem [hành vi, giới hạn và kiểm chứng](cinema-context-aware.md).

## QA voice cinema với sandbox — 02/12/2026

Đã sửa yêu cầu đầu tiên đến trước khi mount UI và tải catalog/showtime/ghế đúng chain trước khi áp dụng nguyên tử. Handler đang tải bị loại nếu người dùng chạm đổi bản nháp, hủy lượt hoặc đổi surface. Thêm `npm run backend:voice` để opt-in chạy PhoWhisper/DeepSeek/d3. Cinestar qua 3 lượt audio tổng hợp/micro ảo với model và UI thật; CGV qua 4 lượt text gồm đổi ngày; LOTTE qua một lượt text sau chỉnh prompt. Raw STT còn sai tên riêng; người dùng đã thử mic thật và xác nhận UI chạy đúng. Đã sửa CINESTAR viết hoa bị d3 đánh vần bằng cách chuẩn hóa riêng text TTS thành Cinestar; chờ nghe duyệt phát âm. Không phải benchmark hoặc xác nhận giao dịch thật. Xem [báo cáo QA và evidence](voice-cinema-qa-2026-12-02.md).


## Tích hợp cinema sandbox — 02/12/2026

Đã gộp main `46a0d58` với code MiMi mới, giữ sửa ngày/giờ rảnh, inventory gợi ý ghế, FUTA/Highlands và video. Sandbox cinema cùng seed-data, đặc tả, QA và báo cáo đã gom vào `../cinema/`; xem [hướng dẫn](../../cinema/README.md).

FE đọc API rạp/phim/suất/ghế/bắp nước qua proxy Vite; backend voice đọc catalog sandbox và kiểm ID live + context UI. Context WebSocket được giới hạn 128 KB (các message khác vẫn 20 KB) thay vì loại context cinema lớn. HTTP adapter/tool chạy ngoài event loop; kiểm lại context sau validation để không áp dụng action cũ. Calendar, inventory và gợi ý lấy từ surface đang mở. ID live không dùng suất/ghế fixture trong lúc API chưa có dữ liệu.

Đây là tích hợp **đọc dữ liệu sandbox**; FE tài khoản, lưu lựa chọn và thanh toán vẫn local. Chưa nối API giữ ghế/phát hành vé/thanh toán đối tác. Proxy Vite là dev; deployment cần reverse proxy HTTP/WebSocket tương ứng. Chưa kiểm micro người thật hoặc benchmark production trong lượt này.


## Gợi ý từ inventory UI đang mở — 02/12/2026

Cinema công bố inventory ghế trống có phạm vi suất cho tool cinema_adjacent_seats. Bộ xếp hạng chỉ gợi ý chỗ liền nhau đang trống, loại hàng ghế đôi; suggestedSeats/suggestionReason hiển thị riêng với seats đã chọn. Đổi suất làm mất hiệu lực gợi ý. Date action đối chiếu lịch FE bảy ngày. Chấp nhận gợi ý mới áp dụng seats; không giữ chỗ hoặc phát hành vé.

Bus công bố catalog chuyến của đúng tuyến/ngày đang mở, dùng cùng duration với UI; backend nhận các ID có trong context đó. Highlands nhận storeId/size/ice/sugar kiểm theo cửa hàng/menu đang có, cập nhật cùng draft thủ công và mở menu khi đã đủ nơi nhận + món. Context/ack dùng cùng stateFor để tránh trạng thái trung gian. UI context không gồm hồ sơ, địa chỉ hay token. Nghiệp vụ vẫn FE local; chưa nối đối tác/thanh toán.

## FE booking preview v2 — 30/11/2026

Đã dựng FE trước khi nối sandbox đối tác theo yêu cầu mới. `features/cinema/CinemaBookingSurface.tsx` sở hữu luồng hệ thống/chi nhánh → phim → ngày/suất → hạng/vị trí ghế → bắp nước → liên hệ/review → thanh toán mô phỏng. `features/bus/BusTaskSurface.tsx` là luồng FUTA tìm tuyến/ngày → lọc/sắp xếp chuyến → chạm chỗ (không count trước) → đón/trả → liên hệ/review → thanh toán mô phỏng. Hai surface được ghép vào trang thủ công và Calling, dùng cùng draft localStorage v2; bỏ nguồn ghế và controller UI cinema riêng ở VoicePage.

`mocks/cinemaBooking.ts` có ba hệ thống, hai chi nhánh mẫu mỗi hệ thống, lịch bảy ngày, ghế thường/VIP/đôi và bắp nước mẫu. `mocks/futaBooking.ts` có layout 34/40 chỗ, giá theo vị trí, giờ qua ngày và điểm đón/trả mẫu. Đây là dữ liệu trình diễn FE, không phải catalog/giá/giữ chỗ sandbox đã kết nối. `shared/lib/bookingDate.ts` dùng ngày Việt Nam; `shared/ui/BookingSteps.tsx` và `BookingFlow.module.css` dùng chung bố cục. Contact của đơn lưu local riêng, giữ qua đăng nhập; đổi tài khoản/đăng xuất dọn draft/contact v2.

Home có thể truyền phim đang quan tâm; chưa chọn rạp thì vẫn đi qua hệ thống/chi nhánh. Các hash `seats`/`checkout` cũ đi vào cùng surface thay vì mở một luồng ghế/tổng tiền khác. Màn thủ công giữ card MiMi bên phải; Calling giữ thanh phiên sẵn có. Backend/tools vẫn dùng catalog v1, chưa nâng hợp đồng theo v2 hoặc nối các sandbox chưa push. Không tuyên bố AI đặt được mọi lựa chọn CGV/Lotte/FUTA mới: UI đã dùng chung và kiểm lệnh theo dữ liệu FE, nhưng catalog/tool schema, quote và API thật là bước tích hợp sau. Voice demo không còn tự nhận đã chọn ghế bằng parser cũ khi draft mới chưa đổi.

## Nghiên cứu luồng booking — 30/11/2026

[Đặc tả nghiệp vụ vé phim/vé xe](booking-flow-research.md) đối chiếu các nguồn đối tác và code hiện tại, đề xuất mô hình chuỗi–chi nhánh–suất/ghế/bắp nước và tuyến–chuyến–ghế–đón/trả, cùng controller dùng chung cho thủ công và AI. Tài liệu là đầu vào phát triển, chưa thay đổi schema/fixture hoặc các luồng đang chạy. Không coi các test UI prototype là xác nhận nghiệp vụ đầy đủ theo đối tác.

## Điều khiển UI bằng AI — 30/11/2026

`request_policy` giữ điều kiện giờ rảnh tách khỏi quyền chọn suất: trong lượt chỉ nêu điều kiện, executor không chấp nhận patch time hoặc mở ghế khi chưa chọn. Chọn suất rõ/giao MiMi tự chọn vẫn được phép. Local VoiceTask dùng guard tương ứng trước parse HH:mm. Đây là guard có phạm vi cho các cấu trúc thời gian đã kiểm thử, không phải parser ngôn ngữ đầy đủ. Nhu cầu gà rán được xác định là đồ ăn; trạng thái own-service Jollibee chưa hỗ trợ đặt món nằm ở SERVICE_STATUS, tách khỏi catalog đối tác, không mở nhầm Highlands. Transcript nguyên gốc không đổi.

STT có factory `create_transcriber`: VietASR mặc định hoặc PhoWhisper thử nghiệm. PhoWhisper tái dùng bounded stream protocol qua ModelWorker nhưng chạy Python của venv riêng, Silero chốt lượt trước khi decode cả câu. Session phát input.end ngay ở endpoint và bỏ audio in-flight, không chờ model xong mới nhả micro; không tạo transcript partial giả. Hủy phiên giết process native, warmup/cold start vẫn được phân biệt. Hash checkpoint/bản chuyển pin tại manifest, health/doctor công bố backend đang chọn. Xem backend/README.md cho trade-off, đo so sánh và rollback.

`backend/mimi/stt_context.py` chỉ cấp tập gợi ý tên riêng từ catalog và ngữ cảnh cho lượt LLM hiện tại; không sửa transcript/STT hoặc chọn ID UI. Các alias quan sát từ train có cổng ngữ cảnh; tên bị mất âm, gần đúng hoặc nhiều ứng viên cần hỏi lại. Session loại show_service/update_ui khỏi tool schema của lượt cần xác nhận và chặn cả lời gọi ngoài schema ở executor. Không gọi thêm LLM hay thay model. Đánh giá độ phủ tên riêng tách khỏi raw WER trong `backend/training/context_eval.py`, chỉ đọc baseline train/dev, giữ test độc lập.

Backend `ui_actions.py` kiểm schema/canonical catalog cho `update_ui`; `catalog_entities.py` đối chiếu tên/alias, không sửa raw transcript. WebSocket có `ui.context` (service, revision, trạng thái lựa chọn) và `ui.result` (actionId/turnId, ok/error). Session phát `ui.action`, đợi ack tối đa 8 giây, rồi trả kết quả cho LLM. Kết thúc/hủy phiên bỏ pending action; không có tool tạo đơn/thanh toán.

Frontend `shared/lib/uiActions.ts` kiểm action runtime, `useAiSurface` đăng ký controller và công bố trạng thái. Hook AI sở hữu registry theo service, kiểm revision và turn trước khi áp dụng; màn xe/Highlands và VoicePage cinema dùng cùng state với thao tác chạm. Bộ điều khiển kiểm ID, chỗ, ngày, số lượng và thứ tự bước; đổi hành trình/phim/rạp/suất làm mất hiệu lực lựa chọn phụ thuộc. UI context chỉ chứa ID/lựa chọn, không gửi hồ sơ, địa chỉ giao hàng hoặc token. FE nghiệp vụ vẫn localStorage, chưa nối API tài khoản/đơn bên dưới.

## Đồng bộ lời thoại với UI — 01/12/2026

Sau `ui.proposal`, Session đợi context của service được mount (tối đa 2 giây), rồi trả trạng thái thực tế trong tool result. Mỗi vòng LLM đọc lại context mới nhất, ưu tiên bước/lựa chọn đang hiển thị hơn lịch sử hội thoại. Khi người dùng chạm đổi UI trong lúc model sinh câu trả lời, bỏ text/tool call lỗi thời trước TTS và đọc lại context. Các lượt có UI giữ text trong bộ đệm tới khi kiểm tra xong. Đã kiểm thử bằng provider/TTS giả; vẫn cần thử hội thoại micro thật.

## Backend nghiệp vụ — 29/11/2026

Đã triển khai API local `/api/v1` trong `backend/mimi/business/`, tách Controller → Service → Repository, entity/DTO riêng và SQLite có migration. MiMi CRUD tài khoản/hồ sơ, địa chỉ, reminder; ghi nhận consent và quản lý phiên. Catalog đối tác chỉ đọc qua adapter sandbox. Đơn chỉ tạo/xem/hủy theo quy tắc, không có API sửa/xóa tùy ý hoặc client xác nhận thanh toán. FE hiện vẫn dùng dữ liệu demo localStorage, chưa nối API này. Xem [backend nghiệp vụ](backend-business.md) cho schema, quyền, endpoint và giới hạn; các đoạn bên dưới mô tả giai đoạn FE trước đó.

## Phạm vi service trong repo chung

Toàn bộ dự án MiMi nằm trong `mimi-ai/`: frontend, backend local, tài liệu, npm workspace và lockfile riêng. Backend Python có venv/dependencies riêng trong `backend/`. Các đường dẫn trong tài liệu này tính từ `mimi-ai/`. Các sandbox service khác sẽ nằm cùng cấp, tự quản lý dependencies và cấu hình. Chạy các lệnh npm từ `mimi-ai/`; Git vẫn nằm ở gốc repo.

Định hướng voice streaming và lớp LLM có thể thay thế được ghi tại [voice architecture](voice-architecture.md). Backend local, DeepSeek và kết nối text/micro bật riêng đã có; VietASR và d3 chạy offline, chuỗi WAV tổng hợp → STT → LLM → TTS đã chạy thật. Chưa benchmark hội thoại micro người thật; Calling vẫn demo. Xem [tiến độ AI](ai-build-status.md) và [hướng dẫn backend](../backend/README.md).

## Hướng phụ thuộc

`app → pages → features → shared`

- `app` khởi tạo ứng dụng và sau này lắp ghép route, provider, layout toàn cục.
- `pages` ghép các tính năng thành màn hình. Đặt logic nghiệp vụ trong feature tương ứng.
- `features` sở hữu UI, hook, kiểu dữ liệu và thao tác của từng chức năng.
- `shared` dùng cho thành phần có thể tái sử dụng giữa các chức năng; không import từ `features`, `pages` hay `app`.
- Các feature không import chi tiết nội bộ của nhau. Ghép chúng ở `pages` hoặc `app`, truyền dữ liệu qua props/callback khi cần.
- Alias `@/` trỏ đến `frontend/src/`.

## Tổ chức một tính năng

Tạo thư mục con khi có code thực sự, không dựng sẵn mọi tầng cho mỗi feature.

```text
features/cinema/
├── components/        # MovieCard.tsx, SeatMap.tsx, CSS module cùng component
├── hooks/             # Hook chỉ dùng trong cinema
├── types.ts           # Kiểu dữ liệu cinema
└── index.ts           # Export phần mà page cần dùng, thêm khi có nhu cầu
```

Đặt test cạnh phần code được kiểm tra khi có logic cần test. Không thêm kho test riêng cho các component chỉ hiển thị.

## Giai đoạn UI/UX

Tuân theo [định hướng custom brand identity của MiMi](design/brand-direction.md) và các ảnh mẫu người dùng đã cung cấp khi xây dựng giao diện.

- Component đặt tên PascalCase, hook bắt đầu bằng `use`, file tiện ích dùng camelCase.
- Dùng CSS Modules (`Component.module.css`) cho style cục bộ. CSS toàn cục chỉ chứa nền tảng chung và tokens.
- Bản prototype hiện có hệ style chung tại `src/app/styles/`, chia file theo khu vực sản phẩm (shell, home, cinema, voice, food, checkout, account, library) và nhóm điều khiển/form. `responsive.css` điều chỉnh breakpoint, `polish.css` chứa các chỉnh sửa sau visual QA. Component riêng phát sinh thêm nên dùng CSS Modules để giữ phạm vi nhỏ.
- Bắt đầu từ mobile theo ảnh mẫu. Responsive desktop dùng chung dữ liệu và component, điều chỉnh cách bố trí.
- Voice là một feature dùng xuyên màn hình; khi cần chia sẻ phiên voice, đặt provider tại `app`.
- Asset được import vào code đặt trong `shared/assets`; file cần URL cố định đặt trong `public`.
- Giữ ảnh tham khảo tại `docs/design/references`. Mascot/logo dùng trong ứng dụng đặt tại `shared/assets`.
- Danh mục asset người dùng cung cấp và quy tắc tạo ảnh bổ sung nằm tại [design/assets.md](design/assets.md).
- Dữ liệu demo đặt trong `mocks`, gắn kiểu dữ liệu của feature tương ứng. Có thể import trực tiếp khi phát triển UI; thay điểm cấp dữ liệu khi nối API.
- Mock cần có các kịch bản loading, empty, error, sold out và success khi dựng các màn hình liên quan.
- Khi tích hợp backend, đặt API của từng tính năng ngay trong feature; chỉ đưa cơ chế HTTP dùng chung vào `shared` nếu thực sự cần.

## PWA và thanh toán sau này

`src/pwa` sở hữu đăng ký service worker, không chứa phiên bản UI thứ hai. Manifest và worker được `vite-plugin-pwa` tạo khi build, icon tĩnh ở `public/icons`. Dev không bật worker. Production cache app shell và ảnh đã xem; cập nhật chờ cửa sổ cũ đóng. Xem [vòng đời PWA](pwa.md).

Định hướng checkout: điện thoại chuyển sang MoMo khi được hỗ trợ; desktop hiển thị QR. Backend xác minh kết quả thanh toán. Giai đoạn UI chỉ dùng trạng thái mô phỏng được ghi rõ, chưa thực hiện giao dịch thật.

## Kiểm tra trước khi chia sẻ

Chạy `npm run check`. Khi đã dựng UI, kiểm tra thêm trên kích thước điện thoại và desktop, bàn phím, focus, tương phản, safe area và trạng thái mic. Build thành công chưa chứng minh UI đã khớp ảnh mẫu hay hoạt động trên thiết bị thật.

## Tài khoản demo

`features/account/types.ts` sở hữu Profile, Address và điều kiện hoàn tất onboarding; không phụ thuộc cinema. App điều phối phiên/tài khoản local; các màn account dùng CSS Modules và dialog native. GPS chỉ gọi theo thao tác; reverse-geocoding qua Photon trả địa chỉ gần đúng để người dùng kiểm tra/sửa. Backend MiMi chưa triển khai. Xem [account-flow.md](account-flow.md) cho schema, điều hướng và chính sách dữ liệu.

## Dynamic UI cinema — 24/11/2026

`pages/voice/VoicePage.tsx` ghép phiên MiMi, dialog nhập/lịch sử và vùng tác vụ. `features/voice/useVoiceTask.ts` sở hữu controller intent demo, ngữ cảnh rạp/phim/suất được chọn rõ ràng và transcript. `features/cinema/CinemaTaskSurface.tsx` là catalog UI có kiểu `CinemaSurface` (theaters/movies/times/seats/review); nhận dữ liệu và callback từ page, không import feature voice hoặc AppContext. Hai feature được nối tại page theo đúng hướng phụ thuộc.

`mocks/cinemaSessions.ts` cấp cùng một fixture ghế cho lịch chiếu, thống kê so sánh và sơ đồ; không để con số ghế trống khác trạng thái ghế. Thay rạp/phim/suất sẽ bỏ các ghế không còn thuộc lựa chọn mới; sửa bước hoặc mở/đóng dialog giữ nguyên lựa chọn. Cờ chọn trong VoiceTaskState phân biệt dữ liệu Booking mặc định với thông tin người dùng thực sự đã chọn.

Đây là nền tảng frontend có kiểu tĩnh, chưa phải bộ nhận schema từ LLM. Khi tích hợp agent cần thêm kiểm tra payload runtime tại biên dữ liệu, tool/API kiểm tra nghiệp vụ và phiên bản catalog; không coi JSON từ agent là dữ liệu đáng tin để tự xác nhận giao dịch.

## Form và phản hồi chung

Mọi form dùng Form và FieldError từ shared/ui/Form. Form tắt tooltip native bằng noValidate nhưng giữ required/type/pattern và tự kiểm tra ràng buộc, đồng thời gọi onSubmit nghiệp vụ chỉ khi dữ liệu trường hợp lệ. Backend tương lai vẫn phải kiểm tra lại dữ liệu, không coi kiểm tra frontend là bảo mật.

Mỗi input/select/textarea cần name duy nhất trong form, nhãn truy cập rõ và FieldError theo name khi có ràng buộc. Trường được đánh aria-invalid và liên kết lỗi aria-describedby; lỗi focus đầu tiên, sửa đúng xóa phản hồi. Dùng data-pattern-message/data-required-message cho ràng buộc cần lời nhắn riêng. Không gọi reportValidity hoặc dùng browser validationMessage làm copy. Kiểm tra nghiệp vụ tiếp tục nằm tại feature/page.

Các form đã áp dụng: đăng nhập/đăng ký bằng số điện thoại và mật khẩu, onboarding, sửa hồ sơ, thêm/sửa địa chỉ, thông tin nhận vé và composer Calling. Dialog/toast đã có theo MiMi được tái sử dụng. Cấp quyền/cài ứng dụng vẫn do trình duyệt sở hữu. ESLint cấm raw form ngoài shared Form, alert/confirm/prompt toàn cục và window/globalThis, reportValidity và tooltip DOM title; title prop của component nội dung không bị ảnh hưởng.

## Đa dịch vụ và trợ lý cá nhân — 24/11/2026

`shared/types/services.ts` sở hữu Service, DemoOrder và Reminder dùng xuyên sản phẩm; đơn không còn thuộc kiểu dữ liệu cinema. Các trường mới của đơn là tùy chọn để đọc được lựa chọn cũ đã lưu. App điều phối route bus, dịch vụ đang gọi, hàng đợi yêu cầu và chuyển cảnh Stinger; không có backend hay SDK voice/thanh toán mới.

`features/bus/BusTaskSurface` và `features/food/HighlandsTaskSurface` nhận dữ liệu/callback từ page, cùng được ghép ở trang trực tiếp và VoicePage. Bus có fixture chuyến/chỗ, tìm kiếm, trạng thái loading/empty/error/sold out, chọn chỗ, kiểm tra liên hệ và lưu lựa chọn. Draft bus giữ lựa chọn qua đăng nhập; yêu cầu demo có điểm đến/số người/ngày được dùng để điền form, người dùng kiểm tra trước khi lưu. Highlands có giỏ, ghi chú, nhận tại quầy/giao địa chỉ và review; chưa gửi tới cửa hàng. Các draft được xóa khi đăng xuất/đổi tài khoản.

`pages/library/TicketsPage` là Ví tiện ích, ghép bộ lọc, lối vào dịch vụ và `features/orders/OrderDetail`. Timeline chỉ đổi trạng thái khi người dùng bấm thử bước demo; cập nhật đơn ghi lại vào tài khoản local. Không coi confirmed/completed demo là kết quả từ đối tác hoặc giao dịch thật.

`features/assistant/resolveRequest` là bộ luật intent giới hạn, không phải LLM: ưu tiên câu hỏi dữ liệu đã lưu, sau đó mới mở tác vụ dịch vụ. `PersonalAssistant` trả lời trong thanh phiên MiMi nằm trong bố cục trang, không dùng dialog/backdrop, và quản lý Reminder (thêm/xong/xóa) trong disclosure; App truyền profile/orders/reminders và callback để feature không import AppContext. Reminder lưu theo tài khoản, chưa có lịch nền/push. Trợ lý có thể mở từ companion và nút mic topbar ở mọi màn app, kể cả chọn ghế/checkout. Điều hướng Gọi MiMi và thanh hỏi Home đều bật phiên tại chỗ. Landing/login/onboarding có lối gọi riêng. App giữ component phiên xuyên route; chuyển tác vụ dịch vụ đóng thanh và dùng Stinger tới Calling. AssistantLayout dành chỗ thực trong khung, trang hiện tại vẫn thao tác/cuộn và không bị thanh phiên che; visualViewport điều chỉnh khi bàn phím mobile mở. Đổi tài khoản/đăng xuất kết thúc phiên để không giữ phản hồi riêng tư.

Stinger kéo dài700ms, đổi màn ở330ms và focus heading sau chuyển cảnh; reduced motion đi thẳng tới Calling. Yêu cầu ban đầu được tiêu thụ một lần, giữ nội dung trong transcript. Các feature không import nội bộ nhau; VoicePage là nơi ghép bộ phân loại, controller cinema và hai surface mới.

`useStoredState` nhận initializer tùy chọn, chỉ chạy khi mount, để ghép draft đã lưu với yêu cầu dịch vụ mới mà không đồng bộ setState từ effect. Bus surface được tạo lại khi yêu cầu đầu vào đổi. Không thay format hay key localStorage của dữ liệu hiện có.


### Vòng đời FE đặt vé và kết thúc Calling — 01/12/2026

CinemaBookingSurface/BusTaskSurface không khôi phục saved như một bản nháp mới; payment khi mount được đưa về review. Kết quả trong lượt hiện tại vẫn hiển thị, dữ liệu đơn độc lập ở Ví tiện ích. VoicePage kết thúc gọi bằng `ai.endConversation`, xóa voiceService/voiceRequest/voiceTask hiện tại. Hook AI phân biệt cancel lượt với kết thúc: đóng AiSession và tăng sessionGeneration để tạo WebSocket/ngữ cảnh server mới, không tự ghi âm; không xóa danh sách messages đang hiển thị hoặc bản nháp đặt vé. AiSession.close idempotent để thao tác kết thúc và cleanup effect không đóng socket hai lần. Backend/session.py giữ lịch sử theo session và xóa khi close; không thêm protocol hoặc API nghiệp vụ trong thay đổi này.


### Highlands FE v2 — 01/12/2026

`mocks/highlandsBooking.ts` chứa catalog/size/giá/cửa hàng và điều kiện phục vụ **mẫu**, kiểu draft/dòng món, tính tiền và gộp cấu hình. Hai món kế thừa artwork hiện có; không coi giá/option là catalog đối tác. `features/food/HighlandsTaskSurface.tsx` dùng chung thủ công/Calling cho receive → menu → customize/cart → review → payment → saved; editor tách tại HighlandsItemEditor.tsx, CSS module riêng HighlandsBooking.module.css. Dùng BookingSteps và BookingOutcome đã có, giữ companion desktop.

Draft `mimi.demo.highlandsFlow.v2`, contact `mimi.demo.highlandsContact.v2`. Cart v1 chỉ chuyển các ID/số lượng hợp lệ sang size M, không coi ghi chú chung là công thức từng ly. Reload customize về menu, payment về review, saved về receive. Lựa chọn món giữ khi đổi cửa hàng, món không bán chặn checkout và cho xóa/đổi cửa hàng; pickup không gửi địa chỉ/instructions vào đơn lưu. Hoàn tất lưu vẫn hiện kết quả trong lượt hiện tại, mở lại bắt đầu mới; logout/đổi account dọn cả hai khóa mới. Đơn giữ snapshot cấu hình trong detail và tổng, không đổi schema API/DemoOrder hay dùng tiến trình thật giả định.

FoodPage truyền ai.ui giống Calling. Handler schema v1 chỉ cập nhật quantity/fulfillment/menu–review; yêu cầu đã chọn ngữ cảnh nhận hợp lệ, chặn món hết, chặn thay đổi lúc đang sửa món/thanh toán/hoàn tất và chặn product có nhiều cấu hình mơ hồ. UI context chỉ công bố ID/size/option/quantity; không có contact, địa chỉ hoặc ghi chú tự do. Reply ack lấy state mới. Chưa mở rộng backend action schema cho size/store/options hoặc tích hợp API nghiệp vụ; không tuyên bố AI/live sandbox hỗ trợ toàn bộ các tùy chỉnh FE mới.


## Highlands — điều hướng chọn món (01/12/2026)

Bước Chọn món giữ menu và giỏ trên cùng surface: giỏ inline desktop, sheet trên mobile. HighlandsOverlay dùng dialog native cho tùy chỉnh và giỏ mobile, quản lý Escape, focus và nền inert. Editor chỉ giữ bản nháp trong bộ nhớ, Hủy/đóng không lưu; lưu xong quay lại đúng menu hoặc giỏ đang mở. Không ghi customize/cart như bước chính mới; restore chuyển draft legacy của hai bước này về menu. Back ở header menu về receive, review về menu; progress chỉ điều hướng các bước nghiệp vụ. AI bị chặn thay đổi trong lúc editor hoặc giỏ mobile đang mở để tránh xung đột thao tác.


## Calling — đồng bộ surface nghiệp vụ (01/12/2026)

Gọi MiMi dùng ba surface v2 giống màn thủ công, gồm modal/sheet tùy chỉnh Highlands và giỏ theo breakpoint. ServiceHeader hỗ trợ h2 khi embedded nhưng giữ back theo bước; ở đầu/cuối luồng back về danh sách dịch vụ trong phiên. Surface báo onStepChange cho VoicePage để lời dẫn demo và bố cục phiên bám bước thực tế, không dựa VoiceTask cinema legacy. Lời đáp demo mới vẫn hiển thị tại bước nhận yêu cầu, không ghi đè câu trả lời AI local. Bỏ resume theo booking legacy khỏi welcome.

FUTA onSave chỉ lưu đơn; onTickets điều hướng Ví sau thao tác chủ động, giống phim/Highlands. Bỏ key theo chuỗi yêu cầu để tránh remount tác vụ xe không cần thiết. Đổi dịch vụ giữ draft v2, hoàn tất rồi mở lại bắt đầu mới. Film/bus từ chối update_ui tại payment/saved để không ghi đè lựa chọn đang xác nhận/đã lưu. Không mở rộng tool schema hoặc tuyên bố AI điều khiển đầy đủ catalog v2.


## Accessibility Mode — FE (01/12/2026)

Route accessibility, preference mimi.preferences.accessibility và accessibilityOptions thuộc App; AppContext cấp lựa chọn chế độ/nguồn đọc. AccessibilityShell dùng chrome riêng cho tác vụ và Quản lý vé, giữ đường về chế độ thường; App.startService mở surface trợ năng khi mode bật, không tạo agent/backend riêng hoặc Stinger che tác vụ. AccessibilityPage tái sử dụng ba surface v2 và controller AI hiện có. AccessibilityTickets đọc app.orders, không gọi AI để mở thông tin, không tạo QR giả.

AiSession.setSpeechOutputEnabled chỉ chặn phát PCM tại client, vẫn kiểm thứ tự chunk và nhận nội dung; hook giữ lựa chọn qua reconnect. pauseMicrophone dừng vòng nghe tiếp và chỉ cancel lượt nếu đang mở/thu micro, không hủy TTS đang phát. Chế độ reader công bố câu trả lời cuối, không từng token; không mở lại micro tự động sau chốt lượt. Xem [đặc tả và trạng thái trợ năng](accessibility-mode.md) cho giới hạn: FE đã có, pipeline nghiệp vụ thoại hoàn toàn không nhìn vẫn một phần, chưa kiểm chứng người khiếm thị/VoiceOver/TalkBack/WCAG.


## Hoàn thiện nghiệp vụ UI trước landing/video (01/12/2026)

Định hướng hiện hành được lưu ở product-direction.md và dẫn từ AGENTS.md. Cài đặt trợ năng dùng công tắc Giọng trả lời của MiMi, giữ enum nội bộ để không mất preference cũ; không ảnh hưởng khả năng điều hướng VoiceOver/TalkBack. AccessibilityTickets đổi tên Vé & đơn, lọc theo order.kind và đọc app.orders. useReadout dùng chung giữa review và vé đã lưu: giọng tắt công bố qua live region; giọng bật dùng TTS hiện có hoặc giọng vi thiết bị nếu có, không dùng LLM làm nguồn dữ liệu. Ba surface có callback onReadReview tùy chọn; host trợ năng cung cấp, thủ công/Calling không đổi bố cục nếu không cấp callback. Nội dung đọc được dựng tại lúc bấm từ draft mới nhất, không tạo đơn hay chuyển bước xác nhận.


## Landing kể chuyện sản phẩm — 01/12/2026

LandingPage sở hữu menu/scroll và audio lời chào thu sẵn. LandingScenes là các cảnh marketing tương tác cục bộ: chọn khung giờ, hình dung lịch cá nhân, bức tranh nhu cầu và đổi cách tương tác. Chúng không tạo booking, không thay draft app, không gọi agent và không cần backend khi chạy. Phần context có nhãn đang phát triển, không coi là triển khai Personal Assistant. Wallpaper tái dùng Brand/Mascot gốc và CSS riêng từng tỷ lệ. Giao diện dùng CSS Modules hiện có, không thêm dependency; install flow PWA giữ InstallCard chung.


## Điều hướng tính năng từ landing — 01/12/2026

Các CTA tính năng của landing dùng pages/landing/LandingFeatureLink. Guest thấy đích #login; click chính gọi requireLogin(destination) có sẵn để lưu returnTo. Người đã đăng nhập đi vào destination, người thiếu onboarding vẫn hoàn tất hồ sơ trước theo guard hiện hành. Dùng chung cho header/footer Mở MiMi, Calling, trợ năng và ba CTA trong EverydayScene. Không gate menu anchor, nghe thử audio hoặc InstallCard. Không thay guard truy cập trực tiếp/hash ở các luồng FE khác từ yêu cầu riêng cho landing này. Đây là điều hướng FE, không thay xác thực API backend.

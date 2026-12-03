GATE: OPEN 41 — đã dùng đủ 3 vòng taste checker. Không có waiver.

## Highlands/FUTA — khôi phục, ngữ cảnh mobile và trợ năng — 03/12/2026

Không đổi bố cục đã duyệt. Đã xem panel so sánh size Highlands, so sánh giá FUTA và gợi ý ghế ở 390/320; nút đóng ở trong panel, không tràn ngang. Giá nhóm ghế ghi rõ “Tổng N chỗ”, tách khỏi mã ghế. Editor Highlands nhận tới20 phần để sửa được dòng server đã gộp hợp lệ. Ca AI bị hủy giữa PUT/hold, review chưa đủ điều kiện và giỏ biến mất đã có kiểm chứng server, không chỉ bỏ response trên màn hình.

Sửa readout Vé & đơn trợ năng: bỏ phản hồi cũ khi người dùng đã yêu cầu đọc đơn khác, đổi bộ lọc hoặc rời màn. Test response A đến sau B đã tái hiện lỗi rồi đạt sau sửa; 20 ca trợ năng hiện có vẫn đạt. Nhóm tài khoản/nhập yêu cầu đạt32 ca trước sửa, gồm 20 ca trợ năng; không cộng hai lần cùng ca. Bộ đa dịch vụ cũ đã cập nhật theo flowv2, 8 ca đạt. Nhóm AI action/reconnect26 đạt/6 opt-in bỏ qua. Đã kiểm DeepSeek thật từ Home qua hỏi quán → giỏ Highlands → FUTA3 khách, giữ nguyên giỏ; không dùng model giả để khẳng định ca này.

Build/lint/typecheck MiMi đạt ở lượt gần nhất; Java Highlands52 đạt và frontend hai sandbox build đạt. Chi tiết độ bền, phạm vi thời điểm kiểm và các giới hạn ở [báo cáo](../highlands-futa-hardening-2026-12-03.md). Chưa chạy lại toàn bộ taste gate hoặc chứng nhận VoiceOver/TalkBack/WCAG.

## Highlands/FUTA — ngữ cảnh, rebrand và voice live — 02/12/2026

Giữ bố cục đã duyệt. Thêm góc nhìn so sánh FUTA (giá/thời lượng/giờ đến), đánh dấu đủ chuyến đồng hạng, gợi ý ghế liền nhưng chưa chọn. Highlands so sánh size đúng món và phân biệt dòng nhiều ly với từng ly theo số hiển thị. Panel dùng cùng nhận diện MiMi; không cho model tự tạo giá hoặc gửi đơn. Nhóm option live dùng lưới co giãn để đường/topping dài vẫn đọc và chạm được trên mobile. Đã xem ảnh editor390, review Highlands và sơ đồ/review FUTA desktop/mobile; chưa chạy lại toàn bộ taste checker hoặc VoiceOver/TalkBack.

`npm run check` đạt; backend240 đạt/1 opt-in skip; hồi quy fixture/ngữ cảnh43 đạt. Live browser8 đạt/10 skip (model/voice opt-in và companion desktop); DeepSeek thật2 hội thoại đạt, voice tổng hợp qua micro ảo/PhoWhisper/DeepSeek/d3 có2 ca đạt. Chưa thử mic người thật. Highlands đã rebrand từ main; migration DB cũ giữ ID/đơn và đổi tên hiển thị, được kiểm trên H2 file riêng. Chi tiết và giới hạn ở [bàn giao](../highlands-futa-integration.md); mục live sandbox bên dưới là kết quả lượt kiểm trước phần mở rộng này.

## Highlands/FUTA live sandbox — 02/12/2026

Giữ nhận diện/bố cục booking đã duyệt; thêm live surface dùng chung ở manual/Calling/Accessibility, fixture v2 chỉ chạy theo config riêng. Highlands lấy ảnh/menu/quán/size/option từ API, phân trang8 món và giỏ server; sửa giỏ chuẩn hóa lại các dòng server đã gộp. FUTA dùng số khách1–5, layout tầng/hàng/cột của chuyến, hold có thời hạn, điểm đón/trả và quote server. Review/xác nhận/checkout tách bước, đơn đối tác không dùng timeline giả. Ví thường/trợ năng đọc status qua cùng panel; thao tác hủy Highlands có xác nhận riêng.

Đã xem render desktop1440/mobile390 cho review Highlands và sơ đồ/review FUTA; không tràn ngang, CTA ở sau thông tin, form dùng Form/FieldError. Chỉnh nhóm label/icon search, bỏ viền fieldset mặc định, tách option thành dòng riêng và CTA review theo card. 8 bài Playwright live đạt/2 bỏ qua entry companion desktop trên mobile; 38 regression fixture đạt; backend224 đạt/1 live opt-in bỏ qua trong bộ thường, test API live10 đạt. Checkout sandbox đã được người dùng giả lập qua nút trên chính trang đối tác rồi MiMi đọc lại trạng thái; AI UI dùng WebSocket kịch bản + API thật, chưa kiểm model/mic live hoặc VoiceOver/TalkBack trong đợt này. Không tuyên bố toàn bộ taste gate đạt. Ảnh QA nằm ở `frontend/artifacts/ui/partners-*` và không là asset runtime. QA source Highlands trước rebrand còn tên Bamboo Bean từ dữ liệu sandbox, không tự sửa tên trong MiMi.

## Context-aware cinema — 02/12/2026

Thêm CinemaHoldPanel ở bước sau review, chỉ Cinestar local khi config bật; giữ/huỷ/kiểm trạng thái qua backend gateway riêng. Hiện reference và countdown, nói rõ chưa thanh toán/phát hành vé. QA live hai browser: HELD từ UI được endpoint seatmap độc lập xác nhận, browser2 bị409, huỷ nhả và chờ thật5 phút tự EXPIRED. Backend152 tests đạt (gồm budget guard); reconnect FE test đạt; npm run check đạt. Chưa kiểm đầy đủ visual/mobile/a11y của panel mới; không tuyên bố taste gate đạt. Báo cáo benchmark giữ nguyên source manifest108 file, không trộn các sửa sau phép đo; kết quả/các giới hạn nằm trong PDF riêng.

QA chốt lỗi welcome/cinema: DeepSeek thật qua hai lần bấm bắt đầu, có quay về chọn dịch vụ giữa hai lượt, đạt trong9,8 giây; context chuyển cinema → null → cinema, surface có mặt trước reply cuối. Khi model bỏ qua tool, bộ điều phối mở đúng surface được yêu cầu rõ ràng và chờ context xác nhận thay vì lặp yêu cầu model vô hạn. Evidence attachment của test `live cinema reopens from service welcome after its old context is cleared`. Backend145 đạt; nhóm AI UI16 đạt/5 opt-in bỏ qua ở lượt fixture trước khi thêm ca live này; build/lint/typecheck đạt. Người dùng cần refresh để nhận controller mới và kết nối backend vừa khởi động lại.

Sửa MiMi nói “đặt vé phim đã mở sẵn” trong khi UI còn ở chọn dịch vụ: unregister surface xoá context đang sở hữu, giữ draft; backend không công bố câu trả lời cho yêu cầu mở dịch vụ trước khi surface có mặt. Test đóng/mở lại cùng cinema và loại lời khẳng định trước mount đã đạt; backend145 tests đạt, AI UI16 đạt/5 opt-in skip (trước khi thêm ca live reopen). Không thay bố cục.

### Danh mục phim có phân trang — 02/12/2026

Lượt chốt: test đọc API catalog/poster thật đạt, xem render lưới mới ở Calling1440/390; `npm run check` đạt. Ảnh local: `artifacts/ui/cinema-public-catalog-{1440,390}.png`, `cinema-movie-pagination-{1440,1280,390}.png`. Giữ các ảnh QA có thể tái tạo tới khi người dùng chốt final. Không đổi backend giao dịch.

Theo phản hồi mới của người dùng, thay danh sách phim dài bằng CinemaMoviePicker dùng chung thủ công/Calling: lưới poster, phân trang Trước/Sau, số trang/khoảng mục và phim đã chọn + CTA ngay sau trang hiện hành. Desktop 2–5 phim mỗi trang tùy chiều rộng, poster theo khoảng trống; mobile hai cột/bốn phim mỗi trang. Không zoom/thu nhỏ chữ. Giữ ưu tiên phim có suất tại rạp. Phân trang không đổi draft; AI chọn phim trang khác tự hiện đúng trang/tab, Sắp chiếu không có CTA đặt vé.

Đã xem render1440×900,1280×720,390×844 ở zoom100%; kiểm nút tiếp tục thấy trọn tại hai màn desktop với tên dài. Rà thêm catalog API thật với Mẹ Mìn/poster đúng. 37 ca FE hồi quy đạt ở lượt rộng; sáu lỗi phát hiện gồm viewport laptop và starter local phân loại nhầm “vé xem phim” thành “vé xe” đã sửa; chạy lại tám ca liên quan đều đạt. Bốn live LLM cũ và một ca API opt-in không chạy trong lượt fixture. Backend144 đã đạt trong thay đổi catalog trước đó; không chạy lại backend cho thay đổi chỉ UI. Không tuyên bố toàn bộ taste/accessibility gate đạt.

Đổi dữ liệu local từ profile embedded fixture sang SQL dump của nhóm (8088/8089/8091). Bỏ số người ẩn ở starter cinema và mặc định partySize=2, context chưa chọn chain không gửi phim mẫu cho AI. Không redesign. Backend 144 tests đạt; AI UI fixture 12 đạt/4 live cũ skip ở lượt trước khi thêm ca đọc public catalog. Discovery với DeepSeek/catalog mới đạt; luồng chọn Mẹ Mìn và so sánh tuần qua API/model/UI thật đạt, không tự gán số người. Giữ lịch sử evidence cũ nhưng ghi rõ đó là dữ liệu fixture, xem [báo cáo QA](../voice-cinema-qa-2026-12-02.md).

QA live sửa focus tuần với DeepSeek/Cinestar: cùng làm nổi bật 04/12 10:00 và 08/12 14:25 giá 75.000đ; suất 03/12 18:00 giữ nguyên. Đã kiểm marker trên cả thẻ ngày và thẻ suất; evidence `backend/artifacts/cinema-voice-qa/1796200061004-cinestar-text/evidence.json`.

Sửa lỗi so sánh cả tuần nhưng focus một ngày: thêm phạm vi week/day, giữ mọi giá bằng nhau ở mức thấp nhất, đánh dấu đủ các ngày và hiện thẻ suất có ngày. Chọn thẻ dùng ngày thật của suất, không lấy ngày đang chọn làm ngày của gợi ý. Fixture desktop/mobile đã kiểm hai suất đồng giá ở hai ngày, bỏ focus ngày sai trong phạm vi tuần, giữ booking và quay lại so sánh một ngày. Đã xem ảnh `artifacts/ui/cinema-context-week-{1440,390}.png`; không thay nhận diện. `npm run check` đạt; backend 142 đạt; AI UI 11 đạt, 4 live opt-in cũ skip.

Giữ nhận diện và layout đã duyệt; thêm thông tin ngay trên thẻ ngày/suất theo câu hỏi, trạng thái tham chiếu/gợi ý tách khỏi lựa chọn, tối đa ba thẻ ghế đánh số và số tương ứng trên sơ đồ. Chọn bằng chạm và voice action dùng cùng dữ liệu. So sánh ngày khác hiển thị đúng lịch ngày đang xem, giữ booking tới khi chủ động chọn suất. FUTA/Highlands không mở rộng.

Đã xem render 1440×1000 và 390×1000 cho góc nhìn giờ kết thúc/chọn ghế; sửa tương phản chữ trên ngày được chọn và viền ghế đã chọn. Ảnh QA local: `artifacts/ui/cinema-context-{end,seats}-{1440,390}.png`. Fixture kiểm tương tác desktop/mobile, dữ liệu thiếu, suất qua đêm, ghế không liền, lựa chọn hết hiệu lực và khác ngày. `npm run check` đạt; backend 142 đạt; AI UI 11 đạt/4 live opt-in cũ skip; booking/Calling 28 đạt. Live model + API Cinestar qua năm lượt text đạt. Không tuyên bố đã chạy đầy đủ taste gate, accessibility audit hoặc production benchmark. Xem [chi tiết](../cinema-context-aware.md).

Live thoại tổng hợp context-aware cũng đạt năm lượt qua micro ảo/PhoWhisper/DeepSeek/d3, chọn đúng phương án 2 E6/E7. Không có lỗi, tất cả action được UI xác nhận. Chưa thử lại mic người thật với phần mở rộng này.

## Bổ sung cho demo voice-first — 02/12/2026

Giữ layout đã duyệt. Thêm panel gợi ý ghế và viền đứt cho suggestedSeats; không tô như đã chọn, có nút nhận gợi ý dùng primary-button của MiMi. Panel nằm cột sơ đồ trên desktop Calling, chuyển cột trên mobile. Đổi phiên/chạm chọn xóa gợi ý. Highlands chuyển từ bước nơi nhận sang menu sau khi AI điền món hợp lệ để kết quả thực sự nhìn thấy; không chỉ cập nhật draft sau màn hình.

Đã kiểm tra controller qua2 FE tests và build/lint/typecheck; đang rà render video desktop1440×1000. Chưa tuyên bố toàn bộ mobile/taste gate đã đạt cho thay đổi mới. Không mở rộng thành redesign ứng dụng.

# Kiểm tra UI MiMi

## 30/11/2026 — FE preview đầy đủ luồng phim và FUTA

Theo yêu cầu làm FE trước, dựng luồng nhiều bước với dữ liệu mẫu riêng cho ba hệ thống rạp và FUTA. Header chỉ nút back tròn/tiêu đề; card tím MiMi giữ bên phải các màn thủ công. Không thêm banner hoặc mô tả giới thiệu. Màn phim chọn hệ thống/chi nhánh, phim đang/sắp chiếu, ngày/suất, thường/VIP/ghế đôi, bắp nước có bỏ qua, liên hệ, review, thanh toán demo và lưu Ví. Màn FUTA không hỏi số người trước: chạm ghế cập nhật số vé/tổng tiền, có lọc giờ/loại xe/sort giá, layout 34/40 chỗ và bước đón/trả bắt buộc trước thông tin hành khách.

Review desktop tách liên hệ và tóm tắt hai cột để đọc đủ trước submit. Mobile xếp theo thứ tự và cuộn đầy đủ; tầng xe dùng tab khi hẹp. Desktop hiện hai tầng cạnh nhau. Các chỗ không khả dụng bị khóa; hạng ghế và trạng thái có nhãn, không chỉ dựa vào màu. Chọn lại cùng dữ liệu không xóa ghế; đổi chi nhánh/phim/ngày/suất làm mất hiệu lực ghế phù hợp. Lùi bước, chuyển Calling hoặc đi qua đăng ký giữ draft/contact; đăng xuất/đổi tài khoản dọn dữ liệu. Lưu demo có guard chống lặp, không gọi thanh toán hay phát hành vé thật.

QA zoom 100%: deviceScaleFactor 1, visualViewport.scale 1, đợi font/ảnh và reduced motion. Kiểm tra chiều cao content so với vùng main (không chỉ CTA) ở 1440×900, 1366×768 và 1280×720 cho các bước ngắn; danh sách chuyến dài được cuộn. Mobile 390×844/320×640 kiểm tra CTA tiếp cận được và không tràn ngang. Đã phát hiện và sửa CTA hụt mép ở danh sách phim/ghế, khoảng trống thừa trong footer, label bị đổi tên khi lỗi inline và review dài. Xe 40 chỗ được rà thêm ở 1280×720/320×640. Xem ảnh riêng từng màn và bảng tổng quan `artifacts/ui/booking-v2-overview-1366.png`; ảnh `booking-v2-*.png`.

Kiểm tra đã chạy: 32 ca booking v2/account/mobile-inputs/partner/service-directory/viewport/assistant-access đạt, cộng 3 ca mới về dùng chung draft Calling, đăng ký giữa review và empty/xe 40 chỗ/hết hạn. Không coi bộ test v1 theo thứ tự/count/cấu trúc màn cũ là đặc tả của v2; chưa công bố full suite hoặc full taste gate đạt. Catalog/tool backend còn v1 nên không dùng test UI này để khẳng định AI/sandbox đối tác đã nối. Nội dung, giá, địa điểm, sơ đồ và trạng thái thanh toán hiện là bản xem thử FE.

## 30/11/2026 — Đối chiếu nghiệp vụ trước khi thiết kế lại booking

Nghiên cứu yêu cầu mới được ghi tại [booking-flow-research.md](../booking-flow-research.md): nguồn Cinestar/Lotte, giới hạn truy cập CGV, hướng dẫn Vexere/MoMo, hai luồng đề xuất, chênh lệch với prototype, controller dùng chung tay/AI, các quy tắc invalidate và tiêu chí nghiệm thu. Đây là đặc tả nghiên cứu, chưa triển khai luồng mới.

Các đợt QA bố cục trước chỉ chứng minh hành vi đã kiểm thử của prototype; không chứng minh nghiệp vụ hiện tại tương đương website đối tác. Đã phát hiện catalog chỉ có chi nhánh Cinestar, thiếu ngày/hạng vé/bắp nước, nguồn ghế thủ công khác AI, xe bị ràng buộc count trước và chưa có đón/trả/lọc/layout riêng. Cần xử lý các điểm này từ catalog/state/schema trước khi tiếp tục thay CSS. Giữ quy ước header tối giản và card MiMi bên phải đã chốt.

## 30/11/2026 — Dịch vụ thủ công và đường quay lại

Header phim/xe/Highlands dùng cùng mẫu tối giản với Jollibee: nút tròn mũi tên và tiêu đề, bỏ mô tả/artwork/nhãn phụ theo đính chính của người dùng. Đưa card MiMi trở lại cột phải màn xe; nút Hỏi MiMi tại đây kích hoạt card hiện tại thay vì đổi route. Các màn ghế/checkout và Calling giữ bố cục riêng đã có.

Vé xe có tiến trình bốn bước; form nhóm Hành trình, nút tìm chuyến gọn ở cuối bên phải desktop và full-width mobile. Nút đầu màn đi lần lượt review → chọn chỗ → chọn chuyến → hành trình → Home, giữ lựa chọn khi lùi; hủy timer khi quay lại lúc đang tải. Highlands review có nút quay lại menu và giữ giỏ. Phim desktop đủ rộng đặt danh sách thẻ ngang cạnh chọn rạp/suất; mobile dùng hai cột để tên phim và thông tin dễ đọc. Vùng chọn rạp có nhắc phim đang chọn; CTA vẫn sau thông tin cần kiểm tra.

Kiểm tra: `npm run check` đạt. Lượt hồi quy 26 ca assistant-access/flows/global-assistant/manual-services/multi-service/ui-layout-review đạt; sau header tối giản chạy lại 10 ca manual-services/ui-layout-review/booking-layout/partner-modules/viewport đều đạt. Có kiểm tra card MiMi nằm bên phải nội dung ở desktop, quay lại giữ hành trình/chỗ/giỏ, focus sau chuyển bước, nút tìm chuyến hiện đủ ở desktop thấp. Xem ảnh cuối desktop 1366 và mobile 390/320 sau font/ảnh tải, reduced motion bật; ảnh `artifacts/ui/manual-*.png`. Hai lượt kiểm thử ban đầu từng chạy song song dùng chung thư mục Playwright khiến trace bị xóa (ENOENT lúc đóng browser context); đã chạy lại tuần tự, không coi đó là lỗi sản phẩm. Không chạy full taste gate hoặc kiểm thử thiết bị iOS thật; FE vẫn demo, chưa nối API nghiệp vụ/đối tác/thanh toán.

## 30/11/2026 — Căn đều card trái của màn chọn ghế

Theo ảnh góp ý, chiều cao sơ đồ ghế đang phân bổ dư vào các hàng auto khiến card thông tin phim và chọn ghế liền nhau bị tách xa. Khai báo hàng nội dung max-content, để hàng cuối nhận không gian dư; các card trái cùng mép, cùng chiều rộng và cách nhau 18px. Giữ sơ đồ/cỡ ghế và thứ tự mobile. Đã xem render 1366×768 sau khi tải font/ảnh; bổ sung kiểm tra tọa độ và khoảng cách ở 1366×768, 1280×720, 1024×768. Ba ca booking-layout/ui-layout-review đạt, bao gồm mobile 390/320; `npm run check` đạt.

## 30/11/2026 — Rà UI toàn ứng dụng theo tác vụ và viewport

Rà các màn Home/danh mục dịch vụ, phim, xe, Highlands, Jollibee, Calling, ghế, checkout, Ví tiện ích, hội thoại, hồ sơ; các bộ kiểm thử riêng bao phủ landing, login/đăng ký, hai bước onboarding, dialog và lỗi biểu mẫu. Sweep mới có tài khoản tên dài, ghế đã chọn, desktop 1366×768/1280×720, tablet 1024×768, mobile 390×844/320×640. Kiểm tra nội dung cuối vùng cuộn truy cập được, không tràn ngang; xem ảnh sau font/artwork tải và bật reduced motion. Ảnh `artifacts/ui/review-*.png`, cùng ảnh account/booking/partner từ bộ test hiện có.

Các phát hiện đã sửa:

- Chọn ghế desktop: tổng tiền/nút tiếp tục ở hàng toàn chiều ngang dưới sơ đồ nên bị đẩy khỏi viewport ở 1366×768. Chuyển khối này xuống dưới điều khiển chọn ghế trong cột trái, giữ nguyên sơ đồ và cỡ ghế. Nút tiếp tục và sơ đồ cùng hiện ở desktop đã kiểm tra, kể cả 1280×720; không dùng sticky hoặc overlay. Mobile vẫn giữ thứ tự đọc và cuộn tự nhiên.
- Highlands mở trực tiếp: khi có giỏ vẫn xếp toàn menu trên giỏ, khiến nút Kiểm tra đơn nằm dưới vùng nhìn dù desktop đủ chỗ. Desktop rộng hơn 1100px chuyển menu và giỏ cạnh nhau, menu dùng thẻ ngang; header vẫn trên cả hai. Kiểm thử có đủ hai món trong giỏ, nút kiểm tra đơn hiện đủ ở 1440×900/1366×768/1280×720. Màn hẹp và form review dài vẫn cuộn.
- Home: nhãn Jollibee đồng bộ “Sắp ra mắt” với Calling. Nút vẫn mở trang thông báo đang phát triển, thêm aria-describedby để trạng thái được trình đọc màn hình đọc cùng nút; không mở luồng đặt món chưa hỗ trợ.

Giữ cuộn cho danh mục 14 dịch vụ, chọn phim/rạp/suất, danh sách vé/đơn và form hồ sơ/checkout dài. Không ép toàn app vừa viewport. Không thay đổi backend hoặc tuyên bố tích hợp đối tác/thanh toán thật. Không chạy full taste gate hoặc kiểm thử trên thiết bị iOS thật.

Kết quả: `npm run check` đạt typecheck/lint/build; `git diff --check` không có lỗi khoảng trắng. Đợt rà đầu đạt 19 ca account/booking/mobile-inputs/partner/service-directory/viewport. Sau khi sửa, booking-layout và sweep mới đạt; lượt hồi quy cuối đạt 24 ca landing/multi-service/service-directory/ui-layout-review/voice-interaction. Tổng 41 ca riêng biệt trong đợt này, không cộng trùng các ca chạy lại. Ca sweep mới ban đầu gặp sai số dưới một pixel của tab cuộn ngang (tỷ lệ 0.9998); đổi ngưỡng kiểm tra khả năng tiếp cận nút cuối thành 0.99, còn kiểm tra CTA ghế/giỏ desktop vẫn yêu cầu tỷ lệ 1.

## 30/11/2026 — Calling: bốn dịch vụ trong vùng nhìn desktop

Thẻ dịch vụ chuyển sang icon bên trái, tên/mô tả bên phải để lưới 2×2 gọn hơn, giữ cỡ chữ và artwork. Jollibee có badge “Sắp ra mắt”, mô tả “Chưa hỗ trợ đặt món”, khóa thao tác và bỏ mũi tên điều hướng; giữ chữ rõ thay vì giảm opacity cả thẻ. Mobile vẫn là danh sách một cột, cuộn tự nhiên; không ép form tác vụ dài vừa viewport.

Playwright đạt 3 ca: bố cục lựa chọn ở 1905×925, 1440×900, 1366×768, 1280×720, 1024×768, 390×844, 320×640; hồi quy bus/Highlands Calling; lưu review Highlands demo. Desktop kiểm tra đủ bốn thẻ nằm trước thanh nhập, mobile cuộn tới Jollibee không bị che, không tràn ngang. Đã xem ảnh desktop 1366 và mobile 320 sau khi font/ảnh tải, reduced motion bật; ảnh trong `artifacts/ui/calling-services-fit-*.png` và `calling-services-end-*.png`. `npm run check` đạt. Không chạy full taste gate toàn app; các luồng dịch vụ vẫn là FE demo.

## 30/11/2026 — Chờ người dùng chọn suất và nhận nhu cầu đồ ăn

Giữ layout Calling/card, sửa hành vi: giờ rảnh không tự chọn suất/đi tới ghế; câu chọn rõ mới áp dụng. Guard có ở backend executor và demo FE để câu có HH:mm trong điều kiện cũng không lọt nhánh chọn giờ. Giữ lựa chọn cũ cho tới yêu cầu đổi. Gà rán/gà chiên dùng LLM hiểu nhu cầu và nói đúng trạng thái Jollibee chưa hỗ trợ đặt món, không tự mở Highlands. Uống nước vẫn vào Highlands. Không thêm UI hoặc menu/checkout Jollibee.

22 FE voice/global/ai-voice đạt; 8 ai-ui-actions đạt gồm4 DeepSeek thật. Ca mới kiểm times→giờ rảnh vẫn times→chọn21:15 mới seats trên FE thật. Những ca desktop/mobile, cuộn, Calling, hủy và chat chữ có giọng trong suite cũ vẫn đạt; không đánh giá lại style/taste gate vì không thay bố cục/artwork. npm run check và123 backend tests đạt. Không sửa dữ liệu thu âm/model.

## 30/11/2026 — MiMi đọc cả phản hồi local

Theo yêu cầu MiMi luôn voice, replyLocally phát nội dung qua turn.speak/TTS hiện có, gồm câu trả lời dịch vụ, cảm ơn, hồ sơ, nhắc việc và xác nhận lưu reminder. Không gửi các nội dung local sang LLM; TTS vẫn chạy local. Phản hồi dài chia phần tối đa 500 ký tự, đọc tuần tự; hủy/thay lượt/đổi tài khoản xóa hàng đợi. Giữ nội dung chữ khi TTS chưa sẵn sàng.

AiSession đợi PCM đã xếp lịch phát hết trước khi báo turn.end cho hook, tránh mở lại micro và hủy âm thanh còn lại. Áp dụng cho cả LLM/TTS và câu có sẵn. Không tự bật micro khi chat chữ ngoài Calling. Không đổi UI, model hoặc phiên thu âm STT.

Kiểm tra: npm run check đạt; 23 test ai-session/ai-voice/global-assistant đạt. Fixture Jollibee và cảm ơn kiểm turn.speak, AudioBufferSourceNode.start, server kết thúc trước PCM nhưng micro chỉ mở lại sau phát, nút kết thúc vẫn dừng. Test đọc tên riêng, stale audio sau hủy, quyền micro, Stinger và dữ liệu local vẫn đạt. Một lượt trước phát hiện thông báo TTS che nội dung local khi thiếu giọng; đã sửa để giữ cả câu trả lời và thông báo, chạy lại đạt. Đây là kiểm luồng với PCM/micro giả, không đo chất lượng phát âm TTS người thật.

## 30/11/2026 — Yêu cầu đọc tên riêng không bị câu trả lời sẵn chặn

Ưu tiên nhận yêu cầu đọc từ/chữ/câu/tên, phát âm, đánh vần, nói lại/nhắc lại trước luật dịch vụ. “đọc từ này \"Jollibee\"” gửi nguyên câu tới AI để phản hồi qua TTS thay vì hiển thị thông báo Jollibee sắp mở; khi AI tắt, báo cần kết nối giọng MiMi. Không thêm từ điển phát âm hoặc thay model.

Test browser với micro giả kiểm request nguyên vẹn, PCM fixture được đưa vào AudioBufferSourceNode.start, rồi tiếp tục nghe trong cùng phiên. Đây là kiểm định tuyến/phát audio, không phải đánh giá phát âm tiếng Anh của TTS thật. Các test resolver giữ truy vấn Jollibee đơn thuần và giao dịch cũ. npm run check và 14 test ai-voice/global-assistant đạt.

## 30/11/2026 — Chat chữ có sẵn giữ phiên Calling

Sửa nhánh trả lời local (Jollibee sắp mở, lời cảm ơn, hồ sơ/nhắc việc) không gọi hủy cả cuộc nói chuyện. Hook thay lượt hiện tại, cập nhật câu hỏi/phản hồi trong card và tiếp tục nghe khi phiên đang bật; khi chưa gọi không tự bật micro. Nội dung local vẫn là chữ, chưa thêm TTS cho nhánh này. Nút kết thúc/Escape vẫn đóng phiên như cũ. Không đổi bố cục hay model.

Kiểm tra npm run check đạt; 13 test ai-voice/global-assistant đạt, có hồi quy nhắn Jollibee và cảm ơn khi đang nghe, xác nhận audio.start mới và nút kết thúc vẫn hoạt động. Dùng Chrome/micro giả, không truy cập phiên thu âm STT của người dùng.

## 30/11/2026 — Mascot Calling trong card tím

Thay mascot chào toàn thân trong PersonalAssistant dùng chung bằng bộ Calling v3 có sẵn. Biểu cảm bám trạng thái nghe/xử lý/nói/chờ; kích thước 110% vòng tròn, căn giữa và giữ tỷ lệ để tai, bàn tay không bị cắt hoặc chạm chữ. Giữ nguyên flow card, slogan lúc nghỉ, vùng hội thoại và điều khiển. Không sửa phiên thu âm STT hay model.

Kiểm tra: npm run check đạt; 12 test ai-voice/global-assistant đạt, gồm chu kỳ biểu cảm với micro giả, vị trí điều khiển không đổi, phản hồi dài cuộn được ở desktop thấp và lối Calling mobile 320/390 không tràn ngang. Đã xem ảnh sau tải font/asset, reduced motion: nghỉ 1440×1000, trả lời 1920×1000 và phản hồi dài 1440×760. Ảnh QA trong artifacts/ui/card-*.png. Không đánh giá lại toàn bộ taste gate trong thay đổi cục bộ này.

## 30/11/2026 — AI cập nhật lựa chọn trong Calling

Giữ nguyên layout đã duyệt, bổ sung controller thao tác state có xác nhận UI. Đã xem ảnh browser desktop của DeepSeek thật: form Đà Lạt → TP. Hồ Chí Minh giữ ngày, đổi số khách qua hai lượt; “Lạc Quốc Thanh” mở đúng Cinestar Quốc Thanh, Dune, suất 20:30, sơ đồ ghế chưa chọn. Fixture kiểm thêm đổi rạp làm mất hiệu lực ghế/suất, chọn lại bằng chạm rồi nói tiếp, Highlands giữ giỏ và bước xác nhận thủ công, từ chối revision cũ/action lạ. Form và màn chọn ghế dùng cùng UI hiện có, không thêm thanh/popup hay browser automation cho AI. Chi tiết kiểm thử/giới hạn ở ai-build-status.md; ảnh QA trong artifacts/ui/ai-live-*.png. Chưa đánh giá khả dụng với người khiếm thị hoặc độ chính xác STT trên tập giọng người thật.

## 30/11/2026 — Dọn dự án trước khi push

Bỏ selector CSS trợ lý cũ không còn dùng và xử lý bàn phím của thanh trợ lý đã gỡ; giữ khung layout và UI đã duyệt. Dọn import Python thừa, bỏ placeholder backend/.gitkeep, chuẩn hóa định dạng frontend bằng Prettier. README gốc/service và hướng dẫn deploy ghi đúng backend local, FE còn dùng dữ liệu demo và giới hạn tích hợp; tài liệu AI đưa cập nhật mới nhất lên đầu, giữ số đo lịch sử. Test quỹ đạo Home cập nhật theo card desktop/Escape và Calling mobile, không tìm nút đóng giao diện cũ.

Kiểm tra cuối: npm run check đạt; toàn bộ FE 87 đạt, 1 test Photon mạng thật opt-in được skip; backend 60 đạt; PWA production/offline 2 đạt; Prettier và git diff --check đạt. Một lượt test trước bị va chạm thư mục trace do chạy hai lệnh Playwright chung output; đã chạy lại toàn bộ FE tuần tự và đạt. Quét 102 file thêm/sửa trong index không thấy giá trị key local, mẫu credential hoặc model/audio/database/cache. Các file runtime local được giữ ngoài Git; dọn cache/kết quả test có thể tái tạo. Không đổi model/key, không deploy hoặc thay đổi UI nghiệp vụ trong bước dọn này.

## Mở rộng asset nhận diện

Đã thêm 8 PNG do built-in imagegen tạo với ảnh MiMi gốc làm tham chiếu: lắng nghe, suy nghĩ, hướng dẫn; minh họa điện ảnh, hội thoại trống, coffee break; bạc xỉu và combo hai burger. Đã xác minh cả 8 file có kênh alpha và lưu vào workspace. Các file gốc giữ nguyên.

Đã thay artwork trực tiếp theo ngữ cảnh tại companion, voice, profile, banner phim, banner đồ ăn, lịch sử trống, tiện ích trống và menu. Giữ logo/avatar nhỏ nhất quán. Các vùng ảnh giữ giới hạn chiều rộng/cao để không làm thay đổi app shell.

TypeScript, ESLint, production build và 8 bài test hiện tại đạt sau khi thay asset. Đã xem screenshot desktop trang chủ, menu, lịch sử và phiên voice/mobile từ bộ kiểm tra. Prompt chính xác và danh mục file trong [assets.md](assets.md) và [brand-expansion-prompts.json](brand-expansion-prompts.json). Các PNG là nguồn chất lượng cao, chưa có bộ dẫn xuất ảnh nhẹ cho phát hành production.

## Cập nhật bố cục vừa khung nhìn

Theo yêu cầu tiếp theo của người dùng, shell giới hạn trong `100dvh`, header/sidebar/bottom nav không đi theo nội dung. Desktop home tổ chức thành dashboard vừa khung ở 1440×900, 1366×768 và 1024×768. Mobile giữ bố cục dọc, nội dung cuộn trong main; không cuộn tài liệu. Voice tách vùng call và transcript có giới hạn chiều cao, giữ ô nhập và nút kết thúc gọi trong khung. Thanh tổng tiền/chọn thanh toán của màn ghế bám đáy vùng nội dung.

Kiểm tra hồi quy mới nằm trong `frontend/tests/viewport.spec.ts`: cả hai chiều của document không tràn, điều hướng và header trong viewport, ô nhập/nút kết thúc gọi truy cập được; nội dung dưới vẫn cuộn tới được. Đây là kiểm tra viewport CSS ở zoom mặc định 100%, chưa thay cho kiểm tra thiết bị thật. Kết quả taste bên dưới thuộc vòng review ban đầu; không được tính là chạy lại cho lần cập nhật này.

## Phạm vi và chuẩn thiết kế

Loại sản phẩm: ứng dụng trợ lý AI, không phải landing page bán phần mềm. Người dùng chốt custom brand identity và yêu cầu bám hai ảnh mockup PWA. Vì vậy giữ màu lavender/hồng, chất liệu kính, mascot 3D, thẻ phim, sidebar desktop và bottom navigation mobile. Không áp preset màu, hero toàn màn hình hoặc các section marketing từ skill.

Nhận diện: artwork logo và mascot do người dùng cung cấp; hình bắp/burger/cà phê/ví tạo bổ sung bằng built-in imagegen với mascot làm tham chiếu. Font Be Vietnam Pro được bundle trong dự án. Không có shader/WebGL hay scene marketing.

Giọng MiMi: tiếng Việt thân thiện, ngắn, tập trung vào hành động; trạng thái mô phỏng được ghi rõ để không bị hiểu thành giao dịch thật.

Chuyển động: vào trang ngắn, hover/press, waveform và nhịp orb khi bật mic mô phỏng hoặc đang xử lý. Có reduced-motion, mic có thể tắt. Không có scroll-jacking hoặc tự chuyển tab.

## Kết quả kiểm tra ứng dụng

- TypeScript, ESLint và build đạt.
- 6 bài kiểm tra Playwright đạt: đăng nhập/onboarding và bàn giao lựa chọn; đặt ghế/thanh toán/lưu vé; sửa email đơn không đổi hồ sơ; hội thoại/menu/giỏ món; keyboard skip link và tải asset; thuật toán ghế gồm trường hợp không đủ chỗ.
- Responsive kiểm tra các màn công khai tại 1440, 1024, 768, 390 và 320 px: không tràn ngang tài liệu. Luồng chọn ghế/thanh toán thử thêm tại mobile 390 px.
- Đã xem screenshot trang chủ mobile/desktop, chọn ghế mobile/desktop và phiên voice desktop. Đây là kiểm tra trên Chrome headless, chưa phải kiểm tra Safari/iOS/Android thật.
- Đã sửa mascot tràn ngang/đè chữ, text phụ nhạt, fallback poster đè chữ, đường dẫn CSS của asset sau khi tách styles, giỏ món mất khi đi đăng nhập và skip link xung đột hash router.
- Chưa chạy script perf riêng; PNG gốc còn lớn (khoảng 1.3–1.7 MB mỗi ảnh), cần tối ưu dẫn xuất trước phát hành production. Không có xác nhận pixel-perfect so với ảnh mẫu.

## Các finding taste còn mở

Taste checker dành phần lớn quy tắc cho landing page: hero chiếm một màn hình, section cao một/hai màn hình, một .wrap toàn trang, nav marketing, CTA và typography theo heading level. Những quy tắc này xung đột với app layout đã được người dùng chọn. Không sửa thành landing page và không đánh dấu các finding này là PASS. Các finding về hình vượt panel/sao trang trí cũng cần đọc cùng screenshot thực tế; vùng PNG có khoảng trong suốt, còn test document overflow đã đạt.

Raw checker giữ tại `.taste-skill/gate.json`. Danh sách đầy đủ tại lần kiểm tra cuối:

| Check | Target | Finding |
| --- | --- | --- |
| hero-fill | main#main-content > div.home-page > button.ask-bar.glass "Hỏi MiMi bất cứ điều gì..." | the next section shows on the first screen: it starts at 399px on a 900px screen (the hero ends at 389px) |
| flush | div.home-page > section.home-hero > div.hero-mascot > img.mascot "img: MiMi, trợ lý nhỏ với tai nghe tai m" | its last line sits -9px above the rule on top of button.ask-bar.glass |
| flush | main#main-content > div.home-page > button.ask-bar.glass > span.ask-mic | its button sits 9px above the rule on top of section.service-section |
| flush | div.home-page > section.service-section > div.service-grid > button.service-card.glass:nth-of-type(1) "Đặt món ăn" | its button sits 0px above the rule on top of section.cinema-banner |
| flush | div.home-page > section.home-movies > div.movie-grid > button.movie-card.glass:nth-of-type(1) "T16 Dune: Phần Hai ★ 8.8 166 phút Khoa h" | its button sits 0px above the rule on top of section.little-prompt.glass |
| nav | div#root > div.app-shell > div.workspace > header.topbar | the nav has no bar, and its pieces sit past the content's edges (1317-1404px against 260-1082px) |
| spill | div.home-page > section.home-hero > div.hero-mascot > img.mascot "img: MiMi, trợ lý nhỏ với tai nghe tai m" | runs 46px past the left edge of the panel it sits on (div.home-page > section.home-hero > div.hero-mascot > div.hero-aura) |
| button-styles | (one screen) | 3 button styles on one screen: pill, fill gradient, outline #ffffff ("Hỏi MiMi bất cứ điều gì..."); round, outline #ffffff ("“Tối nay có phim gì hay?”"); round, fill gradient, outline #ffffff ("Trang chủ"); the odd one out: "Trang chủ" |
| button-styles | (the page) | 3 button styles on the page: round, fill gradient, outline #ffffff x1 ("Trang chủ"); pill, fill gradient, outline #ffffff x3 ("Hỏi MiMi bất cứ điều gì..."); round, outline #ffffff x2 ("“Tối nay có phim gì hay?”") |
| cta | main#main-content > div.home-page > section.home-hero | the hero has no button (the nav's does not count) |
| cta | main#main-content > div.home-page > section.little-prompt.glass "MiMi muốn hiểu bạn hơn một chút Thêm sở " | the last section before the footer ends with no button |
| copy-headline | h1#home-title "Chào bạn! 👋" | "Chào bạn! 👋" does not name what is sold (mimi voice assistant, mimi, voice, assistant, from flags); only the line under it does |
| copy-fact | h1#home-title "Chào bạn! 👋" | the first screen holds no number, price, date, place, platform or genre |
| copy-headings | div.home-page > section.cinema-banner > div > h2 "Một buổi tối hay, bắt đầu bằng một lời n" | "Một buổi tối hay, bắt đầu bằng một lời nói." names no product, part, place or section (2 headings like it; at most one brand line per page) (and 1 more like it: "Hôm nay xem gì?") |
| heading-scale | div.workspace > div.workspace-columns > aside.companion > h2 "Bạn cứ nói, MiMi lo!" | h2 headings in 2 sizes, 19px ("Một buổi tối hay, bắt đầ") to 30px (x1.58) |
| tilt | div.home-page > section.home-hero > div.hero-mascot > span.hero-float.float-ticket | rotated -12.0° |
| tilt | main#main-content > div.home-page > section.cinema-banner > span.product-art.art-popcorn | rotated 7.0° |
| contrast | div.home-page > section.home-hero > div.hero-mascot > span.hero-star.star-two "✧" | body text over a effect reads at 2.9:1 at its worst tenth (needs 4.5:1) |
| section-gaps | main#main-content > div.home-page > section.home-hero / main#main-content > div.home-page > button.ask-bar.glass | 0px between these sections, -100% against the median 35px |
| section-tile | main#main-content > div.home-page > section.home-hero "Chào bạn! 👋" | the header and the first section fill 389px (0.43 screens at 1440x900; the section is 295px), shorter than the screen: the first screen shows 295px of it and 62px of the next section ("Hỏi MiMi bất cứ điều gì..."), its picture on screen |
| section-tile | main#main-content > div.home-page > section.little-prompt.glass "MiMi muốn hiểu bạn hơn một chút Thêm sở " | the section is 76px tall (0.08 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 684px) shows 76px of it and 533px of the section above, its heading "Hôm nay xem gì?" on screen |
| focus-visible | main#main-content > div.home-page > section.little-prompt.glass:nth-of-type(5) > button.icon-button "Cập nhật sở thích" | Tab stop 21, button "Cập nhật sở thích": the focus lands on something you cannot see |
| moment-none | (the page) | a software page (--type) deals no moment: every kind carries one, two on a long page (moments.md) |
| hero-screen | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the hero ends at 1500px on a 900px screen, 600px below the fold: it ends at the fold, 1px either way (SR-1) |
| hero-screen | div.home-page > section.home-hero > div.hero-mascot > img.mascot "MiMi, trợ lý nhỏ với tai nghe tai mèo mà" | "MiMi, trợ lý nhỏ với tai nghe ta" lies outside the hero's box (89-399px, the hero 94-1500px) (SR-1) |
| section-height | div#root > div.app-shell > div.workspace > footer.desktop-footer "MiMi · Bạn cứ nói, MiMi lo!Được tạo cho " | the section is 67px tall (0.1 screens), 834px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2) |
| section-height | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the section starts at 94px, 94px below the screen grid (0 x 900px): sections start on whole screens (SR-2) |
| one-section | div#root > div.app-shell > div.workspace > footer.desktop-footer "MiMi · Bạn cứ nói, MiMi lo!Được tạo cho " | the screen at scroll 684px (the top of section 2) shows 66px of section 2 beside section 1: a screen shows one section (another may peek 8px, 24px WARN) (SR-4) |
| one-section | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | a <div> sits directly in <main>: every part of <main> is a <section> (SR-4) |
| one-heading | div.home-page > section.cinema-banner > div > h2 "Một buổi tối hay,bắt đầu bằng một lời nó" | the hero holds an h2 (2): its heading is the h1, and an h2 opens the next section (SR-5) |
| container-edges | div#root > div.app-shell > div.workspace > header.topbar "TP. Hồ Chí Minh Bản trải nghiệm" | the nav's content runs 287px from the left and 36px from the right (read from its outermost blocks: no .wrap): the page's container starts at 260px; 287 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6) |
| container-edges | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the content of section 1 runs 260px from the left and 36px from the right (read from its outermost blocks: no .wrap): 260 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (and 1 more like it: "MiMi · Bạn cứ nói, MiMi ") (SR-6) |
| container-edges | div#root "Đến nội dung chínhTrợ lý nhỏ, giúp thật " | a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6) |
| container-edges | div.home-page > section.home-hero > div.hero-mascot > span.hero-star.star-two "✧" | 1 text block starts on a left line at x 693, 433px from the container's left: text starts on the container's left, or on one split line (x 747, 844, 941) (SR-6) |
| container-edges | div.home-page > section.little-prompt.glass > div > p "Thêm sở thích để mỗi gợi ý đều hợp ý bạn" | 1 text block starts on a left line at x 314, 54px from the container's left: text starts on the container's left, or on one split line (x 747, 844, 941) (and 2 more like it: x 289, "Một buổi tối hay,bắt đầu") (SR-6) |
| container-edges | main#main-content > div.home-page > button.ask-bar.glass "Hỏi MiMi bất cứ điều gì..." | a box over half the container wide runs 260-1082px, not on the container's lines at 260-1404px (SR-6) |
| container-edges | main#main-content > div.home-page > section.cinema-banner "HẸN NHAU Ở RẠPMột buổi tối hay,bắt đầu b" | a box over half the container wide runs 260-1082px, not on the container's lines at 260-1404px (and 1 more like it: "MiMi muốn hiểu bạn hơn m") (SR-6) |
| split-pair | main#main-content > div.home-page > section.home-hero "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the two columns of the split start 32px apart at the top (centred on each other): a split's columns are top-aligned, 8px either way (SR-8) |
| no-visual | main#main-content > div.home-page > section.home-movies "Hôm nay xem gì?" | no picture, effect or mock in this section; a feature section needs a visual |
| right-edge | div.home-page > section.home-hero > div.hero-mascot > img.mascot "img: MiMi, trợ lý nhỏ với tai nghe tai m" | its right edge runs 15px past the content's right edge (368px, where 3 boxes end) |
| container | page | no .wrap |

Checker còn 29 WARN. Không có waiver. Các cảnh báo giữ lại vì layout app và brief của người dùng; không coi là chứng nhận accessibility hay performance đầy đủ.

## Giới hạn và dữ liệu

### Bổ sung PWA

Đã thêm manifest standalone, Apple web app metadata, dùng nguyên icon MiMi gốc tại URL public và mở app từ màn hình chính qua `/?source=pwa#home`. Không đổi bố cục đã duyệt. Production có worker cache shell/font/icon và ảnh đã xem; cập nhật chờ cửa sổ cũ đóng. Dev không bật cache. Cập nhật FAQ và tài liệu hiện hành, các ghi chú “chưa PWA” trong báo cáo lịch sử trước đây không còn mô tả bản mới. Xem [hướng dẫn PWA](../pwa.md).

Kiểm tra: TypeScript, lint, production build đạt; 11 bài UI và 2 bài PWA production đạt. Đã mô phỏng iPhone standalone 390×844 và xem ảnh offline `artifacts/ui/pwa-offline-iphone-size.png`. Chưa cài trên iPhone vật lý của người dùng. Không chạy taste gate cho cập nhật hạ tầng PWA này.

### Landing page

Đã thêm trang giới thiệu MiMi riêng khỏi app shell tại `/` hoặc `/#landing`, có ví dụ tìm ghế tương tác, lối vào các màn demo và FAQ. Nội dung và kiểm tra chi tiết trong [landing-review.md](landing-review.md), kế hoạch ở [landing-plan.md](landing-plan.md). Kết quả taste gate của app ở trên không được dùng để chứng nhận landing. Build/lint/typecheck và 11 bài kiểm thử đạt; taste gate riêng của landing chưa hoàn tất do checker không duyệt được các chiều rộng.

### Cập nhật luồng đặt vé theo tác vụ

Viewport-fit áp dụng theo không gian và tác vụ: voice giữ transcript cuộn riêng, màn chờ thanh toán được thu gọn để thấy hành động ở desktop; biểu mẫu, danh sách và màn nhỏ vẫn cuộn theo nội dung. Khung ứng dụng giữ điều hướng cố định, không ép tất cả nội dung phải nằm trong một màn. Bỏ sticky trên các nút bên trong form và tổng kết ghế để tránh che nội dung.

Chọn ghế và thanh toán bỏ cột giới thiệu MiMi, sử dụng bề rộng cho tác vụ. Sơ đồ ghế giới hạn 550px, tăng tương phản, giữ số trên ghế được chọn, chia bố cục thông tin/phần ghế ở desktop. Mobile giữ ghế đủ lớn với vùng cuộn ngang và hướng dẫn. Màn xem lại chia thông tin vé và form trên desktop, xếp dọc trên mobile; CTA nằm sau form. Ticket trong thư viện có đường xé, khuyết bán nguyệt và cuống giá/mã đơn; mobile đổi sang cuống phía dưới. Chưa có QR thật.

Kiểm tra: 8 bài hiện có đạt, bổ sung 1 bài kiểm thử bố cục đặt vé tại 1440×900, 1366×768, 390×844 và 320×640, cũng đạt. Kiểm tra kích thước ghế, CTA không sticky, trường điện thoại truy cập đầy đủ, các nút màn chờ trong viewport khi đủ chiều cao, không tràn ngang tài liệu, ticket sau thành công. Đã xem ảnh `artifacts/ui/booking-*.png` của sơ đồ desktop/mobile, review desktop, waiting 1366 và ticket desktop/mobile. Taste gate đầy đủ chưa chạy lại cho cập nhật này.

### Cập nhật header Cá nhân, Hội thoại và Vé & đơn

Thay các khối khẩu hiệu/tiêu đề/mô tả bằng `PageHeader` dùng chung, có dấu hiệu nhận diện và hành động theo từng màn. Cá nhân hiển thị chữ cái tên người dùng, chia thông tin liên hệ và sở thích; hướng dẫn điền sẵn nằm cạnh nhóm liên hệ. Onboarding giữ lời chào. Vé & đơn dùng bộ lọc gạch chân và nút đặt vé, sắp xếp đơn mới nhất trước. Hội thoại có tìm kiếm nội dung phiên hiện tại, trạng thái không tìm thấy và nút quay lại gọi MiMi. Bản demo chỉ có một phiên trong bộ nhớ, chưa giả lập kho hội thoại nhiều ngày hay phân loại vé sắp dùng.

Kiểm tra: typecheck, lint, build và 8 bài Playwright đều đạt. Kiểm tra riêng tìm kiếm khớp/không khớp/xóa tìm kiếm và header đầy đủ trong viewport tại 1440, 390, 320px. Đã xem ảnh desktop Cá nhân, Hội thoại có dữ liệu và mobile Vé & đơn, tắt chuyển động khi chụp. Ảnh: `artifacts/ui/header-*.png`; script kiểm tra: `artifacts/ui/inspect-headers.cjs`. Không chạy lại toàn bộ taste gate cho cập nhật này; kết quả gate cũ ở trên không phải chứng nhận cho thay đổi mới.

Chưa có backend, đăng nhập thật, AI voice, API MoMo/Cinestar/nhà hàng, QR thanh toán hoặc vé thật. Giá, suất, ghế, điểm phim và menu là fixture demo. Không có địa chỉ giao hàng được giả lập thành giao dịch thật. Account demo không hỏi mật khẩu; thông tin chỉ lưu localStorage. Chưa đăng ký PWA service worker/manifest.

Poster phim là artwork tham chiếu từ TMDB image CDN, không phải sản phẩm do đội tạo. Danh mục nguồn và prompt đầy đủ trong [assets.md](assets.md). Ảnh UI tham chiếu do người dùng cung cấp đã lưu tại `references/`. Không có tên thương hiệu mới được tạo hoặc số liệu khách hàng/testimonial giả.

Ảnh kết quả: `artifacts/ui/home-desktop-viewport.png`, `home-mobile-viewport.png`, `voice-desktop.png`, `seats-desktop.png`, `seats-mobile.png`.

### 2026-11-23 — Voice/Calling: workspace tác vụ theo ngữ cảnh (chờ duyệt local)

Giữ hướng UI MiMi và các luồng truyền thống. Thay trang Voice dạng mascot cạnh chat bằng workspace điện ảnh: chọn phim → rạp/suất → ghế → xem lại. Transcript thu gọn, mở khi cần. Mascot nghe/suy nghĩ/hướng dẫn phản ánh trạng thái; desktop chia cột theo tác vụ, mobile dùng dải trạng thái gọn. Nội dung tác vụ cuộn riêng, ô nhập và nút gọi nằm ngoài vùng cuộn, CTA sau thông tin cần kiểm tra. Đã sửa grid track làm ô nhập bị cắt ở desktop thấp.

Booking là nguồn dữ liệu dùng chung với luồng truyền thống. Bước tác vụ và số người giữ trong app session. Reload giữ booking local và có nút tiếp tục lựa chọn ghế; không hứa lưu toàn bộ hội thoại qua reload. Đổi phim/rạp/suất bỏ ghế cũ. Ngắt xử lý hủy phản hồi đang chờ. Yêu cầu ngoài tập câu demo trả hướng dẫn, không giả vờ hoàn thành. Chi tiết phạm vi và hành vi: [voice-interaction.md](voice-interaction.md).

Kiểm tra: npm run check đạt (typecheck, lint, production build); 14 bài Playwright frontend đạt, gồm 3 bài mới cho đồng bộ touch/câu lệnh demo, đổi suất/xóa ghế cũ, chuyển luồng và xác nhận, ngắt xử lý, yêu cầu ngoài phạm vi, responsive. Kiểm tra bổ sung reload/tiếp tục lựa chọn trong bài Voice. Máy chủ QA dùng cổng 5198; config override tạm trong artifacts/local vì cổng dev 5173 không phản hồi ở môi trường chạy này. Không thay cấu hình kiểm thử chính.

Ảnh sau khi tải font/asset và reduced motion: artifacts/ui/voice-new-welcome-{1440,1366,390,320}.png, voice-new-seats-{1440,1366,390,320}.png, voice-new-review-{1440,1366,390,320}.png. Kích thước tương ứng 1440×900, 1366×768, 390×844, 320×640. Đã xem ảnh welcome desktop/mobile, ghế desktop/320 và review mobile; kiểm tra ô nhập/nút kết thúc cuộc gọi và CTA truy cập được, vùng ghế cuộn ngang riêng. Bài hồi quy hiện có còn kiểm tra các route ở 1024/768. Không chạy lại toàn bộ taste gate hoặc chứng nhận accessibility/performance đầy đủ; quy tắc landing page không áp vào workspace ứng dụng.

Assets: tái sử dụng mascot listening/thinking/companion và poster demo có sẵn; chưa có thiếu hụt artwork cụ thể nên chưa tạo ảnh mới. Không thay artwork gốc. Không áp dụng ponytail. Chưa deploy; bố cục này đang chờ người dùng kiểm duyệt. Voice/Calling, AI, dữ liệu ghế và thanh toán vẫn là demo; chưa sử dụng micro, phát giọng nói hoặc giữ chỗ thật.

### 2026-11-23 — Căn giữa tác vụ trong Voice, giảm cuộn desktop

Người dùng duyệt hướng Voice workspace và yêu cầu phần tác vụ ở ô bên phải hiện tại trung tâm, giảm nhu cầu cuộn. Nội dung tác vụ dùng auto margin trong flex column: căn giữa khi đủ chỗ, trở về bố cục cuộn bình thường khi dài. Thu gọn khoảng cách và lời dẫn; tiến trình và transcript nằm ngoài khối tác vụ. Khi đủ rộng (workspace từ 650px), phim chia ba cột, bước ghế dùng thông tin/phần chọn số người/tổng tiền/CTA cạnh sơ đồ. Không thu nhỏ ghế hay toàn bộ UI. Trên mobile giữ bố cục dọc và cuộn đầy đủ. Khi đổi bước, scrollTop được đặt lại; chọn/bỏ ghế không tự kéo trang. Không sticky CTA.

Kiểm tra: 3 bài Playwright Voice đạt ở 1440×900, 1366×768, 390×844, 320×640; bổ sung xác nhận hàng ghế A1/F10 và CTA đều trong viewport trước khi cuộn ở hai kích thước desktop, vùng nội dung không có overflow dọc khi chọn ghế. Đã xem ảnh ghế desktop 1440/1366, welcome mobile390 và review mobile320. Các ảnh artifacts/ui/voice-new-*.png được chụp lại với reduced motion sau khi tải font/asset. npm run check gồm typecheck/lint/build đạt. Không chạy lại toàn bộ taste gate; chưa xác nhận mọi nội dung dài hoặc mức zoom đều vừa một khung. Transcript mở và nội dung dài vẫn được cuộn. Chỉ làm local, chưa deploy.

### 2026-11-23 — Bộ mascot riêng cho Voice/Calling

Theo feedback người dùng, pose chỉ tay/cười lớn không phù hợp để hiện diện suốt phiên gọi. Tạo bộ 5 PNG nền trong suốt bằng built-in imagegen: idle, listening, thinking, suggesting, waiting. Giữ nhận diện MiMi từ hai ảnh tham chiếu sẵn có; dùng neutral mới làm tham chiếu thống nhất cho bốn trạng thái còn lại. File tại frontend/src/shared/assets/mascot/voice/, prompt và nguồn trong voice-asset-prompts.json; ảnh gốc không thay thế.

Đã lắp bộ mới vào riêng VoicePage qua Mascot; không đổi mascot các màn khác. Ưu tiên pending thinking, mic bật listening, welcome idle, movies suggesting, các bước chọn suất/ghế/xem lại waiting. Thay nhãn chờ cho phù hợp. Pose suggesting mở tay về bên phải, không chỉ ngược phía workspace. Ảnh tĩnh theo trạng thái demo, chưa có animation/lip-sync hay voice thật.

Kiểm tra: xác nhận cả 5 file RGBA 1254×1254 có alpha 0–255; xem preview trên nền lavender và render local desktop/mobile sau khi tải ảnh/font với reduced motion. Ảnh artifacts/ui/voice-call-assets-preview.png, voice-call-idle-desktop.png, voice-call-listening-desktop.png, voice-call-suggesting-desktop.png, voice-call-suggesting-mobile.png. Đã xem cả bộ và ảnh desktop/mobile; mép alpha hiển thị sạch trên nền app. npm run check đạt và 3 bài kiểm tra Voice hiện có đạt (luồng, ngắt xử lý, responsive 1440×900/1366×768/390×844/320×640). Chưa chạy lại toàn bộ taste gate hoặc đo performance riêng; mỗi PNG khoảng 1.2–1.3 MB. Bộ artwork mới chờ duyệt; chưa deploy.

### 2026-11-23 — Phản hồi thu nhận lời nói thay khẩu hiệu trong phiên gọi

Bỏ khẩu hiệu và lời dẫn cố định ở cột mascot. Thay bằng VoiceCapture: sóng âm theo trạng thái, nội dung nhập được phản ánh ngay, câu nói mẫu xuất hiện dần từng từ khi người dùng chủ động thử. Có nút Dùng câu này để đưa câu đã mô phỏng sang tác vụ; không tự gửi khi chữ chưa hoàn tất. Tắt mic hủy tiến trình mẫu và xóa chữ mô phỏng; timer được dọn khi rời component. Ghi rõ mô phỏng và chưa dùng micro/nhận giọng nói thật. Reduced motion giữ trạng thái tĩnh, không tắt nội dung thu nhận.

Sửa nguyên nhân ảnh mascot che vùng ghi nhận: khung ảnh vuông có kích thước rõ, ảnh absolute nằm trong khung, không tràn theo chiều cao nội tại; vùng thu nhận ở flow riêng sau ảnh. Mobile đặt ảnh cạnh vùng thu nhận, điều khiển gọi bên dưới. Desktop thấp/nội dung dài được cuộn an toàn trong cột mascot. Không thêm artwork hoặc backend.

Kiểm tra: npm run check đạt. Bổ sung kiểm tra chữ mẫu, tắt mic, phản ánh nội dung nhập và hình mascot không giao nhau với vùng thu nhận ở 1440×900/1366×768/390×844/320×640. Đã xem ảnh artifacts/ui/voice-capture-1366.png và voice-capture-390.png/320.png sau khi font/asset tải, reduced motion. Phát hiện thêm dao động hover của CTA khi chuột ở mép nút trên màn nhỏ; tắt hover translate trong reduced motion của phiên Voice. Taste gate đầy đủ chưa chạy lại; Voice realtime vẫn chưa tích hợp. Chưa deploy.

Kết quả cuối cho cập nhật thu nhận: 4 bài Playwright Voice đạt, gồm bài mới cho chữ xuất hiện từng phần, hủy khi tắt mic, nội dung nhập và không chồng vùng ảnh/thu nhận. Các ảnh voice-capture-*.png được chụp lại với sóng âm mobile. Chỉ kiểm tra tập câu mẫu, không kiểm thử STT hoặc audio thật.

### 2026-11-23 — Bật mic không làm tăng chiều cao cột phiên gọi

Theo feedback mới nhất, bỏ cụm Thử lời nói mẫu/Dùng câu này và dòng giải thích đi kèm. Xóa luôn timer/câu nhận dạng giả và callback không còn dùng. VoiceCapture giữ sóng âm, nhãn mô phỏng và nội dung nhập; chưa nhận lời nói thật. Bật/tắt mic chỉ thay trạng thái, không thêm hàng UI. Dành sẵn hàng sóng âm/nhãn/chữ (desktop 36/18/64px, mobile 24/14/40px); nội dung dài cuộn riêng trong vùng chữ có thể focus bằng bàn phím. Rút gọn thông báo demo còn một chỗ. Điều chỉnh padding/kích thước artwork trong khung riêng và khoảng cách điều khiển để không tràn ở kích thước kiểm tra, không dùng scale/zoom toàn giao diện.

Kiểm tra: npm run check đạt; 4 bài Playwright Voice đạt. Bài kiểm tra cập nhật so chiều cao cột trước/sau bật mic, kiểm tra scrollHeight không vượt clientHeight với chuỗi nhập dài, ô nhập/nút kết thúc luôn hiện tại 1440×900, 1366×768, 1024×768, 390×844, 320×640. Đã xem ảnh artifacts/ui/voice-mic-fit-1366.png, voice-mic-fit-320.png và voice-mic-fit-long-1024.png sau khi tải ảnh/font, reduced motion. Không chạy toàn bộ taste gate; chưa deploy. Ghi chú mô phỏng chữ từng phần ở mục trước là lịch sử và không còn mô tả UI mới.

### 2026-11-23 — Tạo lại bộ mascot Calling v2 theo năng lượng MiMi gốc

Người dùng thấy bộ v1 quá hiền và thiếu năng lượng so với sheet biểu cảm gốc. Tạo đủ năm PNG v2 bằng built-in imagegen, dùng trực tiếp sheet người dùng gửi làm tham chiếu. Giữ bộ cũ, lưu file mới tên -v2.png trong shared/assets/mascot/voice; cập nhật import và alt trong Brand.tsx. Khung và logic trạng thái của Voice không đổi. Giao diện vẫn dùng ảnh trong khung riêng, không phóng tràn ra sóng âm hoặc điều khiển.

Bộ mới dùng toàn thân bay nhẹ/chéo tự nhiên, mắt sáng, miệng cười rõ, dáng nghe tò mò và gợi ý hào hứng. Waiting vẫn có năng lượng nhưng không giục xác nhận. Source và prompts: voice-asset-v2-prompts.json; reference lưu trong references/voice-energy-reference.png.

Kiểm tra: xác nhận cả 5 ảnh RGBA 1254×1254, alpha 0–255; xem preview cả bộ trên nền lavender, render idle/listening/suggesting desktop và suggesting mobile, sau khi tải ảnh/font với reduced motion. Ảnh artifacts/ui/voice-call-v2-assets-preview.png và voice-call-v2-*-desktop/mobile.png. npm run check đạt; 4 bài Playwright Voice đạt, gồm kiểm tra mic không tràn ở 1440×900, 1366×768, 1024×768, 390×844 và 320×640. Không chạy lại toàn bộ taste gate; chưa deploy. Artwork v2 đang chờ người dùng duyệt.

### 2026-11-23 — Icon mobile/favicons v2 và lối cài PWA trên landing

Xuất lại từ artwork app icon gốc, giữ nhân vật và ảnh nguồn: crop bỏ khoảng trống ngoài tile, bỏ padding tím bổ sung của preset cũ. PNG any/maskable/Apple dùng artwork đầy khung; favicon có crop gần mặt/tai nghe với ICO đa cỡ 16/32/48/64 và PNG 16/32. Script tái xuất frontend/scripts/export_icons.py (Pillow), thay preset pwa-assets.config.mjs. Chỉ xuất tài nguyên kỹ thuật, không tạo lại artwork bằng AI. Head dùng favicon URL mới và version query cho icon cài; Workbox precache icons và chuẩn hóa query v để mở offline.

Landing thêm thẻ MiMi ngay trên màn hình chính dưới CTA hero. Cài MiMi chỉ xuất hiện khi có beforeinstallprompt; thao tác người dùng mở prompt thật. Khi chưa có prompt, hiện Cách cài MiMi với dialog hướng dẫn iPhone/iPad, Android, desktop. Native dialog xử lý focus/Escape, cuộn màn nhỏ. Đã cài/standalone đổi thành Mở MiMi; từ chối hoặc prompt lỗi không báo cài thành công. Không thể tự bật hộp cài native trên iOS; dùng Share/Add to Home Screen. Nguồn kỹ thuật trong docs/pwa.md.

Kiểm tra: npm run check đạt. Ba bài mới cho prompt accepted/dismissed (sự kiện giả trong kiểm thử), appinstalled, lỗi prompt, standalone và hướng dẫn từng nền tảng/focus/320px đạt; 2 bài landing hiện có đạt. Hai bài production PWA đạt trên preview local4198, gồm manifest/kích thước icon/installability Chrome và worker/offline mở app. Đã xem ảnh icon ở 16/32px và mặt nạ tròn/bo góc (artifacts/ui/pwa-icons-v2-preview.png), landing desktop1366/mobile390 và guide320. Ảnh guide/card tại artifacts/ui/pwa-install-*.png; reduced motion và chờ font/ảnh visible tải xong. Không cài thử trên iPhone/Android vật lý, không tuyên bố native install hoàn tất từ synthetic event. Toàn bộ taste gate chưa chạy lại. Chưa deploy; icon đang cài từ bản online cũ chưa nhận thay đổi local này.

Kết quả hồi quy cuối: toàn bộ 18 bài frontend đạt (bao gồm 3 bài install mới); 2 bài PWA production cũng đạt. Link duyệt UI local: http://127.0.0.1:5198/#landing ; production preview kiểm tra PWA tại http://127.0.0.1:4198/ . Chưa phát hành online.

### 2026-11-23 — Calling v3 nửa người, khôi phục card mobile được chọn

Tạo đủ 5 PNG v3 bằng built-in imagegen theo ảnh nửa người và card tím người dùng gửi; thay import Calling sang -v3.png, giữ nguyên file v1/v2. Pose ba phần tư, mặt lớn, đầu nghiêng và cử chỉ tay gọn, giữ nét vui vẻ. Prompt và source: voice-asset-v3-prompts.json; reference: references/voice-mobile-card-approved.png.

Desktop giữ bố cục workspace và trạng thái thu nhận đã duyệt, chỉ thay artwork. Mobile tách thành card gọi tím gradient bo góc/viền trắng: dòng Phiên trải nghiệm và icon tai nghe, badge sóng âm phía trên, mascot 112px (94px ở 320px) trong vòng sáng bên trái, lời mời hoặc nội dung thu nhận bên phải, hai nút mic/kết thúc bên dưới chữ, ghi chú demo ở chân card. Workspace tác vụ động vẫn bên dưới, có lối Tự đặt vé. Nút mic có thể hủy xử lý pending trước khi đổi trạng thái; nút ngắt riêng vẫn có trên desktop. Câu dài cuộn trong vùng chữ, không đẩy nút gọi. Không phục hồi các lời mẫu hoặc backend.

Kiểm tra: 5 ảnh RGBA 1254×1254 có alpha 0–255; xem preview cả bộ trên nền lavender và app desktop/mobile. Đã chụp lại desktop sau decode/paint ảnh hoàn tất để tránh khung trắng do decoding async, không dùng ảnh giữa trạng thái tải làm kết luận QA. Ảnh artifacts/ui/voice-call-v3-assets-preview.png, voice-call-v3-idle-desktop.png, voice-call-v3-suggesting-mobile.png, voice-mic-fit-{1366,390,320}.png. Font/asset tải xong, reduced motion. npm run check đạt. 6 bài Voice/viewport đạt: luồng, ngắt xử lý, trạng thái mic/chuỗi nhập dài, card không tràn, mascot mobile >=90px nằm bên trái nút gọi, CTA/ô nhập và điều hướng truy cập được tại 1440×900,1366×768,1024×768,390×844,320×640; bộ viewport còn có 768×1024. Không chạy lại toàn bộ taste gate. Chưa deploy; bộ nửa người mới chờ duyệt.

### 2026-11-23 — Sửa vị trí và căn lề thẻ/hướng dẫn cài PWA

Theo feedback người dùng, chuyển thẻ cài ra khỏi heroCopy thành hàng riêng bên dưới mascot (desktop cột phải, mobile dưới toàn bộ hình và bong bóng thoại). Dùng grid icon 48px + nội dung + CTA; mobile CTA nằm hàng sau theo mép nội dung, bỏ margin-left dùng để bù vị trí trước đây. Căn trái rõ ràng, không kế thừa text-align:center của hero mobile.

Hộp hướng dẫn đặt icon, tên MiMi và tiêu đề thành cùng hàng với nút đóng. Tiêu đề/mô tả/các bước/ghi chú căn trái; ở màn nhỏ nút dùng web rộng theo hộp. Giữ nguyên logic cài, native dialog/focus/Escape và các hướng dẫn nền tảng.

Kiểm tra: npm run check đạt; 5 bài landing và install đạt, gồm hướng dẫn/CTA/focus ở 1440×900,1366×768,390×844,320×640; test landing còn kiểm tra1024/768. Đã xem ảnh artifacts/ui/pwa-install-landing-390.png, pwa-install-landing-1366.png và pwa-install-guide-320.png sau font/ảnh tải, reduced motion. Nội dung dài vẫn cuộn đầy đủ. Không chạy lại toàn bộ taste gate. Chưa deploy.

### 2026-11-23 — Tách module thương hiệu Jollibee / Highlands

Theo phạm vi người dùng chốt, thay Đặt món ăn → Jollibee và Cà phê & trà → Highlands trên home, giữ Vé xem phim. Hai icon PNG 3D mềm tạo bằng built-in imagegen theo logo trong ảnh MoMo người dùng cung cấp, giữ đỏ/trắng và nét thương hiệu, thêm viền lavender. Source/prompt: partner-module-prompts.json, ảnh tham chiếu references/partner-ecosystem-reference.png, file shared/assets/partners/{jollibee,highlands}-module.png.

Jollibee là route riêng với trạng thái Đang phát triển, chưa có menu/đặt món; có lối đi tiếp Highlands hoặc vé phim. Highlands là menu đồ uống demo; bỏ filter Tất cả/Jollibee và món burger/combo khỏi catalog đặt demo. #food cũ vẫn mở Highlands. Cập nhật companion, landing và lối vào từ thư viện. Giỏ cũ có burger/combo không tính vào tổng/đơn Highlands; lịch sử demo cũ không bị xóa. Voice gặp yêu cầu Jollibee trả đúng trạng thái đang phát triển. Không thêm backend hoặc API thật.

Mục đích Jollibee thể hiện định hướng mở rộng sản phẩm; phạm vi dự kiến xin API vẫn vé phim và Highlands, được ghi tại docs/partner-modules.md. Không đưa nội dung xin API/thể lệ vào flow người dùng, không giả vờ đã có kết nối hay hợp tác thật. Không gửi email trong tác vụ này.

Kiểm tra: npm run check đạt; toàn bộ 20 bài frontend hồi quy đạt. Sau chỉnh banner Highlands không đè logo/chữ, chạy lại 2 bài module cũng đạt. Test kiểm tra route home→Jollibee developing→Highlands, không có hành động thêm burger, tổng giỏ cũ chỉ tính Highlands, #food alias, không tràn ngang và CTA truy cập được tại1440×900,1366×768,390×844,320×640. Đã xem ảnh artifacts/ui/partner-home-390.png, partner-jollibee-{1440,320}.png, partner-highlands-{1440,320}.png; font/asset tải xong, reduced motion. Hai file logo RGBA1254×1254. Chưa chạy lại toàn bộ taste gate; chưa deploy. Highlands và vé phim vẫn là UI demo, không có giao dịch thật.

### 2026-11-23 — Cân lại nút cài và header dialog

Theo feedback mới nhất, thẻ PWA dùng grid hai cột cho icon/nội dung và CTA rộng toàn hàng phía dưới, cùng lề trong; bỏ nút dạng pill thụt theo cột chữ. Dialog có hàng nhận diện riêng: icon, tên MiMi và nút đóng; tiêu đề chuyển xuống dòng riêng căn trái, không ép icon đứng giữa khối tên/tiêu đề nhiều dòng. Giữ vị trí thẻ dưới mascot và toàn bộ logic cài.

Kiểm tra npm run check đạt; 5 bài landing/install đạt. Đã xem render card390 và guide320 trong artifacts/ui/pwa-install-{landing,guide}-*.png, chờ font/ảnh và reduced motion; dialog cuộn được, Escape/focus/CTA truy cập được. Không thêm test sao chép markup. Không chạy lại full taste gate; chưa deploy.

### 2026-11-23 — Dọn dự án sau khi người dùng chốt toàn bộ UI

Giữ giao diện và nghiệp vụ demo đã duyệt. Xóa 23 file không còn dùng (khoảng 12,7 MB): 10 PNG Calling v1/v2, burger-duo và 12 .gitkeep frontend; bỏ các thư mục rỗng tương ứng. Giữ backend/.gitkeep. Bỏ nhánh ProductArt burger/burgerDuo, hai icon không có nơi dùng và 127 selector CSS của luồng voice/chat cũ; gỡ 39 khai báo đã bị cùng selector/context phía sau ghi đè. Dependency hiện tại đều có nơi dùng nên không gỡ. Cập nhật README và danh mục asset cho đúng cấu trúc hiện tại. Không xóa artwork nguồn, sheet gốc hoặc prompt lịch sử cần cho tái xuất/tham chiếu.

Kiểm tra: npm run check đạt; 20 bài frontend và 2 bài PWA production đạt. Đối chiếu trước/sau 12 màn ở 1440×900 và 390×844 (home, voice, cinema, seats, checkout, Highlands, Jollibee, profile, tickets, history, landing, login), chờ font/ảnh và reduced motion. Snapshot geometry/computed style đã chọn không ghi nhận thay đổi ở cả 24 trường hợp; đã xem render mobile và các vùng pixel khác nhau trên desktop, không thấy thay đổi bố cục/nội dung. Có khác biệt raster/paint cục bộ nên không tuyên bố ảnh pixel-identical. Screenshot: artifacts/ui/cleanup-{before,after}-*.png; kết quả đối chiếu: artifacts/local/cleanup-visual-comparison.json. Không chạy/chứng nhận toàn bộ taste gate; chưa deploy.

### 2026-11-23 — Tài khoản, onboarding bắt buộc và quản lý địa chỉ (local chờ duyệt)

Thiết kế luồng đăng ký / đăng nhập bằng số điện thoại, OTP demo công khai 123456. Đăng ký điền tên/email một lần; onboarding riêng ngoài app shell gồm kiểm tra thông tin và địa chỉ đầu tiên + đồng ý chính sách. Phiên mới chưa hoàn tất bị chặn vào main UI kể cả đổi hash/reload; có lối tiếp tục với tư cách khách. Giữ tác vụ đặt vé và route quay lại qua reload. Hồ sơ mở chế độ xem, có Chỉnh sửa/Lưu/Hủy; bỏ sở thích. Địa chỉ có nhãn, chi tiết, khu vực, thêm/sửa/xóa/mặc định. Đăng xuất có khối hồng tương phản, hover/focus và xác nhận; tài khoản/đơn giữ riêng theo số điện thoại, xóa tài khoản/rút đồng ý là hành động riêng. Không có xác thực hoặc backend thật.

GPS thật qua trình duyệt chỉ sau thao tác và cấp quyền, lấy một lần, không theo dõi nền/reverse-geocode. Có thông báo lỗi/từ chối/timeout/không hỗ trợ, nhập tay hoặc gỡ tọa độ. Dialog chính sách mô tả phạm vi dữ liệu demo, mục đích, nơi/thời gian giữ và quyền sửa/xóa/rút đồng ý; checkbox không chọn sẵn, đọc chính sách không tự tick. Giữ version/thời điểm đồng ý. Nguồn và giới hạn pháp lý tại docs/account-flow.md; chưa coi chính sách frontend là chứng nhận tuân thủ pháp luật của dịch vụ thật.

Dùng logo/mascot chào hiện có đúng ngữ cảnh làm quen; không cần tạo artwork bổ sung trong lần này. CSS mới scoped trong Account.module.css. Gỡ 41 selector auth/profile cũ không còn nơi dùng và file styles/account.css; giữ style form dùng chung cho checkout. Sửa vùng auth cuộn riêng vì document app có overflow:hidden; test thao tác wheel để tránh trường/CTA chỉ truy cập được bằng auto-scroll của công cụ. Dialog native giữ focus bên trong và trả về nút mở sau Escape/đóng.

Kiểm tra cuối: npm run check đạt; toàn bộ 25 bài frontend đạt và 2 bài production PWA local đạt. Kiểm tra tài khoản gồm chuẩn hóa +84, OTP sai, tài khoản không tồn tại/trùng, dữ liệu đăng ký điền sẵn, gate onboarding/reload, consent không tự tick, xem/sửa/hủy hồ sơ, CRUD địa chỉ/mặc định, ngăn xóa địa chỉ cuối, đăng xuất/đăng nhập lại, tách/xóa tài khoản, GPS thành công/từ chối/timeout/không hỗ trợ, focus dialog và cuộn form. Luồng booking test giữ suất/ghế qua đăng nhập/onboarding kể cả reload. Render xem ở 1440×900, 1366×768, 390×844, 320×640; chữ/input/CTA không tràn và nội dung dưới truy cập được. Chờ font và ảnh visible decode, reduced motion. Ảnh artifacts/ui/account-{login,register,otp,onboarding-basic,onboarding-address,profile,profile-top,address-editor,policy}-*.png. Không kiểm tra GPS trên điện thoại vật lý; không chạy/chứng nhận toàn bộ taste gate. Chưa push/deploy; luồng mới chờ người dùng duyệt local.

### 2026-11-23 — Tinh chỉnh account theo feedback và bỏ card thừa (local chờ duyệt)

Landing header có Đăng nhập cho khách, Thiết lập cho tài khoản chưa hoàn tất, Mở MiMi khi đã xong. Login/onboarding có Về trang giới thiệu; gate chỉ chặn nội dung app, không chặn landing/login. Đổi Phiên của bạn thành Quản lý tài khoản. Rút gọn label Email/Số điện thoại, bỏ chú thích định danh trong form. Đăng nhập và đăng ký cùng bắt đầu bằng số điện thoại; tên/email chỉ hỏi một lần ở onboarding, số điện thoại điền sẵn. Bỏ hoàn toàn card giới thiệu thêm trong login theo feedback mới nhất; không dùng nội dung để lấp chiều cao.

Form hai tab cùng cấu trúc, vị trí/card/CTA ổn định. Auth vẫn cuộn được bằng wheel/focus khi màn thấp nhưng không hiện thanh cuộn hệ thống ở giữa khung. Onboarding có header riêng, lời chào theo tên, khối mascot tím, preview thông tin theo nội dung nhập và tiến trình hai bước; mobile chuyển thành lời chào gọn phía trên, grid track theo nội dung để không chồng lên form. Chưa coi hướng mới là đã được người dùng duyệt.

GPS bổ sung Photon/komoot reverse-geocoding từ OpenStreetMap, chỉ một request theo thao tác và thông báo gửi tọa độ ngay trước nút. Tự điền địa chỉ/khu vực, cho sửa lại; giữ trường vừa nhập trong lúc chờ. Lỗi/timeout/không có kết quả giữ vị trí và cho nhập tay, không bịa địa chỉ hoặc fallback sang IP. Có attribution, hủy request khi đóng/gỡ vị trí, cập nhật chính sách về chia sẻ tọa độ/IP với dịch vụ tra địa chỉ. Không gửi tên/email/số điện thoại. Chính sách/giới hạn sử dụng nguồn ghi trong docs/account-flow.md.

Kiểm tra: npm run check đạt; toàn bộ 28 bài frontend đạt; 2 bài PWA đạt. Sau chỉnh gọn tiêu đề mobile/nút landing, chạy lại 2 bài liên quan đều đạt. Test thêm landing↔login↔onboarding chưa hoàn tất, giữ vị trí card/CTA qua đổi tab, không cần cuộn auth ở desktop 1440×900/1366×768, mobile 390×844/320×640 vẫn cuộn và không tràn ngang. GPS mock xác nhận điền đủ hai trường, lỗi mạng không mất nội dung, phản hồi chậm không ghi đè người đang gõ. Đã xác minh HTTP200/CORS của Photon trong Chrome bằng tọa độ mẫu công khai (không vị trí thật của người dùng); kết quả có tên đường/khu vực. Đã xem render login desktop/mobile, onboarding desktop/mobile, dialog địa chỉ; font/ảnh decode xong, reduced motion. Ảnh artifacts/ui/account-refined-{login,register}-*.png và account-onboarding-*.png. GPS trên điện thoại vật lý và full taste gate chưa kiểm tra. Chưa push/deploy.

### 2026-11-23 — Onboarding vừa viewport và rút gọn nội dung theo duyệt mới

Giữ hướng onboarding mascot tím đã được người dùng duyệt. Desktop chia khoảng còn lại sau header cho mascot/form, dùng hai cột cho các ô phù hợp, gộp CTA/quay lại thành một hàng; không dùng scale/zoom hoặc sticky đè trường nhập. Mobile gọn lời chào, giữ ô nhập và nút đủ kích thước, vẫn cuộn khi chiều cao/nội dung không đủ. Bỏ đoạn dẫn của cả hai bước, bỏ stepper trùng với thanh tiến trình và bỏ nút Để sau/khách. Về trang giới thiệu vẫn hoạt động, không bỏ qua điều kiện hoàn tất tài khoản.

Tên/SĐT/email đều cần có với dấu *, email có required và kiểm tra định dạng ở form/điều kiện hoàn tất; tên truy cập của các ô giữ ổn định. Card bên mascot hiển thị tên và email/SĐT hoặc địa chỉ đang nhập; bỏ Góc riêng đang thành hình/Thêm một nơi thân quen. Bước 2 ghi Địa chỉ. Địa chỉ xếp nhãn/chi tiết/khu vực trước nút GPS; bỏ mô tả xử lý dài ở form, giữ giải thích trong chính sách. Giữ status tìm địa chỉ, sai số, Gỡ vị trí, attribution và trạng thái lỗi. Thu gọn ô đồng ý kèm link mở chính sách; không tick sẵn.

Kiểm tra viewport bổ sung xác nhận CTA và toàn bộ form địa chỉ không cần cuộn ở desktop 1440×900/1366×768 sau kết quả GPS (sai số mẫu 58m). 390×844 và 320×640 không tràn ngang, CTA/nội dung dài vẫn truy cập được; ô Email trống bị chặn và các trường có required. Đã xem ảnh account-fit-gps-1366.png và account-onboarding-basic-390.png sau font/ảnh tải xong, reduced motion. Các ảnh account-fit-gps-*.png ghi trạng thái GPS theo fixture, không phải vị trí thật. Toàn bộ taste gate và GPS điện thoại vật lý chưa kiểm tra; chưa push/deploy.

Kết quả hồi quy cuối đợt này: npm run check đạt; toàn bộ 29 bài frontend và 2 bài PWA production local đạt. Không phát sinh backend hoặc deploy.


### 2026-11-23 — iPhone/PWA tự phóng to khi focus ô nhập

Ảnh người dùng cho thấy zoom khi chạm ô text Voice. CSS composer mobile đang đặt 12px (desktop 13px); thêm chuẩn nền tảng form 16px ở max-width800 hoặc pointer:coarse, áp dụng input/textarea/select trừ checkbox/radio/range/hidden. Rule !important có chủ đích để thắng các breakpoint và CSS Module thu nhỏ form. Giữ nguyên meta viewport, không thêm user-scalable=no hoặc maximum-scale=1; không scale ngược chữ hoặc ép zoom bằng JavaScript.

Tham chiếu kỹ thuật: https://docs.flutter.dev/ui/accessibility/web-accessibility — tài liệu chính thức mô tả mức font tối thiểu16px để tránh iOS Safari tự zoom khi focus. Đây là cơ sở chẩn đoán từ CSS và ảnh, chưa xác nhận bằng iPhone vật lý.

Kiểm tra npm run check đạt. 13 bài account/Voice hồi quy đạt; bài mobile-inputs mới đạt sau khi sửa fixture chọn đúng màn có ô nhập (Voice, Highlands có giỏ, checkout, hồ sơ chỉnh sửa, login). Xác nhận computed font>=16px ở320/390 và touch1024, không tràn ngang sau focus, meta viewport vẫn cho zoom người dùng. Hai bài PWA production local đạt. Đã xem ảnh artifacts/ui/mobile-input-focus-390.png sau font/ảnh visible decode và hai frame paint, reduced motion; hồi quy Voice có desktop1440/mobile. Chrome không tái hiện được đầy đủ bàn phím/zoom native iOS, cần kiểm tra thiết bị thật sau khi phát hành. Bản sửa mới ở local, chưa push/deploy.

### 2026-11-23 — Chuyển thẻ cài MiMi vào vị trí CTA hero

Theo yêu cầu khi đã có luồng đăng nhập, bỏ CTA Khám phá bản demo ở hero và chuyển InstallCard từ dưới mascot sang đúng vị trí đó trong cột nội dung. Giữ một thẻ, nút xem cách MiMi giúp bạn bên dưới và lối đăng nhập trên header; không đổi logic native install, hướng dẫn hoặc standalone. CTA ở phần cuối trang chưa thay trong phạm vi yêu cầu vị trí hero này.

npm run check đạt; 5 bài landing/install đạt, gồm cài accepted/dismissed/error/standalone, dialog/focus và responsive. Đã xem render desktop1366/mobile390, ảnh artifacts/ui/landing-entry-{1366,390}.png sau font/ảnh tải và reduced motion; bộ test còn kiểm tra1440/1024/768/320. Không chạy lại full taste gate; chưa push/deploy.


### 2026-11-23 — Landing Product Showcase, ảnh sản phẩm thật và motion

Theo brief mới: giữ nhận diện/UI đã duyệt, đổi câu chuyện từ đặt vé sang sản phẩm MiMi. Thêm showcase đa thiết bị Web/PWA, MiMi AI, Dynamic UI và ba module vé phim/Jollibee/Highlands, thông điệp tiếp tục mở rộng. Sáu ảnh WebP chụp route thật bằng Chrome; bố trí desktop/phone và card dịch vụ, không tạo UI giả bằng imagegen. Tái xuất bằng frontend/scripts/capture-landing.mjs; PNG nguồn trong artifacts/showcase/. Hero giữ mascot và thẻ cài ở cột nội dung; CTA cuối đổi Bắt đầu cùng MiMi.

Bỏ nhãn demo/mô phỏng/minh họa trên các màn hiện có và metadata landing theo yêu cầu mới. Giữ thông tin thực tế: Voice/Jollibee/thanh toán đang phát triển, tài khoản trên thiết bị, chưa phát hành vé/gửi đơn tới cửa hàng. Nút giả lập thành công đổi thành lưu lựa chọn; mã mới dùng MIMI-. Không đổi API/backend hay biến việc lưu lựa chọn thành giao dịch đã thanh toán. Giữ storage keys cũ để không mất dữ liệu; tên kỹ thuật/comment lịch sử không bị đổi hàng loạt.

Motion: hero entrance, section reveal một lần qua IntersectionObserver, keyframes thiết bị nổi/quỹ đạo thở/sao xoay, hover card và ảnh. Reduced motion tắt animation/reveal; listener đổi media bảo đảm section không bị giữ ẩn. Không scroll-jacking. Bổ sung test điều hướng/focus với motion bật và chuyển reduced motion.

Kiểm tra: npm run check đạt (TypeScript, lint, production build). Full UI chạy 31 bài: 30 đạt, một bài booking-layout chạm timeout30s khi chụp nhiều ảnh; chạy riêng lại với timeout60s đạt trong6.3s. Tất cả31 bài có kết quả đạt sau lần chạy lại; không coi lần full suite là sạch timeout. Kiểm tra landing/install, auth/onboarding, Highlands/Jollibee, hội thoại, input mobile, layout và seat algorithm. Playwright dùng config tạm trỏ server local5180 vì các cổng cũ không truy cập được; config tạm đã xóa.

Đã xem ảnh thực tế desktop1440 và mobile390/320, sau tải font/asset với reduced motion; test responsive thêm1366/1024/768. Ảnh landing-entry-*, landing-landing-{platform,story,dynamic,everyday,questions}-*, landing-product-platform.png trong artifacts/ui/. Nội dung mobile được cuộn đầy đủ, không ép các section dài vừa viewport. Không chạy lại full taste gate, performance/accessibility audit hoặc PWA native install; không xác nhận trên điện thoại vật lý. Chưa push/deploy.

### 2026-11-24 — Dynamic UI First / Voice First cho web và mobile

Theo trao đổi được duyệt: giữ nhận diện và card tím MiMi, thay bố cục chat/cột mascot bằng card phản hồi nằm ngang gọn và vùng tác vụ trực tiếp trên nền. Trên mobile card có mascot, lời hiện tại và các điều khiển riêng; nội dung dài cuộn trong vùng chính. Thanh mở nhập/lịch sử có hàng riêng, không phủ sơ đồ hoặc form. Dialog native giữ draft khi đóng, Escape trả focus về nút mở; bổ sung focus textarea rõ ràng sau lỗi autofocus phát hiện trong kiểm thử.

Luồng cinema mới chọn rạp trước, nhớ phim đã được nhắc và bỏ bước chọn phim lặp lại sau khi chọn rạp. Phim chưa biết dẫn tới danh mục sau rạp. Thêm catalog CinemaTaskSurface có kiểu theaters/movies/times/seats/review, nối với controller ở page. So sánh số ghế trống/ghế liền nhau chỉ mở khi hỏi/chạm gợi ý. Fixture dùng chung giữa thống kê và sơ đồ; có suất hết chỗ và phim chưa có lịch. Đổi rạp/phim/suất bỏ ghế cũ, sửa bước và mở dialog giữ lựa chọn. Thông tin trong Booking mặc định không còn được coi là người dùng đã chọn.

Theo feedback tiếp theo cùng phiên: bỏ cụm khẩu hiệu, tiêu đề chào và đoạn hướng dẫn cách sử dụng trên màn bắt đầu, bỏ mô tả demo lặp ở dưới, bỏ eyebrow trang trí đầu tác vụ; chỉ giữ heading cho screen reader trên màn chào. Người dùng vào thẳng lựa chọn. Desktop bước ghế gộp tiêu đề/điều hướng một hàng, thông tin vé cạnh sơ đồ để thấy đủ ghế và CTA ở1366×768.

Phạm vi vẫn là frontend: controller intent hữu hạn, chưa nối LLM hoặc giao thức/schema ngoài; không có speech recognition, API rạp, giữ chỗ hoặc giao dịch thật. Voice khi bật ghi chưa thu âm; lịch/ghế ghi giới hạn mô phỏng ở nơi liên quan. Danh mục hiện có ba phim mẫu, Trại Giam Hạnh Phúc được ghi nhớ nhưng không bịa lịch/poster khi chưa có dữ liệu. Không thêm dependency, không push/deploy.

Kiểm tra: npm run check đạt (TypeScript, ESLint, production build). Bộ31 bài frontend đạt; sau feedback bỏ copy và chỉnh layout cuối, chạy lại11 bài liên quan (flows, mobile-inputs, viewport, voice-interaction) đều đạt. Ca mới gồm giữ phim/số người, so sánh chỉ khi yêu cầu, ghế khớp thống kê, đổi rạp bỏ ghế, gián đoạn pending, phim/lịch trống, giờ không hợp lệ, phục hồi lựa chọn, dialog/draft/focus/Escape. Có lỗi focus textarea ở lần chạy đầu đã sửa, không bỏ assertion.

Đã xem screenshot sau font/ảnh tải và reduced motion: desktop1440×900/1366×768, mobile390×844/320×640. Ảnh artifacts/ui/dynamic-{welcome,times,comparison,seats,review,input}-{width}.png. Kiểm thử xác nhận sơ đồ cuộn ngang tới F10, CTA xem lại/tiếp tục truy cập được và không tràn ngang tài liệu. Đã xem riêng ảnh welcome390 sau bỏ copy, seats1366 đủ sáu hàng ghế và review320 sau cuộn tới CTA. Không chạy full taste gate, audit accessibility/performance, PWA lifecycle hoặc kiểm tra bàn phím/iOS trên thiết bị thật.

Kết nối server/Chrome trong sandbox bị timeout trước khi vào trang; kiểm thử thành công với Chrome và server local5194 ngoài sandbox, dùng config tạm đã xóa. Không coi các lỗi kết nối ban đầu là lỗi ứng dụng.

### 2026-11-24 — Lời hiện tại trong card tím, bỏ tiêu đề lặp và thử thay stepper

Theo feedback mới: chuyển câu hỏi hiện tại vào chính card tím dưới waveform, bỏ heading lớn lặp bên dưới. Card dùng một phụ đề có người nói: Bạn khi vừa gửi yêu cầu đang xử lý, MiMi khi có câu trả lời. Không nối nhiều câu cũ vào card; xem lại qua lịch sử. Focus khi chuyển tác vụ tới câu trong card, subtitle dài có giới hạn vùng đọc và cuộn, không đẩy điều khiển ra ngoài.

Xóa “Chọn nơi bắt đầu buổi hẹn. Phim bạn đã nhắc vẫn được ghi nhớ”, mô tả danh mục lặp rạp và các câu giải thích giữ lựa chọn trong dialog. Lời dẫn controller rút còn câu hỏi cần trả lời, giữ thông báo lỗi và giới hạn nghiệp vụ. Không phát sinh ASR/TTS hoặc backend.

Thử bỏ stepper cố định khỏi màn chính vì người dùng đang cân nhắc trade-off. Thay bằng chip lựa chọn thực tế (phim/rạp/giờ/ghế), bấm để sửa, không liệt kê bước tương lai bị khóa. Thông tin số người vẫn hiện. Ghi trong chuẩn là phương án để xem thử, không coi người dùng đã duyệt riêng việc bỏ stepper.

Kiểm tra npm run check đạt.11 bài liên quan (voice-interaction, flows, viewport, mobile-inputs) đạt, gồm sửa rạp qua chip vẫn bỏ ghế cũ/giữ số người, phân biệt lượt Bạn/MiMi trong pending, dialog và luồng đặt vé. Chrome/server local5196 ngoài sandbox, config tạm đã xóa. Xem ảnh dynamic-theaters-{1440,390}.png và dynamic-seats-1366.png sau font/ảnh tải, reduced motion: card/câu hỏi rõ, không còn mô tả/stepper, mobile thấy đủ ba lựa chọn rạp, desktop vẫn thấy đủ sáu hàng ghế và CTA. Test responsive thêm1366×768/320×640, xem lại/nhập dài truy cập được. Không chạy lại full taste gate, PWA lifecycle hoặc kiểm tra thiết bị thật; chưa push/deploy.

### 2026-11-24 — Đổi chỗ hành động và nhập yêu cầu xổ tại chỗ

Theo ảnh/yêu cầu mới: Nhập yêu cầu chuyển sang trái, Xem nội dung trao đổi sang phải trên cả web/mobile. Thay dialog nhập bằng disclosure ngay trong thanh dưới, animate grid mở/thu gọn200ms và tắt animation với reduced motion. Không có backdrop hoặc focus trap cho nhập, tác vụ vẫn tương tác được. Lịch sử tiếp tục dùng dialog.

Disclosure có aria-expanded/aria-controls; phần thu gọn có inert và aria-hidden để không nhận focus. Mở tự focus textarea, Escape hoặc bấm lại thu gọn giữ draft, gửi thu gọn và trả focus phù hợp. Textarea16px, giới hạn500 ký tự, ô dài cuộn trong trường; nút gửi có tên truy cập và vô hiệu khi chỉ có khoảng trắng. Thanh dưới chiếm chỗ thật, giới hạn chiều cao và có cuộn khi cần, không phủ CTA/form/sơ đồ.

npm run check đạt.5 bài voice/mobile-inputs đạt; bổ sung xác nhận vẫn chọn rạp được khi vùng nhập mở và giữ draft, CTA xem lại đơn cùng nút gửi đều truy cập được khi mở nhập; chạy lại4 bài voice đạt. Kiểm tra1440×900/1366×768/390×844/320×640, reduced motion, đợi font/ảnh tải. Đã xem ảnh dynamic-input-{1440,390,320}.png; bản320 sau cuộn thấy đầy đủ CTA, ô nhập và nút gửi. Test xác nhận thứ tự nút trái/phải và không có dialog khi mở nhập. Chrome/server local5196 ngoài sandbox, config tạm đã xóa. Không kiểm tra bàn phím native iOS, full taste gate hoặc PWA lifecycle; không push/deploy.

### 2026-11-24 — Enter để gửi yêu cầu

Bổ sung handler trên textarea: Enter gửi qua cùng form submit với nút; Shift+Enter xuống dòng. Bỏ qua Enter khi native isComposing hoặc keyCode229 của IME; key repeat không gửi lặp. Nội dung chỉ có khoảng trắng tiếp tục không gửi. Không đổi bố cục/disclosure hoặc backend.

npm run check đạt.5 bài Voice đạt, gồm ca mới kiểm tra Enter chỉ tạo một lượt trao đổi, Shift+Enter giữ newline, composition/keyCode229 và nội dung trắng không gửi, trên1440 và390. Bộ render hồi quy chạy1440/1366/390/320 sau font/ảnh tải, reduced motion; giữ truy cập CTA/nút gửi. Chrome/server local5196 ngoài sandbox; config tạm đã xóa. Không xác minh bộ gõ/bàn phím native trên điện thoại thật; chưa push/deploy.

### 2026-11-24 — Vừa khung phim/suất và căn trục sơ đồ ghế

Theo ba ảnh phản hồi: poster chọn phim đang giãn theo bề rộng làm phần tên/hành động xuống dưới; chuyển desktop rộng sang thẻ poster cạnh thông tin. Cửa sổ761–1100px dùng poster120px phía trên thông tin để tránh cột chữ quá hẹp. Mobile giữ thẻ ngang. Card phản hồi desktop đang có tác vụ dùng mascot64px, giảm khoảng cách giữa card/ngữ cảnh/tác vụ; lịch chiếu giảm padding/gap và giữ nút rõ. Không scale/zoom toàn trang, không ép chiều cao nội dung mất dữ liệu.

Sơ đồ ghế: giữ cấu trúc thông tin/CTA bên trái và ghế bên phải trên desktop; giảm khoảng cách hàng và khoảng trống quanh màn hình ở cửa sổ thấp, ghế desktop34px ởmax-height800, mobile vẫn40px. Desktop hẹp 761–1100 bỏ phần phim/rạp/suất bị lặp trong cột tổng kết vì chip ngữ cảnh đã có, dành chỗ cho số người/tổng tiền/CTA. Màn nhỏ vẫn cuộn đầy đủ, không dùng sticky phủ nội dung.

Ghi chú dưới sơ đồ có bề rộng và trục giữa theo cụm ghế. Chỉ thêm “Cuộn ngang để xem đủ ghế” khi ResizeObserver đo scrollWidth > clientWidth+1, theo cả khung cuộn và sơ đồ, cập nhật khi resize. Chú thích Trống/Đang chọn/Đã đặt thay ký hiệu Unicode bằng swatch có màu/viền/hình dáng khớp nút ghế; màu dùng cùng CSS variables để tránh lệch giữa chú thích và dữ liệu.

Kiểm tra npm run check đạt.6 bài voice-interaction đạt sau sửa; sau chỉnh riêng thẻ1024 chạy lại ca viewport đạt. Ca mới dùng tên phim dài và ngữ cảnh đã chọn đủ, kiểm tra3 thẻ phim và nút so sánh suất nằm trong viewport ở1440×900/1366×768/1280×720/1024×768. Desktop rộng kiểm tra đủ F10, CTA, ghi chú không cần cuộn; so màu swatch Đã đặt với ghế B4 và trục ghi chú/sơ đồ lệch<2px. Resize390→1440 xác nhận nhắc cuộn hiện rồi ẩn theo tràn thật. Ban đầu ca viewport phát hiện ghế/ghi chú bị cắt ở1280×720 và CTA1024; đã sửa bố cục thay vì bỏ kiểm tra tương ứng. Sửa fixture reset phiên giữa các kích thước vì navigation cùng hash không tạo phiên mới.

Đã xem ảnh sau font/ảnh tải với reduced motion: dynamic-fit-movies-{1440,1280,1024}, dynamic-fit-times-{1440,1280}, dynamic-fit-seats-{1440,1280,1024} và dynamic-seats-390. Có ảnh bổ sung1366; bộ hồi quy còn render320×640 và kiểm tra nhập/CTA vẫn truy cập. Các ảnh dynamic-fit-* tại artifacts/ui/. Chrome/server local5196 ngoài sandbox, config tạm đã xóa. Không chạy full taste gate, accessibility/performance audit hoặc thiết bị thật; chưa push/deploy.

### 2026-11-24 — Xóa mép chữ nhật quanh mascot onboarding

Ảnh người dùng cho thấy đường ngang/mảng chữ nhật phía sau mascot. PNG callIdle-v3 có alpha trong suốt đúng; nguyên nhân là radial-gradient(circle) của setupMascot bị cắt bởi vùng flex rộng/thấp trên desktop. Đổi riêng halo sang radial-gradient(ellipse closest-side, ... transparent): gradient kết thúc trong suốt tại biên vùng chứa, giữ nguyên artwork và tỷ lệ mascot, không sửa asset hoặc bố cục.

npm run check đạt. Bài account forms/dialogs responsive hiện có đạt, render1440×900/1366×768/390×844/320×640 với reduced motion và đợi font/ảnh. Đã xem account-onboarding-basic-1366.png và account-onboarding-basic-390.png: nền quanh mascot tan đều, không còn mép chữ nhật. Không thêm test chép CSS, không chạy full taste gate hoặc thiết bị thật. Chrome local5196 ngoài sandbox; config tạm đã xóa. Chưa push/deploy.

### 2026-11-24 — Rà soát copy toàn giao diện

Theo yêu cầu xóa mô tả vô nghĩa trên toàn hệ thống, rà các page/component đang render: trang chủ, shell/cột companion, cinema/chọn ghế, Calling, Highlands/Jollibee, checkout, vé/đơn/hội thoại, đăng nhập/onboarding/hồ sơ, landing và cài PWA. Không blanket-delete mọi paragraph: giữ dữ liệu món/phim, lỗi/phục hồi, hướng dẫn cần thiết, consent/quyền riêng tư và trạng thái chưa tích hợp/chưa giao dịch.

Các thay đổi chính: cinema đổi “Một chiếc hẹn với điện ảnh” thành Chọn phim, bỏ lời dẫn và bong bóng chào giả lập; Highlands bỏ banner cà phê và mô tả chọn món lặp, Jollibee dùng trạng thái Chưa hỗ trợ đặt món; shell bỏ khẩu hiệu/đoạn chào và đổi gợi ý thành đường dẫn dịch vụ. Home bỏ eyebrow/đoạn mời, tiêu đề banner gọi đúng dịch vụ, bỏ thẻ sở thích không có trường sở thích tương ứng và ghi chú rỗng. Điều chỉnh grid còn4 hàng, giới hạn hàng phim/banner để không giãn thành khoảng trống lớn. Library empty state nói rõ Chưa có vé/đơn/hội thoại và CTA cụ thể. Login dùng Đăng nhập/Đăng ký tài khoản, chỉ hiện mô tả số điện thoại ở bước xác nhận; onboarding bỏ đoạn “Chỉ một lần...” và lời chú thích sửa sau, giữ tên/preview thật. Checkout bỏ mô tả lặp về thông tin đơn, giữ đúng phạm vi thay đổi và trạng thái thanh toán. Calling rút gợi ý thành tên tác vụ, bỏ caption lặp và câu đệm ở phản hồi có dữ liệu.

Landing giữ giải thích sản phẩm/thương hiệu và hướng dẫn cài hữu ích; rút câu đệm, bỏ lời chào giả lập, mô tả cá tính chung chung và khối roadmap không có hành động. Thay copy nói như đang nghe thành trạng thái Voice đang phát triển. Sáu ảnh showcase được chụp lại từ app để không lưu mô tả cũ trong ảnh; sửa script capture theo luồng Calling chọn rạp trước hiện tại. Artwork gốc, nhận diện và logic dữ liệu giữ nguyên.

Kiểm tra npm run check đạt. Full33 bài frontend đạt; sau điều chỉnh hàng home/copy link cuối chạy lại2 bài viewport đạt. Bao gồm có/không có dữ liệu, login/onboarding/GPS/consent, filters/ghế/checkout, Calling/Enter/IME, mobile input, landing/install. Cập nhật locator theo tên chức năng; không viết test chỉ để cấm chuỗi copy. Đã xem showcase home-desktop/cinema/highlands và ảnh onboarding390 sau font/ảnh tải, reduced motion; full tests render1440/1366/1024/768/390/320 tùy luồng. Bộ screenshot mới ở artifacts/showcase và public/showcase, không dùng imagegen.

Không chạy full taste gate, PWA production lifecycle hoặc kiểm tra thiết bị thật; không push/deploy. Chrome và server local5197 ngoài sandbox, config test tạm đã xóa. Không coi cập nhật copy là đã nối API/AI/thanh toán thật.

### 2026-11-24 — Điều hướng sau đăng xuất

Đổi đích của signOut từ home sang landing theo yêu cầu. Giữ dialog xác nhận và cơ chế dọn phiên. Kiểm thử Chrome đạt: hủy đăng xuất giữ profile, xác nhận về landing có link Đăng nhập, reload vẫn landing/chưa đăng nhập, đăng nhập lại giữ đúng địa chỉ và dữ liệu tách biệt giữa tài khoản. npm run check đạt. Thay đổi điều hướng, không đổi layout; không chạy lại audit hình ảnh desktop/mobile hoặc full suite. Config kiểm thử tạm đã xóa.

### 2026-11-24 — Khôi phục chất MiMi, chỉnh landing theo viewport

Feedback mới làm rõ việc dọn copy chỉ nhắm vào lời dẫn lặp/header màn tác vụ. Khôi phục homepage: eyebrow trợ lý, câu hỏi chào thân thiện có tên thật, banner Hẹn nhau ở rạp với lời mời Chọn phim cùng MiMi, thẻ làm quen/tài khoản và cột companion có slogan/lời dẫn/gợi ý gần gũi. Sidebar có caption và lời chào khách như hướng cũ. Thẻ cuối trang nói đúng thông tin/địa chỉ đang hỗ trợ, không tái tạo chức năng sở thích chưa có. Grid dashboard thêm lại hàng thẻ và cân chiều cao để không trống. Empty state vé/hội thoại và heading sau lưu lựa chọn có lại lời văn MiMi; CTA và trạng thái chưa giao dịch vẫn rõ. Giữ các thay đổi tài khoản/đăng xuất, Calling, chọn ghế và header dịch vụ đã duyệt; không rollback nguyên file hay đưa lại cụm tiêu đề–mô tả–bong bóng lặp ở cinema.

Landing giữ logo/mascot/font/palette: tổ chức sáu chương theo chiều cao dưới header sticky; hero đủ nội dung ngay khi vào desktop. Tính kích thước khối thiết bị theo chiều cao khả dụng; khối ghế gọn hơn nhờ giới hạn chiều rộng và bỏ hướng dẫn lặp. Menu cuộn đúng vùng landing, tính chiều cao header và chuyển focus, tránh scrollIntoView kéo cả document ra ngoài khung. Root landing fixed trong app frame. Mobile/tablet dọc vẫn cuộn tự nhiên khi nội dung dài; FAQ và thẻ cài được mở rộng, không đặt chiều cao khóa hoặc cắt nội dung. Không scroll-jacking.

Copy giới thiệu dùng tiếng Việt quen thuộc thay PWA/Web & PWA/Voice First/Dynamic UI. Giải thích qua đổi giờ, chọn phim, ghế cạnh nhau, thêm màn hình chính; giữ giọng nói đang phát triển. Không đổi auth/backend/thanh toán. Sáu showcase được xuất lại từ app thật bằng script capture, reduced motion và đợi font/ảnh.

Kiểm tra: full34 bài frontend đạt (tài khoản/GPS/dialog, booking, nhập/chạm/Enter/IME, install, empty state, responsive). Bổ sung bài đo tất cả chương desktop và điểm đến menu ở1920×1080/1440×900/1366×768/1024×768; bài landing responsive chụp thêm768×1024/390×844/320×640, kiểm tra motion/FAQ/menu/preview. Sau tinh chỉnh hình thiết bị cuối chạy lại bộ landing. npm run check đạt. Xem render thực tế hero/platform/dynamic/home1366, home1440 và home mobile390, asset/font tải xong; screenshot ở artifacts/ui và artifacts/showcase. Không chạy full taste gate, PWA production lifecycle hoặc thiết bị vật lý; chưa push/deploy.

Bộ landing chạy lại sau tinh chỉnh cuối:4/4 đạt. Config và script chẩn đoán tạm đã xóa; server preview local5197 vẫn giữ để xem.

### 2026-11-24 — Landing: giữ viewport, khôi phục sức trình diễn

Theo hướng người dùng duyệt, tăng tiêu đề hero từ tỷ lệ theo chiều cao nhỏ lên clamp kết hợp chiều rộng/chiều cao, tối đa112px; giữ mobile theo cỡ riêng. Bù không gian bằng khoảng cách và CTA phụ trên laptop thấp. Tăng heading các chương/phần kết, trả lại mascot và lời nhắn cạnh CTA kết. Khối thiết bị dùng desktop86% và phone25% chồng góc, tăng diện tích ảnh, giới hạn theo chiều cao khả dụng; cột heading rộng hơn để không xuống dòng thứ ba ở1920. Không thay copy chính, homepage hay nghiệp vụ.

Motion thuần CSS: dòng tiêu đề/lead/CTA vào lệch nhịp; mascot nổi chậm, vòng quỹ đạo thở. Thiết bị reveal một lần khi đến chương, sau đó nổi nhẹ; FAQ khi mở và nút hover có phản hồi. Chỉ transform/opacity, không đổi geometry hoặc điều khiển cuộn; reduced motion tắt animation/transition. Không thêm dependency/artwork.

Kiểm tra:4/4 bài landing sau thay đổi cuối đạt;3 bài install liên quan đạt. Bao gồm đo chiều cao sáu chương và menu/focus ở1920×1080/1440×900/1366×768/1024×768, responsive768×1024/390×844/320×640, preview ghế, FAQ, chuyển reduced motion lúc đang chạy. Mở Chrome với motion thật, đo transform mascot thay đổi giữa hai thời điểm, document vẫn scrollY0, bật reduce dừng animation. Xem ảnh hero/platform/kết1366 và1920, mobile390; ảnh1920 được đợi decode PNG và hai animation frames trước khi chụp. Ảnh cuối artifacts/ui/landing-presentation-*-1920.png; ảnh motion1440 ở landing-presentation-motion-*.png. npm run check đạt. Không chạy lại full34 bài app, full taste gate, performance benchmark hay thiết bị vật lý; chưa push/deploy.

### 2026-11-24 — Hoàn thiện login/onboarding và chiều cao form địa chỉ

Login dùng lại artwork MiMi: lời chào Chào bạn, MiMi đây!, mô tả ngắn về điện ảnh/cà phê, vòng sáng và hai chi tiết dịch vụ. Không tạo asset mới vì bộ gốc đủ dùng. Bỏ nhãn Tài khoản lưu trên thiết bị và câu lặp dưới SĐT khỏi màn chính; thêm nút Chính sách dữ liệu mở dialog, đóng giữ dữ liệu nhập và trả focus. Thông tin lưu trữ/xác minh trong chính sách và thông báo bước mã xác nhận vẫn đúng thực tế; không thêm backend hoặc gửi SMS. Copy lỗi tài khoản rút gọn nhưng giữ hướng phục hồi. Đăng nhập/đăng ký dùng cùng chiều cao và vị trí hành động.

Onboarding khôi phục lời chào gần gũi theo feedback mới, giữ preview tên/email/địa chỉ thật; thêm quỹ đạo nhẹ quanh mascot. Bước thông tin có email riêng một hàng, cân lại chiều cao hai card. Nút tiến tới có mũi tên trong vòng tròn và padding rõ. Bước địa chỉ: nút Quay lại có viền/vùng bấm>=48px, bên trái desktop; nút bắt đầu bên phải. Mobile xếp CTA chính trước, Quay lại full-width phía dưới. Không sticky đè form.

Feedback tiếp của người dùng chỉ đúng ảnh address1440 còn quá cao: bỏ hàng grid kéo hết viewport ở riêng bước địa chỉ, cho hai card tăng theo nội dung và thẳng mép. Form trống giảm từ khoảng796px ở ảnh người dùng xuống512px, khoảng dưới CTA chỉ còn padding card. Khi có GPS/status/form lỗi vẫn tăng theo nội dung và có vùng cuộn nếu cần. Không áp dụng co chiều cao lên bước thông tin hoặc profile.

Kiểm tra11 bài liên quan tài khoản/mobile đạt (10 bài ban đầu gồm9account+1mobile, sau đó thêm bài policy từ login). Sau chỉnh chiều cao địa chỉ, chạy lại2 bài responsive/GPS đạt; sau bổ sung assertion khoảng dưới CTA<=32px chạy lại bài responsive đạt. Kiểm tra email dưới SĐT, vị trí/target hai nút, lưu thông tin khi quay lại, validation/GPS/lỗi/consent và dialog/focus. Render1440×900/1366×768/390×844/320×640 với reduced motion, chờ font/ảnh; đã xem register1440/320, onboarding basic1366/390 và address1440/390, GPS1366. Ảnh artifacts/ui/account-*.png. npm run check đạt. Không chạy full suite app/taste gate/thiết bị vật lý; không push/deploy. Config test tạm được xóa sau kiểm tra.

### 2026-11-24 — Đính chính căn mép onboarding theo ảnh người dùng

Người dùng làm rõ cao hơn là mép form địa chỉ cao hơn card MiMi, không phải yêu cầu thu nhỏ hai card. Bỏ nhánh grid auto-height mới thêm; trả card MiMi desktop về chiều cao lớn trước đó (680px ở1440×900, thích ứng theo phần màn khả dụng). Form và card MiMi dùng cùng giới hạn chiều cao/căn giữa hàng nên ngang cả mép trên/dưới. Giữ nội dung và vùng cuộn an toàn khi có GPS/lỗi. Thay quy ước ôm nội dung của ghi chú trước bằng căn mép với card MiMi.

Nút Tiếp tục đến địa chỉ có chiều rộng theo nội dung, căn phải, bỏ vòng tròn quanh mũi tên ở riêng bước1. Nút Bắt đầu cùng MiMi giữ bên phải nút Quay lại nhưng nội dung chữ/arrow gom về phải. Mobile tiếp tục dùng hai nút xếp dọc và đủ vùng bấm.

Hai bài responsive account và GPS đạt sau thay đổi; bổ sung kiểm tra nút ngắn/cạnh phải theo ô email, hai card cùng y/height và card giữ kích thước lớn. Bỏ assertion khoảng dưới CTA<=32px vì xuất phát từ cách hiểu sai yêu cầu. Đã xem ảnh1366 bước1,1440 địa chỉ,390 địa chỉ với font/ảnh tải và reduced motion; npm run check đạt. Không chạy full suite/taste gate; chưa deploy. Ảnh account-onboarding-basic-1366.png và account-onboarding-address-1440.png cập nhật trong artifacts/ui.

### 2026-11-24 — Đồng bộ hai bước onboarding và căn tâm hàng hành động

Lấy bước địa chỉ làm chuẩn: bỏ căn giữa dọc riêng bước thông tin và giới hạn620px riêng của bước1. Hai bước dùng cùng card680px tối đa, padding26px, progress/header/form ở cùng vị trí. Giữ email một hàng riêng, nút tiếp tục ngắn bên phải, CTA bắt đầu căn chữ bên phải. Mascot cả hai bước dùng chung max-height300px thay vì bước2 chỉ245px; mobile giữ bố cục riêng.

Form ngoài cùng là flex-column để khoảng trống co giãn nằm giữa nội dung và hàng hành động, không giãn khoảng cách các ô địa chỉ. Hàng hành động và thẻ thông tin bên trái có cùng vùng cao76px, cùng padding đáy để nút54px được căn tâm ngang với thẻ76px. Không sticky/absolute overlay; nội dung dài/GPS/lỗi vẫn cuộn và CTA nằm sau consent.

Ba bài responsive account, GPS feedback và đồng bộ anchors đạt. Bài mới kiểm tra tiêu đề/ô đầu không đổi y khi chuyển bước, đường tâm nút và thẻ thông tin lệch<=1px ở1440×900/1366×768, quay lại giữ tên. Khi đo chuyển con trỏ ra ngoài để không tính hover nâng nút. Bài responsive chụp thêm390×844/320×640 và kiểm tra nút/consent/dialog truy cập được. Đã xem ảnh basic1366, address1440 và GPS1366 sau font/ảnh tải, reduced motion; npm run check đạt. Không chạy full suite/taste gate/thiết bị vật lý, không deploy. Config kiểm thử tạm được xóa.

### 2026-11-24 — Thay thông báo mặc định bằng phản hồi MiMi

Rà toàn bộ frontend:6 form native (login/OTP, onboarding, profile edit, address editor, checkout contact, Calling composer), required/type/pattern và các API alert/confirm/prompt/reportValidity/title. Không có JS alert/confirm/prompt ứng dụng đang chạy; các xác nhận sẵn có dùng AccountDialog đã style MiMi. Chỉ còn prompt.prompt của cài ứng dụng, là API trình duyệt cần giữ. Gỡ title hướng dẫn SĐT checkout, đưa định dạng vào lỗi inline.

Thêm Form/FieldError chung và context/helper validation/CSS trong shared/ui. Giữ required/type/pattern cho ngữ nghĩa; noValidate chặn tooltip trình duyệt, đọc validity và kiểm tra khoảng trắng/email, trả lỗi tiếng Việt dưới trường, viền hồng, aria-invalid/aria-describedby/role alert. Submit sai không gọi nghiệp vụ, focus ô sai đầu; sửa đúng gỡ lỗi. Không dùng validationMessage của trình duyệt. Giữ kiểm tra nghiệp vụ/consent và Enter/Shift+Enter/IME Calling. Lỗi nghiệp vụ form-error có cùng kiểu phản hồi. Không thay GPS/install permission của OS và không thêm backend.

Quy tắc tương lai thêm vào AGENTS.md, chuẩn UI/UX và kiến trúc; ESLint chặn raw form ngoài shared component, alert/confirm/prompt trực tiếp/window/globalThis, reportValidity và tooltip DOM title. Đã lint thử đoạn vi phạm trong bộ nhớ:4 vi phạm bị chặn đúng (alert, window.confirm, form, input title), không tạo fixture rác.

Kiểm tra full39 bài frontend đạt. Thêm3 bài cho login/OTP (không phát native invalid), focus/error association/clear khi sửa, tên khoảng trắng/email sai, consent/mobile320, address dialog và checkout chặn rồi cho tiếp tục khi sửa đúng. Bao gồm các bài cũ GPS/lỗi/consent, form/dialog desktop/mobile, CTA/footer, Enter/IME, install và các luồng dịch vụ. Xem feedback-login-desktop.png (font/PNG decode/reduced motion) và feedback-consent-320.png: thông báo tại trường, CTA vẫn truy cập được; bộ account render1440/1366/390/320. npm run check đạt. Không chạy full taste gate, native OS permission trên điện thoại thật hoặc PWA production lifecycle; không push/deploy. Config test tạm xóa sau kiểm tra.

### 2026-11-24 — Dọn ảnh QA và ngừng lưu mặc định

Xóa294 PNG kiểm thử có thể tạo lại trong artifacts/ui, giải phóng125,14MiB. Thư mục được xác minh nằm trong workspace, không phải reparse point; chỉ xóa file PNG trực tiếp, không xóa script, asset runtime, public/showcase hoặc docs/design/references. artifacts/ui đã được gitignore từ trước.

Chuyển11 file test có chụp ảnh sang helper captureUi; test thường không ghi ảnh, chỉ bật khi MIMI_CAPTURE_UI=1. Giữ script xuất showcase chạy chủ động vì đây là ảnh được landing sử dụng. README và AGENTS.md ghi rõ bật chụp khi rà render và dọn QA sau khi xem, giữ riêng tài liệu tham chiếu/ảnh bàn giao.

Một bài viewport desktop/mobile đã chạy đạt với chụp ảnh tắt; kiểm tra sau test vẫn0 PNG trong artifacts/ui. npm run check đạt. Không thay UI hoặc logic ứng dụng, không chạy lại full suite hoặc tạo ảnh xác minh mới để tránh lưu lại ảnh vừa dọn.

### 2026-11-24 — Danh mục dịch vụ Home theo Plan 2

Theo brief mới, mở rộng Home thành14 dịch vụ theo ảnh người dùng (lưới4 cột, không xếp lại theo ưu tiên). Thứ tự ưu tiên sandbox được ghi trong partner-modules: vé phim → vé xe → Highlands → Jollibee. Bốn dịch vụ ưu tiên đủ màu; mười dịch vụ khác giảm opacity/saturation riêng artwork, tên và nhãn Đang phát triển vẫn rõ, không tạo nút giả. Vé xe/Jollibee Sắp có; vé xe dùng toast MiMi báo chưa hỗ trợ đặt vé, Jollibee giữ route đang phát triển. Vé phim/Highlands giữ luồng FE có sẵn. Chưa dựng sandbox, backend, menu Jollibee hoặc Dynamic UI mới.

Tạo11 icon bằng built-in imagegen theo chất liệu Highlands và dấu hiệu dịch vụ trong ảnh; giữ icon Jollibee/Highlands/vé phim cũ. PNG nguồn và WebP runtime256px giữ tại shared/assets/services;11 WebP tổng153KB, alpha được giữ. Ảnh tham chiếu và prompt được lưu ở docs/design; README khai báo nguồn/phạm vi/tình trạng quyền. ServiceDirectory là component page-local/CSS Module; bỏ CSS danh mục cũ không còn dùng. Desktop Home cho hàng danh mục tăng theo nội dung và cuộn trong main-content, không scale/ép vừa viewport; giữ app shell và phần phim/banner phía dưới truy cập được.

Kiểm tra:6/6 bài service-directory, partner-modules và viewport đạt trên bản cuối. Bao gồm14 mục/10 trạng thái/bốn lối vào ưu tiên, toast vé xe không tạo đơn hoặc chuyển route, cinema/Jollibee/Highlands, dữ liệu giỏ legacy, font/ảnh tải xong, cuộn tới phim/nút và app chrome ở1440×900/1366×768/1024×768/768×1024/390×844/320×640. Bài viewport cũ yêu cầu Home không cuộn đã cập nhật theo danh mục mới; kiểm tra thẻ phim có thể cuộn vào đầy đủ. Đã xem services-asset-review.png, services-1440.png, services-390.png, services-390-top.png và services-320-bottom.png với reduced motion. Đã chụp lại2 showcase Home; không thay4 showcase màn khác. Preview5173 bị chiếm/không phản hồi, kiểm thử dùng config tạm với Vite localhost5180 và Chrome ngoài sandbox, sau đó xóa config tạm. Không chạy full suite/taste gate, benchmark hoặc điện thoại vật lý; không push/deploy.

Kết thúc đợt: npm run check (typecheck, ESLint, production build) đạt sau khi thay import icon sang WebP và cập nhật showcase. git diff --check không có lỗi whitespace. Preview cuối giữ tại localhost5180 để xem lại FE.

### 24/11/2026 — Bỏ heading danh mục và mời khám phá bằng artwork

Theo feedback mới, Home bỏ tiêu đề hiển thị Du lịch & Giải trí; section vẫn có nhãn truy cập Dịch vụ MiMi. Không để lại hàng/khoảng cách của heading. Màn Jollibee đang phát triển thay hai CTA dài bằng hai lựa chọn có artwork Highlands/vé phim cùng tên ngắn; dùng asset hiện có, giữ nút thật với focus/điều hướng. Lời mời: Chờ MiMi thêm chút nha, mình uống cà phê hay xem phim trước nhé? Giữ trạng thái chưa hỗ trợ đặt món. Hai thẻ nằm cạnh nhau cả mobile, trang vẫn cuộn tự nhiên.

Kiểm tra4/4 bài service-directory và partner-modules đạt; kiểm tra hai đường dẫn Highlands/cinema, legacy cart, overflow và cuộn tới đủ hai thẻ ở1440×900/1366×768/390×844/320×640; danh mục còn kiểm tra1024/768. Sau khi thấy ảnh Highlands chưa paint trong screenshot đầu, bổ sung chờ decode ảnh, chạy lại2/2 bài partner đạt. Đã xem ảnh cuối partner-jollibee-actions-1440.png, partner-jollibee-actions-320.png và partner-home-390.png với reduced motion; ảnh/lời mời/nhãn rõ, cả hai lựa chọn không bị bottom nav che khi cuộn tới. Cập nhật showcase Home desktop/mobile và Jollibee. npm run check đạt; không chạy full suite/taste gate/thiết bị vật lý, không thêm backend hoặc tạo ảnh mới bằng imagegen.

### 24/11/2026 — Khung focus vùng cuộn sau khi đóng popup trên PWA

Ảnh iPhone người dùng cho thấy viền tím bao đúng main-content. CSS focus-visible chung áp outline3px lên mọi phần tử, còn main-content có tabindex=-1 và có thể nhận focus từ trình duyệt/khôi phục dialog. Giới hạn outline của riêng vùng cuộn: focus thông thường/được khôi phục không vẽ khung; chỉ hiện khi người dùng chọn skip link Đến nội dung chính (data-skip-focus, xóa khi blur). Không thay focus ring của nút/input/link, không blur sau dialog và không bỏ cơ chế trả focus/trap focus.

Kiểm thử tái hiện activeElement là vùng cuộn trước khi kích hoạt popup (tình huống Safari touch có thể giữ focus ở main thay vì nút); đóng popup bằng nút, xác minh focus trả về main nhưng outline none. Kiểm tra skip link bằng Enter vẫn có khung, Tab tiếp tới control vẫn có outline và xóa cờ skip.2/2 bài dialog-focus và login policy return-focus đạt ở1440×900/390×844, Chrome headless/reduced motion. Đã xem dialog-focus-restored-390.png sau font/ảnh decode: không còn khung tím, nội dung và bottom nav rõ. Đây là tái hiện bằng browser test; chưa xác minh trên iPhone/PWA Safari thật. Không chạy full taste gate hoặc full suite.

Kết thúc đợt sửa focus: npm run check (TypeScript, ESLint, production build) đạt. Config preview tạm đã xóa; không push/deploy.

### 24/11/2026 — Năm tinh chỉnh PWA theo ảnh iPhone

Onboarding địa chỉ: hai nút cùng hàng trên mobile như desktop, grid co theo chiều rộng, nút>=54px, icon mũi tên nhỏ lại trong nút chính. Profile: hai hành động chính sách/xóa cùng hàng, mỗi mục>=44px, không wrap thành hai hàng điều khiển. Calling reset padding/appearance của nút icon, SVG cố định21×21 và không co; giữ artwork/brand. Bộ đếm hội thoại tách thành phần không wrap với số tabular; mobile dùng nhãn ngắn Xem trao đổi, aria-label giữ đầy đủ. Không giảm cỡ chữ toàn giao diện.

Composer: focus bằng layout effect sau commit; mở vùng nhập tức thì, chỉ fade opacity thay vì animate chiều cao trong lúc OS mở bàn phím. Theo dõi visualViewport resize/scroll và focus textarea; chỉ trên mobile khi viewport mất>120px thì khung Calling theo height/offsetTop khả dụng, topbar52px, ẩn nav đáy để không chiếm chỗ phía trên bàn phím. Ô nhập/nút gửi giữ trong flow, task scroll được; listener/attribute/style dọn khi rời trang, viewport/phím trở lại thì nav khôi phục. Không thay permission, không thêm backend/voice thật.

Kiểm tra19/19 bài account + voice-interaction + pwa-polish ban đầu đạt; sau chỉnh nhãn ngắn và tăng độ sâu kịch bản bàn phím,2/2 bài pwa-polish cuối đạt. Chạy lại1 bài form/dialog sau bổ sung kiểm tra hai CTA đều cuộn vào viewport đạt. Phạm vi account/render1440/1366/390/320; Calling đầy đủ các bước chọn rạp/phim/suất/ghế, Enter/IME/draft/focus, dialog, viewport desktop/mobile. Test bổ sung stress bộ đếm999, đo icon>=20px, hai hàng nút, mô phỏng visualViewport420px tại bước chọn ghế ở390/320: textarea và nút gửi nằm trên420px, nav ẩn/khôi phục, Escape giữ focus. Bộ test được sửa để reset phiên giữa hai kích thước, không coi lỗi setup test là lỗi runtime.

Đã xem pwa-privacy-row-390/320.png, pwa-voice-count-390/320.png, pwa-keyboard-viewport-390/320.png, account-onboarding-address-390.png và account-onboarding-actions-320.png sau font/ảnh tải/reduced motion. Chụp lại showcase Voice từ UI thật. npm run check đạt trên code cuối; config preview tạm xóa. Chưa kiểm tra bàn phím native/animation trên iPhone PWA thật, chưa chạy production PWA lifecycle hoặc full taste gate, không push/deploy.

Chốt thêm nút Quay lại mobile: nowrap, icon16px/padding gọn để chữ không tách dòng ở320px. Chạy lại bài account forms/dialog và npm run check sau thay đổi cuối.

### 24/11/2026 — Đổi phía artwork onboarding mobile/PWA

Theo ảnh và yêu cầu mới, card onboarding ở cả hai bước dùng mascot bên trái, lời chào/mô tả bên phải khi viewport<=800px. CSS grid hai cột co giãn thay mascot absolute bên phải; chữ dài tăng chiều cao tự nhiên, không chồng hình. Desktop giữ bố cục hiện tại, không tạo/chỉnh artwork.

Một bài account forms/dialog responsive đạt ở1440/1366/390/320; đã xem account-onboarding-basic-390.png và account-onboarding-address-320.png sau font/ảnh tải, reduced motion. Hai bước cùng hướng ảnh trái/chữ phải, form và CTA vẫn cuộn tới được. npm run check đạt; không kiểm tra trên iPhone vật lý hoặc chạy full taste gate. Config preview tạm đã xóa.

### 24/11/2026 — Rà code thừa sau khi người dùng chốt để chuẩn bị deploy

Rà đồ thị import TS/TSX từ main.tsx và đối chiếu selector CSS Modules với các consumer. Xóa VoiceCapture.tsx và VoiceCapture.module.css vì không còn được import; trạng thái/thu nhận hiện do VoicePage đảm nhiệm. Xóa59 rule CSS không thể khớp markup hiện tại: speech/signature, preview note, dịch vụ/profile giả lập và expansion cũ của landing; nhãn onboarding cũ; intro cinema; hero Highlands cũ. Bỏ selector home data-note đã không còn markup và export thừa của VoiceCompanion (component vẫn dùng nội bộ AppShell). Giữ selector global/tạo động và type contract; không tự gộp cascade responsive đang hoạt động.

Đối chiếu lại không còn module TS/TSX rời đồ thị import trong src (trừ declaration). Giữ PNG nguồn tạo ảnh, sheet/mascot/logo và ảnh tham chiếu đã duyệt: đây là nguồn tái xuất và nhận diện, không xem là asset thừa chỉ vì runtime dùng WebP. Không đổi nghiệp vụ/demo hoặc bố cục đã duyệt. Script rà tạm và config preview tạm đã xóa.

Theo yêu cầu chốt final, xác minh artifacts/ui là thư mục thường nằm trong E:/mimi-agent, rồi xóa106 PNG QA có thể tạo lại (45.558.161 byte, khoảng43,45MiB); giữ public/showcase, docs/design/references và runtime assets. Test cuối không bật capture, sau chạy còn0 PNG trong artifacts/ui.

Kiểm tra cuối: npm run check đạt; toàn bộ44 bài frontend đạt (account/forms, landing/install, partner/service directory, focus, mobile/PWA layout, cinema/seat selection, Calling/Enter/IME/viewport);2 bài PWA production đạt (manifest/iPhone metadata/icon, standalone launch và controlled reload offline). Không có screenshot QA mới. git diff --check không có lỗi whitespace. Không chạy full taste gate hoặc bàn phím Safari trên iPhone vật lý; không push/merge/deploy trong tác vụ dọn code này.

### 24/11/2026 — Thử đổi mascot Home/companion và tổ chức lại hero

Theo yêu cầu mới, Home dùng pose companion chỉ tay về phía cụm lời chào/ô hỏi; cột VoiceCompanion dùng pose welcome bay với tay mở. Đây là đổi artwork hiện có, không vẽ lại nhân vật hay tạo asset mới. Giữ nguyên câu Chào [tên]! Hôm nay MiMi có thể giúp gì cho bạn? theo ý người dùng, chỉ bỏ emoji bàn tay hệ thống. Phân cấp chữ: Chào nhẹ hơn, tên đậm, câu hỏi trọng lượng vừa và MiMi có màu nhấn. Không lấy đề xuất copy trong đoạn phân tích đính kèm để thay câu người dùng đã nói là hay.

Tách HomeHero page-local/CSS Module; bỏ selector hero cũ không còn dùng ở home/polish/responsive/viewport để tránh chồng override. Cụm hình có quỹ đạo nhẹ, hai asset dịch vụ bắp/vé và cà phê đặt ở hai đầu cung, một micro ở lớp xa trên desktop, hai điểm sáng nhỏ độ nổi thấp. Mobile bỏ micro phụ và giảm kích thước props, không che chữ/ô hỏi; trang vẫn cuộn theo danh mục14 dịch vụ. Hàng hero desktop auto-height để tên dài không đè ask-bar; không scale toàn app.

Kiểm tra4/4 bài partner-modules/viewport đạt, gồm desktop/mobile và điều hướng dịch vụ; npm run check đạt. Script review tạm dùng dữ liệu local đăng ký tên Lê Hồng Đức và tên37 ký tự, đo không giao nhau giữa cột chữ/artwork/ô hỏi, kiểm tra overflow và bấm ask-bar tới Calling ở1920/1440/1366/390/320. Đã xem partner-home-1440/390/320.png, home-hero-name-1920/390.png và home-hero-long-name-320.png sau font/ảnh decode, reduced motion. Cập nhật5 showcase liên quan từ UI thật (Voice không đổi). Config kiểm thử tạm đã xóa. Chưa chạy full suite/taste gate hoặc thiết bị vật lý. Đây là bản local để xem hướng mới, chưa push/deploy đợt chỉnh hero này.

### 24/11/2026 — Bộ5 asset và chuyển động quỹ đạo Home

Theo yêu cầu mới, dùng built-in imagegen tạo mic, vé, bắp, cà phê, gà/khoai đồng bộ với MiMi. Source PNG và WebP runtime thuộc shared/assets/decorations/orbit; prompt/reference/tool ghi rõ trong hero-orbit-prompts.json. Năm WebP tổng56KB; không thêm dependency hoặc backend, không đổi nội dung lời chào/route dịch vụ.

HomeHero dùng5 ảnh trên cùng ellipse nghiêng18độ. useHeroOrbit page-local tính các keyframe transform theo kích thước scene bằng ResizeObserver, chu kỳ32giây;5 món lệch pha đều, thay scale0.62–1.05, opacity0.5–1, blur0–0.8px và z-index trước/sau mascot. Đường quỹ đạo dùng cùng kích thước thật với chuyển động. Mascot Home nổi nhẹ/đung đưa6giây và mascot ở companion7giây bằng CSS; đây là chuyển động trang trí của ảnh tĩnh, không phải lip-sync hoặc trạng thái voice thật.

Có nút pause/play44px với nhãn truy cập, tạm dừng cả mascot/props/companion trên Home; hệ thống reduced motion tự dừng props/không chạy CSS float và ẩn nút điều khiển không cần thiết. IntersectionObserver dừng props khi hero ra ngoài viewport. Resize giữ thời gian/pha thay vì nhảy về đầu; rời Home hủy animation, media/resize/intersection listener. Các vật thể aria-hidden/pointer-events none, không che hoặc chặn CTA. Mobile giữ mascot đủ lớn, co quỹ đạo và props30px để không tụ vào mặt hoặc chạm cột chữ.

Kiểm tra4/4 bài home-orbit và viewport đạt trên code cuối. Bài motion chạy no-preference xác minh vị trí thực sự đổi, các lớp opacity/z-index khác nhau, pause/resume và đổi reduced motion; bài layout seek16 pha quanh vòng ở1920/1440/1366/390/320, ảnh/font decode, screenshot reduced motion và bấm ask-bar mở Calling (unmount props). Bao gồm2 bài viewport app shell/nội dung cuộn trước đây. Script review tên người dùng chụp thêm1440/390, kiểm tra ask-bar/cột chữ không giao nhau. Đã xem hero-orbit-1440/390/320.png và home-hero-name-1440.png cuối. npm run check đạt; không chạy full suite/full taste gate/benchmark GPU hoặc iPhone vật lý. Config kiểm thử tạm đã xóa. Bản này tiếp tục ở local để người dùng xem, chưa push/deploy.

### 24/11/2026 — Lời chào dùng tên gọi ngắn

Theo yêu cầu người dùng, Home lấy phần cuối tên đã trim/tách khoảng trắng để chào gần gũi: Lê Hồng Đức → Chào Đức!; tên trống → Chào bạn!. Đây là cách hiển thị lời chào, không thay tên hồ sơ hoặc thông tin đơn. Đã xác minh render chính xác Chào Đức! với hồ sơ local ở1440/390 bằng script preview hiện có; không thêm test chỉ để chép markup.

### 24/11/2026 — Ưu tiên sửa kích thước mascot và khởi động motion sau tải trang

Theo yêu cầu mới, bỏ hẳn nút pause/play và state/CSS/icon chỉ phục vụ nút đó. Tăng scene desktop220→244px, hero tối thiểu250px; mobile dành thêm chiều ngang cho artwork và trả mascot về100% thay vì86%. Quỹ đạo giữ tâm theo scene, không đổi kích thước chữ để ép vừa. Màn320px bỏ ngắt dòng cứng ở câu hỏi, cân các dòng để không còn chữ thể đứng một mình.

Hook dựng các pha quỹ đạo ở trạng thái pause để có bố cục tĩnh ngay, đợi window load + document.fonts.ready + decode ảnh hero/companion,2 animation frames và500ms ổn định rồi mới play. CSS nổi của cả2 mascot cũng chỉ bắt đầu khi data-orbit-ready=true, bắt đầu từ transform trung tính để tránh giật khung đầu. ResizeObserver bỏ qua kích thước trùng, tránh hủy/tạo animation hai lần lúc mới observe. Reduced motion và tự dừng khi hero ra ngoài viewport vẫn giữ; unmount dọn listener/timer/rAF/animation.

Kiểm tra4/4 bài home-orbit/viewport đạt. Kịch bản mạng chậm giữ ảnh mic chưa tải:5 animation đang pause, mascot chưa có CSS animation và không có nút pause; thả ảnh thì motion chạy, đổi reduced motion thì dừng. Seek16 pha trên1920/1440/1366/390/320 không vượt vùng hình; bấm ask-bar và điều hướng vẫn hoạt động. Đã xem hero-orbit-1440/390/320.png cuối (font/ảnh decode, reduced motion). npm run check đạt. Cập nhật2 ảnh showcase Home. Không có đo FPS/GPU hoặc xác minh reload trên iPhone thật; không tuyên bố đã loại bỏ mọi nguyên nhân lag. Bản sửa vẫn local, chưa deploy.

Người dùng yêu cầu xử lý đợt chỉnh animation này trước phần nghiệp vụ đa dịch vụ. Phạm vi tiếp theo đã được trả lời rõ: giữ demo FE, dựng thêm luồng vé xe mô phỏng; Ví tiện ích/Calling đa dịch vụ và trợ lý cá nhân inline + Stinger vẫn là phần công việc đang chờ tiếp tục, chưa coi là đã hoàn thành trong đợt sửa hero này.

### 24/11/2026 — Thu nhẹ khoảng cách hero mobile với thanh hỏi

Theo góp ý mới, giảm min-height hero ở breakpoint mobile từ218 xuống204px, giữ scene/mascot nguyên kích thước. Thanh hỏi tiến lên14px, cụm lời chào và mascot vẫn có khoảng thở; desktop không đổi. Đã xem render390/320 và1440 sau font/ảnh decode với reduced motion. Cả4 bài home-orbit/viewport đạt, gồm các pha quỹ đạo và thao tác mở Calling. npm run check đạt. Chưa kiểm tra trên iPhone vật lý hoặc chạy full taste gate; bản chỉnh vẫn local.

### 24/11/2026 — Tăng nhẹ cỡ lời chào desktop

Tăng heading desktop từ clamp(25px,2.15vw,36px) lên clamp(28px,2.45vw,40px), câu hỏi từ clamp(19px,1.7vw,26px) lên clamp(20px,1.85vw,28px) để cân với mascot theo ảnh góp ý. Giữ các cỡ mobile đã tinh chỉnh. Đã xem ảnh hồ sơ Chào Đức ở1440/390 sau font/ảnh decode, reduced motion; kiểm tra không giao nhau giữa chữ/artwork/thanh hỏi. Cả4 bài home-orbit/viewport và npm run check đạt. Chưa chạy full taste gate hoặc deploy.

### 24/11/2026 — Gắn kết cụm chào và thanh hỏi mobile

Sau góp ý khoảng trống vẫn rộng, giảm chiều cao tối thiểu hero và scene mobile204→184px, đưa thanh hỏi lên20px ở các màn kiểm tra390/320. Khung ảnh mascot rộng/cao110%, canh ngang giữa và top6px để hình nổi hơn, mắt hạ gần tầm lời chào; dùng kích thước/vị trí thay vì ghi đè transform của animation. Không để artwork đè thanh hỏi. Desktop giữ nguyên. Đã xem ảnh390/320 sau font/ảnh decode với reduced motion: tai không cắt, chữ và CTA vẫn rõ. Cả4 bài home-orbit/viewport đạt (bao gồm seek16 pha quỹ đạo ở1920/1440/1366/390/320 và bấm mở Calling); npm run check đạt. Chưa chạy full taste gate hoặc kiểm tra thiết bị vật lý; chưa deploy.

### 24/11/2026 — Đồng bộ quỹ đạo với mascot mobile

Nới cả hai bán kính ellipse mobile thêm10% bằng biến --orbit-scale dùng trong hook, đồng thời hạ tâm vòng và các vật thể16px theo tâm mascot đã tăng kích thước. Đường vòng và keyframe chuyển động dùng cùng bán kính, không chỉ phóng nét trang trí. Desktop giữ nguyên. Đã xem render390/320 sau font/ảnh decode, reduced motion; cả4 bài home-orbit/viewport đạt, gồm16 pha không vượt scene ở5 kích thước và mở Calling. npm run check đạt. Chưa chạy full taste gate hoặc kiểm tra iPhone thật; bản sửa local chưa deploy.

### 24/11/2026 — Tiếp tục FE đa dịch vụ và trợ lý cá nhân

Hoàn thành phạm vi đã tạm dừng: bus demo tìm hành trình/ngày/số người, chuyến/chỗ, review liên hệ và lưu vào ví; Highlands thêm review nhận tại quầy/giao hàng/phí mẫu; Ví tiện ích có3 loại vé/đơn, bộ lọc, chi tiết và timeline do người dùng chủ động thử bước. Không giữ chỗ, gửi đơn hay thanh toán thật. Đọc được đơn cũ thiếu trường status/chi tiết mới. Tách DemoOrder khỏi cinema sang shared/types/services, ghép cùng surface bus/Highlands ở trang trực tiếp và Calling.

Calling thay2 card phim bằng vé phim/vé xe/Highlands và Jollibee sắp mở. Mobile dùng hàng artwork trái/chữ phải để truy cập đủ dịch vụ; Đổi dịch vụ nằm trên header, không chiếm chỗ sơ đồ ghế đã duyệt. Vé xe ở Home mở được luồng, bỏ nhãn Sắp có; thứ tự14 dịch vụ giữ nguyên. Các màn ví/history/companion dùng lời mời đa dịch vụ, không mặc định đặt phim. Form dùng Form/FieldError, validate inline, focus lỗi đầu tiên; chuyển review Highlands focus tới đầu thông tin cần kiểm tra, CTA nằm sau nội dung và cuộn tới được.

Mic topbar và companion mở PersonalAssistant ngay tại màn hiện tại. Bộ luật giới hạn ưu tiên hỏi dữ liệu đã lưu, trả lịch trình/vé/đơn/hồ sơ/công việc tại chỗ; yêu cầu đặt dịch vụ mới đi qua Stinger700ms, giữ transcript và tiêu thụ yêu cầu một lần. Reduced motion đi thẳng tới Calling. Điểm đến/số người/ngày trong yêu cầu bus mẫu điền sẵn để người dùng kiểm tra, không tự xác nhận. Reminder có thêm/xong/xóa, thời gian tương lai và lưu theo tài khoản; chưa có thông báo nền. Chính sách dữ liệu đã nói rõ việc cần nhớ lưu local. Backend và nhận giọng nói vẫn chưa triển khai.

Rà hồi quy đã sửa phân loại tên phim Dune không có từ phim, dialog bị đóng trong StrictMode, kích thước radio nhận món trên mobile, và nút đổi dịch vụ lấn chiều cao chọn ghế. Chạy full52/52 bài FE đạt; sau chỉnh focus Highlands/chính sách dữ liệu,8/8 ca liên quan đạt. npm run check (typecheck/lint/build) đạt.2/2 bài PWA production đạt manifest/installability và chế độ standalone/offline. Test bao gồm loading/empty/error/sold out của vé xe, chỗ không khả dụng/đủ số người, lỗi liên hệ, lưu và reload, giữ review qua đăng nhập, giá/phí Highlands, tiến trình demo, trả lời tại chỗ, Stinger/transcript không trùng và reminders tách theo tài khoản. Lượt kiểm tra dev có một lần Vite giữ module rỗng trong khi định dạng file; đã khởi động lại server và full suite đạt sau đó, không tính lượt lỗi hạ tầng là kết quả đạt.

Đã xem ảnh cuối bus-search-1440, bus-review-390, wallet-bus-1440, assistant-schedule-320, calling-services-1440/320 và highlands-review-390, font/ảnh decode và reduced motion. Các ca mới rà1440/390/320; suite có kiểm tra1024/768 cùng luồng cinema ở nhiều kích thước. Không tuyên bố đã chạy full taste gate, Safari/iPhone vật lý, voice thật hoặc backend. Đã ghi kịch bản tại docs/multi-service-demo.md, cập nhật kiến trúc/chuẩn UI; cấu hình kiểm tra tạm đã xóa. Bản vẫn local, chưa push/deploy.

### 24/11/2026 — Bỏ phần giới thiệu lặp trong Calling

Theo góp ý mới, khi ghép vào Calling, surface vé xe/Highlands không còn hiển thị badge/heading/đoạn giới thiệu lớn dưới card tím. Heading vẫn dành cho công nghệ hỗ trợ và focus chuyển bước; UI bắt đầu ngay bằng form hoặc danh sách món. Bỏ đoạn giải thích catalog vé xe khỏi form embedded, đưa nhãn Demo ngắn cùng trạng thái MiMi. Lời MiMi ngắn hơn: Bạn muốn đi đâu? / Bạn muốn uống gì?. Trang dịch vụ trực tiếp giữ heading riêng để nhận diện màn.

Highlands desktop>=1101px đặt món và giỏ cạnh nhau khi có món, không thu nhỏ toàn UI; review dài và mobile vẫn cuộn, CTA không sticky. Voice reset vị trí cuộn khi đổi dịch vụ, không chỉ khi đổi bước cinema, để không bị mất hàng đầu sau chọn card trên mobile.

Kiểm tra9/9 ca multi-service/partner đạt, bao gồm bài bố cục mới ở1440×900,1366×768,390×844,320×640;6 bài voice-interaction cũng đạt trong lượt rà liên quan. Sau sửa reset cuộn, bài bố cục được chạy lại đạt, xác minh nút Đổi dịch vụ còn trong viewport mobile, trường đầu tác vụ gần card tím và CTA tìm chuyến/kiểm tra đơn desktop nằm trọn trong khung. npm run check đạt. Đã xem calling-bus-compact-1366/320 và calling-highlands-compact-1366/390 cuối sau ảnh/font decode, reduced motion. Không chạy lại full suite/full taste gate hay thiết bị vật lý trong đợt này. Cấu hình kiểm tra tạm đã xóa; chưa push/deploy.


### 25/11/2026 — Tách MiMi vào thư mục service

Gom frontend, backend trống, docs, npm workspace/lockfile, cấu hình định dạng và các artifact hiện có vào mimi-ai/. Giữ Git ở gốc repo; thêm README/hướng dẫn theo phạm vi service. Các thay đổi chưa commit và file mới của người dùng được chuyển cùng thư mục. Lockfile giữ nguyên; kiểm tra đủ 184 đường dẫn frontend/backend/docs đã được Git theo dõi sau khi chuyển. Cập nhật cấu hình Vercel ở gốc để cài/build trong mimi-ai; giữ cấu hình riêng cho Root Directory mimi-ai. Chưa push, sửa project từ xa hoặc deploy.

Ghi nhận pipeline voice dự kiến và mục tiêu benchmark đổi LLM trong docs/voice-architecture.md. Backend/microphone/STT/LLM/TTS vẫn chưa tích hợp; không bổ sung giao diện hoặc thay đổi hành vi ứng dụng trong lần này. npm run check đạt (typecheck/lint/build). Không thực hiện visual QA mới hay full taste gate vì thay đổi chỉ liên quan tổ chức thư mục/tài liệu/cấu hình; các test hồi quy được ghi kết quả bên dưới sau khi hoàn tất.

Kết quả hồi quy: npm test đạt 53/53; npm run test:pwa đạt 2/2, cả hai lệnh kết thúc exit 0. Môi trường sandbox kẹt ở bước teardown Vite sau khi tất cả ca báo đạt; đã xác định và dừng đúng hai server do lượt test tạo, sau đó nhận được summary thành công. Không lưu screenshot mới trong test thường. Hai cấu hình Vercel đều trỏ tới bản build mimi-ai/frontend/dist/index.html đã tồn tại.


### 29/11/2026 — Đăng ký/đăng nhập bằng mật khẩu, bỏ OTP

Theo brief FE demo đi thi: đăng ký gồm số điện thoại, mật khẩu tối thiểu6 ký tự và xác nhận mật khẩu; đăng nhập gồm số điện thoại và mật khẩu. Bỏ bước xác nhận OTP. Giữ artwork, nhận diện và bố cục MiMi. Chuẩn hóa số+84 về0, báo lỗi inline/focus cho số sai, tài khoản trùng/chưa có, mật khẩu ngắn hoặc xác nhận không khớp; sai mật khẩu trả lỗi gắn với trường mật khẩu. Form chung nhận validator nghiệp vụ và kiểm tra lại các trường đang có lỗi khi sửa trường liên quan.

Tài khoản vẫn local/demo FE, không backend/SMS. Lưu digest SHA-256 để không lưu nguyên mật khẩu; không coi đây là xác thực an toàn bằng máy chủ. Bảo toàn hash khi cập nhật hồ sơ/đơn/reminders. Tài khoản OTP cũ không có hash giữ dữ liệu và dùng mật khẩu demo123456; đăng nhập sẽ ghi digest. Chính sách dữ liệu và account-flow đã được cập nhật.

npm run check đạt (typecheck/lint/build). Lượt full53 bài đầu có49 đạt;3 ca còn giả định luồng/form cũ và1 ca lỗi artifact do hai lượt test cùng dùng thư mục kết quả. Đã sửa các giả định OTP/nút submit/số trường, chạy lại riêng toàn bộ nhóm account/form-feedback/password-auth:17/17 đạt, gồm cả ca artifact trước đó. Sau chỉnh bước chọn tab rõ ràng trong bài chụp responsive,3/3 bài password-auth chạy lại đạt. Không tuyên bố đã chạy full56 ca trong một lượt cuối. Các luồng cinema/bus/Highlands/voice và viewport đạt ở lượt full ban đầu.

Đã xem ảnh sau font/ảnh decode, reduced motion: đăng ký1440/320 và đăng nhập390; form nhỏ cuộn tới CTA, focus lỗi đầu tiên nhìn thấy, không tràn ngang. Có kiểm tra tương tác đăng nhập/đăng ký ở1440/390/320. Vite sandbox kẹt teardown đã được dừng đúng tiến trình do test tạo; lượt chạy nhóm cuối ngoài sandbox kết thúc exit0. Không chạy full taste gate/PWA production/thiết bị vật lý đợt này; chưa push/deploy. Không chỉnh nội dung voice-architecture đang có thay đổi của người dùng.


### 29/11/2026 — Tối ưu chọn địa chỉ Photon

Giữ Photon/OpenStreetMap và một request sau mỗi thao tác lấy vị trí. Đổi limit1 thành5, radius0.2km theo tài liệu API Photon. Lọc GeoJSON Point/tọa độ và khoảng cách trước khi xếp hạng; ưu tiên đường gần, sau đó địa chỉ có số nhà trong phạm vi hẹp. Không chọn đường cách hơn100m hoặc xa hơn đường gần nhất quá30m; chỉ gợi ý số nhà khi sai số GPS và khoảng cách đối tượng đều<=50m. Không ghép các phần từ nhiều đối tượng. Đây là heuristic gợi ý, không cam kết địa chỉ đúng nhà.

Không lấy tên khu phố/quán làm địa chỉ chi tiết; hỗ trợ tên đối tượng đường khi không có street. Nếu chỉ có khu vực, giữ ô chi tiết để người dùng bổ sung và phản hồi Mới tìm được khu vực gần bạn. Vẫn giữ nội dung người dùng sửa trong khi chờ, xử lý lỗi mạng/từ chối quyền và cho nhập tay. Không thêm dịch vụ trả phí, key, map picker hoặc vị trí nền. Cập nhật tài liệu account-flow và fixtures GeoJSON cũ.

Kiểm tra17/17 bài account và Photon đạt; sau bổ sung bỏ qua tọa độ sai cấu trúc, chạy lại6/6 bài Photon đạt (exit0). Bao gồm chọn kết quả thứ hai thay khu phố, loại địa chỉ xa, GPS kém không điền số nhà, chỉ có khu vực, tên đường dạng street, dữ liệu rỗng/sai, một request mỗi lần bấm và không ghi đè nội dung đang nhập. npm run check đạt typecheck/lint/build. Đã xem ảnh photon-street-1440 và photon-area-390 sau font/ảnh decode, reduced motion; CTA cuộn tới được và không tràn ngang. Không chạy full suite/full taste gate/PWA production đợt này. Test dùng fixtures, chưa kiểm chứng lại tại địa điểm thật trong ảnh người dùng hoặc trên iPhone vật lý; độ đầy đủ vẫn phụ thuộc dữ liệu Photon. Chưa push/deploy, giữ các thay đổi login và voice-architecture đang có.


### 29/11/2026 — Phiên MiMi trong trang, thay popup trợ lý

Theo góp ý mới: có thể tương tác với MiMi tại mọi màn, câu hỏi thường giữ nguyên màn; chỉ yêu cầu dịch vụ mới chuyển Stinger tới Calling. PersonalAssistant dùng section có tên truy cập, không showModal/backdrop/focus trap. App giữ phiên xuyên route, truyền dữ liệu/callback; AssistantLayout tách vùng trang và thanh phiên trong flex layout có chiều cao thực, không overlay ghế/form. Mic topbar, Hỏi MiMi ngay, thanh hỏi Home và điều hướng Gọi MiMi bật phiên tại chỗ. Màn tài khoản có mic trong header, landing có mục hỏi MiMi trong navigation; không thêm footer chiếm chiều cao khi phiên chưa mở. Việc cần nhớ nằm trong disclosure; vẫn thêm/xong/xóa và tách theo tài khoản. Toast nằm trong vùng trang để không phủ ô nhập phiên.

Câu chào/cảm ơn/giờ thiết bị và một số câu thường có phản hồi local; dữ liệu cá nhân/đơn/lịch trình giữ route. Ý định đặt dịch vụ nhận trước tra hồ sơ khi câu có nhắc địa chỉ; nhắc việc không bị nhầm thành đặt vé; từ nghe không còn bị ghép nhầm với ghế. Bộ luật vẫn giới hạn, chưa nối LLM, microphone, STT/TTS hay backend. Stinger giữ thời điểm330/700ms, chuyển đúng yêu cầu ban đầu một lần; reduced motion đi thẳng tới Calling. visualViewport điều chỉnh khung khi nhập với bàn phím mobile, ẩn điều hướng tạm và dọn listeners/styles khi đóng. Đổi tài khoản/đăng xuất đóng phiên và xóa trao đổi như trước.

Lượt kiểm tra đầu phát hiện khung app chưa co theo vùng dành cho phiên; đã sửa specificity chiều cao, kiểm tra chỗ nhập/form/ghế. Rà full phát hiện footer gọi MiMi chiếm chiều cao onboarding/landing; đã chuyển lối gọi vào header/navigation. Test cũ coi Gọi MiMi là điều hướng trực tiếp đã đổi sang xác minh bật phiên tại chỗ rồi dùng lịch sử trình duyệt để quay lại Calling. Có2 ca bus bị reset trong lúc Vite reload khi chỉnh layout; lượt cuối chạy khi code đã cố định. Kết quả cuối và visual QA ghi tiếp bên dưới.


Kết quả cuối: npm run check đạt typecheck/lint/build (exit0). Toàn bộ70/70 bài FE đạt trong lượt code cố định (Playwright3 workers,1.5phút);6/6 ca global-assistant chạy lại để chụp ảnh cuối đạt (exit0). Đã xác minh câu thường giữ route, nội dung sửa hồ sơ/email checkout và ghế không mất, phiên giữ qua điều hướng, không có dialog, public login giữ draft, lịch trình/đơn/reminders tách tài khoản, dịch vụ chuyển Stinger một lần và giữ yêu cầu vào transcript, reduced motion bỏ chuyển cảnh. Bàn phím mobile được mô phỏng qua visualViewport: ô nhập trong vùng nhìn thấy, đóng phiên khôi phục bottom nav. Lượt full còn bao gồm đăng nhập mật khẩu/Photon, landing/onboarding fit, các dịch vụ và Calling/viewport cũ.

Đã xem ảnh global-mimi-seats-1440/390/320 cuối sau font/ảnh decode và reduced motion: thanh phiên nằm ngoài vùng trang, không backdrop, form/ghế cuộn trong vùng riêng; toast không phủ composer. Ảnh QA lưu trong mimi-ai/artifacts/ui. Cập nhật architecture, chuẩn UI/UX và kịch bản demo theo luồng mới. Chưa chạy full taste gate, PWA production hoặc thiết bị vật lý/keyboard iOS thật trong đợt này; không tuyên bố voice thật/AI backend đã hoạt động. Chưa push/deploy. Giữ các thay đổi login/Photon trước đó và voice-architecture của người dùng.


### 29/11/2026 — Sửa hồi quy Photon không lấy được địa chỉ

Người dùng báo sau tối ưu không còn lấy được địa chỉ. Kiểm tra code tìm thấy việc giới hạn truy vấn radius0.2km và loại toàn bộ đối tượng cách hơn200m có thể làm mất cả khu vực hợp lệ (tọa độ của đối tượng có thể là tâm khu vực). Bỏ radius truy vấn và bỏ bộ lọc200m toàn cục; vẫn lấy5 kết quả/một request và giữ quy tắc khoảng cách cho đường/số nhà. Nếu không có chi tiết đủ gần, chọn khu vực hợp lệ gần nhất, không dùng đường/số nhà xa. Nhận name theo loại city/county/state/country để không mất tên khu vực khi trường cùng tên không có. Không đổi layout/copy, không thêm dịch vụ hay key.

npm run check đạt typecheck/lint/build.19/19 ca account/Photon đạt (exit0), bao gồm test mới tâm khu vực700m/1500m, city3000m vẫn trả area và không gợi ý đường xa. Có kiểm tra Photon thật bằng tọa độ mẫu10.77,106.69: cả API có/không radius trả200 tại thời điểm kiểm tra; vì vậy không khẳng định radius bị API từ chối. Thêm live browser test opt-in MIMI_LIVE_PHOTON=1 và chạy thành công: gọi từ origin MiMi thực, không mock Photon, trả200 và điền được khu vực, kiểm tra cả CORS/kết nối. Các lần chạy thông thường bỏ qua test mạng này. Không kiểm chứng đúng tọa độ/thiết bị ở lần người dùng gặp lỗi; chưa deploy. Không chạy lại full suite hay chụp UI mới vì thay đổi là lọc dữ liệu/fallback, giao diện không đổi. Tài liệu account-flow đã sửa quy tắc hiện hành; các mốc tối ưu cũ phía trên là lịch sử.


### 29/11/2026 — Tập trung địa chỉ chi tiết, giữ kết quả khu vực

Người dùng làm rõ phường/xã/tỉnh/thành phố đang ổn; điểm yếu là số nhà/tên đường. Giữ logic area; nếu lượt Photon chung không có detail, thêm một lượt layer=street để tên đường không bị loại khỏi top5 bởi khu phố/POI. Chỉ dùng detail từ lượt bổ sung; lỗi/rỗng/xa/timeout không làm mất khu vực đã có. Khi lượt đầu đủ detail không gọi thêm. Không lấy tên trạm xe buýt chỉ vì osm_key=highway làm tên đường. Không tự tạo số nhà nếu nguồn thiếu; vẫn yêu cầu người dùng kiểm tra gợi ý. Không đổi giao diện hoặc luồng GPS/form.

npm run check đạt;21/21 test account/Photon đạt, bao gồm live browser gọi Photon thật, giới hạn request1/2 theo dữ liệu, fallback tìm đường giữ area gốc và lỗi fallback không làm hỏng kết quả, trạm bus không trở thành tên đường. API Photon thật layer=street với tọa độ mẫu10.77,106.69 trả200 và5 tên đường. Truy vấn địa chỉ trong ảnh bằng forward search chưa trả đúng số35 Linh Trung; không kết luận đã kiểm chứng đúng GPS tại địa điểm người dùng. Không hứa Photon có đủ số nhà. Không chụp UI mới vì không đổi render/copy, không chạy lại full suite đợt này; chưa deploy. account-flow cập nhật giới hạn hiện hành tối đa2 request; các ghi nhận1 request trước đó là lịch sử.


## 29/11/2026 — Nối AI local ở thanh MiMi

Thêm kết nối WebSocket bật riêng ở PersonalAssistant, giữ nhận diện và bố cục inline hiện có. Mặc định vẫn là demo; AI chỉ bật qua query dev `?ai=local` hoặc biến môi trường frontend. Nhãn thể hiện kết nối/LLM chưa bật; chưa xin microphone hoặc giả transcript. Có thông báo lỗi tại panel và nút Dừng phản hồi, hủy audio và bỏ sự kiện lượt cũ. Truy vấn cá nhân được resolver nhận diện tiếp tục ở local; không tự kèm profile/orders/reminders vào request model. Đề xuất dịch vụ được kiểm tra catalog trước khi chuyển; Calling vẫn dùng controller demo.

Sửa việc tiêu thụ request đầu vào Calling sau StrictMode effect replay để timer phản hồi không bị cleanup hủy mất. Gom fixture cinema/bus/Highlands dùng chung frontend/backend; dữ liệu và lựa chọn demo giữ nguyên.

Kiểm tra: npm run check đạt; 29 test browser liên quan đạt (ai-session, multi-service, voice-interaction, global-assistant, global-assistant-input, form-feedback). Có kiểm tra desktop/mobile và 320 px ở các luồng hồi quy. Đã xem screenshot AI 1440/390; không có overflow ở bài kiểm tra mới, trạng thái dừng phản hồi rõ. 20 test backend và smoke HTTP/WebSocket thật đạt; không gọi API trả phí. Chỉ visual QA phạm vi thay đổi, không chạy hoặc tuyên bố full taste gate toàn app. D3 còn bị HTTP 403/token gated scope; VietASR checkpoint và GPT model ID/ngân sách chưa chốt. Xem docs/ai-build-status.md để phân biệt phần đã chạy thật với phần chuẩn bị.


## 29/11/2026 — Micro cho trợ lý AI local

Giữ bố cục MiMi đã duyệt, thêm nút Nói với MiMi / Gửi lời nói khi backend có STT và LLM. Chỉ xin micro sau thao tác bấm; hiện trạng thái thu âm và transcript, dừng hoặc đóng giải phóng track. Từ chối quyền vẫn nhập chữ được; quyền cấp muộn sau hủy cũng được giải phóng. Mỗi lượt tối đa 29 giây; chưa tự nghe liên tục hoặc kết thúc theo im lặng. Calling vẫn demo.

11 test AI frontend đạt (5 test micro và 6 test session cũ), bao gồm 320/390/1440 px; đã xem cả ba screenshot, không tràn ngang hoặc che nút. npm run check đạt. Đây là QA phạm vi micro, không chạy hoặc tuyên bố full taste gate toàn app. Micro dùng thiết bị giả Chrome; chuỗi model thật kiểm bằng WAV tổng hợp, chưa thử giọng người dùng qua micro thật. Backend 41 test đạt, server loopback đạt.


## 29/11/2026 — Sửa theo card tím và Calling rảnh tay đã chốt

Gỡ UI thanh trợ lý phía dưới do triển khai sai yêu cầu. Giữ card tím, mascot, tiêu đề “Bạn cứ nói, MiMi lo!”, nút chính và hai gợi ý. Ô chat chuyển xuống vị trí footer cũ và bỏ dòng xác nhận thanh toán. Khi trò chuyện, trạng thái nghe/nghĩ/nói thay đúng hai dòng mô tả; giữ chiều cao và tăng độ rõ của chữ, không đẩy phần còn lại. Sóng/ánh sáng thể hiện cuộc nói chuyện và có reduced motion.

Một lần bật là nghe; Silero tự nhận hết câu, sau khi trả lời nghe tiếp, không bắt bấm Gửi. Phiên AI ở App giữ qua Stinger vào Calling cũ; không hủy suy luận/ngữ cảnh khi chuyển màn. Nút Gọi MiMi trên điều hướng được trả lại màn Calling. AI bật riêng; các workspace dịch vụ vẫn dùng sandbox/demo. Chưa tự bắt lời nói xen lúc TTS phát; có điều khiển Ngắt lời trong Calling và lệnh kết thúc bằng giọng ở lượt nghe.

Kiểm tra 31 bài frontend khác nhau qua các lượt chạy: card 1440/1920, micro giả Chrome, tự chốt và nghe tiếp, giữ WebSocket qua Stinger, từ chối/quyền cấp muộn, Escape, dữ liệu cá nhân local, hồi quy cinema/bus/Highlands và Calling mobile 320/390. Hai kiểm tra layout cuối được chạy lại sau khi sửa selector tiêu đề; không coi lỗi selector cũ là lỗi bố cục. Đã xem ảnh idle/listening sau khi asset/font tải xong, xác nhận nội dung chính không co/dịch và mô tả không đổi chiều cao. 47 test backend đạt, gồm VietASR thật qua WebSocket không có audio.end; npm run check đạt. Không gọi generation API trong kiểm tra UI/VAD này; không chạy hoặc tuyên bố full taste gate toàn app hay kiểm thử người khiếm thị.
## Card tím: dùng vùng slogan cho hội thoại — 29/11/2026

Theo yêu cầu mới nhất, khi Calling thật dùng vùng slogan và mô tả để hiển thị trạng thái nghe/nghĩ/nói, transcript và phản hồi. Trạng thái thường giữ slogan gốc; mascot, nút gọi, gợi ý và ô nhắn cuối card giữ vị trí. Transcript và phản hồi lấy riêng từ sự kiện AI, không suy ra từ chuỗi thông báo. Phản hồi còn hiển thị khi bắt đầu nghe lượt tiếp theo, thay khi có transcript mới. Nội dung dài cuộn trong vùng riêng, có focus và cuộn bàn phím.

Đã xem ảnh sau khi font/asset tải ở 1440×1000, 1920×1000 và phản hồi dài ở 1440×760; kiểm tra không dịch chuyển CTA/ô nhập khi đổi trạng thái. `npm run check` đạt. Nhóm AI/session/global assistant đạt 18 ca; sau đó nhóm voice chạy lại đạt 6 ca, gồm ca mới kiểm tra phản hồi dài và cuộn bằng bàn phím (19 ca riêng biệt). Có kiểm tra mobile 320/390 giữ lối Calling sẵn có. Các ca này dùng WebSocket giả lập và micro giả của Chrome, không phải benchmark nhận diện/đọc giọng người thật hoặc kiểm thử khả dụng với người khiếm thị. Ảnh QA trong `artifacts/ui/card-final-listening-*.png`, `card-conversation-response-*.png`, `card-conversation-long-1440.png`.

## 30/11/2026 — Bỏ mic ở các màn không có nghiệp vụ

Giới hạn nút gọi nhanh bằng danh sách màn được phép. Bỏ mic ở landing, đăng nhập/đăng ký và onboarding; ẩn cả mic topbar và card trợ lý ở trang Jollibee chưa có nghiệp vụ. Giữ điều hướng Gọi MiMi và các lối trải nghiệm có chủ đích. Điều hướng bằng nút hoặc hash sang màn không hỗ trợ sẽ hủy lượt và giải phóng micro. Giữ bố cục và nhận diện đã duyệt; trang không có card không để lại cột trống.

`npm run check` đạt typecheck/lint/build. Lượt đầu 24 ca assistant-access, landing, password-auth, global-assistant và ai-voice đạt. Sau khi hoàn thiện xử lý điều hướng, chạy lại 17 ca assistant-access/global-assistant/ai-voice đều đạt, gồm micro giả đang gọi → đăng nhập: track kết thúc, gửi hủy lượt và không tự thu âm lại. Đã xem render login desktop/mobile và trang dịch vụ chưa sẵn sàng sau khi font/ảnh tải; kiểm tra phạm vi nút gọi ở 1440/390 và Calling mobile 320/390. Ảnh QA `artifacts/ui/assistant-access-*.png`. Không chạy full taste gate hoặc đánh giá STT bằng các test UI này.

### 30/11/2026 — Nối mic topbar vào cuộc nói chuyện

Thay hành vi chỉ mở card bằng bật/tắt phiên thu âm thật, dùng chung `ai.toggleRecording` với Calling. Icon, tên truy cập Bật/Tắt micro và aria-pressed đồng bộ; nền tím nhẹ khi bật, mờ khi AI chưa sẵn sàng. Tắt vẫn khả dụng khi mất kết nối trong phiên. Không đổi màn khi bấm và không tự mở lại sau khi tắt. Các test nhập chữ dùng CTA card hoặc điều hướng Calling thay cho nút mic cũ.

`npm run check` đạt. 25 ca riêng biệt thuộc assistant-access/ai-session/global-assistant/multi-service đạt: lượt đầu 24 đạt, một tab Chrome crash ở bước onboarding trước khi tới thao tác mic; chạy lại riêng ca đó đạt. Sau khi thêm kiểm tra khóa nút khi AI tắt và đồng bộ Calling, cả 3 ca assistant-access chạy lại đạt. Dùng microphone giả và WebSocket giả, kiểm tra track kết thúc khi rời sang đăng nhập, không phải đánh giá STT thật. Không điều khiển tab demo của người dùng trong đợt sửa này; chưa chạy lại full taste gate hoặc chụp ảnh mới cho thay đổi icon nhỏ.


## 30/11/2026 — Kiểm tra vé phim và vé xe

Tách phần đặt vé bên trái và thông tin nhận vé/hành khách bên phải, bỏ các chip lặp lại ở bước kiểm tra. Giữ nút quay lại và card MiMi tím bên phải desktop. Ghế phim ghi loại, số chỗ và giá từng đơn vị (ghế đôi = 2 chỗ); bắp nước có giá từng món và tổng riêng, cộng rõ vào tổng thanh toán. FUTA ghi tầng, giá từng chỗ, địa chỉ và giờ đón–trả dự kiến, đánh dấu chuyến qua ngày. Nút sửa đặt ở đầu từng nhóm. Chưa đăng nhập chỉ hiện CTA đăng nhập; sau đăng ký trở về lựa chọn đang kiểm tra với thông tin tài khoản điền sẵn. Người dùng có thể sửa thông tin nhận vé.

QA: `npm run check` đạt typecheck/lint/build. Bộ `booking-v2.spec.ts` kiểm tra toàn luồng ở 1440×900, 1366×768, 1280×720, 390×844 và 320×640, zoom 100%; thêm hồi quy đăng nhập, giữ lựa chọn/thông tin, lỗi điện thoại và chuyến qua ngày. Xem ảnh sau font/asset tải với reduced motion; nội dung dài trên mobile cuộn tự nhiên. Ảnh `artifacts/ui/booking-v2-{film,bus}-review-*.png`. Phạm vi vẫn là FE demo, chưa nối sandbox hoặc thanh toán thật.

Kết quả cuối: 16/16 ca booking-v2 đạt. Test đưa con trỏ khỏi mép hover trước khi cuộn/chuyển thao tác để tránh trạng thái hover của chuột desktop ở viewport mobile. Đã xem bản vé phim 3 chỗ + combo 360.000đ và FUTA 3 chỗ 910.000đ ở desktop 1280×720.


## 30/11/2026 — Thanh tiến trình đặt vé

Nối các bước phim/FUTA bằng đường mảnh; đoạn đã hoàn tất có màu tím rõ hơn, bước hiện tại dùng vòng hồng–tím và viền trắng. Giữ nhãn ngang trên desktop; mobile đặt nhãn dưới vòng và nối đúng tâm, không xuống dòng hoặc cuộn ngang. Desktop thấp giữ vòng 24px để không tăng chiều cao màn chọn ghế. Đây là tiến trình đọc, không thêm nút nhảy bước chưa hợp lệ; giữ `aria-current="step"`. Đã xem render desktop/mobile sau font/asset tải; giữ card MiMi bên phải. `npm run check` đạt; kiểm tra hồi quy booking-v2 ở năm viewport, sửa khoảng cao trên 1280×720 sau lượt đầu.

Kết quả: 16 ca riêng biệt booking-v2 đều đạt qua hai lượt; chạy lại cả 3 ca liên quan viewport 1280 và xe 40 chỗ sau chỉnh chiều cao đều đạt. Không chạy full taste gate.


## 30/11/2026 — Tìm và so sánh chuyến xe

Học cách phân cấp thông tin từ ảnh Vexere do người dùng cung cấp, giữ nhận diện MiMi. Tìm chuyến: icon xuất phát/đích, nút đổi chiều giữa hai điểm, ngày đi thành hàng riêng; CTA bên phải desktop và toàn hàng mobile. Card chuyến: trục giờ đi–đến với đường nối và icon, thời gian di chuyển, giá và số chỗ trống riêng, nhóm nhà xe/loại xe có thumbnail 3D. Bỏ chữ “Từ” trước giá theo yêu cầu. Thêm icon bộ lọc, rút gọn tùy chọn “Tất cả” để không cắt chữ ở 320px. Dùng minh họa xe khách cam tạo mới bằng imagegen theo yêu cầu (nguồn/prompt tại assets.md); không thêm ảnh quảng cáo/sự kiện, sao đánh giá hoặc cam kết xác nhận chỗ. Giữ back và card MiMi tím trên web.

`npm run check` đạt. 17 ca booking-v2/mobile-inputs đạt; thêm ca đổi chiều, validation điểm đi/đến và vị trí/kích thước CTA theo viewport. Sau sửa cuối, chạy lại 6 ca FUTA ở 1440/1366/1280/390/320 và ca đổi chiều đều đạt (18 ca riêng biệt trong đợt này). Đã xem ảnh web/mobile sau font/asset tải với reduced motion, zoom 100%, gồm nguyên card 320px sau cuộn. Màn tìm vừa khung desktop; danh sách dài cuộn tự nhiên. Đây là FE fixture, chưa nối API FUTA; không chạy full taste gate.


## 30/11/2026 — Căn hàng form hành trình

Tách nhãn, icon, ô nhập và lỗi thành các hàng/cột Grid rõ ràng. Icon căn theo tâm control, không theo cả cụm nhãn; nút đổi chiều đồng tâm hàng control desktop. Ô ngày đi dùng đúng cột/kích thước với ô điểm đi; ba control cùng chiều cao 48px. Mobile giữ chung lề trái/phải và chỉnh đường nối tránh đè icon. Giữ thông báo lỗi bên dưới ô, không làm icon dịch theo chiều cao lỗi. Đã xem ảnh 1366 và 390px sau font/asset tải; kiểm tra luồng FUTA và form mobile ở năm viewport. `npm run check` đạt.


## 01/12/2026 — Trục giờ và điểm đi–đến theo ảnh tham khảo

Đưa thời lượng về cột trái giữa hai mốc giờ, bỏ icon đồng hồ và dòng “Đến dự kiến” trong card danh sách. Hai giờ cùng kích thước, giờ đến nhạt hơn; tên điểm đậm và thẳng hàng. Icon xuất phát dạng vòng đặc, đích màu hồng, nối bằng đường dọc bám chính xác cột icon của CSS Grid; không tính theo chiều cao dòng tên hoặc ghi chú qua ngày. Giữ `+1 ngày` riêng dưới giờ đến để không làm rộng cột. Thời lượng phân biệt giờ/phút (6 giờ 30 phút thay cho 6.5 giờ). Giữ bố cục, màu MiMi và card tím desktop.

Đã xem ảnh mới desktop 1440 và mobile 320 sau khi font/ảnh tải, reduced motion. 8/8 ca FUTA đạt ở 1440/1366/1280/390/320, gồm đổi chiều và đăng nhập giữ chuyến qua ngày. Kiểm tra giới hạn chiều ngang/zoom 100% theo bộ booking-v2; danh sách dài cuộn tự nhiên. Không chạy full taste gate.


## 01/12/2026 — Sơ đồ giường FUTA có mã chỗ

Áp dụng bố trí trong ảnh người dùng gửi: hàng đầu hai giường hai bên, trống giữa; các hàng sau ba giường. Mã A/B giữ nguyên và tăng dần theo hàng: A01/A02, A03/A04/A05…A17; B tương ứng tầng trên. Fixture 40 chỗ tiếp tục tới A20/B20, chưa phải sơ đồ API đối tác đã xác nhận. Mỗi giường có mã, giá mẫu và gối biểu diễn bằng CSS; không dùng hình vé làm giường. Mã vẫn đọc được khi đang chọn/đã đặt. Đầu xe có biểu tượng vô lăng. Web hiển thị hai tầng cạnh nhau; mobile giữ chuyển tầng để vùng chạm không bị nhỏ. Giữ logic chọn nhiều chỗ và tính tổng.

6/6 ca FUTA/xe 40 chỗ đạt ở 1440/1366/1280/390/320, gồm chọn chỗ, đổi điểm đón trả và thanh toán demo. Đã xem render 34 chỗ desktop/mobile và 40 chỗ desktop thấp ở zoom 100%, sau font/ảnh tải với reduced motion. Không chạy full taste gate.


## 01/12/2026 — Điều hướng bằng tiến trình đặt vé

Các bước đã hoàn tất trên thanh tiến trình phim/FUTA trở thành button, cho quay lại đúng màn bằng chuột/chạm/Tab–Enter. Bước hiện tại và bước chưa tới không nhảy được; thay đổi lựa chọn vẫn qua logic vô hiệu hóa dữ liệu phụ thuộc sẵn có. Quay lại chỉ đổi bước, không xóa ghế/bắp nước/điểm đón trả hoặc thông tin người nhận. Giữ bố cục thanh bước đã duyệt, thêm hover/focus và vùng bấm mở rộng không tăng chiều cao hay che nút cạnh bên.

`npm run check` đạt. Mở rộng kiểm tra toàn luồng booking-v2 để bấm ngược từ kiểm tra về ghế, tiếp tục và đối chiếu ghế, bắp nước, điểm đón còn giữ; kiểm tra thao tác Enter và nút bước tương lai bị khóa. Đã xem render desktop, tiếp tục kiểm tra mobile theo năm viewport của bộ test.

Kết quả cuối: 17/17 ca booking-v2 đạt, đã xem render desktop/mobile ở zoom 100%. Không chạy full taste gate.


## 01/12/2026 — Vị trí tài xế và giá chung cho chuyến demo

Đặt vô lăng phía trước bên trái tầng dưới, thẳng cột giường trái; tầng trên không có vô lăng. Bỏ giá khỏi từng giường, giữ mã và gối. Theo yêu cầu, fixture dùng cùng giá cho mọi chỗ trong một chuyến, bỏ phụ thu 20.000đ theo vị trí; review/payment/saved đều tính từ giá chung này. Giá đơn vị hiện một lần ở chú thích. Tổng tiền có nhãn riêng và số lớn, đậm màu hồng tím bên cạnh CTA desktop; mobile đặt cạnh số chỗ, CTA toàn hàng bên dưới. Tổng cập nhật được thông báo bằng aria-live.

`npm run check` đạt. 8 ca FUTA/xe 40 chỗ/đăng nhập giữ chuyến đạt trên 1440/1366/1280/390/320; ca ba chỗ đối chiếu 3×290.000=870.000đ ở review. Đã xem render 1366 và 390 sau font/ảnh tải, zoom 100%. Quy tắc đồng giá là dữ liệu demo được chỉnh theo yêu cầu, chưa xác nhận giá từ API đối tác. Không chạy full taste gate.


## 01/12/2026 — Gom thông tin chỗ và tổng tiền thành một cụm

Theo bố cục người dùng đã duyệt, thanh cuối màn chọn chỗ có hai cụm: bên trái là số/mã chỗ ở dòng nhỏ, dưới là nhãn Tổng tiền cùng số tiền đậm; bên phải CTA căn giữa theo chiều cao cụm trái. Mobile một cột, nút rộng toàn hàng sau thông tin. Mã chỗ hiển thị/lưu theo thứ tự sơ đồ thay vì thứ tự bấm; không đổi lựa chọn, giá hoặc tổng. Giữ aria-live cho cụm thay đổi. Desktop thấp dùng khoảng cách gọn và giá 24px để không tăng cuộn ở xe 40 chỗ.

`npm run check` đạt. 6 ca liên quan FUTA và xe 40 chỗ đạt qua hai lượt (chạy lại ca 40 chỗ sau chỉnh khoảng cao). Đã xem render 1366 và 390, zoom 100%, font/asset tải xong và reduced motion. Không chạy full taste gate.


## 01/12/2026 — Căn vô lăng theo tâm giường A01

Hàng đầu xe và lưới giường dùng chung khoảng cách cột qua CSS variable (10px desktop, 22px mobile). Vô lăng ở cột trái nay thẳng tâm A01 thay vì lệch do hai lưới có khoảng cách khác nhau. Giữ nguyên kích thước/vị trí các giường và hành vi chọn chỗ. Xem ảnh desktop sau font/asset tải; chạy lại hai ca toàn luồng FUTA ở 1366/390.


## 01/12/2026 — Nhận diện MiMi cho màn lưu và trạng thái thanh toán

Thay mẫu dấu check + chữ căn giữa bằng BookingOutcome dùng chung cho vé xe/phim. Dùng asset ví MiMi 3D đang có, vòng quỹ đạo và sao nhẹ, badge đúng trạng thái; không thêm mascot lớn cạnh companion desktop. Màn lưu có ảnh xe/poster của lựa chọn, tuyến/phim, chi nhánh/ngày/giờ, mã chỗ và giá trị. Thông báo demo giữ một lần, không diễn đạt như đã thanh toán/giữ chỗ/phát hành vé thật. CTA chính Xem trong Ví tiện ích bên phải, tìm/đặt khác bên trái; mobile xếp một cột và các nút rộng toàn hàng. Thất bại/hết hạn dùng cùng hệ nhưng tiêu đề, badge và CTA kiểm tra lại riêng, giữ lựa chọn để người dùng tiếp tục. Trạng thái thanh toán sẵn sàng vẫn giữ mô phỏng hiện có; bỏ nhánh UI cũ không thể tới sau khi tách trạng thái.

`npm run check` đạt. 17/17 ca booking-v2 đạt toàn luồng ở 1440/1366/1280/390/320; sau tinh giản nội dung và nhánh trạng thái, 6 ca liên quan 1280/320, cả ba chuỗi rạp, thất bại/hết hạn chạy lại đều đạt. Xem render saved phim desktop, xe mobile, phim 320px và thất bại desktop sau font/asset tải với reduced motion. Dùng captureUi; danh sách/màn nội dung dài mobile cuộn tự nhiên, nút cuối được cuộn tới và thao tác thành công. Không chạy full taste gate.


## 01/12/2026 — Sửa khôi phục trạng thái sau kết thúc tác vụ/phiên gọi

Mở lại phim/xe sau saved bắt đầu từ bước đầu; đơn vẫn ở Ví, draft dở giữ khi đổi màn hoặc đăng nhập. Reload payment về review, không tự mở lượt thanh toán mới. Kết thúc Calling dọn màn tác vụ và đóng ngữ cảnh AI cũ; cancel lượt và kết thúc phiên có nghĩa riêng. Không đổi giao diện hoặc xóa lịch sử hiển thị/bản nháp dở. Kiểm thử kết thúc dùng WebSocket/micro giả, không đánh giá voice thật. Bộ booking-v2 đã chạy toàn luồng mở lại dịch vụ và giữ bản nháp ở năm viewport; thêm hồi quy reload payment, kết thúc dọn service và thay socket không tự mở mic. Xem phạm vi kiểm thử trong kết quả chạy của đợt này; không chạy full taste gate.


## 01/12/2026 — Ví tập trung vào vé và đơn đã lưu

Bỏ ba card mở vé phim/vé xe/Highlands khỏi đầu Ví tiện ích và CSS không còn dùng. Giữ artwork phân loại trong từng đơn, bộ lọc có số lượng và thao tác xem chi tiết. Rút gọn lời dẫn, sửa câu trạng thái trống để không còn hướng dẫn chọn dịch vụ “phía trên”. Khám phá/đặt mới vẫn qua Trang chủ/danh mục dịch vụ; không đổi dữ liệu đã lưu hoặc logic bộ lọc. Kiểm thử FUTA bổ sung chuyển lọc sang mục trống rồi trở lại vé xe sau lưu, kiểm tra danh sách còn nguyên và chụp captureUi theo năm viewport. Đã xem desktop sau font/asset tải, zoom 100%.

Kết quả: npm run check đạt; 5/5 ca ở 1440/1366/1280/390/320 đạt. Đã xem ảnh desktop và mobile, không chạy full taste gate.


## 01/12/2026 — Luồng Highlands FE sau nghiên cứu nghiệp vụ

Giữ header back, lavender–hồng–tím, artwork hai món hiện có và card MiMi cột phải web. Đặt cách nhận/cửa hàng trước menu; delivery có khu vực, địa chỉ thủ công hoặc địa chỉ tài khoản. Điểm nhận/menu/giá/options đều ghi mẫu ở vùng liên quan, không có mô tả lấp chỗ. Menu gọn hai món, sửa cấu hình tại màn riêng có size/đá/ngọt/ghi chú món/số lượng và giá cập nhật. Giỏ tách cấu hình, gộp đúng cấu hình, sửa/xóa, giới hạn quantity; không ép ảnh/option không có dữ liệu. Bỏ h2 giỏ lặp với h1 và đường kẻ thừa. Review tách tóm tắt món/phí/tổng với contact, giữ tên truy cập khi lỗi; guest đăng nhập trước form, giữ giỏ và contact qua Calling. Kết quả và lỗi thanh toán dùng Ví MiMi, không tự đặt trạng thái quán/shipper.

Kiểm tra UI ở 1440×900, 1366×768, 1280×720, 390×844, 320×640 bằng captureUi với reduced motion, chờ font/asset tải. Các màn ngắn desktop có assertion viewport-fit ở zoom 100%; giỏ dài/mobile cuộn tự nhiên. Đã xem menu desktop, tùy chọn 1280/mobile320, giỏ mobile390, review delivery1366. Điều chỉnh khoảng cách màn nhỏ theo chiều cao, không scale toàn UI. Nhóm option size/đá/ngọt và subtotal/fee/total đều có hồi quy; đang chạy đợt kiểm tra cuối, kết quả ghi ở dòng bổ sung bên dưới.

Kết quả cuối Highlands FE v2: `npm run check` đạt typecheck/lint/build. Lượt hồi quy cuối 39/39 ca highlands-v2, booking-v2, account và mobile-inputs đạt; ca riêng Highlands trong ai-ui-actions cũng đạt (40 ca riêng biệt, không phải toàn bộ suite). WebSocket AI giả kiểm chứng shared context/ack và chặn thiếu ngữ cảnh nhận, quantity mơ hồ; chưa kiểm thử nhận yêu cầu size/options bằng model thật. Xem thêm kết quả Ví Highlands 1366 và nhận giao hàng 390. Không chạy full taste gate.


## Highlands — minh hoạ đá và đường (01/12/2026)

- Bổ sung SVG riêng trong HighlandsItemEditor: đá xanh trong, đường kem có hạt, số khối phân biệt bình thường/ít. Không thêm mức hay phần trăm ngoài fixture hiện tại; không dùng hình menu KOI làm asset.
- Giữ nhãn radio, bàn phím và focus ring; trạng thái chọn có viền kép và chữ đậm. Desktop hình/chữ cùng hàng; mobile hình trên chữ để tránh ngắt nhãn.
- Rà render 1440×900, 1280×720 và 320×640; kiểm tra luồng Highlands tại năm viewport. npm run check và 8 bài Highlands đạt; không chạy toàn bộ suite.


## Highlands — bề mặt giỏ hàng trên menu (01/12/2026)

Bọc số món, tổng giá và nút Xem giỏ hàng bằng nền trắng lavender, viền trắng và bo góc cùng hệ card. Bỏ đường phân cách cũ riêng tại menu; không thêm nền lồng vào footer trong giỏ. Desktop giữ giá trái/nút phải; mobile nút đủ hàng sau giá, thanh không cố định đè nội dung. Kiểm tra render desktop/mobile và viewport 100%; npm run check và 8 bài Highlands đạt.


## Highlands — phân cấp điều hướng bước Chọn món (01/12/2026)

- Bỏ ba màn ngang hàng menu/tùy chỉnh/giỏ trong cùng một bước. Giữ header và progress ở Chọn món; tùy chỉnh là modal desktop/sheet mobile; giỏ hiển thị dưới menu desktop và mở sheet từ thanh giỏ mobile.
- Back trên header về bước nghiệp vụ trước. Hủy/đóng/Escape bỏ chỉnh sửa chưa lưu, trả focus về nơi mở; lưu từ giỏ mobile trở lại giỏ. Chặn AI ghi đè trong lúc thao tác lớp con. Giỏ và contact đã lưu vẫn giữ qua quay lại/đăng nhập; draft legacy cart được đưa về menu.
- Desktop menu gọn khi có giỏ, giữ card MiMi bên phải; nội dung dài cuộn tự nhiên. Sheet cuộn riêng, không đặt CTA đè nội dung hay thanh điều hướng mobile. Rà modal 1280×720, giỏ desktop 1440 và mobile 390.

Validation: npm run check đạt; 12/12 Playwright đạt (10 Highlands, 1 AI action Highlands, 1 mobile inputs). Bao gồm 5 viewport 1440/1366/1280/390/320, modal Escape/focus, sửa từ giỏ mobile rồi trở lại sheet, header back theo stage, reload/payment/login. Màn menu có hai cấu hình và tổng tiền đạt fit ở 1280×720 tại zoom 100%; danh sách dài hơn vẫn cuộn tự nhiên. Không chạy toàn bộ suite/backend.


## Gọi MiMi — đồng bộ nghiệp vụ và tình huống (01/12/2026)

- Cả ba surface có back theo stage, tiêu đề h2 dưới h1 trạng thái gọi; đầu/cuối tác vụ trở về danh sách dịch vụ. Giữ tiến trình click quay lại và lựa chọn chung với màn thủ công.
- Highlands dùng menu + giỏ inline desktop, sheet mobile và editor modal giống bản thủ công. Chuyển dịch vụ hoặc sang tự chọn giữ cấu hình, ghi chú, số lượng và contact. FUTA lưu xong hiển thị BookingOutcome trong Calling thay vì chuyển ngay sang Ví.
- Lời dẫn demo theo bước thực tế; lời đáp mới của yêu cầu nhập được giữ đến khi đổi bước. Không sửa lời đáp của AI local. Thanh phiên compact, nút điều khiển gọi active mobile 44px; ghế phim desktop bố trí công cụ bên trái và sơ đồ bên phải.
- Phim sắp chiếu trống có nút trở về phim đang chiếu. Chuyến xe bán hết ghi Hết chỗ thay vì nút Chọn chuyến vô hiệu không rõ trạng thái. Film/bus chặn AI đổi lựa chọn khi thanh toán/đã lưu.

Validation Calling: 39 trường hợp trong booking-v2/calling-booking/highlands-v2/mobile-inputs đã được kiểm tra; lần đầu 37 đạt, 2 lỗi được sửa và chạy lại nhóm 4/4 đạt. Thêm 1 bài AI Highlands mock WebSocket đạt (40 trường hợp duy nhất, không phải 40 bài trong một lần chạy xanh). Các tình huống mới gồm phim sắp chiếu trống/phục hồi, hết hạn thanh toán; FUTA tuyến không có chuyến, hết chỗ, bắt buộc đón/trả, thanh toán thất bại rồi lưu trong Calling; Highlands khu vực chưa giao, modal/sheet, sửa cấu hình, đổi dịch vụ giữ nháp và sang thủ công giữ review. 9 bài Calling qua 1280×720, 390×844, 320×640. Ghế phim desktop kiểm tra CTA và hàng ghế đôi cuối hiện đầy đủ. Hover không dịch chuyển nút trong vùng cuộn Calling để tránh rung ở mép cắt.

Ảnh QA: artifacts/ui/calling-film-seats-1280.png, calling-highlands-customize-390.png, calling-highlands-menu-1280.png, calling-bus-saved-1280.png và các trạng thái tương ứng. Không kiểm thử voice người thật, sandbox, thanh toán thật hay toàn bộ suite legacy.


## Accessibility Mode — UI và tự rà soát khả dụng (01/12/2026)

Bản đầu bị người dùng nhận xét generic, thừa lời chào và mô tả phát triển. Đã bỏ toàn bộ khối Cùng MiMi/MiMi ở đây/Bạn muốn mình giúp gì hôm nay và mô tả bản xem trước mặc định. Người dùng duyệt hướng card hội thoại ngang: điều khiển trái, mascot gốc/quỹ đạo phải; waveform riêng trong nút bắt đầu, bề mặt tím và chi tiết sao MiMi. Nhập yêu cầu chỉ mở khi cần, không dùng form lớn để lấp màn hình. Hình ảnh giữ nhận diện, trạng thái vẫn có chữ và semantics.

Tự rà soát theo cách không nhìn màn hình chỉ là mô phỏng, không đại diện trải nghiệm người khiếm thị: DOM đi từ điều khiển hội thoại tới tác vụ; Tab sau main tới nút chính; disabled không chen vào Tab; mở nhập focus đúng ô; modal cài đặt giữ focus/Tab/Shift+Tab và Escape. Mobile 320×640 thu gọn vùng artwork, thấy trọn bắt đầu/tắt micro/ngắt lời/kết thúc ở zoom 100%; nút có nhãn đầy đủ và vùng chạm 44–68px. Quản lý vé có lối trực tiếp qua header và dữ liệu vẫn truy cập được khi network offline; icon vé là vector không phụ thuộc tải ảnh. Ghế phim trong mode tăng vùng chạm, cuộn vùng sơ đồ thay vì nén nhỏ ghế.

Nguồn đọc reader và MiMi được chọn rõ trong cài đặt. Reader không phát lại PCM TTS của MiMi, chỉ công bố câu trả lời cuối; dừng vòng nghe sau chốt lượt để không thu tiếng screen reader. Không tự phát hiện hay bật screen reader hệ điều hành. Auto-start chỉ thử với quyền micro granted/trang visible và preference cho phép; nếu nền tảng không mở được, hủy attempt sau timeout và trả nút bắt đầu về trạng thái dùng được. Đã sửa end-session vẫn khả dụng giữa các lượt reader; dừng phiên công bố trạng thái, không hiển thị lỗi đỏ.

Validation: npm run check đạt. 11 bài accessibility-mode đạt, gồm 4 viewport 1440×900/1280×720/390×844/320×640; lựa chọn chế độ, thiếu voice, bàn phím, dialog, nguồn đọc, xem/đọc vé offline, quyền micro từ chối, disconnect/retry, Chrome micro giả với WebSocket phản hồi giả, reader một lượt không tự thu lại âm thanh và fallback khi tự mở micro bị chặn. 8 bài ai-voice và 9 ai-session qua các lượt chạy hồi quy; 9 Calling qua vòng kiểm tra trước đó (37 trường hợp duy nhất tổng cộng, không phải 37 trong cùng một lần chạy). Test fixture voice được đổi từ hai mốc timer sang sự kiện chủ động để không bỏ lỡ trạng thái speaking khi chụp; selector handoff legacy được cập nhật theo surface v2, không khôi phục luồng count hành khách cũ.

Ảnh: artifacts/ui/accessibility-ready-{1440,1280,390,320}.png; accessibility-listening-1440.png, accessibility-thinking-1440.png, accessibility-review-*.png, accessibility-microphone-denied-1440.png, accessibility-disconnected-1440.png, accessibility-tickets-offline-1440.png. Đã xem desktop/mobile nhỏ và dữ liệu vé. Chưa đánh giá với NVDA/VoiceOver/TalkBack, thiết bị vật lý, người khiếm thị hoặc audit WCAG chuyên dụng; chưa nối nghiệp vụ/sandbox/thanh toán thật hay hoàn tất agent hội thoại không cần nhìn xuyên suốt.


## Accessibility — chỉnh hướng mascot và điều khiển (01/12/2026)

Theo feedback mới nhất: đảo bố cục bên trong card hội thoại ngang thành mascot/quỹ đạo trái, nguồn đọc/trạng thái/nút phải. Cả cụm điều khiển căn chung cột, giữ asset nguyên bản không lật chữ M. Không đổi thứ tự DOM/focus của các nút; mobile giữ một cột và đủ nút ở 320×640. Card khi đang có nghiệp vụ vẫn ở bên phải workspace. Đã xem screenshot desktop1440/mobile320, chạy npm run check và 11 bài accessibility-mode; cập nhật hướng hiện hành trong ui-ux-standard và accessibility-mode.md.


## Chốt UI nghiệp vụ và trợ năng trước landing/video (01/12/2026)

- Lưu quyết định về phạm vi launch, demo, dịch vụ đang phát triển và thứ tự hoàn thiện tại docs/product-direction.md; dẫn từ AGENTS.md để tiếp tục làm không mất context.
- Cài đặt dùng công tắc Giọng trả lời của MiMi bật/tắt, không ngụ ý thay thế hay bật trình đọc màn hình hệ điều hành. Giữ preference cũ, dừng âm thanh khi mở cài đặt; cả hàng nhãn có vùng bấm lớn. Rà ảnh phát hiện min-height input làm méo công tắc và đã sửa.
- Vé & đơn bao quát cả Highlands, có bộ lọc và số lượng theo loại dịch vụ. Mobile dùng select có nhãn; trạng thái rỗng dùng artwork đúng dịch vụ và một nút Xem tất cả. Giữ focus khi lọc, công bố số kết quả.
- Review ba nghiệp vụ có Đọc lại thông tin trong trợ năng. Nội dung lấy từ draft hiện tại: ghế đôi/số chỗ, bắp nước, đón/trả, cấu hình món, phí giao hàng khi áp dụng, tổng tiền và thông tin liên hệ. Đọc lại không tạo đơn hay tự xác nhận; người dùng vẫn sửa và chủ động tiếp tục. Dùng chung useReadout với vé đã lưu; không đổi bố cục thủ công/Calling khi host không cung cấp callback.

Validation: npm run check đạt. Nhóm 57 bài accessibility-mode/booking-v2/calling-booking/highlands-v2 đạt; chạy lại riêng bài focus/persist cài đặt sau sửa công tắc đạt. Bộ trợ năng gồm 19 bài, kiểm tra lọc có/rỗng trên desktop/mobile, đọc lại cả ba review và thay đổi ghế phản ánh tổng tiền mới. Đã xem ảnh bộ lọc 1280/320, review Highlands desktop và cài đặt giọng bật/tắt 1440. Ảnh trong artifacts/ui/accessibility-wallet-filter-*.png, accessibility-review-readback-*.png, accessibility-settings-voice-*.png. Không coi đây là kiểm thử toàn suite, tích hợp sandbox/thanh toán thật hoặc đánh giá với người khiếm thị/VoiceOver/TalkBack. Landing và video chưa chỉnh trong đợt này.


## Trợ năng — bỏ viền cả workspace sau F5 (01/12/2026)

Nguyên nhân: focus được đưa tới main sau tải/đổi trang để hỗ trợ điều hướng, nhưng rule :focus-visible toàn cục thắng .main nên vẽ khung tím quanh workspace, đặc biệt khi reload bằng bàn phím. Thêm .main:focus chỉ cho shell trợ năng; vẫn giữ focus main, thứ tự Tab và viền focus từng nút. Không blur hay tắt focus toàn ứng dụng.

Validation: npm run check đạt; 4 bài trợ năng 1440/1280/390/320 đạt, bổ sung kiểm tra reload giữ focus main không outline và Tab tới nút Bắt đầu có outline. Đã xem ảnh accessibility-reload-keyboard-focus-1440.png: hết khung workspace, focus nút vẫn rõ.


## Trợ năng — chuyển nhanh về chế độ thường (01/12/2026)

Nhãn Chế độ trợ năng trên header trở thành button có icon đổi chiều, nền/viền MiMi và nhãn truy cập nêu rõ hành động. Hiện ở desktop/tablet/mobile, vùng chạm tối thiểu 44px. Dùng chung hành động với cài đặt: dừng giọng thiết bị, kết thúc phiên AI và lưu preference chế độ thường, không xóa draft nghiệp vụ. Mobile 320 giữ logo/nút cùng hàng sau khi sửa specificity font-size.

Validation: npm run check đạt; 6 bài gồm 5 viewport 1440/1280/1024/390/320 và focus/persist cài đặt đạt. Sau sửa font-size chạy lại 5 viewport đạt. Kiểm tra nút hiện đủ, chuyển bằng Enter, reload vẫn ở chế độ thường; xem ảnh ready-320 và ready-1440.


## Trợ năng — tỷ lệ mascot mobile (01/12/2026)

Ảnh mascot trước đây cao hơn vùng portrait 20px ở cả breakpoint mobile thường và màn thấp, tạo cảm giác chạm dòng trạng thái. Đồng bộ khung/ảnh: 170px ở màn mobile thường, 110px ở màn thấp; khi có nghiệp vụ là 110px. Giữ object-fit contain, không cắt hay bóp ảnh; quỹ đạo/sao thu cùng tỷ lệ. Không giảm vùng chạm nút để dành chỗ cho artwork.

Validation: npm run check đạt; 5 bài trợ năng 1440/1280/1024/390/320 đạt. Bổ sung kiểm tra ảnh mobile kết thúc trước trạng thái tối thiểu 8px; xem lại ready-390/320 sau chỉnh. Desktop giữ nguyên tỷ lệ.


## Trợ năng — gọn tiêu đề tác vụ, cân card MiMi và nhập yêu cầu (01/12/2026)

Theo phản hồi mới nhất, giữ thiết kế card MiMi dọc; không áp dụng đề xuất tự thu thành compact card. Desktop card thích ứng chiều cao cột tác vụ với giới hạn theo viewport, không kéo dài theo danh sách/form. Bỏ hàng tên dịch vụ lớn lặp: h1 giữ ẩn thị giác, tiêu đề bước h2 và Đổi dịch vụ chung ServiceHeader qua action slot tùy chọn. Action chỉ cấp từ host trợ năng; Calling/thủ công không đổi bố cục. Mobile button có nhãn truy cập và vùng chạm 44px.

Bỏ details/summary Nhập yêu cầu cho MiMi mặc định. Dùng chung nút icon chat/chevron, aria-expanded/controls và Form MiMi giữa màn chờ/trong tác vụ, mở focus textarea; gửi bên phải desktop, không lặp placeholder vé xe khi đang ở dịch vụ khác. Dọn CSS của khối tiêu đề/disclosure cũ.

Validation: npm run check đạt; 29/29 Playwright accessibility-mode + calling-booking đạt (20 trợ năng, 9 Calling). Đã thêm mở/đóng/focus ô nhập khi đang review ở năm viewport và kiểm tra CTA chọn ghế hiện trọn ở 1280×720. Lần đầu 3 assertion cũ giả định header luôn trong viewport không còn đúng sau mở ô nhập cuộn xuống; cập nhật bài kiểm tra cuộn tới nút trước khi thao tác bàn phím, rồi chạy lại nhóm xanh. Xem render film-time/film-seats 1280, film-time390 và task-composer1280/390. Màn suất desktop fit nội dung chính; mobile/danh sách/form dài cuộn tự nhiên. Không đánh giá NVDA/VoiceOver/TalkBack hoặc toàn bộ suite.


## Landing — câu chuyện sản phẩm, giọng signature và wallpaper gốc (01/12/2026)

Giữ hero đã duyệt, bỏ Sắp có ở giọng nói. Bấm/chạm mascot phát lời chào signature “Xin chàooo, Hôm nay MiMi có thể giúp gì cho bạn?” bằng file d3 thu sẵn, có transcript khi phát, dừng/phát lại và cleanup khi rời trang; hover không tự phát. Không yêu cầu micro chỉ để nghe lời chào.

Gộp giải thích dài thành cảnh hội thoại có ba giờ bấm được, đồng bộ lựa chọn và phản hồi cục bộ. Bỏ ba card đối tác, thay bằng bức tranh nhiều nhu cầu quanh MiMi. Cảnh timeline mô tả tầm nhìn ngữ cảnh cá nhân có nhãn đang phát triển ngay cạnh tiêu đề và FAQ nêu rõ; không triển khai năng lực Personal Assistant hay tạo đơn từ các cảnh landing. Bổ sung cách tương tác giọng/chạm, dẫn vào trợ năng thật. Footer giữ nền tím, một lời mời và CTA, bỏ lời nhắn lặp dưới mascot.

Wallpaper ban đầu sinh toàn thân bị người dùng từ chối. Toàn bộ ảnh đó bị loại khỏi runtime và khỏi hướng tham chiếu. Bản cuối dàn Brand + mascot bán thân gốc suy nghĩ/lắng nghe trên CSS riêng cho màn desktop/mobile; xuất PNG tại artifacts/exports/landing để dùng tiếp trong video. Hai màn hình không che nhân vật chính. Mobile hero đưa mascot lên trước đoạn giới thiệu/cài đặt; không thu nhỏ cả giao diện để ép một màn. Desktop các section nội dung mặc định fit dưới navigation ở 1440×900, 1366×768, 1024×768; mở FAQ/nội dung dài vẫn được cuộn tự nhiên. Bàn phím cuộn focus về vùng thấy được dưới sticky header, không can thiệp header/dialog/skip link.

Validation: npm run check đạt; nhóm 15 Playwright landing + landing-install đạt, gồm 7 viewport 1440/1366/1024/820/768/390/320, đổi lựa chọn, menu, route home/voice/accessibility, cài PWA/fallback dialog, reduced motion, phát/dừng/kết thúc lời chào và bàn phím. Đã xem ảnh desktop/mobile các section, PNG wallpaper và điều chỉnh khung đa thiết bị để không vượt viewport desktop. Ảnh QA artifacts/ui/landing-landing-*.png. Chưa chạy toàn bộ suite hoặc kiểm thử thiết bị vật lý/screen reader; chưa đánh giá chất lượng giọng với người dùng.

### Kết quả taste gate tổng quát

GATE: FAIL 32 (round 2 of 3). Không tuyên bố toàn bộ taste gate đạt. Vòng đầu 37 findings; đã sửa tương phản release note, vùng chạm nút cài từ 42 lên 44px, focus control bị header che và chiều cao phần đa thiết bị. Các kết quả còn lại cần diễn giải theo app: checker đòi literal .wrap nên không nhận CSS Modules và báo content 0% dù render có đủ; hash home/voice/accessibility là route app có test điều hướng thực; có visual HTML tương tác nhưng checker không nhận app-frame theo mẫu; rule focus landmark còn quét CSS của màn nghiệp vụ/trợ năng không hiện ở landing; hero mobile cho cuộn theo brief thay vì co nhỏ để vừa một màn. Những quy tắc thêm CTA ở mọi section, random art direction/dealt moment và hard-fact trong headline không được dùng để thay brief MiMi người dùng đã duyệt. Không chỉnh code checker, không che nội dung khỏi kiểm tra, không thêm waiver để giả PASS. Báo cáo máy nằm trong .taste-skill/gate và gate.json (artifact có thể tái tạo).


## Landing — bỏ Xin chào và duy trì chuyển động mascot (01/12/2026)

Người dùng yêu cầu bỏ phần Xin chàooo vì TTS không kéo dài tự nhiên. Đã xuất lại audio bằng giọng d3 hiện có, còn đúng “Hôm nay MiMi có thể giúp gì cho bạn?” (2,32 giây), đồng bộ transcript và version URL để tránh cache cũ. Không cắt âm theo mốc đoán. Mascot trước chỉ chạy floatOnce một vòng ba giây nên trông đứng yên sau lượt nghe: đổi riêng hero sang vòng lặp nhẹ liên tục; phone giữ animation một lượt. Waveform chạy trong suốt audio và nghỉ khi audio xong. Vẫn tôn trọng prefers-reduced-motion, phát/dừng/rời trang giữ nguyên hành vi.

Validation: npm run check đạt; 2 bài Playwright audio lifecycle và reduced motion đạt. Bài audio xác nhận animation infinite từ trước khi phát đến sau audio.end và currentTime tiếp tục tăng; transcript mới, phát/dừng/phát lại, cleanup khi rời trang vẫn đạt. Không thay đổi bố cục hay artwork, không chạy lại toàn bộ suite.


## Landing — sửa cụm CTA/mascot đoạn kết sau feedback bố cục (01/12/2026)

Người dùng phản ánh mascot lệch, cột trái rỗng và tách rời tiêu đề/nút. Lỗi này đã xuất hiện trong ảnh QA trước nhưng bị bỏ sót khi đánh giá; test layout xanh không thay thế nhận xét thị giác. Bỏ position:absolute/right/bottom và padding-bottom giả của closingInvite. Đặt mascot + CTA trong flex row thật ngay dưới headline, mascot trái, CTA phải; dùng dáng callSuggesting hướng về CTA, không lật artwork. Bỏ dòng eyebrow tiếng Anh để headline trái và FAQ phải bắt đầu cùng trục ngang. Mobile co riêng artwork 130px và giữ nút vùng chạm đủ lớn; không thêm filler để lấp khoảng trống.

Validation: npm run check đạt; 8 bài layout landing ở 1920/1440/1366/1024/820/768/390/320 đạt. Đã xem ảnh render footer thực ở 1440, 1366, 320 trong vòng sửa và bản cuối 1920/390. Bố cục có/không mở FAQ vẫn cuộn tự nhiên. Ảnh artifacts/ui/landing-landing-questions-*.png; không coi full taste gate đã đạt từ thay đổi này.


## Landing — căn lại wallpaper hai thiết bị (01/12/2026)

Theo feedback, mobile đặt mascot trên/logo dưới; web chọn phương án 2 người dùng đề xuất: cùng trục giữa, mascot trên/logo dưới. Giữ nguyên hình suy nghĩ và lắng nghe, đặt tâm hai artwork tại 50% bề ngang và chia vùng theo tỷ lệ riêng từng màn. Không lật hình hay tự tạo nhân vật. Đã xuất lại cả hai PNG wallpaper để đồng bộ với landing.

Validation: npm run check đạt; 8 bài layout 1920/1440/1366/1024/820/768/390/320 đạt. Đã xem ảnh render phần đa thiết bị ở 1440 và 390, cùng PNG mobile xuất riêng để đánh giá vị trí thực của hai artwork. Nhân vật trên desktop không bị điện thoại che. Ảnh artifacts/ui/landing-landing-platform-1440.png và -390.png; exports/landing/mimi-wallpaper-{desktop,mobile}.png.


## Landing — làm lại phần Mỗi ngày sau feedback hình ảnh rời rạc (01/12/2026)

Người dùng nhận xét section mascot nằm giữa vòng elip và nhiều icon xung quanh là xấu. Bỏ toàn bộ vòng orbit/mascot/icon đặt vị trí tuyệt đối của scene cũ, không tái dùng kiểu rải icon này làm template. Bố cục mới có headline căn trái, một câu dẫn ở cột phải; bên dưới là bốn cụm minh họa lớn theo nhu cầu đi lại/gặp gỡ/ăn uống/nghỉ ngơi, chung đường chân và khoảng cách. Bệ sáng mềm và sắc nền riêng giúp artwork cùng hệ MiMi; không bao thành card dịch vụ hoặc chèn screenshot/đối tác. Mobile thành lưới 2×2, chỉ giữ nhãn ngắn, không thêm mô tả lặp lại ý của tiêu đề. Dọn CSS absolute scene cũ và import bus không còn dùng.

Validation: npm run check đạt; 8 bài layout 1920/1440/1366/1024/820/768/390/320 đạt; sau cắt các subtitle lặp đã chụp/chạy lại nhóm layout. Đã xem render desktop1440/1024 và mobile390/320, kiểm tra khoảng cách, nhãn và đường chân ảnh. Mobile nhỏ cuộn tự nhiên; không ép cả section vào một màn. Ảnh artifacts/ui/landing-landing-everyday-*.png. Không tuyên bố full taste gate hoặc toàn suite đạt từ thay đổi này.


## Wallpaper — thu khoảng cách logo/mascot (01/12/2026)

Theo yêu cầu, kéo logo desktop từ top79% lên74%, mobile từ74% lên65%; giữ mascot và trục giữa. Đã xuất lại hai PNG, xem ảnh render đa thiết bị1440; hai bài layout1440/390 và npm run check đạt.


## Landing — chuyển động và lời dẫn FAQ (01/12/2026)

Theo yêu cầu, thêm nhịp nổi nhẹ khác pha cho bốn cụm minh họa, điện thoại và mascot đoạn kết; hero có wrapper để tách animation lơ lửng khỏi hover của artwork. Các thành phần trong cảnh hội thoại/timeline xuất hiện một lượt theo thứ tự khi cảnh đi vào viewport, không fade cả section hoặc che nội dung khi không có JS. Hover trên thiết bị có chuột phóng nhẹ minh họa, underline menu và đổi màu FAQ; không làm thay đổi luồng bố cục. IntersectionObserver chỉ bật/tạm nghỉ vòng lặp theo visibility. Có nút Tạm dừng hiệu ứng/Bật hiệu ứng ở footer, và prefers-reduced-motion tắt toàn bộ hiệu ứng trang trí. Audio waveform vẫn chỉ chạy trong lúc phát.

Đổi menu Bạn muốn biết và tiêu đề Bạn muốn biết thêm? thành Hiểu thêm về MiMi theo feedback câu từ.

Validation: npm run check và 14 bài landing đạt. Có kiểm tra animation pause/resume, ra/vào viewport, giảm chuyển động, audio lifecycle, keyboard và 8 viewport từ1920 tới320. Đã xem lại render hero1440 và đoạn kết390, nội dung/CTA không bị chuyển động làm thay đổi bố cục. Không tuyên bố full taste gate đã đạt.


## Landing — hai câu voice ngẫu nhiên (01/12/2026)

Theo feedback mới, thêm lại Xin chào đọc bình thường và thêm slogan. Mỗi lần kích hoạt mới chọn ngẫu nhiên giữa hai WAV thu sẵn: Xin chào! Hôm nay MiMi có thể giúp gì cho bạn? / Bạn cứ nói, MiMi lo!. Transcript lấy cùng entry với audio, có version URL chống cache cũ. Dừng giữa chừng và cleanup khi rời trang giữ nguyên; request sequence ngăn lỗi play cũ ghi đè trạng thái mới khi bấm liên tiếp.

Validation: npm run check và 3 bài audio lifecycle/reduced motion/pause animation đạt. Test ép hai đầu Math.random để kiểm tra cả clip/copy, không phụ thuộc may rủi của random; audio kết thúc thì mascot vẫn chuyển động. Không thay bố cục.


## Landing — lời dẫn đa thiết bị (01/12/2026)

Khôi phục nguyên câu người dùng thích: “Mở MiMi trên điện thoại hay máy tính. Thêm vào màn hình chính để lần sau gặp nhau nhanh hơn.” Ưu tiên giọng thân thiện, dễ hiểu và nói rõ thiết bị; không rút gọn máy móc chỉ để ít chữ.


## Landing — khôi phục headline đa thiết bị (01/12/2026)

Người dùng chọn eyebrow “Ở ĐÂU CŨNG CÓ MIMI” và headline hai dòng “Một MiMi. / Trên màn hình bạn quen.” thay bản rút thành “Trên màn hình / bạn quen.” Giữ nguyên câu dẫn thân thiện đã khôi phục.


## Landing — minh họa product riêng cho nói/chạm (01/12/2026)

Theo yêu cầu mới nhất, không dùng screenshot ứng dụng làm minh họa. Dựng scene riêng bằng HTML/CSS với asset ly bạc xỉu và mascot gốc: yêu cầu cụ thể → đồ uống và lượng đá → MiMi phản hồi. Hai chế độ giữ cùng ngữ cảnh; Chạm chọn cho thử đổi lượng đá, phản hồi đồng bộ và có aria-live. Đây là minh họa tương tác trên landing, không gọi micro, không tạo giỏ hay đơn thật. Bỏ icon lớn và câu chung chung của panel cũ, không thêm ảnh sinh mới hoặc thay đổi mascot.

Đã xem render desktop 1440 và mobile 390; kiểm tra thêm 1366/320, chuyển chế độ và chọn lượng đá. Typecheck/lint/build đạt. Ảnh QA chỉ dùng tự review, không nhúng vào product. Không tuyên bố kiểm thử VoiceOver/TalkBack thực trên thiết bị từ các kiểm tra layout này.


## Everyday showcase — Playful Premium (01/12/2026)

Review: bốn asset cùng tỷ lệ, cùng baseline và cùng bệ khiến section thành danh sách ngang, không có điểm nhấn hay mạch kể chuyện. Redesign giữ headline/palette và artwork gốc, đổi sang composition bất đối xứng: vé phim lớn làm anchor, xe ở nhịp trên, đồ uống ở nhịp dưới. Một mảng nền phẳng, bóng nhẹ và nét nối mảnh tạo chiều sâu, không thêm glass/card/glow. Bỏ máy bay/khách sạn; phạm vi minh họa là ba luồng FE hiện có (phim, FUTA, Highlands), không khẳng định tích hợp đối tác/voice/payment thật.

Ba cụm chọn bằng chuột/chạm/bàn phím; aria-pressed thể hiện lựa chọn. Cùng một conversational preview đổi yêu cầu, lời MiMi (aria-live) và đích CTA theo dịch vụ. Không autoplay micro, không ghi đơn. Float dùng cơ chế pause/offscreen/reduced-motion có sẵn. Mobile giữ ảnh phim làm anchor rồi đến hai cụm phụ, cho cuộn tới preview thay vì ép nhỏ vào một viewport.

Self-review: đã xem screenshot 1440/1366 và 390/320; sửa sprite quá nhỏ bằng asset popcorn PNG gốc độ phân giải cao, khóa ảnh trong khung tránh intrinsic sizing làm chạm vùng hội thoại, sửa nền xoay tràn ngang mobile và nét nối chạy qua chữ. Kiểm tra landing trên 8 viewport từ 320 đến 1920, keyboard, chuyển dịch vụ/CTA, giảm chuyển động/pause; bổ sung kiểm tra khoảng cách ảnh với hội thoại. Bộ 15 bài landing đạt trước vòng chỉnh khoảng cách cuối; vòng layout 9 bài phát hiện hai màn thấp chỉ có 5px khoảng cách và đã sửa, 3 bài 1440/1366/1024 kiểm lại đạt. npm run check đạt. Gate tổng trang vẫn báo 32 lỗi cũ được reuse, chủ yếu nhận diện CSS Modules/SPA và tiêu chí ngoài brief; không tuyên bố gate toàn trang đạt hoặc thêm waiver.


## Làm lại showcase và thay giọng nghe thử — 01/12/2026

Người dùng bác composition phân tán và trạng thái chọn quá yếu. Bỏ toàn bộ joyStage/joyMoment và đường nối cũ. Scene mới có bộ chọn dịch vụ cố định, nền tím + dấu tích; một preview duy nhất đổi artwork, lời trò chuyện, lựa chọn và CTA đồng thời. Lựa chọn bên trong có viền kép/dấu tích và xác nhận cạnh CTA. Không có gallery bốn cột hay mascot lặp trong preview. Ba artwork mới dùng built-in imagegen; prompt và master được lưu theo assets.md. Mobile xếp scene thành một cột, vùng chạm >=44px, cho cuộn thay vì thu toàn UI.

Nguồn nghe thử chuyển sang ba clip người dùng gửi; hai MP3 copy nguyên file, WAV lấy 5s đầu. Kiểm tra audio duration/nhánh random phát đúng clip và transcript, bấm dừng, kết thúc tự nhiên, rời route dừng và animation không bị chết sau phát. Đã xem render cả 3 scene ở desktop1440/mobile390, layout tại 1920/1440/1366/1024/820/768/390/320. Đã sửa test cũ phải scope khung giờ theo section vì preview mới cũng có giờ. Không đổi backend hay tạo đơn thật từ minh họa.


Validation cuối của bản làm lại: npm run check đạt; 16 bài landing (8 kích thước, audio random 3 clip, bàn phím, pause/reduced motion và feedback lựa chọn desktop/mobile) đạt. WAV 5s kết thúc trong khoảng nghỉ của file gốc. Artwork được duyệt qua ảnh render trong cả ba ngữ cảnh trước bàn giao. Không tuyên bố taste gate tổng trang đạt từ kết quả test này.


## Refine section giọng nói/chạm — 01/12/2026

Giữ card AccessibilityScene cùng layout, artwork ly/mascot, tabs và interaction đã được duyệt. Chỉ thêm micro-illustration đá gốc (ba viên/bình thường, một viên/ít đá) vào lựa chọn và badge; tách nguyên RecipeIllustration của Highlands sang shared/ui để tái sử dụng đúng kiến trúc, Highlands giữ class và rendering cũ. Dòng cuối đổi thành “Có chế độ trợ năng khi bạn cần.”, bỏ tên VoiceOver/TalkBack và tuyên bố dùng cùng reader khỏi section theo yêu cầu.

Bên trái: headline “Nói một câu. / Chạm, đúng ý.” tăng weight800/size44–64px, line-height1.08, tracking-2.6px desktop; mobile40–54px, tracking-1.7px. Paragraph nói rõ có thể đổi lựa chọn khi đang trò chuyện. Không thêm badge/card/trang trí. Giữ nền context trước trắng nhạt, dùng lavender phẳng ở section này, giữ gradient ấm ở platform tiếp theo để tránh ba section cùng gradient. Tự xem render1440/390, kiểm tra thêm 1920/1366/1024/820/768/320 bằng tests; kiểm tra đổi lựa chọn/feedback cũ vẫn chạy. npm run check đạt. Không coi typography hay test này là kiểm thử screen reader thực tế.

Kiểm tra sau khi chỉnh cỡ SVG: 9 bài landing/Highlands đạt, gồm pickup/delivery và các biến thể đồ uống, quay lại/modal; đã xem lại ảnh Chạm chọn ở1440/390, icon không đè nhãn, có khoảng cách trước phần phản hồi.


## Cụm cuối trang tĩnh và chuyển động đa thiết bị — 01/12/2026

Theo feedback mới, bỏ nút Tạm dừng/Bật hiệu ứng và state motionPaused. Bỏ loop của mascot cuối trang, không dịch chuyển CTA khi hover/press; tăng kích thước mascot desktop, tăng chữ/chiều cao CTA và dùng nền trắng rõ hơn. Mobile cỡ mascot/CTA thích ứng để không xuống dòng hoặc tràn ở320px. Không thay artwork hay câu chữ.

Chuyển float4.8s từ riêng phoneDevice lên deviceStage chứa cả web và điện thoại, giữ hai khung cùng phase/biên độ trên desktop/mobile. Vẫn ngừng loop ngoài viewport và tôn trọng prefers-reduced-motion. Chưa tuyên bố tuân thủ WCAG toàn bộ animation khi bỏ manual pause theo yêu cầu này.

Validation: npm run check đạt;11 bài layout/reduced-motion/device-sync ở8 kích thước320–1920 đạt. Đã xem ảnh footer1440/320; test xác nhận footer mascot không có animation, CTA không translate khi hover, hai thiết bị dùng cùng parent motion và dừng ở reduced-motion. Các ghi chú pause button cũ được thay bởi quyết định này.


## Landing: bỏ nội dung gợi nhớ — quyết định mới nhất 01/12/2026

Theo yêu cầu người dùng, bỏ hẳn section gợi ý theo lịch/ngữ cảnh và FAQ “MiMi đã hiểu lịch trình của mình chưa?”. Landing dùng giọng giới thiệu sản phẩm hoàn chỉnh, không đưa nhãn demo/đang phát triển hay ghi chú tiến độ vào nội dung quảng bá. Không thay bằng khẳng định tính năng ghi nhớ đang hoạt động; phần này không còn nằm trong câu chuyện landing. Nghiệp vụ/tích hợp thực và định hướng Personal Assistant bên trong tài liệu kỹ thuật giữ phạm vi riêng.

Validation: đã xem footer1440 sau khi bỏ FAQ; npm run check và 9 bài landing/layout ở8 kích thước đạt. Rà source landing không còn các từ demo, mô phỏng, đang phát triển, lịch trình, ghi nhớ hoặc ContextScene/CSS liên quan.


## Bổ sung FAQ MiMi — 01/12/2026

Thêm ba câu về dùng trên trình duyệt/thêm màn hình chính, tìm vé/đơn đã lưu trong Ví tiện ích và chuyển sang chế độ trợ năng. Tổng sáu câu, trả lời ngắn và trực tiếp, giữ native accordion và styling hiện có. Không đưa nội dung lịch trình/gợi nhớ, demo hoặc tiến độ vào lại landing. Đã xem footer1366 và chạy kiểm tra layout/accordion desktop1440/1366, mobile390/320; không đổi giao diện hay hành vi ở các section khác.


## Sidebar — sửa cụm cuối lệch trục (01/12/2026)

Bỏ slogan trang trí lặp “Một ngày dễ dàng hơn cùng MiMi.” vì không giúp thao tác, icon lệch và text bị chia ba dòng. Nút trợ năng dùng cùng nav-item/icon22px và trục icon–nhãn với menu; rộng toàn hàng, cao48px, cách tài khoản12px. Ở sidebar190px giảm riêng padding phải, giữ font12px và một dòng, không đẩy lệch trục trái hay thu nhỏ chữ. Dọn CSS sidebar-help không còn dùng.

Đã đo ở1440/1280/1024/820 và xem ảnh1440/1024: icon trợ năng trùng tọa độ x với menu, nhãn một dòng. Kiểm tra390 sidebar ẩn theo thiết kế; nút trợ năng topbar giữ nguyên. Chrome xác nhận nút sidebar chuyển sang #accessibility ở1440/1024. npm run check đạt; không thêm test chỉ sao chép markup.

Rà thêm account-button ở sidebar hẹp: tiêu đề giữ một dòng, tên dài dùng ellipsis, icon/avatar không bị co; ảnh1024 được xem lại sau sửa.


## Chốt final và dọn dự án — 01/12/2026

Đã hoàn tất yêu cầu bỏ nhãn thử nghiệm khỏi UI, gỡ công cụ thử trạng thái và dọn ảnh QA/code cũ. Giữ dữ liệu người dùng và các trạng thái chưa phát hành/chưa gửi đơn/chưa tính phí. Đã xem render1440/390 và sửa căn phải CTA sau khi bỏ mô tả. Chi tiết file, validation102 trường hợp hiện hành +2PWA, và các test v1 ngoài phạm vi còn lệch nằm trong [báo cáo final](../final-ui-cleanup.md). Không tuyên bố toàn bộ bộ test hoặc tích hợp production hoàn tất.


## CTA landing yêu cầu đăng nhập — 01/12/2026

Theo yêu cầu mới, mọi CTA tính năng từ landing dùng LandingFeatureLink và requireLogin hiện hành. Guest tới #login, lưu đúng destination; đăng nhập/đăng ký xong và qua onboarding quay lại đúng tính năng. Signed-in vào thẳng tính năng. Áp dụng cả header/footer Mở MiMi, Calling, trợ năng và CTA phim/xe/Highlands trong scene. Không thay giao diện, menu section, audio nghe thử hoặc thẻ cài ứng dụng.

Kiểm tra guest/signed-in tại1440/390 với6 đích đến và CTA footer; returnTo giữ qua reload; đăng ký/onboarding và đăng nhập lại đi đúng đích. npm run check đạt. Bộ kiểm tra landing/account/install/auth:36/36 đạt. Không mở rộng thành thay đổi xác thực backend hoặc các deep link của luồng khác.


## Đồng bộ cinema sandbox và inventory AI — 02/12/2026

- Gộp main `46a0d58` vào nhánh MiMi mới; giữ luồng/gợi ý ghế, sửa ngày/giờ rảnh, FUTA/Highlands và video đã duyệt. Cinema dùng ID namespace theo đối tác; calendar/inventory lấy cùng state thủ công và Calling. Không dùng ghế/suất mẫu cho ID live khi API đang tải hoặc lỗi. Không redesign.
- Gom ba rạp cùng seed/QA/docs/reports vào `cinema/`; cập nhật README và hướng dẫn đường dẫn tương đối.
- `npm run check` đạt. Backend 137 tests đạt. Nhóm AI UI 6 đạt, 4 live DeepSeek opt-in bỏ qua. Booking v2 + Calling 28 ca đạt ở desktop/mobile; Highlands v2 10 ca đã chạy đạt. Một số test AI cũ được sửa selector và giả định theo UI v2 (ngày khởi hành, chọn chỗ xe, tên chi nhánh).
- Smoke trên Cinestar thật, profile embedded/DB QA riêng: đọc 7 rạp/25 phim; kiểm ID phim và một suất, sơ đồ 95 ghế, gợi ý E5/E6 thuộc inventory trống. Đây là fixture embedded, không phải kiểm toán toàn bộ SQL dump hoặc toàn bộ ba rạp.
- Chưa chạy lại micro người thật, model thật qua browser hoặc benchmark production. Tài khoản/đơn/thanh toán MiMi vẫn local; giữ ghế, phát hành vé và thanh toán sandbox chưa tích hợp. Không tuyên bố UI taste gate/accessibility audit toàn ứng dụng.


## QA thoại cinema — 02/12/2026

Không redesign. Handler đợi catalog/suất/ghế đúng chain, áp dụng nguyên tử và công bố cùng snapshot cho ack; thay lựa chọn trong lúc tải không bị ghi đè. Backend chờ surface mount trước action đầu tiên. Giữ gợi ý ghế tách khỏi chọn ghế, không tạo giao dịch. `npm run check` đạt; 139 backend và 53 FE tests đạt (4 live opt-in cũ skip); đã chạy Cinestar audio/micro ảo thật, CGV đổi ngày bằng text và LOTTE chọn suất bằng text. Người dùng đã thử mic thật và xác nhận UI chạy đúng; sửa text TTS của CINESTAR viết hoa thành Cinestar để tránh đánh vần, chờ nghe duyệt. Không tuyên bố full visual/accessibility gate. Chi tiết: [voice-cinema-qa-2026-12-02.md](../voice-cinema-qa-2026-12-02.md).


## Lịch cá nhân qua API — 03/12/2026

Thêm trang Lịch cá nhân qua sidebar và popover thông báo để mobile vẫn giữ năm mục bottom navigation. Companion vẫn có lịch/việc cần nhớ, bổ sung giờ kết thúc và sửa lịch. Cinema/FUTA có cảnh báo khoảng lịch và đệm 30 phút trên cùng surface thủ công/Calling. Đăng nhập, hồ sơ và lịch nối API backend; xem phạm vi trong [lịch cá nhân](../personal-calendar.md).

Đã sửa lỗi disclosure tự đóng sau khi sửa lịch phát hiện từ kiểm thử trình duyệt thật. Ảnh desktop/mobile được chụp lại với reduced motion. Kiểm tra cuối đạt npm run check, 257 test backend với 1 skip, và 2 test calendar với API thật. Đã kiểm form lịch mobile, thao tác companion desktop, khôi phục phiên và không tràn ngang ở 390px. Chưa kiểm DeepSeek/micro thật hoặc push nền cho tính năng lịch.


## Kiểm lịch cá nhân với DeepSeek thật — 03/12/2026

Đã kiểm hai câu hỏi qua Calling cho mỗi dịch vụ phim/FUTA/Highlands, dùng API và model thật với account/lịch QA riêng. Phát hiện model đọc UTC thành giờ Việt Nam và tính sai khoảng đệm; bổ sung giờ Việt Nam rõ ràng và kết quả tính khoảng lịch tại backend. Bộ ba ca đạt 3/3 sau sửa; Highlands chạy thêm một ca đạt sau khi chỉnh hướng dẫn bám dịch vụ. Đã xem ảnh cinema, cảnh báo cùng surface Calling có thể đọc được. Không phát sinh UI action đổi lựa chọn trong các lượt hỏi tư vấn. Chi tiết và phạm vi ở [báo cáo AI thật](../personal-calendar-live-qa.md).


## Khách chỉ xem, dịch vụ yêu cầu đăng nhập — 03/12/2026

Guest được xem landing và trang chủ/danh mục giới thiệu. Các route dịch vụ, Calling, trợ năng và dữ liệu cá nhân dùng cùng guard tài khoản, giữ đích để quay lại sau login/onboarding. Card hỏi MiMi và thao tác mở trợ lý yêu cầu đăng nhập; hook AI không kết nối cho guest. Backend chặn text/speech/audio.start chưa xác thực và bảo vệ API thao tác cinema/Highlands/FUTA. Không thay bố cục.

Kiểm thử trình duyệt với API thật đạt 3 ca, gồm 11 hash riêng tư, không mở socket AI/mic ở guest, đăng ký/onboarding quay lại tuyến xe, API chỉ cho tạo phiên đối tác sau xác thực. Backend đạt 261 test và 1 skip. npm run check đạt. Backend voice local đã được nạp lại để áp dụng guard khi người dùng thử app.


## FUTA lấy số khách theo ghế — 03/12/2026

Bỏ ô Số khách khỏi bước Hành trình của LiveBusSurface theo UI đã chốt. FUTA search có passengers tùy chọn, mặc định 1; MiMi tìm chuyến còn ít nhất một chỗ, cho chọn từ 1 đến 5 ghế, hold/quote gửi count bằng số ghế thực tế. Context AI công bố count theo ghế đã chọn, giữ count yêu cầu bằng lời làm gợi ý nhóm ghế khi chưa chọn. Bản nháp cũ giữ tối đa 5 ghế hợp lệ. Không buộc quay về Hành trình để tăng số chỗ.

Đã kiểm trình duyệt với API thật: form không có ô Số khách, chọn hai ghế dù giá trị tìm ban đầu là 1, POST hold gửi count=2 và chuyển đúng bước Đón trả. Đã xem ảnh kết quả. npm run check đạt.


## Thiết kế lại Lịch cá nhân — 03/12/2026

Theo phản hồi người dùng về giao diện generic, padding và thiếu trải nghiệm thị giác, trang Lịch cá nhân được dựng lại theo nhận diện MiMi. Nút Thêm lịch gọn trong header, danh sách nhóm theo ngày có dấu ngày/tháng và trục thời gian, giờ bắt đầu nổi bật, giờ kết thúc gọn và hành động theo từng cuộc hẹn. Thêm bộ lọc chưa hoàn thành/đã xong, xác nhận xóa inline. Empty state dùng artwork mascot có sẵn và CTA tạo cuộc hẹn.

Form có header riêng, spacing 24px desktop/18px mobile và bố trí ngày bắt đầu/kết thúc hai cột trên desktop. Thay datetime-local bằng nhập ngày dd/mm/yyyy và giờ HH:mm, bộ chọn tháng/ngày tiếng Việt theo tuần bắt đầu thứ Hai, ngày đang chọn/hôm nay, Escape trả focus về nút mở. Mobile picker nằm trong luồng cuộn để tránh bottom navigation che. Thời gian vẫn gửi ISO có timezone tới API. Kiểm ngày không tồn tại, giờ 24h, giờ kết thúc sau bắt đầu và lỗi từ backend.

Đã xem ảnh 1440px, 390px và 320px với reduced motion. Sửa thêm padding mobile và picker bị che ở vòng tự review. Hai ca trình duyệt với API thật đạt, gồm tạo/sửa/xóa lịch, mở/đóng picker, focus Escape, lỗi khoảng giờ, hiển thị lọc hoàn thành và không tràn ngang. npm run check đạt. Chưa kiểm screen reader thực tế.


## Lịch trong companion — 03/12/2026

Sửa thẻ việc trong card tím theo ảnh người dùng: dùng nền sáng để tên/ngày/giờ có tương phản rõ, ngày dd/mm/yyyy và giờ HH:mm chia hai dòng ngắn có icon, bỏ giây và không lặp ngày kết thúc cùng ngày. Checkbox căn với tên, sửa/xóa ở hàng thao tác riêng phía dưới, padding 14px và divider nhẹ. Bỏ câu mô tả lưu tài khoản thừa. Giữ tên truy cập cho sửa/xóa và hành vi hoàn thành.

Đã xem render desktop sau khi cuộn tới danh sách. Test API thật tạo/sửa/hoàn thành/xóa trong companion đạt, npm run check đạt.


## Trạng thái chờ phản hồi MiMi — 03/12/2026

Đã kiểm code backend: STT/TTS warmup chạy nền, request đầu có thể chờ worker nạp xong. UI Calling và companion dùng waitingMessage chung để báo kết nối/mở micro và khi xử lý trên 2,5 giây. Copy chậm là “Bạn đợi MiMi xíu nha, mình đang xử lý yêu cầu…”; giai đoạn chờ audio là “MiMi đang chuẩn bị giọng nói, bạn đợi xíu nha…”. Không hứa thời gian hoàn tất hoặc suy mọi chậm trễ là nạp model. Hết chờ khi có text (trừ lúc chuẩn bị audio), audio bắt đầu, hủy, lỗi hoặc ngắt phiên. Nội dung trả lời đang có vẫn đọc được.

Kiểm trình duyệt với account API thật và WebSocket có độ trễ điều khiển đạt: hiện kết nối, chờ trên ngưỡng, tự hết khi có phản hồi và sau bấm Dừng. Đã xem ảnh companion trạng thái chờ. npm run check đạt. Chưa đo lại độ trễ với mic người thật trong thay đổi này.


## Giữ phiên mic qua lỗi tạm thời — 03/12/2026

Sửa useAiAssistant: onNotice và lỗi STT/TTS không xóa ý định gọi của người dùng; sau lượt lỗi hoặc timeout tiếp tục nghe với khoảng nghỉ 2 giây. Lỗi phát tiếng của browser chỉ báo, chờ xử lý lượt hiện tại hoàn tất. WebSocket kết nối lại với backoff tối đa 15 giây mỗi lần, giữ cuộc gọi khi reconnect, không replay yêu cầu dịch vụ cũ. Đổi tài khoản, hết xác thực, thao tác dừng/kết thúc hoặc lệnh kết thúc cuộc gọi của người dùng vẫn dừng mic. Bị chặn quyền mic giữ phiên và báo lỗi, không tự yêu cầu quyền liên tục.

Các lượt thu vẫn có giới hạn 29 giây và tạm nhả mic lúc xử lý/phát tiếng, sau đó tự nghe lượt tiếp theo. Không thay thành thu liên tục khi đang TTS. Test Chrome mic ảo và WebSocket điều khiển đã qua STT_BUSY, TTS_FAILED, một lượt phản hồi, ngắt WebSocket và tự kết nối/nghe lại, sau user kết thúc không mở lại. Cả ca chờ phản hồi trước đó vẫn đạt. npm run check đạt. Chưa chạy lại bằng mic người thật trong lượt sửa này.


## Sửa layout Highlands live — 03/12/2026

Ảnh sản phẩm từ sandbox chưa có ràng buộc kích thước trong productArt, khiến ảnh tràn xuống tên/giá và qua thẻ kế tiếp. Thêm khung có chiều cao rõ, overflow hidden, img block 100%/object-fit cover và bo góc, bỏ inline contain để CSS kiểm soát khung. Desktop dùng khung ảnh 160–220px, mobile giữ thẻ ngang với ảnh cao 104px. Ảnh nhận diện trong editor được cố định 80px và crop gọn.

HighlandsLiveEditor có modifier liveEditor riêng: các nhóm tùy chọn xếp theo hàng, mỗi nhóm ba cột desktop/hai cột mobile, không chia lượng đá/đường vào hai cột lệch chiều cao của editor fixture. Giữ giá, lựa chọn và callback nghiệp vụ hiện có. Dialog vẫn cuộn tự nhiên tới số lượng/ghi chú/nút lưu; mobile dùng box sizing đúng chiều ngang.

Đã kiểm bằng Chrome và API sandbox thật tại 1440x900, 390x844, 320x844: ảnh nằm trong thẻ và không giao vùng tiêu đề, không cuộn ngang, mở tùy chỉnh, cuộn tới nút lưu, đóng bằng Hủy. Đã xem ảnh menu desktop, editor desktop và cuối editor mobile. npm run check đạt.


## Địa chỉ giao Highlands — 03/12/2026

Theo yêu cầu bỏ nút lấy vị trí hiện tại tại bước nhận món, delivery tự chọn địa chỉ mặc định đã lưu (hoặc địa chỉ đầu tiên). Địa chỉ gốc chỉ đọc, có select để chuyển địa chỉ đã lưu, thêm ô Thông tin bổ sung cho tầng/phòng/hướng dẫn. Payload kết hợp địa chỉ gốc với bổ sung và giữ tọa độ gốc; sửa bổ sung không xóa tọa độ như trước. API sandbox vẫn cần tọa độ để kiểm vùng giao, địa chỉ thiếu vị trí có hướng dẫn cập nhật trong Cá nhân hoặc nhận tại quán.

Test trình duyệt/API thật đạt: tự điền địa chỉ, không còn nút GPS, thêm phòng 201 gửi lên cart, latitude/longitude giữ nguyên và chuyển được sang menu. Đã xem ảnh phần nhận món. npm run check đạt.
# Chốt rạp/phim chuyển bước — 03/12/2026

Giữ bố cục đã duyệt, sửa hành vi: chọn rạp mở picker phim; chốt cả rạp/phim mở picker suất, kể cả chọn lại ID hiện tại hoặc tool gửi step Rạp cũ. Chỉ xác nhận sau UI ACK và snapshot đúng bước. Đã xem artifacts/ui/cinema-live-navigation-times.png từ browser thật: Quốc Thanh + Mẹ Mìn, bước3 Suất, hôm nay03/12 được chọn, suất18:15 hiển thị, chưa tự chọn suất/ghế. Replay test lặp ID và quay lại bước trước đạt. Backend306 pass1skip, npm run check đạt; chưa kiểm mic người thật.

# Khôi phục bố cục FUTA cũ trên API sandbox — 03/12/2026

LiveBusSurface khôi phục cấu trúc timelineStop/travelTime/arrival mà CSS cũ yêu cầu; giờ đi/đến, tuyến, thời lượng không còn bị đặt nhầm vào cột marker22px. Giữ giá/chỗ trống và nhà xe/nút chọn ở các vùng cũ. Sơ đồ một tầng dùng một cột căn giữa và panel640px thay vì để trống nửa phải. Khôi phục legend, tổng tiền từ seat.price thật, nút tiếp tục; bỏ tab tầng dư khi xe chỉ có một tầng. Mobile320 có ô ghế rộng tối thiểu44px, cuộn dọc theo tác vụ. Không thay dữ liệu sơ đồ/sức chứa/hold/quote của đối tác.

Gợi ý AI desktop dùng ba card ngang; mobile card gọn với nút mũi tên44px, giữ tên truy cập Chọn phương án. Chọn gợi ý vẫn dùng inventory và luồng API hiện có. Đã xem render desktop1440/mobile390/320 cho danh sách và xe45 chỗ, xem thêm panel gợi ý qua Calling. Hai test API/UI FUTA restores/FUTA derives đạt, kiểm layout/độ rộng ghế/căn giữa, chọn hai chỗ tạo hold count2 thật. Test DeepSeek thật FUTA đạt: mở từ Home, gợi ý một chỗ, chọn phương án bằng nút trên mobile. npm run check đạt. Ảnh artifacts/ui/futa-*-restored-*.png. Chưa kiểm mic người thật.

# Gợi ý VIP phía phải — 03/12/2026

Giữ bố cục sơ đồ và ghế đang chọn. Card phương án nêu loại VIP và “Phía phải sơ đồ”, đọc từ constraint/lựa chọn inventory thật; hết cụm phù hợp hiện thông tin đúng bộ lọc. Đã xem screenshot mobile390 artifacts/ui/cinema-vip-right-mobile.png: E9–E10/F9–F10/E7–E8, card không bị cắt chữ, H3 vẫn được chọn và hiển thị hai chỗ. Kiểm thuật toán phía phải loại ghế giữa/trái, khác loại và occupied; không fallback giữa phòng khi hết chỗ. DeepSeek thật qua Calling nhận nguyên câu người dùng; không kiểm mic người thật. Backend297 pass1skip, npm run check đạt.

# Gợi ý ghế đôi theo ngữ cảnh — 03/12/2026

Giữ bố cục sơ đồ đã duyệt. Phương án ghế bổ sung nhãn “Ghế đôi · 2 người · Hàng H” từ ô couple capacity=2 đang trống; badge/phương án đánh số theo một ô đôi. Kiểm render panel desktop và mobile390 tại artifacts/ui/cinema-couple-desktop.png, cinema-couple-mobile.png: ba phương án đọc được, ô đôi được viền theo số, chưa chọn ghế khi mới gợi ý. DeepSeek + sandbox API kiểm nguyên câu đi với người yêu, tiếp tục chọn phương án số một và hiển thị hai chỗ. npm run check đạt, backend277 pass1skip. Bài UI fixture cũ cần đăng nhập chưa qua ở1440/390; không tuyên bố toàn bộ bộ UI đã đạt. Không kiểm mic người thật.

# Nghiên cứu luồng đặt vé phim và vé xe của MiMi

Ngày đối chiếu: 30/11/2026, Asia/Ho_Chi_Minh. Phạm vi: nghiệp vụ, luồng UI, ràng buộc dữ liệu và cách dùng chung giữa thao tác thủ công với AI. Đây là đặc tả đề xuất để triển khai, không phải tuyên bố các luồng mới đã hoạt động.

**Cập nhật FE preview:** theo yêu cầu tiếp theo, đã dựng các bước UI phim/FUTA bằng catalog mẫu cục bộ, gồm chi nhánh, ngày/suất, ghế/giá/hạng, bắp nước, chọn chỗ không count trước, bộ lọc, đón/trả, liên hệ và kết quả thanh toán mô phỏng. Trang thủ công và Calling dùng cùng surface/draft. Xem mục FE booking preview v2 trong [kiến trúc](architecture.md). Phần đối chiếu hiện trạng bên dưới là snapshot trước đợt dựng này; sandbox/API/tool contract mới vẫn chưa kết nối.

**Đính chính phạm vi theo người dùng:** sandbox đối tác đã dựng Cinestar, CGV, Lotte Cinema và Phương Trang FUTA Bus nhưng chưa push. Vì vậy các nhận xét về fixture/code bên dưới chỉ áp dụng cho bản MiMi đang có trong workspace, không kết luận sandbox đối tác chưa có các hệ thống này. Khi có source sandbox, đối chiếu hợp đồng dữ liệu/API thực tế trước khi sửa adapter hoặc dựng thêm catalog. Vé xe lấy FUTA làm đối tác nghiệp vụ chính; Vexere/MoMo là nguồn tham khảo UX, không phải nhà xe cần mô phỏng.

## 1. Bằng chứng và giới hạn nghiên cứu

| Nguồn | Điều xác minh được | Giới hạn |
| --- | --- | --- |
| [Cinestar — đặt vé nhanh](https://cinestar.com.vn/) | Có lối chọn rạp, phim, ngày và suất | Không thực hiện giao dịch |
| [Cinestar — quy định và chính sách](https://cinestar.com.vn/quy-dinh-va-chinh-sach/) | Quy trình gồm suất, loại/số lượng vé, ghế, đồ ăn tùy chọn, kiểm tra và thanh toán; quy tắc bán vé phụ thuộc rạp/suất | Điều khoản không chứng minh từng màn hình đang render thế nào |
| [Cinestar — FAQ](https://cinestar.com.vn/faqs/) | Có nhập thông tin liên hệ và gửi thông tin vé sau thanh toán | Không đồng nhất FAQ ngắn với toàn bộ quy trình |
| [Cinestar — danh mục phim](https://cinestar.com.vn/movie) | Phân biệt phim đang chiếu và sắp chiếu | Không lấy danh sách phim/giá hiện tại làm fixture tự động |
| [Lotte — điều khoản sử dụng](https://www.lottecinemavn.com/LCHS/Contents/etc/terms-of-use.aspx) | Nội dung được công cụ tìm kiếm lập chỉ mục mô tả hai lối theo phim/theo rạp, chọn ghế và bắp nước, kiểm tra tổng tiền, thanh toán và nhận vé | Trang danh mục người dùng gửi và trang điều khoản trả 403 khi mở trực tiếp; chưa kiểm tra UI tương tác |
| [CGV — website](https://www.cgv.vn/) | Đã thử truy cập website và các trang FAQ/điều khoản | Timeout; chưa đủ bằng chứng để khẳng định thứ tự màn, thời gian giữ chỗ, giới hạn vé, loại ghế của từng chi nhánh trên bản hiện hành |
| [MoMo — hướng dẫn mua vé phim](https://www.momo.vn/hoi-dap/cach-mua-ve-xem-phim) và [trang CGV trên MoMo](https://www.momo.vn/cinema/rap/cgv/cgv-vincom-bac-tu-liem-2) | Tham chiếu cho nền tảng tổng hợp: tìm theo phim hoặc rạp, chọn suất/chỗ, bắp nước tùy chọn, kiểm tra và thanh toán | Là kênh MoMo, không thay thế chứng cứ về UI website riêng của CGV |
| [Vexere — hướng dẫn chính thức](https://vexere.com/vi-VN/huong-dan-thanh-toan-tren-website.html) | Tìm theo nơi xuất phát/nơi đến/ngày; có lọc và sắp xếp; tiếp đến chỗ, đón/trả, hành khách rồi thanh toán | Không đi qua giao dịch thật |
| [Vexere — hướng dẫn đặt/hủy](https://blog.vexere.com/huong-dan-dat-ve-huy-ve-online-tai-vexere/) | Một số nhà xe không hỗ trợ chọn vị trí thì chọn số lượng; có trung chuyển cần địa chỉ; bước kiểm tra trước thanh toán | Không áp mọi trường hợp ngoại lệ cho mọi nhà xe |
| [MoMo — tìm vé xe](https://www.momo.vn/ve-xe), [hướng dẫn chọn chỗ](https://www.momo.vn/hoi-dap/toi-co-the-chon-cho-ngoi-khi-dat-ve-xe-khach-tren-vi-momo-khong), [hướng dẫn đặt vé xe](https://www.momo.vn/hoi-dap/cach-mua-ve-xe-khach-qua-vexere) | Điểm đi/đến/ngày ở bước tìm kiếm; chọn chuyến, chỗ và điểm đón/trả trong luồng đặt | FAQ là bản tóm tắt, không đủ để kết luận không có các bước trung gian |

Các thiết kế dưới đây là quyết định đề xuất cho MiMi, không phải bản sao hay mô tả đã xác minh của cả năm dịch vụ. Chưa có hợp đồng API với các đối tác; quyền bán vé, bắp nước, giữ chỗ, dữ liệu hành khách và chính sách đổi/hủy phải do adapter/capabilities của từng đối tác quyết định khi tích hợp.

## 2. Những điểm đang sai hoặc thiếu trong MiMi

Đối chiếu trực tiếp các file dưới đây, không suy ra từ screenshot:

| Hiện trạng | Hệ quả | Vị trí |
| --- | --- | --- |
| Fixture MiMi trong workspace chỉ có ba tên chi nhánh Cinestar, chưa phản ánh sandbox ba hệ thống mà người dùng đã dựng nhưng chưa push | Cần đối chiếu và nối đúng catalog/adapter sandbox; không dựng lại hoặc kết luận sandbox thiếu CGV/Lotte | `fixtures/services.json` |
| Booking phim chỉ có movieId/theater/time/seats | Thiếu ngày, session ID, phòng/định dạng/ngôn ngữ, giá theo ghế và bắp nước | `frontend/src/features/cinema/types.ts` |
| Màn phim thủ công đưa cùng danh sách giờ cho mọi lựa chọn, mặc định sẵn phim/rạp/suất | Có thể trông như đã chọn dù người dùng chưa quyết định, không phản ánh lịch của từng chi nhánh/ngày | `frontend/src/pages/cinema/CinemaPage.tsx`, `frontend/src/app/App.tsx` |
| Màn ghế thủ công dùng reservedSeats chung; AI dùng cinemaSessions theo phim/rạp/giờ | Hai cách đặt có thể cho kết quả ghế trống khác nhau | `frontend/src/pages/cinema/SeatsPage.tsx`, `frontend/src/mocks/cinemaSessions.ts`, `frontend/src/pages/voice/VoicePage.tsx` |
| Giá phim tính số ghế × một đơn giá; checkout mặc định Hôm nay, Phòng 02, 2D | Thông tin trên UI không phải thuộc tính của suất thực sự được chọn | `frontend/src/pages/checkout/CheckoutPage.tsx` |
| Chưa có bước bắp nước của rạp | Thiếu bước tùy chọn trước kiểm tra/thanh toán; không được dùng menu Highlands thay thế | Cinema flow và fixture |
| Xe yêu cầu count ở bước tìm, khóa thêm ghế khi đủ count, review đòi seats.length === count | Trái với trải nghiệm chạm bao nhiêu ghế lấy bấy nhiêu của nhà xe cho chọn vị trí | `frontend/src/features/bus/BusTaskSurface.tsx` |
| Xe chưa có filter/sort, chọn điểm đón/trả và địa chỉ trung chuyển; location lưu cố định | Chưa thể kiểm tra được chuyến đi đầy đủ | Cùng file trên |
| Loại xe ghi 22 phòng/34 chỗ nhưng dùng một sơ đồ 12 vị trí | Hình dung sai cấu trúc xe và số chỗ | `fixtures/services.json`, `frontend/src/features/bus/catalog.ts` |
| Tool/schema AI và DTO backend chưa có chain/branch/session, hạng ghế, concession hoặc pickup/dropoff | Chỉ sửa FE sẽ khiến AI và backend không biểu diễn được luồng mới | `frontend/src/shared/lib/uiActions.ts`, `backend/mimi/ui_actions.py`, `backend/mimi/tools.py`, `backend/mimi/business/dto.py` |

Backend hiện có API nghiệp vụ local và quote/ledger sandbox nhưng FE vẫn localStorage. Không coi backend đã nối FE hay đã giữ chỗ đối tác. Đây là các thiếu hụt nghiệp vụ của prototype, không phải lỗi được giải quyết chỉ bằng CSS.

## 3. Luồng vé phim đề xuất

MiMi tổng hợp **ba hệ thống Cinestar, CGV, Lotte**, mỗi hệ thống có nhiều chi nhánh. “CGV” và “CGV tại một địa điểm cụ thể” là hai cấp dữ liệu khác nhau.

```mermaid
flowchart LR
  A[Hệ thống và chi nhánh] --> B[Phim]
  B --> C[Ngày và suất chiếu]
  C --> D[Loại vé và ghế]
  D --> E[Bắp nước tùy chọn]
  E --> F[Thông tin và kiểm tra]
  F --> G[Thanh toán]
  G --> H[Kết quả và vé]
```

### Chọn hệ thống/chi nhánh

- Một màn gồm khu vực, ba lựa chọn hệ thống và danh sách chi nhánh của hệ thống đã chọn. Chọn đúng một hệ thống/chi nhánh trước khi đặt. Không mặc định thành người dùng đã chọn hệ thống đầu tiên.
- Chi nhánh hiện tên, địa chỉ và khả năng có lịch phù hợp. Khoảng cách chỉ hiện khi đã có vị trí đủ tin cậy; không tự mở GPS.
- Cho tìm theo tên/địa điểm. Lưu chi nhánh gần đây làm gợi ý, không tự xác nhận hộ.

### Chọn phim và trạng thái đang/sắp chiếu

- Đường đặt mặc định theo chi nhánh như người dùng yêu cầu. Tại đây danh sách ưu tiên phim có lịch ở chi nhánh đó; không đưa toàn catalog như thể phim nào cũng đặt được tại mọi nơi.
- Home vẫn có khu khám phá phim đang chiếu/sắp chiếu. Nếu bắt đầu từ poster, giữ phim là lựa chọn mong muốn, sau đó chọn hệ thống/chi nhánh có lịch, không bắt chọn lại phim đã biết.
- “Đang chiếu/sắp chiếu” là trạng thái phát hành; “có suất bán được” là trạng thái bán vé. Phim sắp chiếu có suất mở bán trước vẫn đặt được. Phim đang chiếu nhưng chi nhánh/ngày đó không có lịch thì không tạo giờ giả.
- Chưa mở bán: xem thông tin/trailer nếu có, nhãn rõ; CTA đặt chỉ khả dụng khi có suất. Nếu chưa có tính năng nhắc lịch thì không đưa nút nhắc không hoạt động.
- Poster, tên, thời lượng, phân loại tuổi là thông tin chọn phim. Định dạng và phụ đề/lồng tiếng thuộc suất, không chỉ thuộc phim.

### Chọn ngày, suất và vé/ghế

- Ngày phải là trường thật, không gắn cứng Hôm nay. Nhóm suất theo ngày, định dạng, ngôn ngữ; giờ gắn sessionId, phòng, giá/còn chỗ từ catalog.
- Suất hết chỗ/đã đóng bán có trạng thái riêng. Hết giờ bán online không đồng nghĩa được phép chọn rồi thanh toán sau.
- Phân biệt **loại vé** (người lớn/trẻ em/ưu đãi có điều kiện), **hạng ghế** (thường/VIP/đôi theo phòng), **vị trí ghế** (D4…). Không đưa hạng hội viên VIP thành hạng ghế.
- Có thể cho chọn hạng/giá rồi vị trí trong cùng màn. Không bắt mọi rạp đi qua một màn chọn loại vé nếu đối tác cho chọn trực tiếp trên sơ đồ. Quy tắc số lượng vé theo loại phải khớp ghế khi đối tác yêu cầu.
- Ghế đơn, ghế đôi và phòng đặc biệt là tài nguyên có cấu trúc riêng; cần biết một đơn vị chọn chứa bao nhiêu chỗ và cách tính tiền, không giả định mọi ô đều một người/một giá.
- Chỉ hiển thị loại ghế/phòng thực sự có ở suất đó. Giới hạn vé, quy tắc ghế đôi/ghế lẻ, hạn giữ chỗ phải cấu hình theo đối tác; không tự áp một con số cho cả ba chuỗi.

### Bắp nước, thông tin và thanh toán

- Bắp nước là bước tùy chọn có “Bỏ qua”; menu/giá/tùy chọn theo chi nhánh và kênh được hỗ trợ. Không tự chọn combo hoặc mang combo giữa hai hệ thống rạp.
- Thông tin nhận vé: tên, điện thoại, email theo yêu cầu kênh; điền sẵn từ hồ sơ, cho sửa riêng đơn. Không buộc cập nhật toàn bộ hồ sơ để sửa người nhận một vé.
- Review hiện hệ thống, chi nhánh/địa chỉ, phim, ngày/giờ, định dạng/ngôn ngữ, ghế/hạng, bắp nước, thông tin nhận, chi tiết tiền và chính sách áp dụng. Có Sửa ở từng nhóm.
- Tách xác nhận lựa chọn, khởi tạo thanh toán, kết quả thanh toán và kết quả phát hành vé. Không hiện vé/QR hợp lệ chỉ vì người dùng bấm nút hoặc trình duyệt quay về từ cổng thanh toán.
- Countdown chỉ dùng khi có hold thật từ provider; bản demo phải ghi đúng phạm vi mô phỏng. Không dùng mặc định đồng hồ đếm giả để gây áp lực.

## 4. Luồng vé xe đề xuất

Đối tác sandbox là **Phương Trang FUTA Bus**, theo xác nhận của người dùng. Luồng dưới đây là đề xuất tổng quát tham khảo Vexere/MoMo; sơ đồ xe, điểm đón/trả, trung chuyển, thông tin hành khách và quy tắc giá phải đối chiếu source sandbox FUTA và nguồn FUTA trước khi chốt triển khai. Các tên MiMi Express/MiMi Limousine trong fixture workspace hiện tại không phải tên nhà xe mục tiêu.

```mermaid
flowchart LR
  A[Điểm đi - đến và ngày] --> B[Chuyến và bộ lọc]
  B --> C[Ghế hoặc giường]
  C --> D[Điểm đón và trả]
  D --> E[Thông tin hành khách]
  E --> F[Kiểm tra và thanh toán]
  F --> G[Kết quả và vé]
```

### Tìm và chọn chuyến

- Form tìm chỉ cần điểm đi, điểm đến, ngày. Có đổi chiều tuyến; không ép chọn số người trước. “Điểm đi/đến” để tìm tuyến khác với “điểm đón/trả” cụ thể của chuyến đã chọn.
- Gợi ý địa danh có cấp tỉnh/thành, quận/huyện hoặc bến theo catalog, dùng ID để tránh trùng tên. Không suy mọi địa danh trong câu thành điểm đến.
- Bước kết quả có thanh hành trình/ngày để sửa nhanh; filter thiết yếu: giờ đi, nhà xe, loại xe, khoảng giá; sort: đề xuất, sớm nhất, giá tăng. Lọc xong không có kết quả khác với tuyến không có chuyến.
- Card chuyến cho so sánh nhà xe, loại xe, giờ xuất phát/đến dự kiến, thời lượng, địa điểm chính và giá từ. Giá theo chỗ nằm trong sơ đồ nếu có chênh lệch; không chỉ nhân một giá thấp nhất cho mọi vị trí.
- Tiện ích/đánh giá chỉ có khi có dữ liệu, không điền số sao giả. Hết chỗ vẫn có trạng thái; chuyến qua đêm hiện ngày đến +1 rõ ràng.

### Chọn chỗ, đón/trả, liên hệ

- Nhà xe cho chọn vị trí: chạm để chọn/bỏ ghế hoặc giường; số lượng vé suy ra từ lựa chọn. Không khóa ghế thứ hai vì trước đó form mặc định một người.
- Nếu AI được yêu cầu hai chỗ thì số hai là mục tiêu gợi ý cho AI; người dùng vẫn có thể sửa số chỗ thủ công. Bản review dùng số chỗ thực tế, không giữ một count tách rời gây mâu thuẫn.
- Ngoại lệ nhà xe không cho chọn vị trí: hiện rõ “Nhà xe sắp xếp chỗ”, khi đó mới chọn số lượng. Vexere có nêu ngoại lệ này; không mô phỏng như ghế đã xác định.
- Sơ đồ lấy từ chuyến/loại xe: tầng trên/dưới, cabin/giường/ghế và lối đi. Tên loại xe và cấu trúc sơ đồ phải khớp; không dùng 12 ô chung cho mọi xe.
- Sau chỗ là điểm đón và điểm trả hợp lệ của chuyến. Hiện địa chỉ, giờ tại điểm đón, phí nếu có, ghi chú. Giờ xuất bến có thể khác giờ đón tại điểm người dùng chọn.
- Trung chuyển cần chọn dịch vụ được nhà xe hỗ trợ rồi nhập địa chỉ trong vùng phục vụ; không coi địa chỉ nhà bất kỳ là điểm đón nhà xe chấp nhận.
- Liên hệ: tên, điện thoại, email theo yêu cầu provider; dữ liệu từng hành khách chỉ hỏi khi nhà xe yêu cầu. Người đặt, người đi và chủ hồ sơ có thể khác nhau.
- Review gồm chuyến/ngày, số và mã chỗ, đón/trả + giờ/địa chỉ, thông tin liên hệ, tổng tiền/phí, chính sách hủy và ghi chú lên xe. Bảo hiểm/dịch vụ thêm phải chủ động chọn nếu hỗ trợ.

## 5. UI và AI dùng chung một nghiệp vụ

Người dùng có thể nói hoặc bấm vào cùng một booking draft; khác cách nhập nhưng không được có hai bộ quy tắc/nguồn ghế riêng.

| Tình huống | Hành vi cần có |
| --- | --- |
| “Tối mai xem phim ở CGV” | Ghi nhu cầu hệ thống/ngày, hỏi chi nhánh hoặc đưa các chi nhánh phù hợp; chưa tự chọn phim/suất/ghế |
| “Đặt hai vé phim X, Cinestar Quốc Thanh, sau 20h” | Xác định phim/chi nhánh/ngày khi đủ rõ; sau 20h là điều kiện lọc, chưa phải chọn một suất cụ thể |
| “Bạn chọn suất rẻ nhất sau 20h, hai ghế liền nhau” | Dùng catalog hợp lệ để đề xuất hoặc cập nhật draft theo quyền đã giao, nêu lựa chọn đã áp dụng; chưa mua/giữ chỗ thật chỉ từ UI |
| “Hai vé đi Đà Lạt ngày mai” | Tách nhu cầu số chỗ khỏi state ghế, hỏi điểm đi còn thiếu; không mặc định xuất phát TP.HCM chỉ vì fixture hiện có |
| “Đón gần nhà” | Xác nhận địa chỉ/vùng cần tìm theo quyền dữ liệu; đối chiếu điểm được hỗ trợ, không phát minh điểm đón |
| Người dùng vừa đổi chuyến bằng tay trong lúc AI đang trả lời | Bỏ patch revision cũ; không ghi đè lựa chọn mới |
| User đã nhập số điện thoại | Prefill/validate tại ứng dụng; không cần đưa toàn hồ sơ và dữ liệu liên hệ vào prompt chỉ để điều khiển UI |
| Chưa đủ dữ liệu để thanh toán | Chỉ rõ mục thiếu trong vùng tác vụ, không chỉ trả lời trong chat rồi mở review rỗng |

Hướng triển khai: controller/state machine ở feature được cả page thủ công và VoicePage dùng lại; AI tools phát lệnh domain có ID và expectedRevision. UI validate theo schema/capabilities rồi trả ack chứa state đã áp dụng. Lời MiMi dựa trên ack, không dựa trên ý định tool chưa thành công. Giữ phiên và draft khi đổi cách nhập. Một lần hủy phiên AI không tự xóa draft đặt vé.

Các lớp cần nâng cùng nhau: catalog/adapter → booking state + transitions/guards → domain UI → tool schema/parser/executor → quote/DTO/snapshot. Không chỉ thêm trường ở UI hoặc nới enum step của tool rồi coi nghiệp vụ đã hỗ trợ.

## 6. Quy tắc sửa lựa chọn và lỗi

| Thay đổi | Làm mất hiệu lực | Giữ lại khi còn phù hợp |
| --- | --- | --- |
| Hệ thống/chi nhánh rạp | Suất, bản đồ/ghế, báo giá; bắp nước phải kiểm tra lại phạm vi | Nhu cầu phim/ngày, liên hệ |
| Phim/ngày/suất | Ghế, loại vé phụ thuộc suất, quote/hold cũ | Chi nhánh, liên hệ; combo chỉ giữ nếu catalog mới cho phép |
| Tuyến/ngày xe | Chuyến, ghế, đón/trả, quote | Liên hệ và sở thích tìm kiếm |
| Chuyến xe | Ghế và điểm đón/trả không tương thích | Tuyến/ngày, liên hệ |
| Số ghế thực tế | Tổng tiền, trạng thái quote | Chuyến và đón/trả khi vẫn hợp lệ |
| Điểm đón/trả hoặc trung chuyển | Giờ/phí liên quan và quote | Chỗ và liên hệ khi không bị provider vô hiệu hóa |

Quay lại một bước để xem không tự xóa dữ liệu. Chỉ invalidate khi trường đầu vào thực sự thay đổi; nói rõ lựa chọn nào cần chọn lại. Không silently thay chi nhánh/chuyến/địa chỉ để tạo ra kết quả.

Các trạng thái bắt buộc: loading, không có catalog/kết quả, hết chỗ, đóng bán, giá đổi, hold hết hạn nếu có, mất kết nối, thanh toán chờ/không rõ kết quả/thất bại, thanh toán đã xong nhưng vé đang xử lý. Không retry tạo giao dịch mới khi chưa rõ giao dịch cũ; dùng idempotency và trạng thái server khi tích hợp.

## 7. Mô hình dữ liệu và phạm vi mô phỏng

- Phim: chain → branch → auditorium → session(date/time/format/language/movie) → seat layout + seat categories + fare rules; concession catalog theo chi nhánh/kênh.
- Xe: location → route/date → trip/operator/vehicle layout → seat inventory + per-seat fare → pickup/dropoff/transfers.
- Draft lưu ID lựa chọn, quote/version, bước và nhu cầu chưa đáp ứng. Order lưu snapshot bất biến và trạng thái phát hành/thanh toán riêng; thay hồ sơ không sửa vé cũ.
- Quy tắc adapter: max tickets, supported seat types, seat selection mode, required contacts, cutoff, cancellation, concessions, hold capability. Không biến chính sách của một hãng thành hằng số toàn ứng dụng.
- Fixture phải có đủ ba hệ thống rạp, nhiều chi nhánh, ngày/suất khác nhau, ghế/giá/hạng khác nhau, phim có/không lịch; xe có nhiều layout, điểm đón/trả và trường hợp không chọn trước chỗ.
- Giá, tồn kho, branch sample và giao dịch demo đều gắn phạm vi rõ; không scrape nội dung rồi công bố là tồn kho đối tác hoặc phát hành vé thật.

## 8. Bố cục sản phẩm cần giữ

Giữ header nút back tròn + tiêu đề như người dùng đã chốt. Giữ card tím MiMi ở cột phải các màn dịch vụ thủ công desktop; nội dung tác vụ bên trái, không dùng thêm banner giới thiệu. Bước hiện tại chỉ có các quyết định liên quan, tóm tắt lựa chọn cũ có nút Sửa. Mobile theo thứ tự đọc, form dài cuộn; submit sau thông tin cần kiểm tra, không overlay lên ghế/form. Không ép một bộ chọn rạp/phim/giờ/ghế/bắp nước/thanh toán lên cùng một màn chỉ để giảm số bước.

## 9. Thứ tự triển khai và tiêu chí nghiệm thu

1. Khi sandbox được push, đối chiếu source/hợp đồng Cinestar/CGV/Lotte/FUTA đã dựng; dùng catalog/IDs/capabilities và session/trip quote thực tế của sandbox, không tạo một bộ đối tác song song từ fixture MiMi cũ. Bỏ dữ liệu giờ/phòng/đón cố định đang trình bày như lựa chọn thật.
2. Dựng controller chung và migration draft cũ. Draft không đủ mapping trở thành nhu cầu cần xác nhận lại, không tự map Cinestar cũ sang CGV/Lotte.
3. Cinema: hệ thống/chi nhánh → phim/ngày/suất → vé/ghế → combo → liên hệ/review. Bus: tìm → lọc chuyến → chạm chỗ → đón/trả → liên hệ/review.
4. Nâng schema FE/backend/tools đồng bộ, giữ guard và revision. Cả thủ công và AI đọc cùng controller và inventory.
5. Hoàn thiện quote/payment/result sandbox trước khi tích hợp partner thật. Không tự quảng bá tính năng đối tác chưa có.

Nghiệm thu bằng các kịch bản:

- Chọn mỗi hệ thống trong ba hệ thống, rồi đúng chi nhánh; không lẫn phim/suất/ghế/combos của hệ thống khác.
- Cùng session, thao tác tay và AI có cùng tồn ghế, giá, lỗi và review; đổi ngày/suất xóa đúng ghế không hợp lệ.
- Phim sắp chiếu có suất mở bán được chọn; phim đang chiếu không có lịch không sinh giờ giả.
- Kiểm tra ghế thường/VIP/đôi theo capability và giá; combo thêm/bỏ/đổi chi nhánh; liên hệ sai có lỗi inline và focus.
- Xe chạm hai/ba ghế tự ra số vé tương ứng; không cần count trước; chọn tầng/layout đúng loại xe; case nhà xe tự xếp chỗ có UI khác.
- Lọc chuyến không kết quả có xóa lọc; đổi tuyến/ngày không giữ ghế hoặc điểm đón chuyến cũ.
- Kiểm tra giờ đón khác giờ xuất bến, chuyến qua đêm, phí trung chuyển và yêu cầu địa chỉ đúng phạm vi.
- Back/Sửa giữ dữ liệu phù hợp; chuyển tay ↔ AI không mất draft; patch cũ bị từ chối.
- Không tạo đơn trùng khi double-click/reconnect; pending/expired/giá đổi rõ; không có vé thật từ client tự đánh dấu thành công.
- Desktop/thấp/mobile: CTA/focus/nội dung cuối không bị che, card MiMi đúng vị trí đã chốt, không thu nhỏ toàn UI để ép fit.

Trước khi gọi đây là bản mô phỏng đúng riêng CGV/Lotte, cần bổ sung kiểm tra trực tiếp các màn bị chặn và tài liệu hợp đồng/capabilities của từng kênh; hiện đặc tả đã đủ để thống nhất mô hình chung và các chỗ cần sửa trong MiMi, chưa đủ để xác nhận chính sách riêng chưa truy cập được.

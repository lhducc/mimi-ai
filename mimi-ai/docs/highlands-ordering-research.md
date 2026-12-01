# Nghiên cứu order đồ uống trực tuyến và Highlands trong MiMi

Ngày rà soát: 01/12/2026. Giai đoạn nghiên cứu hoàn tất trước phát triển FE. Các mục nghiên cứu/đề xuất bên dưới được giữ làm căn cứ; tiến độ FE mới ghi riêng dưới đây.

## Tiến độ triển khai sau nghiên cứu — 01/12/2026

FE v2 đã dựng pickup/delivery, hai điểm nhận mẫu (Sala không giao và tạm hết Bạc xỉu), hai món với size/đá/độ ngọt mẫu, giỏ phân biệt cấu hình, contact/login, tính phí mẫu và lưu kết quả. Có UI hết món/không phục vụ khu vực, lỗi thanh toán, quay lại và khôi phục draft. Đường thêm tùy chọn, giá và cửa hàng nằm ở fixture, chưa phải contract đối tác. Menu chưa mở rộng trà/Freeze/topping hay nóng vì chưa có data/artwork phù hợp. Giao hàng hiện hỗ trợ khu vực TP.HCM theo lựa chọn mẫu, chưa định tuyến/GPS/tính bán kính hoặc ETA. Không gọi API, quán, shipper hoặc cổng thanh toán thật. Chi tiết controller AI và lưu draft xem architecture.md.

## 1. Phân biệt bằng chứng và đề xuất

- **Nguồn chính thức** xác nhận các khả năng/nghiệp vụ được nêu cụ thể dưới đây; không xem mọi kênh bán là một luồng giống nhau.
- **Đề xuất MiMi** là cách tổ chức sản phẩm/FE để hỗ trợ tác vụ. Không phải cam kết Highlands đang cung cấp mọi tùy chọn hay một API tương ứng.
- **Repo hiện tại** là demo local. API nghiệp vụ local đã có nhưng FE chưa nối; catalog/options/cửa hàng thực tế của sandbox Highlands chưa được cung cấp trong phiên này.
- Chưa đăng nhập/thao tác đặt đơn thật trên HighlandsĐi hoặc nền tảng giao hàng. Không đặt mua, không tạo tài khoản, không dùng đánh giá người dùng làm quy tắc nghiệp vụ.

## 2. Kết quả nghiên cứu nguồn chính thức

| Nguồn | Điều đã xác nhận | Hệ quả cho thiết kế MiMi |
| --- | --- | --- |
| [Highlands: cách đặt hàng](https://help.highlandscoffee.com.vn/hc/vi/articles/15863853848719-C%C3%A1ch-%C4%90%E1%BA%B7t-H%C3%A0ng-T%E1%BA%A1i-Highlands-Coffee) — trợ giúp cập nhật 27/04/2026 | Có đặt trước mang đi qua HighlandsĐi; giao hàng phụ thuộc vị trí/phạm vi cửa hàng và kênh giao. | Tách nhận tại quán và giao hàng. Không coi có địa chỉ là chắc chắn giao được. |
| [Highlands: dùng tại chỗ, mang đi, giao hàng](https://help.highlandscoffee.com.vn/hc/vi/articles/15863940086031-D%C3%B9ng-T%E1%BA%A1i-Ch%E1%BB%97-Mang-%C4%90i-V%C3%A0-Giao-H%C3%A0ng) | Hình thức phục vụ phụ thuộc cửa hàng, giờ và mô hình hoạt động. | Kiểm tra cửa hàng hỗ trợ phương thức đang chọn; dùng tại chỗ không tự suy ra có đặt bàn/giữ bàn. |
| [Highlands: điều khoản ứng dụng](https://www.highlandscoffee.com.vn/vn/dieu-khoan-va-dieu-kien-ap-dung-cua-ung-dung-highlands-coffee.html) — trang ghi cập nhật 19/12/2025 | Có lựa chọn kích thước S/M/L, đá/nóng trong quy trình thêm giỏ; kiểm tra trước xác nhận. Sau xác nhận đơn không còn sửa trực tiếp. Có điều kiện hủy riêng. | Render tùy chọn theo từng món, không mở tất cả lựa chọn cho mọi sản phẩm. Tách sửa giỏ trước đặt khỏi yêu cầu hủy sau đặt. Không chép thời hạn hủy thành quy tắc chung cho mọi kênh. |
| [Sapo FnB: nhóm lựa chọn](https://help.sapo.vn/tao-va-quan-ly-nhom-lua-chon-tren-ung-dung-sapo-fnb) | Nhóm size/đường/đá/topping có thể cấu hình tối thiểu/tối đa, chọn một/nhiều và giá cộng thêm. | Đây là mô hình F&B tham khảo, không phải bằng chứng topping của Highlands. FE cần nhận cấu hình nhóm tùy chọn, không hard-code cùng một form. |
| [GrabMerchant: tự chỉnh thực đơn](https://merchant.grab.com/vn-vn/blog/tuchinhsuathucdon) | Thực đơn, nhóm tùy chọn và giá do đối tác quản lý trong giới hạn nền tảng. | Giá/menu trong app phải là dữ liệu có phiên bản, không suy ra từ ảnh marketing hoặc giá của kênh khác. |
| [The Coffee House: điều khoản đặt đồ uống](https://thecoffeehouse.com/terms) | Có trường hợp ngoài vùng giao/hết món; quyền tự hủy phụ thuộc giai đoạn giao nhận. | Là nguồn đối chiếu nghiệp vụ đồ uống, không áp chính sách của thương hiệu này cho Highlands. UI cần trạng thái và hành động được phép theo đơn. |
| [The Coffee House: phí và thời gian giao](https://info.thecoffeehouse.com/pages/dieu-khoan-su-dung) | Phí thể hiện trên từng đơn; thời gian là dự kiến và có thể thay đổi. | Tách tiền món/phí/tổng; không hiển thị ETA như cam kết chắc chắn. Không sao chép mức phí hay mốc phút sang fixture Highlands. |
| [Highlands: hoàn tiền và vấn đề thanh toán](https://help.highlandscoffee.com.vn/hc/vi/articles/15863886449295-Ho%C3%A0n-Ti%E1%BB%81n-V%C3%A0-C%C3%A1c-V%E1%BA%A5n-%C4%90%E1%BB%81-Thanh-To%C3%A1n) | Thanh toán/hoàn tiền có hướng xử lý hỗ trợ riêng. | Thanh toán lỗi/chưa rõ kết quả cần đường kiểm tra, không mặc định tạo đơn khác hoặc khẳng định chưa bị trừ tiền. |

Lưu ý nguồn: các trang Highlands cũ, bản ngôn ngữ khác hoặc bản trích chỉ mục có thể ghi thời hạn hủy khác nhau. Không dùng con số hủy/hoàn tiền cứng cho MiMi trước khi có chính sách đúng kênh và hợp đồng sandbox. Không lấy website bán máy pha cà phê có tên gần giống The Coffee House làm nguồn cho chuỗi đồ uống. Nội dung tại `order.highlandscoffee.com.vn` quan sát được có cả hàng đóng gói/quà tặng; không dùng checkout bán lẻ đó để đại diện luồng ly đồ uống của HighlandsĐi.

## 3. Những điểm thiếu trong FE hiện tại

Đối chiếu `frontend/src/features/food/HighlandsTaskSurface.tsx`, `frontend/src/pages/food/FoodPage.tsx`, `fixtures/services.json`, `frontend/src/shared/lib/uiActions.ts`, `docs/backend-business.md`:

1. Menu fixture chỉ có hai món. Cart là `Record<productId, quantity>`, nên không biểu diễn được hai ly cùng món khác size hoặc công thức.
2. Đường/đá đang gợi ý nhập qua ghi chú chung toàn đơn. Không phân biệt ghi chú từng ly và hướng dẫn giao hàng; ghi chú không bảo đảm một lựa chọn có thể thực hiện.
3. Chỉ tới bước review mới chọn cách nhận; pickup dùng một quầy mẫu cố định, chưa có chi nhánh/menu theo chi nhánh. Delivery nhập chuỗi tự do thay vì địa chỉ tài khoản mà API local yêu cầu.
4. Phí 15.000đ là fixture hiện tại, không phải phí Highlands đã xác minh. Cần giữ cách gọi phí mẫu nếu tiếp tục dùng.
5. Khách chưa đăng nhập đang phải điền form trước khi bị yêu cầu đăng nhập. Contact dùng state trong component nên có nguy cơ mất chỉnh sửa khi đổi màn đăng nhập.
6. FoodPage chưa truyền `aiController` vào HighlandsTaskSurface, trong khi Calling có truyền. Chưa thể coi thủ công/AI đã cập nhật chung mọi trường.
7. Action AI hiện chỉ có productId/quantity/fulfillment/menu–review; chưa có store, cấu hình dòng món hoặc địa chỉ. Không chỉ thêm UI rồi tuyên bố AI hỗ trợ đủ.
8. Save hiện xóa cart/note/review nhưng method/location giữ riêng. Cần định nghĩa vòng đời một draft thống nhất, tránh lần đặt mới mang ngữ cảnh nhận món cũ ngoài ý muốn.
9. API local chỉ nhận productId/quantity, không lặp product, note tối đa 200, delivery cần addressId, pickup không nhận addressId. Chưa có contract nhận variants/options/store/slot; không tự gửi những trường đề xuất mới vào API này.
10. Đơn local chỉ saved/cancelled, paymentStatus not_started. Không có sự kiện xác nhận quán/pha chế/shipper/thanh toán thật; không tự diễn hoạt ảnh thành trạng thái đã được đối tác xác nhận.

## 4. Luồng đề xuất cho MiMi — chưa phải tính năng đã triển khai

### Nhận tại quán

Chọn **Nhận tại quán** → chọn cửa hàng → xem menu của cửa hàng → mở món và tùy chỉnh → thêm giỏ → kiểm tra giỏ → thông tin người nhận và kiểm tra đơn → thanh toán mô phỏng → lưu lựa chọn vào Ví.

### Giao hàng

Chọn **Giao hàng** → chọn/nhập địa chỉ nhận → xác định cửa hàng phục vụ (gợi ý có giải thích, không giả tính khoảng cách) → cùng luồng menu/giỏ → kiểm tra người nhận, địa chỉ và phí → thanh toán mô phỏng → lưu vào Ví.

Đây là đề xuất đặt ngữ cảnh nhận món sớm để giảm việc đã chọn đầy giỏ mới phát hiện không có cửa hàng/giao không tới. Không ép thành 8 màn tuyến tính. Ba nhóm chính trên thanh bước: **Nhận món → Chọn món → Kiểm tra**; tùy chỉnh món và giỏ là màn con. Thanh toán/kết quả là trạng thái riêng, giống nguyên tắc đã chốt ở phim/xe. Người dùng có thể xem menu trước; trước khi thêm cần có ngữ cảnh hợp lệ, bảo toàn cấu hình đang chọn khi quay lại chọn cửa hàng.

Hẹn giờ: chỉ thêm nếu có cấu hình giờ nhận/slot và quy tắc cửa hàng. Chưa dùng giờ tùy ý hoặc hứa pha xong trong một khoảng phút không có dữ liệu. Phạm vi đầu tập trung đặt ngay, pickup/delivery. Không đưa đặt bàn, thành viên/tích điểm, ưu đãi hoặc đơn nhóm vào màn nếu chưa có dữ liệu và nghiệp vụ.

## 5. Quy tắc cấu hình món và giỏ hàng

- Mỗi món định nghĩa danh sách size/phiên bản, nhóm lựa chọn hợp lệ, chọn bắt buộc/tùy chọn, min/max và giá. Không mặc định mọi món đều có S/M/L, nóng/lạnh, 0% đường, bỏ đá hay thêm topping.
- Món nóng không hiện nhóm đá. Món đá xay không tự suy ra có thể chọn không đá. Nếu chỉ có ghi chú, trình bày là yêu cầu gửi quán, không bảo đảm sửa được công thức.
- Giá cho một ly = giá phiên bản + giá tùy chọn hợp lệ. Thành tiền dòng = đơn giá × số lượng. Số tiền trên CTA tùy chỉnh phản ánh toàn bộ số lượng đang thêm.
- Một dòng giỏ là product + variant + tập tùy chọn + ghi chú món. Cùng cấu hình mới gộp số lượng; khác size/công thức/ghi chú phải giữ dòng riêng. Hai món giống tên không đồng nghĩa cùng dòng.
- Khi sửa dòng làm trùng cấu hình khác: gộp đúng giới hạn số lượng hoặc giữ kèm lỗi rõ ràng, không âm thầm vượt giới hạn. Xóa dòng và sửa số lượng tính lại ngay; giỏ rỗng không đi checkout.
- Tách ghi chú món khỏi ghi chú giao hàng/đơn. Không dùng một ô “ít đá” chung cho tất cả các ly có công thức khác nhau.
- Tên, giá và option được snapshot cho đơn đã lưu. Đặt lại tạo draft mới và đối chiếu catalog hiện hành, không tin giá cũ.

Các quy tắc trên là thiết kế dữ liệu đề xuất, chưa xác nhận schema sandbox Highlands. Ví dụ minh họa `1 ly Phin sữa đá size M, ít đá` và `1 ly Phin sữa đá size L, bình thường` cần hai dòng; không xem các tùy chọn ví dụ là menu thực tế đã tích hợp.

## 6. Cửa hàng, phương thức nhận và thay đổi đầu vào

| Thay đổi | Giữ | Cần kiểm tra lại |
| --- | --- | --- |
| Đổi cửa hàng | Giỏ như lựa chọn chờ xác minh | Món/option còn bán, giá, giờ nhận, hình thức phục vụ; báo rõ mục không còn hợp lệ, không xóa sạch âm thầm |
| Đổi pickup ↔ delivery | Món/cấu hình nếu còn hợp lệ | Cửa hàng, địa chỉ hoặc điểm lấy, phí, thời gian; bỏ dữ liệu riêng phương thức khỏi payload mới |
| Đổi địa chỉ | Lựa chọn món | Phạm vi giao, cửa hàng, phí/ETA; tổng cũ hết hiệu lực tới khi kiểm tra xong |
| Catalog đổi/hết món | Dữ liệu cũ để đối chiếu | Chặn submit dòng lỗi; cho sửa/xóa; hiển thị thay đổi giá để người dùng xem lại |
| Đăng nhập | Draft/cấu hình/giỏ | Quyền sở hữu địa chỉ, contact; không bắt nhập xong form rồi mới chuyển đăng nhập |

Không cấp GPS tự động. Chọn địa chỉ tài khoản hoặc nhập tay luôn là lối đi được; chỉ xin vị trí khi người dùng bấm. Không gắn nhãn gần nhất/mấy km khi chưa tính được từ dữ liệu vị trí đáng tin cậy.

## 7. Kiểm tra đơn, tiền, trạng thái

- Review tách hai vai trò: tóm tắt đơn (cửa hàng, món/cấu hình, số lượng, cách nhận) và thông tin người nhận. Pickup không bắt địa chỉ giao; delivery cần địa chỉ đủ rõ, tên/số điện thoại Việt Nam hợp lệ.
- Tổng = tiền món + phí đang áp dụng − giảm giá hợp lệ. Không tự sinh phí, voucher hay khuyến mãi; chưa tính được phí thì nói chưa có, không coi là 0đ.
- Giá/thông tin đơn phải kiểm lại trước xác nhận. Từ FE hiện tại tới API tương lai, server là nơi tính/kiểm tổng và tạo ID; thao tác retry cần cùng idempotency key cho cùng lần tạo.
- Tách paymentStatus và fulfillmentStatus. Có tiền đã trừ chưa đủ kết luận quán nhận đơn; mất phản hồi không đồng nghĩa thanh toán thất bại. Cho kiểm tra trạng thái thay vì bấm tạo đơn lặp.
- Đơn thật dự kiến: đã gửi/chờ quán → quán xác nhận/đang pha → sẵn sàng lấy hoặc đang giao → đã nhận; nhánh hủy/từ chối/hoàn tiền tùy chính sách. Đây là mô hình đề xuất, không phải enum hiện có của API local.
- FE demo chỉ lưu lựa chọn, dùng BookingOutcome có nhận diện MiMi và nói rõ chưa gửi quán/chưa thanh toán. Không đánh dấu chuẩn bị/giao thành công bằng timer để giả đối tác đã xử lý.
- Sửa draft trước xác nhận khác với sửa đơn đã tạo. Đơn chỉ có hành động hủy khi trạng thái/chính sách cho phép; không cho sửa/xóa tùy ý. Không áp mốc thời gian hủy của kênh khác.

## 8. AI và thao tác thủ công

Một draft, một bộ tính giá và kiểm tra điều kiện cho cả hai cách nhập. AI nhận biết món/cấu hình rồi đề xuất các ID có thật; không tự tạo option hoặc gọi một ly ít đá khi catalog không cho phép. Địa chỉ/cửa hàng mơ hồ hoặc quan trọng chưa có thì hỏi rõ. Không gửi toàn bộ địa chỉ, contact hay hồ sơ vào UI context của LLM; chỉ ID/trạng thái cần thiết, theo kiến trúc hiện tại.

Ví dụ câu yêu cầu thử: “Hai ly bạc xỉu, một ly ít đá, mang đi”; nếu catalog có tùy chọn thì tạo hai cấu hình sau khi làm rõ ly còn lại/chi nhánh khi cần. Nếu catalog chỉ nhận ghi chú, nói rõ đó là yêu cầu gửi quán. Tác vụ AI không tự thanh toán hoặc xác nhận đơn thay người dùng. Kết thúc cuộc gọi không mất giỏ dở; hoàn tất lưu đơn thì mở lại Highlands bắt đầu draft mới, lịch sử xem ở Ví.

Trước tích hợp cần mở rộng/phiên bản hóa action schema cho variant/options/store một cách đồng bộ FE–backend. Các action cũ phải tiếp tục bị chặn khi không thể biểu diễn lựa chọn chính xác, không âm thầm áp default khác ý người dùng.

## 9. Định hướng UI rút ra từ vé phim/vé xe

- Header gọn: back + Highlands Coffee; card MiMi tím giữ cột phải trên web. Màu/3D của MiMi, thương hiệu Highlands ở logo/món, không biến toàn app thành web Highlands.
- Ngữ cảnh nhận món ngắn, dễ sửa: icon cửa hàng hoặc giao hàng, tên địa điểm; không làm banner mô tả dài.
- Menu theo danh mục có món thực sự; tìm kiếm khi catalog đủ lớn. Ảnh đúng món và size/cấu hình quan trọng rõ trước thêm; chưa có ảnh dùng asset minh họa đã duyệt, không lấy ảnh lạ hoặc cùng một cốc giả cho mọi món.
- Tùy chỉnh trong dialog/sheet có back/đóng, focus/keyboard đúng, đọc được nhãn và giá; không nhét nhiều nhóm lựa chọn vào card menu.
- Giỏ là nơi sửa món/cấu hình/số lượng. Phần tiền nhóm gọn: dòng số món nhỏ, tổng ngay dưới; nút chính bên phải desktop, full hàng sau thông tin trên mobile.
- Nút chính/phụ và đường căn dùng cùng hệ đã duyệt; không để CTA đè lên nội dung. Tiến trình bấm quay lại các bước đã hoàn tất, giữ draft hợp lệ.
- Review/kết quả dùng bài học đã có: không bắt form khách trước login, tiền món/phí/tổng khớp, trạng thái có ngôn ngữ MiMi, không có câu mô tả chỉ lặp tiêu đề. Danh sách dài cuộn; màn ngắn fit khi hợp lý ở zoom 100%.

## 10. Thứ tự phát triển và điều kiện nghiệm thu

1. Chốt catalog/option/cửa hàng demo có nhãn nguồn và schema draft version mới; không sửa contract đối tác chưa có.
2. Làm trọn pickup + delivery: ngữ cảnh → menu/tùy chỉnh → giỏ → review/contact → thanh toán mô phỏng → kết quả/Ví. Tách component theo vai trò, không dồn mọi thứ vào một JSX lớn.
3. Nối controller dùng chung thủ công/Calling. Kiểm tra phản hồi sai ID, hết món, thay cấu hình và bản nháp stale; không chỉ demo câu happy path.
4. Kiểm thử các cặp món khác cấu hình, cộng giá/qty, giới hạn options, đổi cửa hàng/nhận món, đăng nhập giữ giỏ, retry chống lặp, mở lại sau saved và kết thúc Calling.
5. Xem render 1440×900, 1366×768, 1280×720, 390×844, 320×640 ở zoom 100%, sau font/ảnh tải với reduced motion: menu, giỏ dài, trạng thái trống, lỗi/focus, CTA cuối. Chạy npm run check và test liên quan; ghi phạm vi trong ui-review.md.

Các điểm chưa xác nhận cần giữ rõ trong quá trình phát triển: menu/giá/options từng món, phạm vi và giờ mỗi cửa hàng, phí/ETA, điều kiện hủy/hoàn tiền, API nhận variants và bằng chứng xử lý từ đối tác. Nghiên cứu tài liệu không thay cho kiểm thử đặt đồ uống thực tế trên app.

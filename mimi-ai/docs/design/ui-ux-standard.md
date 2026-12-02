# Chuẩn UI/UX MiMi

## Quy tắc tự rà soát UI và ngữ cảnh Việt Nam — 01/12/2026

### Chọn phim — cập nhật 02/12/2026

Danh sách phim nhiều mục dùng lưới poster theo hàng ngang và phân trang Trước/Sau, có số trang và khoảng mục đang xem. Desktop điều chỉnh số cột/kích thước poster theo vùng nội dung để CTA tiếp tục dễ thấy ở zoom100%; không thu nhỏ chữ. Mobile hai cột, bốn phim/trang và cuộn tự nhiên. Không dùng load more làm danh sách tăng mãi. Tên phim đã chọn và CTA nằm sau trang hiện hành; chuyển trang không đổi booking. AI chọn phim ở trang khác phải đưa người dùng tới đúng trang và tab đang chiếu; phim sắp chiếu chỉ xem thông tin. Giữ cùng picker ở màn thủ công và Calling, không đổi bố cục phần nghiệp vụ khác.

Trước khi bàn giao, tự review và sửa các điểm lệch/thừa/rối mà không chờ người dùng chỉ ra. Build/test đạt không thay thế việc nhìn render và thao tác thực tế.

- **Căn chỉnh:** mỗi cụm có trục căn rõ (mép, tâm hoặc baseline); các thành phần liên quan dùng chung lưới và khoảng cách. Icon căn theo đối tượng nó biểu diễn: vô lăng theo cột giường tài xế, icon trường theo ô nhập, không theo toàn bộ nhãn và lỗi. Kiểm tra cả khi chữ dài/xuống dòng hoặc có thông báo lỗi.
- **Nhóm và thứ bậc:** sắp nội dung theo thứ tự đọc, quyết định và hành động. Gom thông tin liên quan thay vì chia thành nhiều cụm rời; chữ, khoảng cách và độ nổi phải nhất quán. Ví dụ thanh chọn chỗ: số/mã chỗ ở dòng nhỏ, tổng tiền ngay dưới cùng cụm bên trái, CTA bên phải. Tránh mô tả lặp, chi tiết không giúp quyết định và hình minh họa không phù hợp.
- **Nút thao tác:** trong cùng hàng hành động desktop, ưu tiên nút phụ/quay lại bên trái và nút chính/tiếp tục/tìm kiếm bên phải. Mỗi nhóm có một hành động chính nổi bật, nhãn nói rõ kết quả. Đây là quy ước cho nhóm hành động, không ép icon đổi chiều, nút trên sơ đồ hoặc điều hướng vào cạnh phải. Mobile đặt CTA sau thông tin cần kiểm tra, thường rộng toàn hàng; giữ thứ tự đọc/focus hợp lý, vùng chạm đủ lớn và không che nội dung.
- **Ngữ cảnh Việt Nam:** phát triển theo nghiệp vụ thực tế và nhóm người dùng mục tiêu của MiMi; không bê nguyên mẫu nước ngoài. Ví dụ sơ đồ xe khách giữ tài xế/vô lăng trước bên trái, mã giường và thứ tự tầng theo dữ liệu đối tác/ảnh tham chiếu đã chốt. Ngày hiển thị theo quy ước Việt Nam, giờ 24h, nghiệp vụ dùng múi giờ Asia/Ho_Chi_Minh và giá VND rõ ràng. Nội dung tiếng Việt ngắn, tự nhiên, dấu đầy đủ; form điện thoại, họ tên và địa chỉ phải phù hợp dữ liệu Việt Nam. Giá trị lưu trữ/API giữ đúng hợp đồng dữ liệu, không đổi chỉ để khớp cách hiển thị.
- **Theo nhóm người dùng:** xét người dùng đang làm gì, mức quen công nghệ, thiết bị và cách nhập/chạm trước khi chọn bố cục. Không coi mọi người Việt có cùng thói quen; ưu tiên bằng chứng từ nghiệp vụ, quan sát người dùng và ảnh đã duyệt. Chỉ học các mẫu quen thuộc từ sản phẩm trong nước khi phù hợp tác vụ, giữ nhận diện MiMi và không thêm tính năng/số liệu không có dữ liệu.
- **Tự kiểm chứng:** xem web/mobile ở zoom 100% sau khi font/ảnh tải xong, reduced motion khi chụp. Kiểm tra nội dung ngắn/dài, có/không dữ liệu, đang chọn, bị khóa, lỗi/focus và CTA cuối màn; chọn viewport-fit theo tác vụ, không thu nhỏ toàn bộ UI. Đối chiếu hình tham chiếu của người dùng và báo đúng phạm vi kiểm tra. Thực hiện vòng sửa nội bộ trước khi đưa người dùng xem.


## Nội dung UI phải có ích — 01/12/2026

Không thêm mô tả chỉ vì một mẫu UI thường có subtitle, để lấp khoảng trống hoặc làm trang trông đầy hơn. Với từng câu, tự hỏi: bỏ câu này có khiến người dùng thiếu thông tin để chọn, thao tác hoặc hiểu trạng thái quan trọng không? Nếu không, bỏ câu đó trước khi bàn giao.

- Không diễn giải lại tên trang, tên dịch vụ, nhãn ô hoặc nút bấm khi ý nghĩa đã rõ.
- Không lặp lời giới thiệu demo/mô phỏng trên nhiều vùng của cùng màn. Giữ thông báo cần thiết ở đúng nơi người dùng đánh giá giao dịch/trạng thái, như “Chưa phát hành vé”; không dùng quy tắc tối giản để giấu giới hạn thực tế.
- Chỉ thêm hướng dẫn khi có vướng mắc cụ thể; đặt cạnh đối tượng liên quan. Tránh lời chào, câu dẫn hoặc giải thích nghiệp vụ không giúp làm bước hiện tại.
- Ví dụ người dùng đã yêu cầu xóa: tiêu đề **Ví tiện ích** kèm “Vé và đơn bạn đã lưu cùng MiMi. Dữ liệu demo trên thiết bị này.” Câu này không giúp lọc hoặc xem đơn, nên bộ lọc nằm ngay dưới tiêu đề, không thay bằng một câu khác tương tự.
- Đây là trách nhiệm tự review của người phát triển: rà cả nội dung cùng căn chỉnh/hình ảnh, không chờ người dùng xóa từng câu thừa.

## Trạng thái áp dụng hiện tại — 30/11/2026

MiMi phản hồi bằng giọng khi AI/TTS local sẵn sàng, kể cả câu trả lời có sẵn về dịch vụ, cảm ơn, hồ sơ và nhắc việc. Câu có sẵn đi thẳng qua turn.speak, không gọi LLM lại. Chờ hết audio đang phát rồi tiếp tục nghe nếu Calling đang bật; chat chữ ngoài Calling không tự mở micro. Khi chưa có TTS, vẫn giữ nội dung chữ và thông báo giọng chưa sẵn sàng.

Card tím dùng chung trên các màn sử dụng bộ mascot Calling v3: chào khi nghỉ, nghe khi mở micro/thu âm, suy nghĩ khi xử lý, gợi ý khi nói/mở dịch vụ và chờ trong phiên còn lại. Artwork giữ tỷ lệ, co theo vòng tròn hiện có; không đổi khung card, slogan lúc nghỉ hoặc vị trí nút/ô nhắn.

Giữ giao diện MiMi đã duyệt. Không có thanh trợ lý dưới trang: hội thoại nằm trong card tím; Calling dùng UI tác vụ sẵn có. Khi gọi thật, vùng slogan/mô tả của card hiển thị trạng thái, transcript và phản hồi; khi thường vẫn giữ slogan. Ô nhắn nằm cuối card. Voice realtime và Stinger đã nối; Calling có action AI cập nhật form/chọn lựa và phản hồi trạng thái UI theo revision. FE → API nghiệp vụ vẫn chưa nối. Các mục ghi theo ngày bên dưới là lịch sử hướng thiết kế, góp ý mới nhất được ưu tiên. Chi tiết runtime xem [tiến độ AI](../ai-build-status.md).

### Danh mục dịch vụ Plan 2 — 24/11/2026

Home dùng lưới bốn cột theo đúng thứ tự ảnh MoMo người dùng cung cấp, tổng 14 dịch vụ. Giữ nhận diện MiMi và icon 3D mềm, không đổi thành giao diện MoMo. Thứ tự ưu tiên sandbox riêng: vé phim, vé xe, Highlands, Jollibee. Mười dịch vụ ngoài phạm vi này giảm độ nổi của artwork, giữ chữ rõ và nhãn Đang phát triển, không có hành động đặt dịch vụ. Bốn dịch vụ ưu tiên đủ màu; vé xe/Jollibee ghi Sắp có theo trạng thái FE thực tế. Danh mục dài cuộn tự nhiên, không ép vừa một viewport. Chưa triển khai sandbox/backend trong đợt cập nhật danh mục này.

Chuẩn này ghi lại hướng triển khai được người dùng duyệt qua các lần sửa giao diện. Mục tiêu là giữ chất riêng MiMi, bố cục theo tác vụ, thông tin dễ đọc và thao tác thuận tay. Đây là chuẩn thiết kế ứng dụng, không phải công thức trang giới thiệu sản phẩm.

## 1. Thiết kế từ tác vụ

Trước khi sửa một màn, xác định người dùng cần biết gì, cần quyết định gì và hành động tiếp theo là gì. Sắp nội dung theo trình tự đó. Dùng không gian để hỗ trợ so sánh, kiểm tra và thao tác; tránh khoảng trống do banner hoặc tiêu đề chung chung tạo ra.

- Màn dùng hằng ngày: header gọn, tiêu đề rõ và hành động liên quan ngay cạnh. Dùng `PageHeader` khi phù hợp.
- Onboarding: có thể chào đón, kể chuyện và dùng mascot nhiều hơn.
- Voice/Calling: mascot thể hiện trạng thái; không gian tác vụ thay đổi theo ngữ cảnh là nơi chọn và kiểm tra kết quả. Transcript thu gọn, mở khi cần; nói, nhập và chạm dùng chung lựa chọn. Luồng thao tác truyền thống vẫn được giữ.
- Trong workspace Voice, ưu tiên đặt tác vụ hiện tại ở trung tâm và dùng chiều ngang để giảm cuộn khi đủ chỗ. Tiến trình, lời dẫn và transcript không đẩy nội dung chính xuống dưới. Khi chuyển bước, vùng tác vụ trở về đầu; màn nhỏ và nội dung dài vẫn cuộn được, không thu nhỏ toàn giao diện để vừa khung.
- Chọn ghế/thanh toán: ưu tiên dữ liệu, lựa chọn và xác nhận. Có thể bỏ cột giới thiệu MiMi để dành chỗ cho tác vụ.
- Hướng dẫn ngắn nằm cạnh nội dung nó giải thích. Không lặp bong bóng chat dài đầu mỗi trang.

## 2. Viewport-fit có chọn lọc

Người dùng đã làm rõ: không yêu cầu 100% màn hình đều phải vừa viewport. Phân biệt khung ứng dụng với nội dung của từng màn. Điều hướng có thể đứng yên trong khi nội dung dài cuộn; nội dung cũng không phải bị nén để xóa mọi thanh cuộn.

| Loại màn | Cách áp dụng |
| --- | --- |
| Voice | Giữ điều khiển cuộc gọi và ô nhập trong khung, cuộn không gian tác vụ và transcript khi mở. |
| Chờ xác nhận thanh toán | Khi đủ không gian, vừa khung để thấy trạng thái, QR/đường chuyển app và hành động cùng lúc. Màn thấp vẫn được cuộn. |
| Chọn ghế | Giới hạn kích thước sơ đồ để nhìn được toàn cảnh; desktop có thể chia thông tin bên trái, sơ đồ bên phải. Mobile giữ ghế đủ rõ, cho cuộn ngang có hướng dẫn khi cần. |
| Xem lại đơn, hồ sơ, onboarding, menu, danh sách | Cho cuộn theo nội dung; ưu tiên đọc và nhập liệu. Không ép vừa một màn. |
| Trang chủ | Có thể vừa khung kiểu dashboard trên desktop nếu nội dung còn dễ đọc. Mobile và khi nội dung tăng được cuộn. |

Không dùng CSS zoom/scale toàn trang hoặc chữ quá nhỏ để đạt viewport-fit. Không đặt chiều cao cố định làm mất trường nhập, lỗi hoặc CTA khi nội dung thay đổi.

## 3. Mẫu chọn ghế đã duyệt

![Màn chọn ghế được người dùng duyệt](references/approved-seat-selection.png)

Điểm được duyệt là cách tổ chức và khả năng sử dụng, không chỉ màu sắc:

- Tiến trình gọn ở trên; thông tin phim/rạp/suất và trợ giúp chọn ghế ở bên trái desktop, sơ đồ ở bên phải.
- Sơ đồ có bề rộng tối đa; ghế không giãn thành những ô rất lớn theo toàn bộ màn hình.
- Số ghế, nhãn hàng và ba trạng thái trống/đã đặt/đang chọn phân biệt rõ. Khi chọn vẫn thấy số ghế.
- Tổng kết ghế, giá và CTA nằm sau vùng chọn, không phủ lên các hàng ghế.
- Trên mobile, đổi bố cục theo bề rộng thay vì thu nhỏ bản desktop. Nếu sơ đồ cần cuộn ngang, có hướng dẫn và vẫn truy cập được tất cả ghế.

Tham khảo triển khai: `frontend/src/pages/cinema/SeatsPage.tsx` và `frontend/src/app/booking-experience.css`. Ảnh thể hiện bản demo đã duyệt, không xác nhận dữ liệu phim/ghế hay kết nối đối tác thật.

## 4. Xem lại đơn và thanh toán

- Desktop: tóm tắt vé và form nhận vé cạnh nhau khi đủ chỗ; mobile: xếp dọc.
- Người dùng dễ kiểm tra phim, rạp, suất, ghế, tổng tiền và quay lại sửa lựa chọn.
- Thông tin từ hồ sơ được điền sẵn nhưng sửa được cho riêng đơn này; nói rõ phạm vi sửa.
- CTA nằm sau form. Không dùng sticky cho nút submit bên trong form vì có thể đè lên trường nhập khi cuộn.
- Màn chờ dùng trạng thái rõ, nội dung gọn và đủ chỗ cho các hành động. Phân biệt chờ, thành công, thất bại và hết hạn.
- Mobile chuyển app và desktop QR là hướng tích hợp sau này. Hiện tại phải giữ nhãn demo và không tạo QR/link thanh toán giả có vẻ dùng được.

## 5. Nhận diện và chi tiết riêng

- Theo [brand direction](brand-direction.md): logo/mascot chuẩn, lavender–hồng–tím, chất liệu 3D mềm và kính mờ. Độ tương phản của chữ và lựa chọn được ưu tiên hơn ánh sáng/glow.
- Chọn asset đúng ngữ cảnh và biểu cảm; tránh lặp cùng một mascot hoặc cụm hình khắp các màn. Asset mới cần đồng bộ với bộ hiện có.
- Thư viện vé: card mang hình dáng ticket, có đường xé, khuyết bán nguyệt và cuống giá/mã đơn. Desktop cuống bên phải; mobile có thể chuyển xuống dưới. Đơn đồ ăn vẫn theo ngữ nghĩa đơn hàng.
- Header tài khoản dùng tên/avatar; hội thoại có tìm kiếm và hành động gọi; vé/đơn có bộ lọc. Không thêm khẩu hiệu in hoa và mô tả lặp ý vào mọi màn.
- Motion nhẹ, phục vụ trạng thái, tôn trọng reduced motion. Không để hiệu ứng cản việc đọc hoặc thao tác.
- Mascot trong Voice/Calling dùng bộ pose cuộc gọi cùng tỷ lệ khung, giữ nét tinh nghịch và năng lượng của MiMi: mặc định vui vẻ, nghe chăm chú, nghĩ tò mò, gợi ý hào hứng và chờ xác nhận thân thiện. Biểu cảm phải khớp trạng thái hiển thị; không giữ pose chỉ tay/thuyết trình xuyên suốt phiên. Khi bật mic, ưu tiên trạng thái nghe, trừ khi đang xử lý.
- Cột phiên gọi ưu tiên phản hồi nghe và nội dung đang thu nhận thay khẩu hiệu cố định. Sóng âm và chữ phải có vùng riêng không bị mascot che; phản hồi từng phần cần phân biệt với câu đã xác nhận. Bản demo phải ghi rõ dữ liệu mô phỏng, không biểu thị đã nhận giọng nói thật.
- Lựa chọn Calling mới nhất: dùng mascot nửa người, mặt lớn và đầu nghiêng thân thiện. Mobile khôi phục card tím theo [ảnh đã chọn](references/voice-mobile-card-approved.png): mascot trong vòng sáng bên trái, badge trạng thái trên, nội dung và nút gọi bên phải. Khi chưa có nội dung thu nhận, có thể dùng lời mời bắt đầu như ảnh; khi bật mic/nhập chữ vẫn hiển thị trạng thái tương ứng. Workspace tác vụ động bên dưới giữ nguyên. Không ép dùng cùng bố cục cột mascot desktop cho mobile.

## 6. Quy trình kiểm tra trước khi hoàn tất

1. Xác định tác vụ chính, thứ tự thông tin và lựa chọn cuộn/vừa khung của màn; giải thích quyết định khi báo thay đổi đáng kể.
2. Tái sử dụng token/component đã có. Tách phần dùng chung khi có nhu cầu thật, giữ nội dung và hành vi theo từng màn.
3. Mở render thực tế, xem desktop và mobile; với luồng đặt vé dùng ít nhất 1440×900, 1366×768, 390×844 và 320×640 khi sửa responsive.
4. Kiểm tra dữ liệu trống/có dữ liệu, nội dung dài, lựa chọn, trạng thái lỗi và đường quay lại có liên quan. Đảm bảo focus và CTA truy cập được, nội dung không bị lớp sticky/fixed che, không tràn ngang tài liệu ngoài vùng cuộn chủ đích.
5. Chạy kiểm tra code và test phù hợp; kiểm tra luồng thật của bản demo, không chỉ ảnh tĩnh. Xem lại screenshot sau khi font/asset tải xong và tắt chuyển động khi chụp.
6. Ghi phạm vi kiểm tra, giới hạn và ảnh kết quả vào [báo cáo thiết kế](ui-review.md). Không tự coi kiểm thử bố cục là chứng nhận accessibility/performance đầy đủ.

Các lựa chọn bố cục ở đây là quy ước dự án đã duyệt, không phải quy định cứng cho mọi màn mới. Khi có xung đột, ưu tiên yêu cầu mới nhất của người dùng và khả năng hoàn thành tác vụ.

## 7. Mốc duyệt toàn bộ giao diện — 2026-11-23

Người dùng đã chốt toàn bộ giao diện hiện tại, gồm Calling mascot nửa người v3/card tím mobile, workspace tác vụ động, module Jollibee đang phát triển/Highlands demo và thẻ cài PWA dưới mascot với CTA rộng toàn hàng. Giữ bố cục, nhận diện và tương tác này khi bảo trì hoặc dọn code; thay đổi hướng thiết kế theo feedback mới của người dùng. Việc duyệt giao diện không thay đổi phạm vi demo hoặc cho phép deploy.

## 8. Onboarding tài khoản

Hướng đã được người dùng duyệt ngày 23/11/2026: onboarding có khối mascot tím/lời chào và card tên kèm thông tin thực tế, tách khỏi login/app shell. Giữ form và hành động trong viewport khi đủ không gian, ưu tiên bố cục thay vì thu nhỏ toàn bộ UI; màn thấp/nội dung dài vẫn truy cập bằng cuộn. Tên, SĐT và email cần có, biểu thị bằng dấu *. Bỏ mô tả lặp và các câu trang trí trong card; địa chỉ hiển thị ô nhập trước nút GPS. Phản hồi tìm vị trí/sai số/gỡ vị trí phải rõ. Không có lối bỏ qua onboarding; có thể quay lại landing.

Cập nhật landing ngày 23/11/2026 theo yêu cầu mới: chuyển thẻ cài MiMi vào cột nội dung hero thay CTA Khám phá bản demo; mobile thẻ nằm trước mascot. Không giữ bản trùng dưới mascot. Header vẫn có Đăng nhập/Thiết lập/Mở MiMi theo phiên.


## 9. Landing Product Showcase — 23/11/2026

Theo feedback mới, giữ hướng UI hiện tại, chuyển nội dung sang giới thiệu sản phẩm: đa thiết bị Web/PWA, MiMi AI, Dynamic UI, hệ nghiệp vụ vé phim/Jollibee/Highlands và mở rộng. Đặt vé chỉ là ví dụ. Dùng screenshot từ code thật. Nội dung giao diện bỏ nhãn demo/mô phỏng; các tính năng chưa có vẫn ghi đang phát triển, không coi thay copy là đã tích hợp backend. Giữ thẻ cài trong cột hero. Animation keyframes/reveal nhẹ, có reduced motion và không chặn truy cập nội dung. Xem landing-plan.md.

## 10. Dynamic UI First / Voice First — 24/11/2026

Hướng mới được người dùng đồng ý triển khai: cả web và mobile tổ chức quanh tác vụ hiện tại. Giữ artwork, lavender–hồng–tím và card MiMi thu gọn; bỏ container bao toàn bộ vùng Dynamic UI và cột mascot chiếm chỗ xuyên suốt trên web. Các thành phần nghiệp vụ vẫn được dùng card khi cần. Không xây luồng chính thành danh sách tin nhắn/card nối dài.

- Luồng cinema: chọn rạp trước; nếu người dùng đã nhắc phim thì giữ thông tin và mở thẳng lịch phim đó sau khi chọn rạp. Chưa biết phim thì hiện danh mục ở bước tiếp theo. Chỉ mở so sánh ghế/suất khi được hỏi hoặc chạm gợi ý tương ứng.
- Card MiMi hiển thị trạng thái và phản hồi hiện tại. Nhập yêu cầu và Xem nội dung trao đổi là hai lớp dialog theo nhu cầu, không đặt ô soạn tin thường trực dưới vùng phản hồi. Nhập chữ là cách sử dụng đầy đủ, dùng chung lựa chọn với chạm.
- Hiển thị ngữ cảnh hiện tại ngay cạnh tác vụ; lịch sử là phần xem lại, không phải nguồn để người dùng tìm trạng thái lựa chọn.
- Giữ vùng tác vụ có thể cuộn; điều khiển mở nhập/lịch sử có hàng riêng, không phủ nội dung. Mobile cuộn ngang bên trong sơ đồ nếu cần. Dialog có nhãn, Escape, focus và đường quay lại tác vụ.
- Nền tảng hiện tại là catalog component cinema có kiểu dữ liệu và controller local. Chưa nối LLM, speech hoặc giao thức A2UI. Không chạy code do agent sinh. Backend tiếp tục chưa triển khai; giá, lịch và ghế là fixture mô phỏng được ghi rõ.

Bổ sung feedback cùng ngày: bỏ khẩu hiệu, tiêu đề chào và đoạn mô tả cách dùng trên màn bắt đầu Calling; đưa người dùng vào thẳng lựa chọn tác vụ. Chỉ giữ heading hỗ trợ screen reader. Bỏ nhãn dẫn trang trí ở đầu các bước. Nội dung sản phẩm ngắn, phục vụ quyết định; không lặp mô tả demo trên màn chào. Những giới hạn thực tế (voice chưa thu âm, dữ liệu rạp chưa kết nối) được thể hiện tại chức năng liên quan.

### Card tím và điều hướng theo ngữ cảnh — 24/11/2026

Feedback mới: câu hỏi/lời phản hồi hiện tại nằm trong card tím, không lặp một tiêu đề lớn dưới card. Waveform thể hiện trạng thái; phụ đề phân biệt lượt Bạn khi yêu cầu vừa gửi đang xử lý và lượt MiMi khi có phản hồi. Đây là luồng nhập/chạm mô phỏng, chưa nhận giọng nói thật hoặc phát giọng MiMi; không coi waveform là bằng chứng đã tích hợp microphone.

Xóa lời dẫn như “Chọn nơi bắt đầu buổi hẹn. Phim bạn đã nhắc vẫn được ghi nhớ”, các câu giải thích giữ lựa chọn và khẩu hiệu không giúp ra quyết định. Giữ dữ liệu, câu hỏi cần trả lời, thông báo lỗi và trạng thái thực tế.

Đang thử hướng bỏ stepper Rạp/Phim/Suất/Ghế khỏi màn chính theo trao đổi trade-off với người dùng; thay bằng các lựa chọn đã có (phim, rạp, giờ, ghế), mỗi mục bấm được để sửa. Không hiển thị các bước tương lai bị khóa. Đây là phương án triển khai để xem thử, chưa ghi nhận người dùng đã duyệt riêng quyết định bỏ stepper.

### Nhập yêu cầu mở tại chỗ — 24/11/2026

Theo yêu cầu mới, đổi thứ tự hai hành động bên dưới: Nhập yêu cầu bên trái, Xem nội dung trao đổi bên phải. Nhập yêu cầu là disclosure xổ tại thanh dưới, không mở dialog/backdrop hoặc khóa tương tác tác vụ. Vùng nhập chiếm chỗ trong bố cục, tác vụ được cuộn, không dùng overlay che sơ đồ/form. Tự focus ô khi mở; bấm lại/Escape thu gọn, giữ draft; gửi yêu cầu thu gọn và dùng chung ngữ cảnh. Lịch sử vẫn là dialog riêng. Quy ước này thay cách mở nhập bằng dialog nêu ở mục10 trước đó.

Ô nhập Calling: Enter gửi, Shift+Enter xuống dòng; không gửi khi Enter thuộc composition của bộ gõ hoặc nội dung chỉ có khoảng trắng. Gửi bằng bàn phím dùng cùng submit với nút gửi.

### Cinema vừa khung theo tác vụ — 24/11/2026

Chọn phim dùng poster có kích thước kiểm soát, cạnh thông tin và hành động; không để poster giãn theo chiều ngang đến mức đẩy tên phim/CTA khỏi viewport. Desktop thu gọn khoảng cách/card phản hồi và lịch chiếu để thấy đủ lựa chọn khi đủ không gian, không dùng scale/zoom hoặc thu nhỏ toàn bộ chữ/nút. Màn hẹp/thấp, nhập đang mở và dữ liệu dài vẫn cuộn được.

Chú thích ghế dùng cùng màu/hình dạng với ghế thật (trống, đang chọn, đã đặt), không dùng ký hiệu kẻ sọc cho ghế tô xám. Ghi chú dưới sơ đồ căn giữa theo cụm ghế; hướng dẫn cuộn ngang chỉ xuất hiện khi scrollWidth thực sự lớn hơn clientWidth và cập nhật khi resize, không suy đoán theo nhãn mobile/desktop.

### Copy giao diện tác vụ — 24/11/2026

Theo yêu cầu rà soát toàn hệ thống: bỏ lời dẫn trang trí, câu chào giả lập, khẩu hiệu và đoạn giải thích lặp trong màn tác vụ. Tiêu đề gọi đúng chức năng (Chọn phim, Đăng nhập, Đăng ký tài khoản, Chưa có hội thoại…); ưu tiên dữ liệu và hành động trực tiếp. Không thêm mô tả mặc định chỉ để lấp chỗ trống. Những đoạn mô tả trước đây được duyệt không phải lý do giữ copy thừa sau feedback mới.

Giữ thông tin giúp ra quyết định/thao tác: dữ liệu phim/món, lỗi và phục hồi, empty state cụ thể, phạm vi sửa thông tin đơn, consent/quyền riêng tư, trạng thái chưa tích hợp hoặc chưa giao dịch và hướng dẫn cài đặt. Landing vẫn giải thích sản phẩm bằng nội dung cụ thể, bỏ câu đệm và chào giả lập. Artwork/brand palette được giữ; xóa text phải đồng thời xử lý khoảng cách/hàng trống trong bố cục.
### Phạm vi copy và nhịp trang — cập nhật theo feedback 24/11/2026

Quy ước này thay cách hiểu quá rộng trong đợt dọn copy trước: homepage, landing, banner khám phá và companion cần giữ lời chào, cá tính và lời mời có cảm xúc của MiMi. Không đổi toàn bộ sang nhãn chức năng khô hoặc xóa nội dung khiến bố cục trống. Giữ tên người dùng thực tế khi có. Thẻ tài khoản nói đúng những trường đang hỗ trợ; không hứa lưu sở thích khi chưa có chức năng.

Màn sử dụng dịch vụ và header từng page ưu tiên ngắn gọn: giữ tiêu đề/icon, bỏ các đoạn dẫn lặp và bong bóng nói lại cùng một ý. Ví dụ Chọn phim và Hội thoại là header gọn; không khôi phục cụm ba tầng tiêu đề–mô tả–lời chào ở danh mục phim. Các quyết định cụ thể đã chốt trước như Calling không có lời chào trang trí, onboarding bỏ đoạn thiết lập lặp và lỗi/quyền riêng tư rõ ràng vẫn áp dụng.

Landing: desktop đủ không gian tổ chức mỗi chương trong phần viewport bên dưới header; màn đầu có đủ hero, thẻ cài và lối khám phá. Menu cuộn trong vùng landing, giữ header và focus đúng chương; không scroll-jacking. Điện thoại/màn thấp/nội dung được mở rộng được phép dài và cuộn tự nhiên, không thu nhỏ toàn bộ UI hoặc cắt thông tin. Copy dành cho người dùng phổ thông, tránh PWA/Voice First/Dynamic UI như thuật ngữ giới thiệu. Giữ giải thích tính năng thật và giới hạn giọng nói/thanh toán.

### Tỷ lệ trình diễn và chuyển động landing — 24/11/2026

Theo hướng người dùng vừa duyệt: kết hợp viewport của bản mới với chữ/hình có sức nặng của bản cũ. Hero tăng tiêu đề theo cả chiều ngang và chiều cao khả dụng; lấy lại không gian từ khoảng cách và CTA phụ thay vì thu nhỏ đồng loạt. Phần kết dùng heading lớn hơn, mascot cùng lời nhắn MiMi ở đây, khi bạn cần. Thiết bị máy tính lớn hơn, điện thoại chồng lên góc; tỷ lệ bị giới hạn theo viewport, không cắt ảnh hoặc kéo thành khối dài. Tiêu đề có cột rộng hơn để không xuống dòng thừa trên màn lớn.

Motion: hero xuất hiện theo nhịp nhãn–hai dòng tiêu đề–mô tả–CTA; mascot nổi chậm, quỹ đạo và sao có vòng lặp nhẹ. Máy tính/điện thoại xuất hiện lệch nhịp khi chương được reveal, sau đó chuyển động rất nhẹ; không tác động kích thước bố cục/vùng cuộn. FAQ có phản hồi mở, nút có hover/press. Giữ reduced motion tắt toàn bộ animation và transition. Không thêm thư viện hoặc asset.

### Login và onboarding — hoàn thiện 24/11/2026

Login cần lời chào/thương hiệu đầy đặn, giữ artwork gốc. Không lặp nhãn kỹ thuật về nơi lưu tài khoản trên màn nhập SĐT; thông tin đúng thực tế đọc được qua Chính sách dữ liệu ngay tại login. Không dùng copy ám chỉ đã có xác minh SMS hoặc backend khi chưa tích hợp.

Bước thông tin onboarding: email một hàng riêng, ba trường có nhãn rõ; giữ preview thật và lời chào ngắn theo feedback mới. Nút tiếp tục có tín hiệu hướng tới rõ. Bước địa chỉ desktop: Quay lại bên trái, CTA chính bên phải; mobile CTA chính full-width trên, Quay lại đủ vùng bấm phía dưới. Theo đính chính mới nhất: giữ card MiMi desktop lớn như trước, form địa chỉ phải cùng mép trên, mép dưới và chiều cao với card MiMi; không thu nhỏ cả hai để xử lý lệch mép. Nút Tiếp tục đến địa chỉ ngắn, căn phải, mũi tên thường. Chữ Bắt đầu cùng MiMi căn phải, cạnh mũi tên. Nội dung phát sinh được tăng chiều cao/cuộn đầy đủ, không khóa/cắt form.

Bổ sung đồng bộ hai bước24/11/2026: lấy bước địa chỉ làm chuẩn cho vị trí progress/header/input ở cả hai bước, cùng giới hạn chiều cao/padding card desktop. Mascot hai bước cùng kích thước tối đa300px. Hàng nút dời về cuối form và căn đường tâm ngang với thẻ thông tin bên trái, dù thẻ cao hơn nút. Khoảng trống co giãn đặt trước hàng nút, không giãn giữa các ô nhập; nội dung phát sinh vẫn cuộn tự nhiên, không dùng overlay.

### Phản hồi và kiểm tra biểu mẫu theo thương hiệu — 24/11/2026

Mọi phản hồi ứng dụng phải dùng giao diện MiMi: lỗi dữ liệu nằm ngay tại trường, toast cho kết quả không chặn luồng, dialog MiMi cho xác nhận cần quyết định. Không dùng tooltip kiểm tra form mặc định, alert/confirm/prompt hay thuộc tính DOM title làm hướng dẫn. Mô tả lỗi chỉ rõ điều cần sửa, ngắn và thân thiện.

Form dùng Form/FieldError trong shared/ui, giữ required/type/pattern và kiểm tra nghiệp vụ; thành phần chung dùng noValidate để tắt riêng bong bóng trình duyệt, tự kiểm tra các ràng buộc, chặn submit sai và focus lỗi đầu tiên. Trường có name và nhãn truy cập rõ; lỗi nối qua aria-describedby, aria-invalid và role alert, xóa khi sửa đúng. Lỗi tăng chiều cao phải cuộn và truy cập đủ, không đè CTA hoặc ép vừa viewport.

Hộp xin quyền GPS/microphone và cài ứng dụng thuộc trình duyệt/OS không thể thay giao diện; chỉ mở từ thao tác chủ động, dùng phản hồi MiMi cho trước/sau kết quả. Dialog HTML được style theo MiMi vẫn dùng được. ESLint và AGENTS.md giữ quy tắc cho phần mới.

### Vòng đời screenshot — người dùng làm rõ 24/11/2026

Được chụp/lưu ảnh trong quá trình chỉnh sửa để so sánh và tham chiếu, không cần xóa ngay sau mỗi lần xem. Khi người dùng chốt final để deploy thì dọn screenshot QA có thể tạo lại; giữ asset runtime, ảnh tham chiếu đã duyệt và ảnh bàn giao cần thiết. Test thường vẫn không tự lưu hàng loạt; bật MIMI_CAPTURE_UI=1 khi rà UI. Bản hiện tại đã được người dùng xác nhận hướng giao diện và ảnh QA đã dọn; không tạo lại ảnh chỉ để lưu kho.

### Lối mời từ màn đang phát triển — 24/11/2026

Theo feedback mới, Home không hiển thị heading Du lịch & Giải trí; chỉ giữ nhãn section cho công nghệ hỗ trợ. Trên màn đang phát triển hiện có, gợi ý dịch vụ khác bằng artwork 3D đã duyệt và tên dịch vụ ngắn, thay CTA dài. Kèm một câu mời thân thiện của MiMi; giữ thông tin trạng thái thực tế và khả năng cuộn tới các lựa chọn trên màn nhỏ.

### PWA/mobile — hàng hành động và bàn phím, 24/11/2026

Feedback mới thay quy ước CTA onboarding mobile xếp dọc: Quay lại bên trái và Bắt đầu cùng MiMi bên phải trên cùng hàng, chiều cao tối thiểu54px; màn320px cho chữ nút chính xuống dòng bên trong nếu cần, không đẩy nút sang hàng khác. Chính sách dữ liệu và Xóa tài khoản / rút đồng ý cũng nằm cùng hàng ngang trên mobile, giữ vùng chạm>=44px.

Calling: ba icon trong nút tròn có kích thước21px cố định, không chịu co/padding native của Safari. Nhãn lịch sử mobile là Xem trao đổi, desktop giữ Xem nội dung trao đổi; bộ đếm riêng không xuống dòng. Composer mở chiếm chỗ ngay trước khi focus, không animate chiều cao trong lúc bàn phím xuất hiện. Khi textarea đang focus và visualViewport bị bàn phím thu hẹp, khung Calling theo height/offsetTop vùng nhìn thấy, ẩn bottom nav tạm để giữ ô nhập và nút gửi phía trên bàn phím; đóng bàn phím/đổi trang khôi phục layout và gỡ listener/CSS vars. Vùng tác vụ vẫn cuộn riêng, không overlay lên sơ đồ/form. Không tắt zoom người dùng.

Onboarding mobile/PWA (24/11/2026): card chào ở cả hai bước đặt MiMi bên trái và nội dung bên phải. Giữ bố cục desktop; dùng hai cột co giãn, tên dài được xuống dòng/tăng chiều cao mà không che artwork.

Home (24/11/2026): lời chào dùng tên gọi ngắn, ví dụ Chào Đức! thay vì lặp toàn bộ họ tên. Lấy từ phần cuối tên hồ sơ, xử lý khoảng trắng; không có tên thì dùng bạn.

Home motion (24/11/2026, feedback mới): bỏ nút pause trên hero. Mascot đủ lớn, không thu nhỏ để chừa chỗ điều khiển; hệ thống reduced motion và dừng khi ngoài viewport vẫn được tôn trọng. Đợi tài nguyên/ảnh/font và bố cục ổn định trước khi bắt đầu motion, tránh chạy đồng thời với lần tải đầu.

### FE đa dịch vụ và trợ lý cá nhân — 24/11/2026

Trạng thái hiện tại thay phần roadmap ở đầu tài liệu: vé phim, vé xe và Highlands có luồng FE demo; Jollibee vẫn sắp mở. Không trình bày là sandbox/backend đối tác đã kết nối. Home giữ thứ tự14 dịch vụ đã duyệt; vé xe mở luồng trực tiếp và bỏ nhãn Sắp có.

Tiện ích là Ví tiện ích cho vé phim/vé xe/đồ uống, có lối vào3 dịch vụ, bộ lọc, chi tiết lựa chọn và timeline mô phỏng. Empty state nói về kế hoạch chung, không mặc định chọn phim. Trạng thái tiến trình chỉ đổi do người dùng bấm thử, kèm nhãn demo và thông tin chưa phát hành vé/gửi đơn/thanh toán.

Calling mở bằng3 dịch vụ khả dụng và Jollibee sắp mở, dùng artwork hiện có. Mobile dùng hàng gọn với icon trái/nội dung phải, cuộn tự nhiên tới đủ4 lựa chọn. Đổi dịch vụ ở hàng đầu, không chiếm thêm chiều cao vùng chọn ghế đã duyệt. Highlands có bước kiểm tra món/cách nhận/liên hệ/phí mẫu trước CTA. Vé xe có bước hành trình/chuyến/chỗ/liên hệ; nút lưu sau thông tin cần kiểm tra, không sticky đè form.

Companion và mic trên topbar mở trợ lý tại màn hiện tại: hỏi lịch trình, vé/đơn, hồ sơ và công việc thì trả lời trong thanh phiên MiMi tại chỗ; không tự đổi màn. Yêu cầu đặt dịch vụ mới đi qua Stinger tới Calling, giữ yêu cầu ban đầu, rồi người dùng chọn/xác nhận. Reduced motion bỏ chuyển cảnh. Voice vẫn nhập/chạm, không gọi microphone thật. Việc cần nhớ chỉ lưu local theo tài khoản, chưa có thông báo nền.

### Calling tập trung UI tác vụ — góp ý24/11/2026

Lời MiMi trong card tím đã hướng dẫn tác vụ. Surface vé xe/Highlands bên dưới không lặp thêm khối tiêu đề, slogan hoặc đoạn giới thiệu; bắt đầu ngay bằng form hành trình hoặc danh sách món. Giữ heading cho công nghệ hỗ trợ/focus khi chuyển bước, không chiếm diện tích thị giác. Nhãn Demo ngắn gọn nằm cùng trạng thái MiMi, thông tin cần kiểm tra/lỗi vẫn ở vùng liên quan.

Desktop đủ rộng đặt danh sách món và giỏ Highlands cạnh nhau để hành động kiểm tra đơn nằm trong viewport; form tìm vé xe cũng truy cập được CTA ngay. Không thu nhỏ toàn giao diện để ép các form review dài vừa khung. Mobile và nội dung dài vẫn cuộn đầy đủ; không sticky CTA đè trường nhập.


### Phiên MiMi xuyên màn — góp ý29/11/2026

Thay cách mở popup trợ lý: Hỏi MiMi ngay, mic topbar, thanh hỏi Home và Gọi MiMi kích hoạt phiên trong bố cục màn hiện tại. Không backdrop, blur trang, modal hay focus trap; trang vẫn thao tác được. Thanh phiên có phản hồi hiện tại, ô nhập để thử voice demo và gợi ý; việc cần nhớ thu gọn theo nhu cầu. Không để các điều khiển đè lên ghế/form/CTA; bố cục dành chỗ cho thanh, nội dung dài cuộn được. Mobile dùng visualViewport khi bàn phím mở và khôi phục điều hướng khi đóng.

Câu hỏi thông thường, hồ sơ, vé/đơn đã lưu và nhắc việc giữ nguyên route và dữ liệu đang sửa/chọn. Khi nhận yêu cầu dịch vụ mới, Stinger chuyển sang Calling (UI chat/tác vụ đã có) và tiêu thụ yêu cầu một lần; reduced motion bỏ animation. Phiên được giữ khi điều hướng giữa các màn; đăng xuất/đổi tài khoản đóng phiên. Landing/login/onboarding cũng có lối gọi tại chỗ. Voice vẫn là nhập/chạm demo, chưa thu/phát giọng nói hoặc nối LLM/backend. Quy ước này thay phần popup trợ lý ghi trước đó; dialog lịch sử trao đổi/xác nhận nghiệp vụ không bị thay đổi.


## 29/11/2026 — Hội thoại trong card tím (hướng người dùng đã chốt)

Không dùng thanh trợ lý phía dưới. Giữ nguyên card tím: mascot, tiêu đề, nút chính, hai gợi ý và bố cục trang. Khi gọi, trạng thái nghe/nghĩ/nói thay đúng hai dòng mô tả dưới “Bạn cứ nói, MiMi lo!”, giữ chiều cao để không đẩy layout. Ô chat nằm cuối card, thay hoàn toàn dòng “Bạn luôn là người xác nhận thanh toán”. Dùng sóng âm/ánh sáng để thể hiện phiên và tôn trọng reduced motion; không thêm panel khác.

Cập nhật theo yêu cầu mới nhất 29/11: lúc vào phiên gọi thật, dùng chung vùng slogan và mô tả để hiện trạng thái, lời nhận diện và câu trả lời. Bình thường vẫn giữ nguyên slogan. Vùng hội thoại có chiều cao cố định theo vùng ban đầu; chữ dài cuộn bằng chuột/bàn phím, không đẩy nút gọi hay ô chat. Lời bạn có nhãn riêng, lời MiMi nổi bật hơn; giữ câu trả lời khi micro mở lượt tiếp theo, thay khi nhận lời nói mới.

Người dùng chỉ bật cuộc nói chuyện một lần; VAD tự nhận hết lời, MiMi trả lời rồi nghe tiếp, không bắt bấm Gửi. Khi LLM xác định ý định dịch vụ qua tool hợp lệ, chạy Stinger sang UI Gọi MiMi có sẵn, giữ phiên thoại và ngữ cảnh. Không đổi nút điều hướng Gọi MiMi thành mở trợ lý phụ.

## 30/11/2026 — Phạm vi nút gọi nhanh

“Mọi nơi” chỉ áp dụng cho các màn có nghiệp vụ MiMi đã triển khai: Home, Calling, phim, xe, chọn ghế, xem lại/thanh toán demo, Highlands, vé, lịch sử và hồ sơ. Danh sách được khai báo tập trung tại `frontend/src/app/assistantAccess.ts`; màn mới phải chủ động được đưa vào danh sách. Landing, đăng nhập/đăng ký, onboarding và trang dịch vụ chưa sẵn sàng không có mic gọi nhanh hoặc card trợ lý. Quy tắc này thay quy định landing/login/onboarding có lối gọi tại chỗ ở trên.

Giữ nút điều hướng Gọi MiMi và CTA trải nghiệm có chủ đích. Khi điều hướng sang màn không hỗ trợ, hủy lượt đang chạy và giải phóng microphone; không tiếp tục thu âm ẩn. Khi bỏ card trợ lý khỏi trang dịch vụ chưa sẵn sàng, nội dung dùng phần chiều rộng còn lại, không để cột trống.

Mic trên topbar là điều khiển bật/tắt cuộc nói chuyện thật, dùng cùng trạng thái và hành vi với mic Calling. Bật bắt đầu nghe tại màn hiện tại, tắt hủy lượt/phát âm đang chạy và giải phóng micro, không tự nghe lại. Biểu tượng mic/mic gạch và aria-pressed phản ánh trạng thái phiên; không dùng trạng thái thu từng lượt để làm nút nhấp nháy khi MiMi đang trả lời. Khi AI chưa sẵn sàng, khóa chiều bật; chiều tắt vẫn dùng được nếu phiên đang hoạt động. Nút này không còn chỉ mở/focus card trợ lý.

## 30/11/2026 — Dịch vụ thủ công: header tối giản và giữ card MiMi

Theo góp ý mới nhất, đầu màn phim/xe/Highlands chỉ có nút mũi tên trong vòng tròn và tiêu đề, lấy header Jollibee làm mẫu. Không thêm artwork, nhãn lặp tên dịch vụ hoặc đoạn mô tả vào header. Giữ nhãn truy cập rõ cho nút quay lại; trong luồng nhiều bước, quay về bước trước và giữ dữ liệu đã chọn.

Giữ card tím MiMi ở cột phải desktop của màn chọn dịch vụ thủ công, gồm cả vé xe. Phần nghiệp vụ nằm ở cột trái; không bỏ card để nới form. Mobile tiếp tục dùng bố cục một cột đã có. Nội dung dài cuộn tự nhiên; trạng thái demo/chưa kết nối vẫn được nói tại vùng nghiệp vụ liên quan.


## Vòng đời bản nháp, kết quả và hội thoại — 01/12/2026

- Tách dữ liệu người dùng/đơn đã lưu khỏi bản nháp đang làm và ngữ cảnh hội thoại. Quay lại bước, chuyển thủ công ↔ Calling và đi đăng nhập được giữ bản nháp còn hợp lệ; thay đổi đầu vào phải vô hiệu hóa lựa chọn phụ thuộc như quy tắc nghiệp vụ sẵn có.
- Sau lưu demo, màn kết quả được xem trong lượt hiện tại. Mở lại dịch vụ hoặc tải lại không khôi phục bước saved: bắt đầu lựa chọn mới; bản đã lưu xem trong Ví tiện ích. Bước payment không khôi phục thành lượt thanh toán sẵn sàng mà quay về review để kiểm tra và xác nhận lại.
- Dừng phản hồi/tắt micro không đồng nghĩa xóa hội thoại. Kết thúc phiên gọi chủ động dừng audio/mic, đóng ngữ cảnh AI hiện hành, dọn service/request/task Calling và để phiên mới bắt đầu mà không tự mở mic. Giữ lịch sử hiển thị hiện có, đơn đã lưu và bản nháp nghiệp vụ đang dở. Kết thúc một tác vụ không tự kết thúc toàn bộ cuộc nói chuyện.
- Không tự xóa bản nháp dở chỉ vì người dùng chuyển trang, cũng không coi lịch sử trao đổi là trạng thái màn cần khôi phục. Hiện bản nháp vẫn theo ngày hợp lệ; chưa có TTL thời gian riêng hoặc kho lưu trữ phiên hội thoại lâu dài.


### Đồng bộ thủ công và Gọi MiMi

Hai cách dùng chia sẻ surface và draft nghiệp vụ. Embedded vẫn phải có nút quay lại đúng bước, không chỉ hiển thị tiêu đề; đầu tác vụ trở về danh sách dịch vụ của Calling. Lưu lựa chọn xong giữ màn kết quả, chỉ đi Ví khi người dùng bấm xem. Lời dẫn demo phản ánh bước đang chọn, không tiếp tục hỏi hành trình khi người dùng đã đến ghế/đón trả. Tác vụ con như tùy chỉnh Highlands dùng modal/sheet theo cùng quy tắc với bản thủ công. Không dịch chuyển nút bằng hover khi sát mép vùng cuộn.


### Accessibility Mode — hướng UI đã duyệt 01/12/2026

Người dùng duyệt card hội thoại ngang: mascot MiMi/quỹ đạo bên trái, điều khiển bên phải; mobile một cột và giữ vùng chạm rõ. Không dùng generic form/hero thay cho thiết kế trải nghiệm. Bỏ Cùng MiMi/MiMi ở đây/Bạn muốn mình giúp gì hôm nay khỏi màn bắt đầu, chỉ giữ heading hỗ trợ trình đọc màn hình. Không đưa câu bản xem trước/chưa bật vào nội dung mặc định; xử lý lỗi đúng thời điểm thao tác. Nhập chữ mở khi cần. Nhận diện thể hiện qua artwork gốc, waveform, chi tiết quỹ đạo, bề mặt và sự căn chỉnh, không dựa vào copy trang trí. Tối giản không đồng nghĩa bỏ đường truy cập vé, nhãn trạng thái, focus hoặc phục hồi lỗi. Kiểm tra mobile nhỏ trước khi kết luận dễ dùng; tự mô phỏng không thay thế kiểm thử người dùng thật.

Chỉnh hướng theo feedback tiếp theo: card hội thoại ngang luôn đặt mascot trái, nhóm nguồn đọc/trạng thái/nút phải, căn chung một mép. Không lật bitmap mascot vì sẽ đảo chữ M. Đây là bố cục trong card; khi đang có tác vụ, card tím vẫn nằm bên phải workspace như đã chốt. Mobile giữ một cột, thứ tự đọc và vị trí nút ổn định.


### Trợ năng khi có tác vụ — cập nhật 01/12/2026

Người dùng xác nhận giữ thiết kế card MiMi dọc bên phải; chỉnh cân chiều cao với tác vụ thay vì tự thay bằng card compact. Tên dịch vụ không tạo thêm một hàng tiêu đề lớn trên tiêu đề bước. Đặt Đổi dịch vụ vào cùng hàng ServiceHeader; giữ h1/h2 semantics và vùng chạm mobile. Nhập yêu cầu phải dùng nút/form cùng hệ MiMi, không để summary/details mặc định của trình duyệt lộ ra UI.


## Phản hồi lựa chọn và phân vai artwork — 01/12/2026

- Thành phần cho bấm phải cho thấy rõ đang chọn: nền/viền tương phản, dấu tích và phản hồi ngay trong vùng thao tác. Không chỉ đổi một dòng chữ cách xa hoặc underline mảnh. Chuyển dịch vụ phải đổi cả ngữ cảnh preview tương ứng.
- Không lặp cùng pose mascot và cùng icon lớn ở nhiều section. Mỗi scene có artwork phù hợp riêng; khi thiếu, tạo thêm theo art direction MiMi và tự xem render trước khi gắn. Không thêm mascot để lấp khoảng trống, không thay thiết kế nhân vật gốc.

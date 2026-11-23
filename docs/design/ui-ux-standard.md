# Chuẩn UI/UX MiMi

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

# MiMi — chốt UI và dọn dự án, 01/12/2026

## Thay đổi

- Bỏ nhãn/câu chữ demo, mẫu, mô phỏng khỏi các luồng FE; thay phản hồi lỗi kỹ thuật bằng câu người dùng hiểu được.
- Bỏ nút thử thất bại/hết hạn, state và nhánh kết quả chỉ do các nút này kích hoạt. Bỏ nút tự chuyển tiến trình đơn; giữ hủy lựa chọn đã lưu và trạng thái thực của dữ liệu.
- Bước lưu ghi rõ lưu vào Ví tiện ích, chưa tính phí; kết quả không tự nhận đã phát hành vé hay gửi đơn. Bỏ nhãn MoMo khỏi bước lưu local.
- Dịch vụ chưa hỗ trợ ghi Sắp ra mắt; không cho đặt dịch vụ chưa có.
- Giữ nguyên namespace localStorage, tài khoản, hồ sơ, draft và giỏ hàng. Không migration/xóa dữ liệu trình duyệt.

## Dọn file

- Bỏ 8 file code/CSS không còn được import: CinemaTaskSurface cũ, CheckoutPage/SeatsPage cũ, catalog bus v1 và CSS module không còn được sử dụng. Không xóa pcm-worklet vì được load qua URL động.
- Bỏ 6 screenshot runtime cũ, script capture-landing.mjs và 2 audio d3 đã thay bằng audio người dùng.
- Dọn 656 file QA/công cụ tạm trong artifacts/ui, local, home-refresh, showcase, khoảng260MiB. Dọn thêm ảnh review tạm sau khi xem.
- Giữ asset nguồn, ảnh tham chiếu đã duyệt, exports SVG/PNG cho docs/video, báo cáo phát hành. Không dọn backend model, dataset, database, secrets hoặc thay đổi backend đang có.
- Cập nhật README, hướng dẫn dự án và landing-plan hiện hành; lịch sử review vẫn được giữ.

## Kiểm tra bản build

npm run check (typecheck + ESLint + build): đạt. Kiểm tra dist chỉ còn 3 audio mimi-greeting-* và 3 artwork everyday-*.webp trong thư mục runtime tương ứng.

## Kiểm tra các luồng hiện hành

Đã chạy102 bài thuộc accessibility-mode, account, ai-session, booking-v2, calling-booking, flows, highlands-v2, landing, manual-services, service-directory. Lượt đầu99 đạt,3 test manual/service-directory còn dùng selector/copy v1; cập nhật các test về bước/chỗ hiện hành và nhãn Sắp ra mắt rồi chạy lại5 bài của2 file: đều đạt. Các102 trường hợp trong phạm vi này đã được xác nhận qua các lượt chạy.

Test bỏ hai workflow cũ trong flows.spec.ts đã được thay bằng các bài đầy đủ trong booking-v2/highlands-v2/calling-booking. Không bỏ kiểm tra xác thực hoặc tổng tiền. Các assertion thử trạng thái thủ công đổi thành kiểm tra không còn nút debug, quay lại bằng navigation thực và bảo toàn lựa chọn.

## Kiểm tra PWA

2 bài manifest/icon/installability và reload offline trên viewport iPhone: đạt trên bản build ổn định. Lượt đầu có timeout đăng ký service worker khi hai tiến trình build chạy trùng; kiểm tra lại riêng sau khi build hoàn tất đạt. Không sửa app để nhận diện automation.

## Tự review giao diện

Đã xem Chrome1440/390 ở tìm xe, bước lưu phim, kết quả lưu và Ví tiện ích. Sửa nút Tìm chuyến bị dạt trái sau khi bỏ mô tả; CTA footer chỉ có một nút vẫn căn phải desktop. Không thay nhận diện hoặc redesign bản đã chốt. Ảnh QA đã xóa sau review.

## Giới hạn kiểm thử rộng hơn

Một lượt chạy toàn bộ182 bài được dừng sau90 trường hợp khi phát hiện nhiều test còn trỏ luồng v1. Lỗi nhãn AI local/landing login đã sửa và kiểm lại trong bộ102 phía trên. Một số bài ngoài phạm vi này vẫn cần cập nhật: ai-ui-actions dùng input[name=date]/data-surface cinema v1, booking-layout/form-feedback còn nhắm CheckoutPage cũ, global-assistant và multi-service có workflow/cấu trúc chỗ/menu cũ. Các bài này không bị tắt bằng testIgnore hoặc sửa logic sản phẩm để khớp fixture cũ. Không tuyên bố toàn bộ npm test đạt.

Bản này chốt UI; không coi việc bỏ nhãn thử nghiệm là đã tích hợp API nghiệp vụ/đối tác/thanh toán. Chi tiết khả năng kỹ thuật giữ tại architecture.md và backend-business.md.

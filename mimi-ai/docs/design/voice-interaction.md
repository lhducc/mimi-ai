# MiMi Voice / Calling — bản tương tác local để duyệt

Ứng dụng hybrid: luồng tự đặt vé tiếp tục hoạt động. Trong Voice/Calling, AI, hội thoại và giao diện theo ngữ cảnh dẫn dắt tác vụ. Không biến toàn ứng dụng thành chat. Giữ artwork và hệ màu MiMi đã duyệt.

## Bản đầu

Kịch bản điện ảnh dùng catalog sẵn có của dự án. Không thêm dịch vụ xe khách hoặc giả lập kết nối đối tác. Backend, speech recognition, phát giọng nói, realtime Calling và AI chưa triển khai.

| Tình huống | Giao diện và phản hồi |
| --- | --- |
| Chưa có yêu cầu | MiMi lắng nghe, hai kịch bản mẫu; nếu còn ghế lưu local thì có lối tiếp tục lựa chọn |
| Tìm phim | Ba phim demo, thể loại/thời lượng và lý do lựa chọn dựa trên catalog mẫu |
| Chọn phim | Hiện rạp và suất trong cùng workspace |
| Chọn suất | Hiện sơ đồ ghế, số người và hành động gợi ý ghế liền nhau |
| Chạm ghế / MiMi chọn giúp | Booking dùng chung được cập nhật, tổng tiền và lời MiMi phản ánh lựa chọn |
| Đổi phim / suất | Giữ số người; lựa chọn phim/suất mới xóa ghế cũ. Điều hướng xem lại bước cũ chưa xóa ghế |
| Xem lại | Tóm tắt lựa chọn, giá demo, sửa ghế, xác nhận để mở checkout hiện có |
| Ngắt xử lý | Hủy timer phản hồi demo, giữ lựa chọn |
| Yêu cầu ngoài kịch bản | Nói rõ phạm vi demo, không tự chuyển thành một yêu cầu đặt vé khác |
| Tự đặt vé / quay lại Voice | Dùng cùng booking. Bước và số người giữ trong app session; reload giữ booking local, có lối tiếp tục ghế đã chọn |

Ô nhập và câu mẫu mô phỏng đầu vào hội thoại, chỉ hiểu tập câu giới hạn: tìm phim/ghế cho nhóm, tên phim catalog, giờ thuộc bốn suất mẫu, đổi phim, đổi suất, MiMi chọn giúp, xem lại, dừng/ngắt. Không khẳng định hiểu ngôn ngữ tự nhiên tổng quát. Nút mic chỉ đổi trạng thái hiển thị, không xin quyền micro. Nút ngắt lời chỉ hủy xử lý demo, chưa có audio.

## Bố cục

Desktop: MiMi ở bên trái, workspace tác vụ lớn hơn bên phải. Tác vụ căn giữa theo không gian còn lại; khi đủ rộng, phim hiện thành ba cột, bước ghế đặt thông tin và điều khiển cạnh sơ đồ. Tiến trình/lời dẫn gọn ở trên, transcript ở dưới. Đổi bước đặt lại vị trí cuộn; cập nhật ghế không tự kéo màn hình. Mobile: theo feedback mới nhất, khôi phục card tím riêng theo ảnh được chọn, với mascot nửa người lớn bên trái, badge trạng thái ở trên và lời mời/nội dung thu nhận cùng hai nút gọi bên phải. Workspace tác vụ động nằm trong card riêng bên dưới; không quay lại luồng chat truyền thống. Nội dung dài cuộn trong workspace, composer nằm trong flow riêng ở dưới, không phủ CTA. Ghế giữ kích thước đọc được và cuộn ngang có chủ đích ở màn hẹp.

Transcript mở theo nhu cầu, không phải nơi chứa mọi lựa chọn. Biểu cảm nghe/suy nghĩ/hướng dẫn dùng artwork có sẵn, không cần tạo thêm asset ở bản này.

## Phần cần duyệt

Đây là đề xuất bố cục local đầu tiên, chưa phải màn được người dùng duyệt. Cần feedback về mức hiện diện mascot, cách chuyển nội dung, khả năng đọc và cảm giác đồng hành. Không deploy trước khi người dùng duyệt và yêu cầu triển khai.

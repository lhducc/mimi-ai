# Khả năng thay model: đánh giá sơ bộ

## Câu hỏi

Khi thay Flash bằng Pro trên cùng MiMi, chất lượng thực hiện tác vụ cinema ra sao? Hai lượt hiện có mới so sánh model trong hệ thống, chưa đo được riêng tác dụng của kiến trúc.

## Đọc kết quả

| Lượt | Phát hiện | Tài liệu |
| --- | --- | --- |
| v1, 02/12 | Trần tiền làm độ phủ hai model khác nhau; không dùng điểm đó xếp hạng | [PDF lịch sử](preliminary/v1/report.pdf), [evidence](preliminary/v1/evidence.zip) |
| v2, 02/12 | Chữ cuối Flash/Pro 8/8 mỗi bên; thoại tổng hợp Flash 2/2, Pro 1/2 | [PDF dễ đọc](preliminary/v2/report.pdf), [mọi lượt CSV](preliminary/v2/results.csv), [evidence](preliminary/v2/evidence.zip) |

Lượt v2 có tối đa 30 request/model, 3 request/lượt, output 1.024 token, tắt thinking, context lọc theo tác vụ. Thực dùng Flash 18, Pro 19 request. Ước tính từ usage/cache/giá ngoài cao điểm khoảng 0,0451 USD; tính bảo thủ 0,2829 USD. Chưa đối soát hóa đơn; không phải dự toán bảo đảm cho lượt mới.

## Không chỉ nhìn điểm cuối

Riêng chữ v2, Flash có hai lượt, Pro một lượt xin gợi ý ghế khi thiếu số người, nhận từ chối rồi mới hỏi lại. Đạt cuối và không cần sửa lệnh là hai chỉ số khác nhau: lần lượt 8/8 so với 6/8 cho Flash, 8/8 so với 7/8 cho Pro.

Pro/V2 thoại hiểu đúng “phương án số hai” nhưng gửi số phương án cùng danh sách ghế; validator không cho kết hợp. Model lặp ba lệnh không hợp lệ rồi bị giới hạn request/lượt chặn. Chưa chứng minh Pro không thể hoàn thành khi được sửa hợp đồng/phản hồi hoặc có thêm request. Cũng chưa đủ dữ liệu xếp hạng model.

## Chưa được chứng minh

Chưa có ablation, đối chứng công bằng cho từng cơ chế, nhiều phim/rạp, hội thoại dài, tải hoặc production. Không lấy 8/8 để khẳng định hai model tương đương hoặc kiến trúc là nguyên nhân thu hẹp chênh lệch.

[Phương pháp của hai lượt](methodology.md). Nghiên cứu tiếp sẽ có kế hoạch riêng được nhóm rà trước; giữ nguyên kết quả cũ.

[Về nghiên cứu](../README.md)

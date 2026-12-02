# Phương pháp đã dùng và giới hạn

Đây là mô tả lại hai lượt đã thực hiện, không phải kế hoạch mới hoặc thay đổi tiêu chí sau khi xem kết quả. Khai báo gốc, logs và source manifest nằm trong từng evidence ZIP.

| Điều kiện | v1 | v2 |
| --- | --- | --- |
| Dữ liệu | Snapshot API cinema từ bộ dữ liệu nhóm | Cùng snapshot nghiệp vụ, thêm baseline riêng cho từng ca |
| Kịch bản | Chuỗi tám ca chữ và bốn ca thoại/model | Bốn ca chữ × hai lần/model, một chuỗi hai ca thoại/model |
| Trạng thái | Các ca liên tiếp trong block | Reset browser/phiên cho mỗi ca chữ; thoại giữ qua hai lượt |
| Giới hạn | Trần bảo thủ 0,90 USD, output 512 token | Không trần USD; tối đa 30 request/model, 3/lượt; output 1.024 token |
| Context | Có thể tăng mạnh theo hội thoại | Lọc JSON về tác vụ/phim/rạp đang chọn, không cắt chuỗi theo token |
| Thinking | Tắt | Tắt |
| Model đi trước | Chữ Flash→Pro, thoại Pro→Flash | Luân phiên mỗi cặp chữ; thoại Pro→Flash |
| Môi trường | Model, UI và ack thật; nghiệp vụ replay | Tương tự; STT PhoWhisper CPU, TTS d3 local |

Hai lượt khác phương pháp nên không so chênh điểm/token như hiệu quả nhân quả của một tối ưu. v1 bị cắt độ phủ do trần tiền; v2 có ca Pro dừng do quota/lượt, không do hết tiền. Cả hai chỉ đánh giá một phần trải nghiệm trên một phạm vi nhỏ.

## Chấm điểm

Đối chiếu state trước/sau, lệnh và UI ack, các marker highlight/nút thật trên DOM, dữ liệu ghế/giá từ snapshot và một số quy tắc từ khóa lời đáp. Giữ raw STT; không sửa transcript để làm đúng ca. CSV/PDF nêu bộ chấm có thể bỏ sót diễn đạt sai và tách nhận xét đọc lại khỏi điểm tự động.

“Đạt cuối” khác “đạt mà không cần sửa lệnh”. Ba lần từ chối ở ca Pro thoại được giữ, không chạy lại để thay điểm. Các lượt thoại trong một chuỗi phụ thuộc nhau, không cộng vào cỡ mẫu nhập chữ độc lập.

## Giới hạn suy luận

Cùng MiMi cho hai model không tạo ra đối chứng về đóng góp kiến trúc. Chưa thử baseline hợp lý/bỏ riêng từng cơ chế và chưa đủ lặp để kết luận thống kê. Latency gồm phần xử lý local, cache/cold start; không xếp hạng tốc độ chung. Không xác nhận production, model khác hoặc hệ sinh thái MoMo/MoNi.

[Về kết quả](README.md)

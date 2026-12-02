# 07. Nghiên cứu và benchmark

## Câu hỏi trọng tâm

Khi thay model, MiMi có giữ chất lượng tác vụ nhờ cách cung cấp context, kiểm lệnh và đồng bộ UI không? Cần tách so sánh model khỏi đánh giá riêng từng cơ chế.

## Bằng chứng hiện có

Hai lượt Flash/Pro ngày 02/12/2026 là **đánh giá sơ bộ**. Lượt đầu lệch độ phủ do trần tiền. Lượt sau reset từng ca/lọc context theo tác vụ, kết quả cuối chữ 8/8 mỗi model; thoại tổng hợp Flash 2/2, Pro 1/2. Cả hai không có đối chứng bỏ từng thành phần kiến trúc.

Điểm cuối không che lệnh sai: riêng chữ lượt hai, Flash có hai lượt, Pro một lượt nhận từ chối thiếu số người rồi mới hỏi lại. Pro chọn phương án qua thoại lặp lệnh không hợp lệ ba lần rồi bị quota/lượt chặn; chưa chứng minh model không bao giờ làm được.

[Phương pháp, báo cáo, evidence](research/01-llm-interchangeability/README.md).

## Bốn hướng nghiên cứu

| Hướng | Trạng thái |
| --- | --- |
| [Thay model](research/01-llm-interchangeability/README.md) | Hai lượt sơ bộ; chưa có nghiên cứu đối chứng mới |
| [Voice](research/02-voice-pipeline/README.md) | Có QA/số đo cũ; chưa tổng hợp nghiên cứu mới |
| [Context-aware UI](research/03-context-aware-dynamic-ui/README.md) | Có QA/ca sơ bộ; chưa đo riêng đóng góp cơ chế |
| [Độ tin cậy](research/04-ai-reliability/README.md) | Có tests/evidence; tách lỗi tự nhiên với fault injection |

## Nguyên tắc lượt tiếp theo

Định nghĩa câu hỏi, mẫu số, tiêu chí trước khi chạy. Chỉ thay cơ chế cần đo; giữ dữ liệu/công cụ tương đương và bảo vệ giao dịch bắt buộc. Không cố tình làm baseline yếu. Tận dụng local/replay; API trả phí nằm trong kế hoạch nhóm duyệt.

Không dùng hai lượt cũ để khẳng định nhân quả hoặc tương thích model chưa thử. Không thay điểm cũ sau sửa lỗi. Báo cáo mới phân biệt tái phân tích dữ liệu cũ với thực nghiệm mới.

[Về mục lục](README.md)

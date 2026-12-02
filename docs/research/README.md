# Nghiên cứu và bằng chứng

Mỗi hướng có câu hỏi, trạng thái và đường đến nguồn hiện có. Không tạo đủ báo cáo/biểu đồ chỉ để đầy cấu trúc thư mục.

| Hướng | Câu hỏi | Trạng thái |
| --- | --- | --- |
| [01. Thay model](01-llm-interchangeability/README.md) | Chất lượng tác vụ thay đổi ra sao khi thay LLM? | Có hai lượt sơ bộ; chưa đối chứng kiến trúc |
| [02. Voice](02-voice-pipeline/README.md) | Người dùng chờ ở đâu trong pipeline? | Có số đo/QA cũ; nghiên cứu mới chưa chạy |
| [03. Context-aware UI](03-context-aware-dynamic-ui/README.md) | Lời đáp và UI có cùng trạng thái khi nói/chạm? | Có QA/ca sơ bộ; chưa tách đóng góp cơ chế |
| [04. Độ tin cậy](04-ai-reliability/README.md) | Lệnh sai được chặn và phục hồi tới đâu? | Có kiểm tra riêng; chưa nghiên cứu tổng hợp mới |

## Quy ước

`README.md` giải thích câu hỏi/phát hiện/trạng thái. `methodology.md` chỉ có khi mô tả được phương pháp thực tế hoặc kế hoạch được ghi rõ. `report.pdf`, `charts/`, `evidence/` chỉ bổ sung khi có nội dung; không tạo kết quả giả hoặc thư mục rỗng.

Hai lượt LLM cũ nằm riêng dưới `preliminary/v1/` và `preliminary/v2/`. Tệp evidence ZIP giữ mã nguồn tại thời điểm đo; không phải source ZIP toàn sản phẩm. Bản sao được đối chiếu qua [manifest](evidence-manifest.json).

Mọi thực nghiệm mới cần định nghĩa tiêu chí, đối chứng, chi phí/dự phòng trước. Không chạy script `--live` chỉ để đọc hoặc tạo tài liệu. Phần deterministic/local tách khỏi hội thoại trả phí; fault injection tách lỗi tự nhiên.

[Về mục lục](../README.md)

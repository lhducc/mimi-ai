# Trạng thái triển khai và phạm vi kiểm chứng

Ghi nhận 02/12/2026 từ code và bằng chứng local. Đây là bản tổng hợp để nhóm rà, không phải tuyên bố sẵn sàng production. “Đã triển khai” và “đã đánh giá” là hai thuộc tính khác nhau.

| Hạng mục | Triển khai | Kiểm chứng hiện có | Giới hạn |
| --- | --- | --- | --- |
| Web/PWA và các surface | Đã triển khai (Implemented) | Build, tests và rà UI có phạm vi | Chưa suy ra tương thích mọi thiết bị |
| Backend voice local | Đã triển khai | QA âm thanh tổng hợp; người dùng đã thử mic một số lượt | Không phải đánh giá rộng mic người thật |
| Đọc API cinema | Đã triển khai | Adapter Cinestar/CGV/Lotte và QA local theo từng luồng | Dữ liệu thuộc sandbox; không phải inventory rạp thật |
| Context-aware cinema | Đã triển khai | Ca giá/ghế/chạm trong QA và hai lượt sơ bộ | Còn lỗi phối hợp lệnh/phục hồi; chưa ablation |
| Chọn ghế | Đã triển khai | Draft, ack và kiểm inventory snapshot | Chọn không đồng nghĩa giữ ghế |
| Giữ ghế Cinestar local | Triển khai có giới hạn (Partially Implemented) | Giữ, xung đột hai browser, hủy, hết hạn năm phút | Opt-in; khách sandbox tổng hợp; chưa auth/transaction production |
| Giữ ghế CGV/Lotte qua MiMi | Chưa xác nhận tích hợp | Chưa đánh giá (Not Evaluated) | API sandbox riêng không phải bằng chứng MiMi gọi được |
| FUTA, Highlands Coffee qua MiMi | Có UI và sandbox riêng | Chưa xác nhận end-to-end mới | Nhóm đang đồng bộ tên Highlands trong service `highland/`; contract cần kiểm lại khi tích hợp |
| Backend tài khoản/reminder/đơn | Đã có API local | Tests backend có phạm vi | FE còn dùng localStorage, chưa nối đầy đủ API này |
| Trợ năng | Triển khai một phần | Tests FE/fixture/layout | Chưa người khiếm thị, VoiceOver/TalkBack, chứng nhận WCAG |
| Thanh toán/vé đối tác thật | Chưa triển khai | Chưa đánh giá | Không có giao dịch tiền/vé thật |
| Thay Flash/Pro | Adapter đã triển khai | Hai lượt đánh giá sơ bộ (Evaluated, phạm vi nhỏ) | Chưa chứng minh tương đương hoặc đóng góp nhân quả của kiến trúc |
| Nghiên cứu đối chứng mới | Dự kiến (Planned) | Chưa chạy | Cần phương pháp và ngân sách được nhóm thống nhất |
| Personal Assistant xuyên dịch vụ, MoMo/MoNi | Định hướng | Chưa đánh giá/tích hợp | Không phải khả năng hiện có |
| Vận hành production voice/đối tác | Chưa xác nhận trong bước này | Chưa đánh giá | Cấu hình frontend Vercel không triển khai các phần này |

## Nguồn kiểm tra

- [Kiến trúc/source](02-SYSTEM-ARCHITECTURE.md), [backend nghiệp vụ](../mimi-ai/docs/backend-business.md).
- [QA voice cinema](../mimi-ai/docs/voice-cinema-qa-2026-12-02.md), [context-aware](../mimi-ai/docs/cinema-context-aware.md).
- [Giữ ghế](research/04-ai-reliability/evidence/cinestar-holds.json), [idle](research/04-ai-reliability/evidence/idle-65s.json).
- [Benchmark sơ bộ](research/01-llm-interchangeability/README.md), [trợ năng](../mimi-ai/docs/accessibility-mode.md).

Tài liệu kỹ thuật cũ là ghi nhận theo thời điểm; một số vẫn nói adapter chỉ đọc hoặc voice chưa nối. Bảng này dẫn bằng chứng mới hơn theo từng hạng mục, không viết lại lịch sử đó. Trước nộp bài cần nhóm đối chiếu lại phiên bản sản phẩm được chốt.

[Về mục lục](README.md)

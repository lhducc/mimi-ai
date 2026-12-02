# 08. Chất lượng, bảo mật và độ tin cậy

## Vấn đề

Lệnh sai không nên trở thành thay đổi lựa chọn/giao dịch. Chỉ chặn lỗi chưa đủ: còn cần phản hồi để model/người dùng tiếp tục đúng.

| Lớp | Cơ chế | Nguồn |
| --- | --- | --- |
| Backend AI | Schema, catalog, nghiệp vụ, lượt/context | [Kiểm lệnh](../mimi-ai/backend/mimi/ui_actions.py), [điều phối](../mimi-ai/backend/mimi/session.py) |
| Frontend | Revision/scope, kiểm dữ liệu, ack | [Hợp đồng](../mimi-ai/frontend/src/shared/lib/uiActions.ts), [surface](../mimi-ai/frontend/src/features/cinema/CinemaBookingSurface.tsx) |
| Kết nối | Idle khác thu âm; reconnect có backoff | [Server](../mimi-ai/backend/mimi/app.py), [client](../mimi-ai/frontend/src/shared/lib/aiSession.ts) |
| Giữ ghế local | Phiên browser riêng, xung đột, hủy/hết hạn, không retry mù | [Gateway](../mimi-ai/backend/mimi/cinema_holds.py) |

Key ở backend; `VITE_*` công khai trong bundle. Context UI được thiết kế không mang hồ sơ/liên hệ/token. Giữ ghế dùng khách sandbox tổng hợp. Các lựa chọn triển khai này không phải chứng nhận bảo mật production.

## Quan sát

- Lượt sơ bộ mới có ba lượt chữ bị chặn vì thiếu số người rồi hỏi lại thành công. Một lượt thoại Pro không phục hồi được; hợp đồng công cụ/phản hồi lỗi cần rõ hơn.
- [Giữ ghế](research/04-ai-reliability/evidence/cinestar-holds.json): quan sát độc lập qua sandbox; browser thứ hai không giữ được ghế; hủy/hết hạn năm phút giải phóng ghế.
- [Idle 65 giây](research/04-ai-reliability/evidence/idle-65s.json): giữ cùng phiên, không gọi LLM; chưa thay cho thử độ bền dài hạn.

## Diễn giải tests

Unit tests kiểm quy tắc, integration kiểm ranh giới, browser tests kiểm tương tác/state/render. Báo cáo sandbox không tự trở thành kết quả end-to-end MiMi. Fault injection báo riêng với lỗi model tự sinh, không cộng vào tỷ lệ thành công hội thoại.

Chưa có pentest độc lập, kiểm tải production hoặc đánh giá bảo mật toàn hệ thống mới trong giai đoạn tổ chức tài liệu.

## Nguồn

- [Backend tests](../mimi-ai/backend/tests), [frontend tests](../mimi-ai/frontend/tests).
- [Nghiên cứu độ tin cậy](research/04-ai-reliability/README.md).
- [Concurrency cinema](../cinema/docs/business/repair/CONCURRENCY_TEST_REPORT.md): báo cáo service, có phạm vi riêng.
- [Backend nghiệp vụ](../mimi-ai/docs/backend-business.md), [trạng thái](IMPLEMENTATION_STATUS.md).

[Về mục lục](README.md)

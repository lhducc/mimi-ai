# 04. Giao diện theo ngữ cảnh và đồng bộ nói–chạm

## Tình huống

Người dùng chọn suất tối mai rồi hỏi “suất nào rẻ nhất tuần?”. UI cần hiện so sánh cả tuần nhưng giữ lựa chọn. Nếu chạm bỏ ghế, lời đáp tiếp theo phải dùng trạng thái mới.

## Cách thực hiện

MiMi dùng component nghiệp vụ đã xây dựng, không thực thi code UI do LLM sinh ngay. Model gửi lệnh có cấu trúc như đổi góc nhìn giá hoặc gợi ý ghế theo số người đã biết.

`cinemaContext.ts` tính thông tin/phương án từ snapshot API sandbox; cùng kết quả được render và công bố trong context/ack. `focusDate` là ngày tham khảo, `date` là ngày đã chọn; hỏi thông tin không tự trở thành đặt/chọn.

Lệnh có phạm vi lượt/revision. Thao tác chạm làm đổi bản nháp thì phải kiểm lại trước commit; đổi phim/suất làm phương án cũ mất hiệu lực. Gợi ý khác lựa chọn, lựa chọn khác giữ ghế.

## Kết quả và giới hạn

Ca giá tuần trong lượt sơ bộ mới kiểm đủ suất đồng giá và highlight DOM; ca bỏ ghế bằng tay kiểm state/lời đáp. Hai model đạt hai lần lặp mỗi ca. Pro còn lỗi hợp đồng công cụ khi chọn phương án qua thoại; không coi mọi tình huống đồng bộ đã ổn định.

Phần context-aware mới tập trung cinema; FUTA/đồ uống chờ tích hợp và kiểm riêng.

## Nguồn

- [Thiết kế cinema](../mimi-ai/docs/cinema-context-aware.md).
- [Surface](../mimi-ai/frontend/src/features/cinema/CinemaBookingSurface.tsx), [tính thông tin](../mimi-ai/frontend/src/features/cinema/cinemaContext.ts).
- [Schema backend](../mimi-ai/backend/mimi/ui_actions.py), [hợp đồng FE](../mimi-ai/frontend/src/shared/lib/uiActions.ts).
- [Kết quả sơ bộ](research/01-llm-interchangeability/README.md), [nghiên cứu riêng](research/03-context-aware-dynamic-ui/README.md).

[Về mục lục](README.md)

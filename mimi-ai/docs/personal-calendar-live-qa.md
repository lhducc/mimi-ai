# Kiểm lịch cá nhân với AI thật — 03/12/2026

Đã gọi `deepseek-flash` thật qua WebSocket và Calling trong Chrome. Mỗi dịch vụ có hai lượt hỏi, gồm đọc lịch đã lưu và đối chiếu thời gian dịch vụ. Tài khoản QA, cuộc hẹn “Họp nhóm Sao Mai” và SQLite đều được tạo riêng cho kiểm thử. Các API cinema, FUTA và Highlands dùng sandbox đang chạy.

## Kết quả sau sửa

| Dịch vụ | Lịch QA ngày 04/12/2026 | Tình huống | Kết quả |
| --- | --- | --- | --- |
| Cinema | 07:00–07:45 | Suất 08:00, kết thúc 10:48 | Đọc đúng lịch, báo thiếu 15 phút so với đệm 30 phút. UI có cảnh báo, không phát sinh action đổi lựa chọn. |
| FUTA | 06:05–07:05 | Chuyến 06:00–12:15 | Đọc đúng lịch, báo trùng trực tiếp, gợi ý chuyến khác từ catalog. UI có cảnh báo, không phát sinh action đổi lựa chọn. |
| Highlands | 17:00–18:45 | Hỏi nhận đồ lúc 17:30 | Đọc đúng lịch, báo vướng cuộc họp, đề xuất nhận sau 19:15. Không phát sinh action đổi quán/giỏ. |

Bộ ba ca đạt 3/3 sau sửa. Highlands được chạy thêm một ca sau khi chỉnh hướng dẫn giữ gợi ý theo dịch vụ hiện tại và đạt. Mỗi lượt có `llm.usage` xác nhận model thật. Bằng chứng máy đọc nằm trong `artifacts/calendar-live/{cinema,bus,highlands}.json`.

## Lỗi đã tìm và sửa

- Model từng đọc timestamp UTC của lịch như giờ Việt Nam, lệch 7 tiếng và kết luận không vướng. Snapshot lịch cho AI nay có timestamp `+07:00`, `atLocal`, `endLocal` và timezone rõ ràng.
- Model từng tính sai đệm, coi khoảng cách 15 phút là đủ cho yêu cầu 30 phút. Backend nay tính `overlap` hoặc `insufficient_buffer`, số phút cách nhau và đệm cần có từ `scheduleWindow` của surface đang mở. Model nhận kết quả tính cùng giờ dịch vụ đã định dạng tại Việt Nam.
- Highlands có lần gợi ý phim khi người dùng chỉ hỏi lịch. Hướng dẫn hội thoại được chỉnh để câu hỏi đọc lịch kết thúc ở tên/giờ và mọi gợi ý thêm bám dịch vụ đang mở.
- Cảnh báo cinema ưu tiên giờ kết thúc từ API suất chiếu, đồng bộ dữ liệu thời gian cấp cho AI.

## Kiểm tra hồi quy và phạm vi

`npm run check` đạt. Backend đạt 259 test, 1 skip. Có test hồi quy cho đổi timezone, thiếu đệm, trùng trực tiếp, đúng ngưỡng 30 phút và ngữ cảnh thời gian không hợp lệ.

Các ca dùng nhập chữ trong Calling, chưa kiểm microphone, STT hoặc TTS. Chưa tạo đơn, phát hành vé hoặc thanh toán trong lượt này. Highlands chưa có card xung đột theo giờ nhận vì luồng hiện tại chưa có trường đặt giờ nhận. Model phản hồi từ lịch và giờ nhận nêu trong câu hỏi. Các ca trên có phạm vi hữu hạn, chưa phải benchmark độ chính xác trên mọi cách nói.

Chạy lại khi các sandbox đã sẵn sàng.

```sh
node scripts/test-personal-calendar.mjs --live-ai
node scripts/test-personal-calendar.mjs --live-ai --grep highlands
```

Lệnh bật gọi DeepSeek và giới hạn 60 model calls cho một tiến trình test. API key được đọc từ cấu hình backend hiện có, không ghi vào báo cáo.

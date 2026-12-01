# 13 — Đặc tả: Phim, rạp, phòng, lịch chiếu (M04–M08)

## Phim
- Trạng thái `NOW_SHOWING | COMING_SOON | SPECIAL | ARCHIVED` (LOTTE thêm `ENDED`). Xoá phim đã có suất → ARCHIVED, chưa có suất → xoá cứng (`N/movie/MovieController.java:84-96`).
- `age_rating ∈ {P, K, T13, T16, T18}` chỉ để hiển thị.
- LUMIO: `duration_minutes` có thể null (phim tham chiếu); xếp lịch bị chặn với `DURATION_UNKNOWN`.

## Rạp / phòng
- Bật/tắt `cinemas.active`, `halls.active`. Suất của rạp/phòng tắt bị ẩn khỏi danh sách công khai và không giữ ghế được, nhưng **vé đã bán không được xử lý** (F-012).

## Lịch chiếu
- Tạo: giờ chiếu ở tương lai, phòng active, phim chưa ARCHIVED, `ends_at = starts_at + duration`, không chồng với suất khác trong phòng trong khoảng `[start − 15', end + 15']` (`N/showtime/ShowtimeService.java:195-204`). Khoá dòng `halls` (`lockById`) để tuần tự hoá việc tạo đồng thời trong cùng phòng. ✓
- Truy vấn chồng lịch tính cả suất **chưa publish**. ✓
- Sửa lịch khi đã có claim sống: chỉ ẩn/hiện. Ẩn suất đã bán vé không có quy trình huỷ/hoàn (F-012).
- Không có quảng cáo/trailer trước phim trong tính thời lượng, không thời gian dọn theo loại phòng. Hằng 15' cố định (F-019).
- Múi giờ nghiệp vụ `Asia/Ho_Chi_Minh`; DB lưu `timestamptz`. ✓

## Truy vấn công khai
`/api/showtimes?movieId&cinemaId&date`: chỉ suất published, chưa bắt đầu, rạp và phòng active.

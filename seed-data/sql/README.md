# SQL Dumps đầy đủ cho 3 hệ thống rạp

Thư mục này chứa bản dump SQL đầy đủ (schema + data) của 3 database PostgreSQL:

| Hệ thống | Database (`application.yml`) | File SQL | Dữ liệu chính |
|---|---|---|---|
| **CGV** | `lumio` | `cgv_lumio.sql` | 94 rạp, 82 phim, 285 phòng, 26.541 ghế, 39.105 suất chiếu, 3.638 đơn |
| **LOTTE** | `lotte` | `lotte.sql` | 43 rạp, 69 phim, 129 phòng, 11.481 ghế, 18.469 suất chiếu, 3.653 đơn |
| **CINESTAR** | `cinema` | `cinestar_cinema.sql` | 18 rạp, 106 phim, 57 phòng, 6.249 ghế, 6.842 suất chiếu, 2.359 đơn |

## Khôi phục nhanh (1 lệnh)

### Windows (PowerShell)
```powershell
.\seed-data\sql\restore.ps1
```
*(Mặc định kết nối `localhost:5432`, user `postgres`, password `root` — khớp với `application.yml`. Có thể truyền `-PgUser`, `-PgPassword`, `-PgHost`, `-PgPort` nếu khác.)*

### macOS / Linux
```bash
bash seed-data/sql/restore.sh
```

## Khôi phục thủ công từng DB
```bash
psql -U postgres -d lumio  -f seed-data/sql/cgv_lumio.sql
psql -U postgres -d lotte  -f seed-data/sql/lotte.sql
psql -U postgres -d cinema -f seed-data/sql/cinestar_cinema.sql
```

> Khi khởi chạy backend Spring Boot sau khi import, Flyway sẽ tự động áp dụng các migration mới hơn (nếu có) mà không làm mất dữ liệu đã import.

# SQL Dumps đầy đủ cho 3 hệ thống rạp

Thư mục này chứa bản dump SQL đầy đủ (schema + data) của 3 database PostgreSQL:

| Hệ thống | Database (`application.yml`) | File SQL | Dữ liệu chính |
|---|---|---|---|
| **CGV** | `lumio` | `cgv_lumio.sql` | 94 rạp, 82 phim, 285 phòng, 26.541 ghế, 39.105 suất chiếu, 3.638 đơn |
| **LOTTE** | `lotte` | `lotte.sql` | 43 rạp, 69 phim, 129 phòng, 11.481 ghế, 18.469 suất chiếu, 3.653 đơn |
| **CINESTAR** | `cinema` | `cinestar_cinema.sql` | 18 rạp, 106 phim, 57 phòng, 6.249 ghế, 6.842 suất chiếu, 2.359 đơn |

## Tự động import khi bấm Run project (mặc định)

Chỉ cần `git pull` và bấm **Run** `CgvApplication`, `LotteApplication`, hoặc `CinestarApplication` (trong IntelliJ / VS Code hoặc `mvn spring-boot:run`):

1. Nếu database (`lumio`, `lotte`, `cinema`) chưa tồn tại trên PostgreSQL local (`localhost:5432`, `postgres`/`root`), ứng dụng sẽ **tự động `CREATE DATABASE`**.
2. Nếu database chưa có dữ liệu, `SqlDumpAutoImporter` sẽ **tự động import file `.sql` tương ứng** qua JDBC (`CopyManager`, không cần cài `psql` vào `PATH`).
3. Flyway tự động chạy tiếp các migration mới nhất (`V20`–`V22`).
4. Từ lần chạy thứ 2 trở đi, thấy DB đã có dữ liệu sẽ bỏ qua trong ~30ms.

*(Để tắt tự động import nếu muốn: thêm `app.auto-import-sql=false`.)*

## Khôi phục thủ công (tùy chọn)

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

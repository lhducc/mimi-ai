# Seed data 30/11–12/12/2026
Demo databases only: `cgv_demo`, `cinestar_demo`, `lotte_demo`. People, sales, occupancy, seat maps and most prices are SIMULATED; they are not business data of CGV, LOTTE or CINESTAR. Provenance of every movie, cinema, hall and show: `seed_meta.provenance`.

- Run a backend: `.\seed-data\scripts\run-demo.ps1 cgv|cinestar|lotte`
- Seed: `python seed-data/scripts/seed.py --brand cgv --dry-run|--apply` (PGPASSWORD set)
- Verify: `python seed-data/validators/integrity.py`
- Refresh CINESTAR: `python seed-data/collectors/cinestar/collect.py`, then `python seed-data/scripts/refresh.py --dry-run|--apply`
- Accounts: admin@ / staff@ / customer@ `cgv.local`, `cinestar.local`, `lotte.sandbox`, password `Demo@12345`
- Seeder tests: `python seed-data/tests/test_seed.py`
- With a backend off, integrity reports expired holds until its scheduler runs again.

## Lịch demo 03/12–12/12/2026 trên sandbox hiện có

`scripts/contest_catalog.py` xuất một giao dịch SQL cho từng chuỗi. Phạm vi gồm bốn chi nhánh TP.HCM mỗi chuỗi và sáu phim đang chiếu theo snapshot CineStar trong repo. Suất bổ sung là lịch mô phỏng theo thời lượng phim, phòng hiện có, khoảng đệm 15 phút và giá theo khung giờ. Ghế đặt mô phỏng có số lượng và vị trí khác nhau theo suất, cố định khi tải lại. SQL giữ ghế đã đặt và đang giữ, chỉ bổ sung vào ghế trống và chừa ít nhất sáu chỗ trống khi có thể. Đơn mô phỏng thuộc tài khoản dữ liệu riêng và không tạo thanh toán.

```bash
python3 seed-data/scripts/contest_catalog.py --brand cinestar --output /tmp/cinestar-contest.sql
# Kiểm tra trên bản sao DB trước. Đúng tên database theo cấu hình service.
psql -X -v ON_ERROR_STOP=1 -d cinema -f /tmp/cinestar-contest.sql
```

Dùng `--brand cgv` với DB `lumio` và `--brand lotte` với DB `lotte`. Script cũng chấp nhận tên DB `<brand>_demo` cho bản sao. Sau khi chạy trên bản sao, kiểm tra API danh mục và số suất ngày 12/12, sao lưu ba DB sandbox rồi áp dụng cùng SQL lên EC2. Lỗi thiếu tọa độ chi nhánh hoặc thiếu lịch trong ngày trọn vẹn còn lại sẽ rollback giao dịch của chuỗi đó.

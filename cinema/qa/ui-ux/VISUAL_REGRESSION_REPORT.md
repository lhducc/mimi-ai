# Báo Cáo Hồi Quy Trực Quan (Visual Regression — Pixelmatch)

- **Tổng số cặp ảnh so sánh (`before/` vs `after/`):** 143
- **Số ảnh có thay đổi có chủ đích sau khi sửa UI/UX:** 117 (ảnh diff lưu tại `qa/ui-ux/screenshots/diff/`)
- **Số ảnh giữ nguyên 100% (0px khác biệt):** 26

## Top 15 màn hình thay đổi rõ nhất (đã xác minh do bản vá màu tương phản, nút & layout)

| Tệp ảnh | Kích thước Before | Kích thước After | Pixel khác biệt | Tỉ lệ (%) |
|---|---|---|---|---|
| `lumio_home_390x844.png` | 390x4952 | 390x4974 | 613,282 | 31.755% |
| `nema_movies_390x844.png` | 390x12343 | 390x12351 | 1,138,552 | 23.652% |
| `lumio_movies_390x844.png` | 390x13721 | 390x13729 | 1,151,565 | 21.52% |
| `nema_cinema-detail_390x844.png` | 390x4654 | 390x4670 | 378,144 | 20.834% |
| `nema_home_390x844.png` | 390x4654 | 390x4670 | 378,144 | 20.834% |
| `nema_home_1440x900.png` | 1440x3988 | 1440x4004 | 894,046 | 15.568% |
| `lotte_cinema-detail_390x844.png` | 390x3609 | 390x3625 | 216,267 | 15.365% |
| `lumio_cinema-detail_390x844.png` | 390x4167 | 390x4189 | 247,338 | 15.22% |
| `nema_cinema-detail_1440x900.png` | 1440x3988 | 1440x4004 | 856,590 | 14.916% |
| `lotte_cinema-detail_1440x900.png` | 1440x2591 | 1440x2607 | 537,467 | 14.405% |
| `lotte_my-tickets_390x844.png` | 390x29511 | 390x29519 | 1,556,575 | 13.525% |
| `lotte_my-tickets_1440x900.png` | 1440x15963 | 1440x15971 | 2,248,675 | 9.782% |
| `lotte_movies_390x844.png` | 390x9180 | 390x9180 | 299,643 | 8.369% |
| `lotte_cinemas_390x844.png` | 390x9888 | 390x9888 | 255,740 | 6.632% |
| `lumio_cinemas_390x844.png` | 390x18215 | 390x18215 | 435,449 | 6.13% |

# 05 — Báo Cáo Integration Test (Real Embedded PostgreSQL)

Toàn bộ suite `BusinessRulesIntegrationTest` chạy trên **Embedded PostgreSQL thật** với Spring Boot 3.4 + Flyway + MockMvc:

| Hệ thống | Lệnh chạy | Tests run | PASS | FAIL | ERROR | SKIPPED (do `@EnabledIf` khác rạp) | Thời gian |
|---|---|---:|---:|---:|---:|---:|---|
| **LOTTE** | `mvn test -Dtest=BusinessRulesIntegrationTest` | 176 | **163** | **0** | **0** | 13 (`@EnabledIf("cgv")`) | 11m 54s |
| **CGV** | `mvn test -Dtest=BusinessRulesIntegrationTest` | 176 | **172** | **0** | **0** | 4 (`@EnabledIf("lotte")`) | 09m 52s |
| **CINESTAR** | `mvn test -Dtest=BusinessRulesIntegrationTest` | 174 | **142** | **0** | **0** | 32 (`@EnabledIf("loyalty/cgv/lotte")`) | 06m 04s |
| **TỔNG** | — | **526** | **477** | **0** | **0** | **49** | — |

## Danh sách test `@Disabled("POLICY...")` đã gỡ và PASS
1. `e10_F013_khong_soat_truoc_gio_chieu_hang_tram_ngay` — PASS (LOTTE, CGV, CINESTAR)
2. `f08_F012_tat_phong_da_ban_ve` — PASS (LOTTE, CGV, CINESTAR)
3. `f09_F012_an_suat_da_ban_ve` — PASS (LOTTE, CGV, CINESTAR)
4. `f10_F012_khoa_ghe_da_ban` — PASS (LOTTE, CGV, CINESTAR)
5. `f11_F021_phim_ARCHIVED_khong_ban` — PASS (LOTTE, CGV, CINESTAR)
6. `g10_F007_voucher_bi_tat_truoc_khi_tra` — cập nhật assertion theo policy F-007 mới (giữ reservation + chặn đơn mới) — PASS (LOTTE, CGV)
7. `g12_moi_hoan_ve_phai_ha_hang` — PASS (LOTTE, CGV)
8. `g18_F016_tieu_het_diem_roi_hoan_thi_so_cai_van_khop` — PASS (LOTTE, CGV)
9. `g20_F008_ve_tre_em_phim_T18` — PASS (CGV)
10. `g22_moi_toan_ve_tre_em_khong_nguoi_lon` — cập nhật theo policy mới (chặn `K`, cho phép `P` kèm `requires_counter_verification=true`) — PASS (CGV)
11. `g24_F004_1_khach_dung_voucher_nhieu_lan` — PASS (LOTTE)

## Các test mới bổ sung & PASS
- `p01_F013_checkin_boundary_windows` (LOTTE, CGV, CINESTAR)
- `p02_F014_staff_cinema_assignment` (LOTTE, CGV, CINESTAR)
- `p03_F015_refund_tx_type_positive_amount` (LOTTE, CGV, CINESTAR)
- `p04_small_amount_1_to_999_adjusts_to_zero` (LOTTE, CGV)
- `p05_full_refund_only_rejects_partial` (LOTTE, CGV)

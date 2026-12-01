# 03 — Báo Cáo Database Migration

Tất cả migration mới đều được kiểm thử tự động trên **Embedded PostgreSQL thật** kể cả luồng nâng cấp từ schema cũ có dữ liệu legacy (`i31_V20_tren_db_cu_co_don_trung`).

| Hệ thống | Migration mới | Nội dung chính | Kết quả Flyway |
|---|---|---|---|
| **LOTTE** | `LOTTE/backend/src/main/resources/db/migration/V21__business_policies.sql` | `vouchers.per_user_limit`, `voucher_redemptions.user_id`, `bookings` snapshot & small-amount columns, `staff_cinemas`, `payments.tx_type/tx_status` + migrate `REFUNDED`→`REFUND` dương, `loyalty_ledger`, bỏ constraint `points >= 0`. | ✅ PASS (0.155s trên schema legacy `mig...`) |
| **CGV** | `CGV/backend/src/main/resources/db/migration/V22__business_policies.sql` | `bookings` snapshot + `child_only_warning` + `requires_counter_verification` + `original_amount`/`adjustment_amount`, `staff_cinemas`, `payments.tx_type/tx_status` + migrate số âm→dương, bỏ `users_points_check`, `membership_tier_history`. | ✅ PASS |
| **CINESTAR** | `CINESTAR/backend/src/main/resources/db/migration/V22__business_policies.sql` | `staff_cinemas` (không tự cấp quyền), `payments.tx_type/tx_status` + migrate `REFUND` dương. | ✅ PASS (0.093s trên schema legacy `mig...`) |

**Bảo toàn dữ liệu & an toàn:**
- Không sửa bất kỳ migration cũ nào (`V1..V21`), đảm bảo checksum Flyway nguyên vẹn.
- Không tự động cấp quyền toàn rạp cho nhân viên trong migration `staff_cinemas`.
- Không reset hoặc đụng chạm database production/local của người dùng.

# 08 — Báo Cáo Hồi Quy (Regression Report)

- Toàn bộ các ca kiểm thử hồi quy hiện có trong `BusinessRulesIntegrationTest` (nhóm A: giữ ghế & race condition, B: combo/huỷ/phân quyền, C: thanh toán idempotency, D: MoMo HMAC/IPN/return/reconciliation, E: soát vé/hoàn vé, F: admin lịch chiếu/phòng/ghế, G: voucher/điểm/hạng, H: bất biến DB, I: sửa lỗi giao dịch & migration V20→V21/V22) đều chạy và **PASS 100%** trên cả 3 hệ thống:
  - **LOTTE:** 163 PASS / 0 FAIL / 0 ERROR
  - **CGV:** 172 PASS / 0 FAIL / 0 ERROR
  - **CINESTAR:** 142 PASS / 0 FAIL / 0 ERROR
- Ghi nhận 1 cảnh báo deadlock PostgreSQL được xử lý đúng bởi retry/rollback trong ca race `g05_race_luot_cuoi` trên CGV — kết quả cuối cùng đúng bất biến (chỉ 1 đơn xác nhận với voucher, test PASS).

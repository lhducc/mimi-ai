# Trạng thái thanh toán (`momo_orders`)
```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> PAID: thành công đã ký, đúng tiền, đơn còn hạn
  CREATED --> FAILED: thất bại đã ký
  FAILED --> PAID: thành công đến sau
  CREATED --> NOT_APPLIED: đã nhận tiền, không áp được
  FAILED --> NOT_APPLIED: thành công đến muộn, không áp được
  NOT_APPLIED --> REFUNDED: admin ghi nhận (một lần)
```
- PAID, NOT_APPLIED, REFUNDED bỏ qua callback sau. FAILED không hạ PAID.
- Tách khỏi trạng thái đơn; `applyGatewayResult` chạy giao dịch riêng nên bản ghi tiền không bị rollback.
- Khoá idempotency: `momo-<order>` (lỗi), `momo-<order>-paid` (thành công).
- Redirect không phải bằng chứng: phải đúng HMAC. Order lạ: chỉ bỏ qua, không có bản ghi (không có đơn để gắn).
- "Refund processing" chưa có: chưa tích hợp API hoàn tiền.

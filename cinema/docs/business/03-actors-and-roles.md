# 03 — Tác nhân và quyền

| Tác nhân | Định danh kỹ thuật | Quyền hiện có (theo code) | Ghi chú |
|---|---|---|---|
| Khách vãng lai | anonymous | GET phim/rạp/suất/bắp nước, sơ đồ ghế, geo (`N/security/SecurityConfig.java:69-71`) | Chưa đăng nhập thì không giữ ghế được |
| Khách hàng | `CUSTOMER` | Giữ ghế, chọn combo, thanh toán (demo + MoMo test), huỷ đơn PENDING, xem vé của mình; LUMIO/LOTTE thêm voucher và tự hoàn vé | Kiểm tra quyền sở hữu ở `lockOwned`/`detailFor` (trả 404 thay vì 403 để không dò được id) |
| Nhân viên | `STAFF` | `/api/staff/**`: kiểm/soát vé, xem suất hôm nay, tra đơn theo mã | **Không gắn chi nhánh**: thấy mọi rạp, mọi đơn kèm email khách (F-014) |
| Quản trị | `ADMIN` | `/api/admin/**` + mọi quyền staff; hoàn tiền mọi đơn | Một vai trò duy nhất cho toàn hệ thống |
| Cổng MoMo (test) | không có phiên | `/api/payments/momo/return`, `/ipn` công khai, tin cậy dựa trên chữ ký HMAC | Xem 08 |
| Job hệ thống | `@Scheduled expireAll` | Chuyển PENDING quá hạn → EXPIRED, nhả ghế | Mỗi 30s (`app.expiry-sweep-ms`) |

Vai trò chưa có nhưng thường cần: quản lý chi nhánh, thu ngân, CSKH, kế toán đối soát (xem `27-stakeholder-decisions.md`).

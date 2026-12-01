# 12 — Đặc tả: Thành viên và điểm (M24, M25)

## LUMIO
- Hạng `membership_tiers`: MEMBER (0), SILVER (2.000.000), GOLD (4.000.000), PLATINUM (8.000.000) theo `users.annual_spend`; tỉ lệ tích điểm vé/F&B tuỳ hạng.
- Tích điểm khi CONFIRMED: `floor((paidSeats × ticket% + paidFnb × fnb%) / 100 / 1000)`, chia tỉ lệ số tiền thực trả (`LU/loyalty/CommerceService.java:209-222`). Mỗi đơn chỉ 1 EARN và 1 REDEEM nhờ `uq_loyalty_booking_kind`. ✓
- Dùng điểm: gắn khi PENDING, trừ khi CONFIRMED bằng `UPDATE … WHERE points >= ?`, cộng `CHECK (points >= 0)` → **điểm không âm**. ✓
- Lên hạng tự động sau mỗi đơn; hoàn vé giảm `annual_spend` nhưng **không hạ hạng** (`upgradeTier` chỉ gọi trong `onConfirmed`). Đây là quyết định cần stakeholder.
- `annual_spend` không có cơ chế reset theo năm (tên gọi "annual" chưa được thực thi). Thiếu yêu cầu.
- Thông báo in-app: `notifications`, `GET /api/me/notifications`.

## LOTTE
- `memberships(points, tier)`; cộng `total/1000` điểm khi SUCCESS (`LO/booking/BookingService.java:212-217`); hạng MEMBER/VIP (≥1500)/VVIP (≥4000) theo điểm hiện có.
- Không có chức năng dùng điểm. Hoàn vé trừ điểm và có thể **hạ hạng ngầm** vì tier chỉ được tính lại khi có đơn thành công tiếp theo (hiện tier không cập nhật lúc hoàn). Không nhất quán; cần quyết định.

## NEMA
Không có.

## Rủi ro
- F-001: simulator cho phép tự "trả tiền" và được tích điểm/lên hạng không tốn tiền (LUMIO, LOTTE).
- F-005: điểm đã gắn có thể vượt số tiền phải trả sau khi đổi voucher/loại vé/combo.
- F-016: thu hồi điểm kẹp ở 0.

# 02 — Ánh Xạ Triển Khai (Implementation Mapping)

| Policy ID | CGV | LOTTE | CINESTAR |
|---|---|---|---|
| **F-004 / SD-07** | Đã có `per_user_limit` sẵn trong `V8` & `CommerceService` | `V21__business_policies.sql`, `BookingService.applyVoucher`, `SandboxController` | Không áp dụng (không có voucher) |
| **F-007** | `V22__business_policies.sql`, `CommerceService.applyVoucher` & `recompute` | `V21__business_policies.sql`, `BookingService.applyVoucher` | Không áp dụng |
| **F-008 / SD-08** | `MovieAgeRestrictionPolicy.java`, `CommerceService.setTicketTypes`, `BookingService` | Chặn phim `C` trong `BookingService.hold` & `ShowtimeService.create` | Chặn phim `C` trong `BookingService.hold` & `ShowtimeService.create` |
| **Đơn toàn CHILD** | `V22__business_policies.sql`, `MovieAgeRestrictionPolicy`, `CommerceService`, `TicketController`, `CGV/frontend/.../StaffPage.tsx` | Không áp dụng (không có ticket_type CHILD) | Không áp dụng |
| **F-012 / SD-10** | `CinemaController.updateHall/updateSeat`, `ShowtimeService.update` | `CinemaController.updateHall/updateSeat`, `ShowtimeService.update` | `CinemaController.updateHall/updateSeat`, `ShowtimeService.update` |
| **F-013 / SD-11** | `TicketController.java`, `CGV/frontend/.../StaffPage.tsx` | `TicketController.java`, `LOTTE/frontend/.../StaffPage.tsx` | `TicketController.java`, `CINESTAR/frontend/.../StaffPage.tsx` |
| **F-014 / MR-05** | `V22__business_policies.sql`, `StaffCinemaService.java`, `TicketController.java` | `V21__business_policies.sql`, `StaffCinemaService.java`, `TicketController.java`, `BookingController.java` | `V22__business_policies.sql`, `StaffCinemaService.java`, `TicketController.java` |
| **F-016 / SD-04** | `V22__business_policies.sql`, `CommerceService.refund` | `V21__business_policies.sql`, `BookingService.refund` (`loyalty_ledger`) | Không áp dụng |
| **SD-05** | `V22__business_policies.sql` (`membership_tier_history`), `CommerceService.recalculateTier` | Đã có hạ hạng theo điểm trong `BookingService.refund` | Không áp dụng |
| **F-021 / SD-15** | `BookingService.hold`, `ShowtimeService.create/update/listPublic` | `BookingService.hold`, `ShowtimeService.create/update/listPublic` | `BookingService.hold`, `ShowtimeService.create/update/listPublic` |
| **F-015** | `V22__business_policies.sql`, `BookingService.simulatePayment`, `CommerceService.refund` | `V21__business_policies.sql`, `BookingService.simulatePayment`, `BookingService.refund` | `V22__business_policies.sql`, `BookingService.simulatePayment`, `BookingService.cancel` |
| **Payment Cutoff** | `BookingService.requireShowNotStarted` | `BookingService.requireShowNotStarted` | `BookingService.requireShowNotStarted` |
| **Đơn 1đ–999đ** | `V22__business_policies.sql`, `CommerceService.recompute` | `V21__business_policies.sql`, `BookingService.applyVoucher` | Không áp dụng (giá vé chẵn) |
| **Hoàn một phần** | `CommerceController.refund` (`PARTIAL_REFUND_NOT_SUPPORTED`) | `BookingController.refund` (`PARTIAL_REFUND_NOT_SUPPORTED`) | Chỉ hoàn toàn bộ qua `adminCancel` |

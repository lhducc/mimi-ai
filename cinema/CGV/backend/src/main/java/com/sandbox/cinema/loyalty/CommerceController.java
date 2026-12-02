package com.sandbox.cinema.loyalty;

import com.sandbox.cinema.booking.BookingService;
import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.common.AuditService;
import com.sandbox.cinema.security.AppPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
public class CommerceController {
    public record TicketTypesRequest(@NotNull Map<Long, String> seats) {}
    public record VoucherRequest(@NotBlank @Size(max = 30) String code) {}
    public record ValidateRequest(@NotNull Long bookingId, @NotBlank @Size(max = 30) String code) {}
    public record PointsRequest(@NotNull @Min(0) @Max(100000) Integer points) {}
    public record VoucherAdminRequest(@NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{3,30}") String code, @NotBlank @Size(max = 120) String title,
                                      @Size(max = 400) String description, @NotBlank @Pattern(regexp = "PERCENT|FIXED") String kind,
                                      @NotNull @Min(1) Integer value, @Min(1) Integer maxDiscount, @NotNull @Min(0) Integer minOrder,
                                      @Min(1) Integer usageLimit, @NotNull @Min(1) Integer perUserLimit, @NotNull @Min(1) @Max(4) Integer minTierRank,
                                      @Min(1) @Max(7) Integer weekdayOnly, @NotNull Instant startsAt, @NotNull Instant endsAt,
                                      @NotNull Boolean isPublic, @NotNull Boolean active) {}

    private final CommerceService commerce;
    private final BookingService bookings;
    private final JdbcTemplate jdbc;
    private final AuditService audit;

    public CommerceController(CommerceService commerce, BookingService bookings, JdbcTemplate jdbc, AuditService audit) {
        this.commerce = commerce; this.bookings = bookings; this.jdbc = jdbc; this.audit = audit;
    }

    @GetMapping("/api/ticket-types")
    public List<CommerceService.TicketType> ticketTypes() { return commerce.ticketTypes(); }

    @GetMapping("/api/membership/tiers")
    public List<CommerceService.Tier> tiers() { return commerce.tiers(); }

    @GetMapping("/api/promotions")
    public List<CommerceService.VoucherView> promotions() { return commerce.publicVouchers(); }

    @PutMapping("/api/bookings/{id}/ticket-types")
    public BookingService.BookingDetail setTicketTypes(@PathVariable Long id, @Valid @RequestBody TicketTypesRequest r, @AuthenticationPrincipal AppPrincipal p) {
        commerce.setTicketTypes(p, id, r.seats());
        return bookings.detailFor(p, id);
    }

    @PostMapping("/api/vouchers/validate")
    public CommerceService.VoucherCheck validate(@Valid @RequestBody ValidateRequest r, @AuthenticationPrincipal AppPrincipal p) {
        return commerce.validate(p, r.bookingId(), r.code());
    }

    /** 200 with the updated booking when applied; 422 with the reason when the voucher is not valid. */
    @PutMapping("/api/bookings/{id}/voucher")
    public BookingService.BookingDetail applyVoucher(@PathVariable Long id, @Valid @RequestBody VoucherRequest r, @AuthenticationPrincipal AppPrincipal p) {
        CommerceService.VoucherCheck c = commerce.applyVoucher(p, id, r.code());
        if (!c.valid()) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "VOUCHER_INVALID", c.reason());
        return bookings.detailFor(p, id);
    }

    @DeleteMapping("/api/bookings/{id}/voucher")
    public BookingService.BookingDetail removeVoucher(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        commerce.removeVoucher(p, id);
        return bookings.detailFor(p, id);
    }

    @PutMapping("/api/bookings/{id}/points")
    public BookingService.BookingDetail points(@PathVariable Long id, @Valid @RequestBody PointsRequest r, @AuthenticationPrincipal AppPrincipal p) {
        commerce.setPoints(p, id, r.points());
        return bookings.detailFor(p, id);
    }

    public record RefundRequest(Integer amount, List<Long> seatIds, List<Long> ticketIds) {}

    @PostMapping("/api/bookings/{id}/refund")
    public BookingService.BookingDetail refund(@PathVariable Long id,
                                               @RequestBody(required = false) RefundRequest req,
                                               @AuthenticationPrincipal AppPrincipal p) {
        if (req != null && ((req.seatIds() != null && !req.seatIds().isEmpty())
                || (req.ticketIds() != null && !req.ticketIds().isEmpty())
                || (req.amount() != null && req.amount() > 0))) {
            BookingService.BookingDetail cur = bookings.detailFor(p, id);
            if ((req.seatIds() != null && !req.seatIds().isEmpty())
                    || (req.ticketIds() != null && !req.ticketIds().isEmpty())
                    || (req.amount() != null && req.amount() != cur.total())) {
                throw ApiException.badRequest("PARTIAL_REFUND_NOT_SUPPORTED",
                        "Hệ thống hiện chỉ hỗ trợ hoàn toàn bộ đơn hàng hợp lệ");
            }
        }
        commerce.refund(p, id);
        return bookings.detailFor(p, id);
    }

    @GetMapping("/api/me/membership")
    public CommerceService.Membership membership(@AuthenticationPrincipal AppPrincipal p) { return commerce.membership(p.id()); }

    @GetMapping("/api/me/notifications")
    public List<CommerceService.Notification> notifications(@AuthenticationPrincipal AppPrincipal p) { return commerce.notifications(p.id()); }

    @PostMapping("/api/me/notifications/read")
    public void readAll(@AuthenticationPrincipal AppPrincipal p) { commerce.markAllRead(p.id()); }

    // ---- admin vouchers

    @GetMapping("/api/admin/vouchers")
    public List<CommerceService.VoucherView> adminVouchers() { return commerce.allVouchers(); }

    @PostMapping("/api/admin/vouchers")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public void createVoucher(@Valid @RequestBody VoucherAdminRequest r, @AuthenticationPrincipal AppPrincipal p) {
        check(r);
        jdbc.update("""
            INSERT INTO vouchers(code, title, description, kind, value, max_discount, min_order, usage_limit, per_user_limit, min_tier_rank,
                                 weekday_only, starts_at, ends_at, public, active) VALUES (upper(?),?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            r.code(), r.title(), r.description(), r.kind(), r.value(), r.maxDiscount(), r.minOrder(), r.usageLimit(), r.perUserLimit(),
            r.minTierRank(), r.weekdayOnly(), java.sql.Timestamp.from(r.startsAt()), java.sql.Timestamp.from(r.endsAt()), r.isPublic(), r.active());
        audit.record(p.id(), "VOUCHER_CREATE", "voucher", null, r.code());
    }

    @PutMapping("/api/admin/vouchers/{id}")
    @Transactional
    public void updateVoucher(@PathVariable Long id, @Valid @RequestBody VoucherAdminRequest r, @AuthenticationPrincipal AppPrincipal p) {
        check(r);
        int n = jdbc.update("""
            UPDATE vouchers SET code = upper(?), title = ?, description = ?, kind = ?, value = ?, max_discount = ?, min_order = ?, usage_limit = ?,
                   per_user_limit = ?, min_tier_rank = ?, weekday_only = ?, starts_at = ?, ends_at = ?, public = ?, active = ? WHERE id = ?""",
            r.code(), r.title(), r.description(), r.kind(), r.value(), r.maxDiscount(), r.minOrder(), r.usageLimit(), r.perUserLimit(),
            r.minTierRank(), r.weekdayOnly(), java.sql.Timestamp.from(r.startsAt()), java.sql.Timestamp.from(r.endsAt()), r.isPublic(), r.active(), id);
        if (n == 0) throw ApiException.notFound("Voucher");
        audit.record(p.id(), "VOUCHER_UPDATE", "voucher", id, r.code());
    }

    private static void check(VoucherAdminRequest r) {
        if (!r.endsAt().isAfter(r.startsAt())) throw ApiException.badRequest("INVALID_DATES", "Ngày kết thúc phải sau ngày bắt đầu");
        if ("PERCENT".equals(r.kind()) && r.value() > 100) throw ApiException.badRequest("INVALID_PERCENT", "Phần trăm tối đa 100");
    }
}

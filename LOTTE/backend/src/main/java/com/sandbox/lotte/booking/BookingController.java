package com.sandbox.lotte.booking;

import com.sandbox.lotte.security.AppPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class BookingController {
    public record HoldRequest(@NotNull Long showtimeId, @NotEmpty @Size(max = BookingService.MAX_SEATS) List<@NotNull Long> seatIds, Long cinemaId) {}
    public record ConcessionsRequest(@NotNull @Size(max = 30) List<BookingService.ItemRequest> items) {}
    public record SimulateRequest(@NotNull BookingService.DemoOutcome outcome) {}

    private final BookingService service;
    private final com.sandbox.lotte.cinema.StaffCinemaService staffCinemas;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;

    private final boolean demoPayments;

    public BookingController(BookingService service,
                             com.sandbox.lotte.cinema.StaffCinemaService staffCinemas,
                             org.springframework.jdbc.core.JdbcTemplate jdbc,
                             @org.springframework.beans.factory.annotation.Value("${app.demo-payments.enabled:false}") boolean demoPayments) {
        this.service = service;
        this.staffCinemas = staffCinemas;
        this.jdbc = jdbc;
        this.demoPayments = demoPayments;
    }

    @PostMapping("/api/bookings/hold")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingService.BookingDetail hold(@Valid @RequestBody HoldRequest r, @AuthenticationPrincipal AppPrincipal p) {
        return service.hold(p.id(), r.showtimeId(), r.seatIds(), r.cinemaId());
    }

    @GetMapping("/api/bookings/{id}")
    public BookingService.BookingDetail get(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        return service.detailFor(p, id);
    }

    @PutMapping("/api/bookings/{id}/concessions")
    public BookingService.BookingDetail concessions(@PathVariable Long id, @Valid @RequestBody ConcessionsRequest r, @AuthenticationPrincipal AppPrincipal p) {
        return service.setConcessions(p, id, r.items());
    }

    @PostMapping("/api/bookings/{id}/cancel")
    public BookingService.BookingDetail cancel(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        return service.cancel(p, id);
    }

    public record DemoPaymentsConfig(boolean enabled) {}

    /** Lets the checkout hide the simulator buttons when the simulator is off. */
    @GetMapping("/api/demo-payments/config")
    public DemoPaymentsConfig demoConfig() { return new DemoPaymentsConfig(demoPayments); }

    /** LOCAL DEMO payment simulator (off unless app.demo-payments.enabled). It confirms a booking without any payment. */
    @PostMapping("/api/demo-payments/{bookingId}/simulate")
    public BookingService.BookingDetail simulate(@PathVariable Long bookingId, @Valid @RequestBody SimulateRequest r,
                                                 @RequestHeader(value = "Idempotency-Key", required = false) String key,
                                                 @AuthenticationPrincipal AppPrincipal p) {
        if (!demoPayments) throw com.sandbox.lotte.common.ApiException.notFound("Thanh toán mô phỏng");
        return service.simulatePayment(p, bookingId, r.outcome(), key);
    }

    public record VoucherRequest(@Size(max = 30) String code) {}

    @PostMapping("/api/bookings/{id}/voucher")
    public BookingService.BookingDetail voucher(@PathVariable Long id, @Valid @RequestBody VoucherRequest r, @AuthenticationPrincipal AppPrincipal p) {
        return service.applyVoucher(p, id, r.code());
    }

    public record RefundRequest(Integer amount, List<Long> seatIds, List<Long> ticketIds) {}

    /** SIMULATED refund (full refund only; partial refunds are rejected). */
    @PostMapping("/api/bookings/{id}/refund")
    public BookingService.BookingDetail refund(@PathVariable Long id,
                                               @RequestBody(required = false) RefundRequest req,
                                               @AuthenticationPrincipal AppPrincipal p) {
        if (req != null && ((req.seatIds() != null && !req.seatIds().isEmpty())
                || (req.ticketIds() != null && !req.ticketIds().isEmpty())
                || (req.amount() != null && req.amount() > 0))) {
            BookingService.BookingDetail cur = service.detailFor(p, id);
            if ((req.seatIds() != null && !req.seatIds().isEmpty())
                    || (req.ticketIds() != null && !req.ticketIds().isEmpty())
                    || (req.amount() != null && req.amount() != cur.total())) {
                throw com.sandbox.lotte.common.ApiException.badRequest("PARTIAL_REFUND_NOT_SUPPORTED",
                        "Hệ thống hiện chỉ hỗ trợ hoàn toàn bộ đơn hàng hợp lệ");
            }
        }
        return service.refund(p, id);
    }

    /** Only for bookings with a total of 0; anything else needs a verified payment. */
    @PostMapping("/api/bookings/{id}/confirm-free")
    public BookingService.BookingDetail confirmFree(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        return service.confirmFree(p, id);
    }

    @GetMapping("/api/my/bookings")
    public List<BookingService.BookingDetail> mine(@AuthenticationPrincipal AppPrincipal p) {
        return service.listForUser(p.id());
    }

    @GetMapping("/api/admin/bookings")
    public List<BookingService.BookingDetail> admin(@RequestParam(required = false) String status, @RequestParam(required = false) String q,
                                                    @RequestParam(defaultValue = "100") int limit) {
        return service.listAdmin(status, q, limit);
    }

    @PostMapping("/api/admin/bookings/{id}/cancel")
    public BookingService.BookingDetail adminCancel(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        return service.cancel(p, id);
    }

    @GetMapping("/api/staff/bookings/{reference}")
    public BookingService.BookingDetail byReference(@PathVariable String reference, @AuthenticationPrincipal AppPrincipal p) {
        BookingService.BookingDetail d = service.detailByReference(reference);
        Long cinemaId = jdbc.queryForObject(
                "SELECT h.cinema_id FROM bookings b JOIN showtimes s ON s.id = b.showtime_id JOIN halls h ON h.id = s.hall_id WHERE b.id = ?",
                Long.class, d.id());
        if (cinemaId != null) staffCinemas.requireAccess(p, cinemaId);
        return d;
    }
}

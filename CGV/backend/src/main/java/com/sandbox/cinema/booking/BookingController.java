package com.sandbox.cinema.booking;

import com.sandbox.cinema.security.AppPrincipal;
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

    private final boolean demoPayments;

    public BookingController(BookingService service,
                             @org.springframework.beans.factory.annotation.Value("${app.demo-payments.enabled:false}") boolean demoPayments) {
        this.service = service;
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
        if (!demoPayments) throw com.sandbox.cinema.common.ApiException.notFound("Thanh toán mô phỏng");
        return service.simulatePayment(p, bookingId, r.outcome(), key);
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
    public BookingService.BookingDetail byReference(@PathVariable String reference) {
        return service.detailByReference(reference);
    }
}

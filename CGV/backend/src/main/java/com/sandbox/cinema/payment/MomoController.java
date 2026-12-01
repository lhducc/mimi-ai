package com.sandbox.cinema.payment;

import com.sandbox.cinema.security.AppPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

/** MoMo TEST-environment payment endpoints. return/ipn are public; they are trusted only through MoMo's signature. */
@RestController
public class MomoController {
    private final MomoService momo;
    private final List<String> origins;

    public MomoController(MomoService momo, @Value("${app.cors-origins}") String origins) {
        this.momo = momo;
        this.origins = Arrays.stream(origins.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    /** Creates a MoMo test order; the client then navigates to payUrl. */
    @PostMapping("/api/payments/momo/{bookingId}")
    public MomoService.CreateResult create(@PathVariable Long bookingId, @AuthenticationPrincipal AppPrincipal p, HttpServletRequest req) {
        return momo.create(p, bookingId, origin(req));
    }

    /** Re-checks the latest MoMo order of a booking with MoMo (fallback when the redirect / IPN was lost). */
    @PostMapping("/api/payments/momo/{bookingId}/check")
    public Map<String, Long> check(@PathVariable Long bookingId, @AuthenticationPrincipal AppPrincipal p) {
        return Map.of("bookingId", momo.checkLatest(p, bookingId));
    }

    /** Browser comes back from MoMo here (through the frontend dev proxy). */
    @GetMapping("/api/payments/momo/return")
    public ResponseEntity<Void> back(@RequestParam Map<String, String> params, HttpServletRequest req) {
        Long bookingId = momo.handleResult(params);
        String base = origin(req);
        String to = bookingId == null ? base + "/my-tickets"
                : momo.isApplied(params.getOrDefault("orderId", "")) ? base + "/booking/success/" + bookingId
                : base + "/checkout?booking=" + bookingId + "&momo=" + params.getOrDefault("resultCode", "");
        return ResponseEntity.status(HttpStatus.SEE_OTHER).header(HttpHeaders.LOCATION, URI.create(to).toString()).build();
    }

    @GetMapping("/api/admin/payments/reconciliation")
    public MomoService.ReconciliationPage reconciliation(@RequestParam(defaultValue = "NOT_APPLIED") String status, @RequestParam(required = false) Long cinemaId,
                                                         @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return momo.reconciliation(status, cinemaId, page, size);
    }

    @PostMapping("/api/admin/payments/reconciliation/{orderId}/refunded")
    public ResponseEntity<Void> markRefunded(@PathVariable String orderId, @AuthenticationPrincipal AppPrincipal p) {
        momo.markRefunded(p, orderId);
        return ResponseEntity.noContent().build();
    }

    /** Server-to-server notification from MoMo (only reaches a publicly reachable deployment). */
    @PostMapping("/api/payments/momo/ipn")
    public ResponseEntity<Void> ipn(@RequestBody Map<String, Object> body) {
        Map<String, String> p = new java.util.HashMap<>();
        body.forEach((k, v) -> p.put(k, v == null ? "" : String.valueOf(v)));
        momo.handleResult(p);
        return ResponseEntity.noContent().build();
    }

    /** Frontend origin for MoMo's redirect: the request's Origin/Referer when it is an allowed origin, else the first one. */
    private String origin(HttpServletRequest req) {
        String o = req.getHeader("Origin");
        if (o == null && req.getHeader("Referer") != null) {
            URI r = URI.create(req.getHeader("Referer"));
            o = r.getScheme() + "://" + r.getAuthority();
        }
        return o != null && origins.contains(o) ? o : origins.get(0);
    }
}

package com.sandbox.cinema.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sandbox.cinema.booking.BookingService;
import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.security.AppPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * MoMo payment gateway, TEST ENVIRONMENT ONLY (test-payment.momo.vn). Uses MoMo's published test merchant keys by default;
 * no real money moves. Flow: create order -> user pays on MoMo's test page -> MoMo redirects back (and posts the IPN when
 * it can reach us) -> the signed result is verified and applied through BookingService, exactly like the demo simulator.
 * The return URL is unauthenticated on purpose (the session cookie is SameSite=Strict and is not sent on a cross-site
 * redirect); trust comes from the HMAC signature and the stored order amount, not from the browser.
 */
@Service
public class MomoService {
    private static final Logger log = LoggerFactory.getLogger(MomoService.class);
    private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private static final ObjectMapper JSON = new ObjectMapper();

    private final JdbcTemplate jdbc;
    private final BookingService bookings;
    private final String endpoint, partnerCode, accessKey, secretKey, requestType, prefix;
    private final long payHoldMinutes;

    public MomoService(JdbcTemplate jdbc, BookingService bookings,
                       @Value("${app.momo.endpoint:https://test-payment.momo.vn}") String endpoint,
                       @Value("${app.momo.partner-code:MOMO}") String partnerCode,
                       @Value("${app.momo.access-key:F8BBA842ECF85}") String accessKey,
                       @Value("${app.momo.secret-key:K951B6PE1waDMi640xX08PD3vg6EkVlz}") String secretKey,
                       @Value("${app.momo.request-type:payWithMethod}") String requestType,
                       @Value("${app.momo.order-prefix:CINESTAR}") String prefix,
                       @Value("${app.momo.pay-hold-minutes:15}") long payHoldMinutes) {
        if (!isTestEndpoint(endpoint)) throw new IllegalStateException("app.momo.endpoint must be MoMo's test environment");
        this.jdbc = jdbc; this.bookings = bookings; this.endpoint = endpoint; this.partnerCode = partnerCode;
        this.accessKey = accessKey; this.secretKey = secretKey; this.requestType = requestType; this.prefix = prefix;
        this.payHoldMinutes = payHoldMinutes;
    }

    public record CreateResult(String orderId, String payUrl, String deeplink, String qrCodeUrl) {}

    /** Creates a MoMo test order for the caller's pending booking and returns MoMo's payment page URL. */
    @Transactional
    public CreateResult create(AppPrincipal user, Long bookingId, String origin) {
        Map<String, Object> b = bookings.pendingForPayment(user, bookingId);
        long amount = ((Number) b.get("total")).longValue();
        if (amount < 1000 || amount > 50_000_000) throw ApiException.badRequest("MOMO_AMOUNT", "Số tiền ngoài giới hạn MoMo (1.000đ – 50.000.000đ)");
        String orderId = prefix + bookingId + "-" + System.currentTimeMillis();
        String orderInfo = "Thanh toan don " + b.get("reference");
        String redirectUrl = origin + "/api/payments/momo/return";
        String ipnUrl = origin + "/api/payments/momo/ipn";
        String extraData = "";
        String raw = "accessKey=" + accessKey + "&amount=" + amount + "&extraData=" + extraData + "&ipnUrl=" + ipnUrl
                + "&orderId=" + orderId + "&orderInfo=" + orderInfo + "&partnerCode=" + partnerCode
                + "&redirectUrl=" + redirectUrl + "&requestId=" + orderId + "&requestType=" + requestType;
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("partnerCode", partnerCode); body.put("requestId", orderId); body.put("amount", amount);
        body.put("orderId", orderId); body.put("orderInfo", orderInfo); body.put("redirectUrl", redirectUrl);
        body.put("ipnUrl", ipnUrl); body.put("requestType", requestType); body.put("extraData", extraData);
        body.put("lang", "vi"); body.put("autoCapture", true); body.put("signature", hmac(raw));
        JsonNode res = post("/v2/gateway/api/create", body);
        if (res.path("resultCode").asInt(-1) != 0) {
            throw ApiException.badRequest("MOMO_CREATE_FAILED", "MoMo từ chối tạo đơn: " + res.path("message").asText("không rõ lý do"));
        }
        jdbc.update("INSERT INTO momo_orders(order_id, booking_id, amount, status) VALUES (?,?,?, 'CREATED')", orderId, bookingId, amount);
        // The customer now pays on MoMo's page: keep the seats long enough so the payment does not land on an expired hold.
        jdbc.update("UPDATE bookings SET hold_expires_at = greatest(hold_expires_at, now() + make_interval(mins => ?)) WHERE id = ? AND status = 'PENDING_PAYMENT'",
                (int) payHoldMinutes, bookingId);
        return new CreateResult(orderId, res.path("payUrl").asText(null), res.path("deeplink").asText(null), res.path("qrCodeUrl").asText(null));
    }

    /** Verifies a redirect/IPN payload and applies it. Returns the booking id, or null when the payload is not trusted. */
    @Transactional
    public Long handleResult(Map<String, String> p) {
        String raw = "accessKey=" + accessKey + "&amount=" + v(p, "amount") + "&extraData=" + v(p, "extraData")
                + "&message=" + v(p, "message") + "&orderId=" + v(p, "orderId") + "&orderInfo=" + v(p, "orderInfo")
                + "&orderType=" + v(p, "orderType") + "&partnerCode=" + v(p, "partnerCode") + "&payType=" + v(p, "payType")
                + "&requestId=" + v(p, "requestId") + "&responseTime=" + v(p, "responseTime") + "&resultCode=" + v(p, "resultCode")
                + "&transId=" + v(p, "transId");
        if (!constantTimeEquals(hmac(raw), v(p, "signature"))) {
            log.warn("MoMo result with invalid signature for order {}", v(p, "orderId"));
            return null;
        }
        return apply(v(p, "orderId"), v(p, "amount"), v(p, "resultCode"), v(p, "transId"));
    }

    /** Asks MoMo for the order status (used when the redirect or IPN was missed) and applies it. */
    @Transactional
    public Long checkLatest(AppPrincipal user, Long bookingId) {
        bookings.detailFor(user, bookingId); // ownership check (404 otherwise)
        // Every unfinished attempt, not only the newest: the customer may have paid an earlier one (F-011).
        List<String> orders = jdbc.queryForList("SELECT order_id FROM momo_orders WHERE booking_id = ? AND status IN ('CREATED','FAILED') ORDER BY created_at DESC LIMIT 10", String.class, bookingId);
        for (String orderId : orders) {
            String raw = "accessKey=" + accessKey + "&orderId=" + orderId + "&partnerCode=" + partnerCode + "&requestId=" + orderId;
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("partnerCode", partnerCode); body.put("requestId", orderId); body.put("orderId", orderId);
            body.put("lang", "vi"); body.put("signature", hmac(raw));
            JsonNode res = post("/v2/gateway/api/query", body);
            int code = res.path("resultCode").asInt(-1);
            if (code == -1 || code == 1000 || code == 7000 || code == 7002) continue; // unknown, waiting for the user or processing
            apply(orderId, res.path("amount").asText(), String.valueOf(code), res.path("transId").asText());
        }
        return bookingId;
    }

    private Long apply(String orderId, String amount, String resultCode, String transId) {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT booking_id, amount, status FROM momo_orders WHERE order_id = ? FOR UPDATE", orderId);
        if (rows.isEmpty()) return null;
        Map<String, Object> o = rows.get(0);
        Long bookingId = ((Number) o.get("booking_id")).longValue();
        boolean ok = "0".equals(resultCode) || "9000".equals(resultCode);
        // Already applied (redirect + IPN both arrive). A success after an earlier failure still counts: the money was taken.
        boolean open = "CREATED".equals(o.get("status")) || (ok && "FAILED".equals(o.get("status")));
        if (!open) return bookingId;
        if (!String.valueOf(((Number) o.get("amount")).longValue()).equals(amount)) {
            log.warn("MoMo amount mismatch for order {}", orderId);
            // A signed success for another amount is still money received: keep it for reconciliation, never confirm the booking.
            if (ok) jdbc.update("UPDATE momo_orders SET status = 'NOT_APPLIED', reason = 'AMOUNT_MISMATCH', paid_amount = ?, result_code = ?, trans_id = ?, updated_at = now() WHERE order_id = ?",
                    amount.matches("\\d{1,15}") ? Long.valueOf(amount) : null, resultCode, transId, orderId);
            return bookingId;
        }
        jdbc.update("UPDATE momo_orders SET status = ?, result_code = ?, trans_id = ?, updated_at = now() WHERE order_id = ?",
                ok ? "PAID" : "FAILED", resultCode, transId, orderId);
        try {
            bookings.applyGatewayResult(bookingId, ok ? BookingService.DemoOutcome.SUCCESS : BookingService.DemoOutcome.FAILED,
                    "momo-" + orderId + (ok ? "-paid" : ""),   // separate keys: a failure must not swallow a later success
                    ((Number) o.get("amount")).longValue());
        } catch (RuntimeException e) {
            if (ok) {
                // Money was taken but the booking cannot be confirmed (hold expired, already paid by another order,
                // cart changed after the order was created...). Keep a durable record: this order must be refunded.
                log.error("MoMo order {} PAID but not applied to booking {} ({}): needs refund", orderId, bookingId, e.getMessage());
                String why = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                jdbc.update("UPDATE momo_orders SET status = 'NOT_APPLIED', reason = ?, updated_at = now() WHERE order_id = ?",
                        why.substring(0, Math.min(200, why.length())), orderId);
            } else {
                log.info("Failed MoMo result for order {} ignored: {}", orderId, e.getMessage());
            }
        }
        return bookingId;
    }

    /** True when this MoMo order was paid AND applied to its booking. */
    public boolean isApplied(String orderId) {
        List<String> st = jdbc.queryForList("SELECT status FROM momo_orders WHERE order_id = ?", String.class, orderId);
        return !st.isEmpty() && "PAID".equals(st.get(0));
    }

    private JsonNode post(String path, Map<String, Object> body) {
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(endpoint + path)).timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(body))).build();
            return JSON.readTree(HTTP.send(req, HttpResponse.BodyHandlers.ofString()).body());
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            throw ApiException.badRequest("MOMO_UNREACHABLE", "Không kết nối được cổng MoMo (môi trường test)");
        }
    }

    private String hmac(String raw) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String v(Map<String, String> p, String k) { String s = p.get(k); return s == null ? "" : s; }

    private static boolean constantTimeEquals(String a, String b) {
        return java.security.MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    // ------------------------------------------------------------------ reconciliation (admin)

    public record Reconciliation(String orderId, String transId, Long bookingId, String reference, String cinemaName, long amount, Long paidAmount,
                                 String status, String bookingStatus, String reason, boolean refundable,
                                 java.time.Instant createdAt, java.time.Instant updatedAt, java.time.Instant resolvedAt) {}
    public record ReconciliationPage(List<Reconciliation> items, long total, int page, int size) {}

    /** Payments that were taken but could not be applied (NOT_APPLIED), and those already marked as refunded. */
    @Transactional(readOnly = true)
    public ReconciliationPage reconciliation(String status, Long cinemaId, int page, int size) {
        if (!List.of("NOT_APPLIED", "REFUNDED").contains(status)) throw ApiException.badRequest("INVALID_STATUS", "Trạng thái không hợp lệ");
        int sz = Math.max(1, Math.min(100, size)), pg = Math.max(0, Math.min(100_000, page));
        String from = " FROM momo_orders o JOIN bookings b ON b.id = o.booking_id JOIN showtimes s ON s.id = b.showtime_id "
                + "JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id WHERE o.status = ? AND (?::bigint IS NULL OR c.id = ?)";
        Long total = jdbc.queryForObject("SELECT count(*)" + from, Long.class, status, cinemaId, cinemaId);
        List<Reconciliation> items = jdbc.query("SELECT o.order_id, o.trans_id, b.id, b.reference, c.name, o.amount, o.paid_amount, o.status, b.status, o.reason, "
                + "o.created_at, o.updated_at, o.resolved_at" + from + " ORDER BY o.created_at DESC, o.order_id LIMIT ? OFFSET ?",
                (rs, i) -> new Reconciliation(rs.getString(1), rs.getString(2), rs.getLong(3), rs.getString(4), rs.getString(5), rs.getLong(6),
                        (Long) rs.getObject(7), rs.getString(8), rs.getString(9), rs.getString(10), "NOT_APPLIED".equals(rs.getString(8)),
                        ts(rs.getTimestamp(11)), ts(rs.getTimestamp(12)), ts(rs.getTimestamp(13))), status, cinemaId, cinemaId, sz, (long) pg * sz);
        return new ReconciliationPage(items, total == null ? 0 : total, pg, sz);
    }

    /** Records that an administrator refunded the order in MoMo's portal. Atomic: only one request can do it. No money is moved here. */
    @Transactional
    public void markRefunded(AppPrincipal admin, String orderId) {
        int n = jdbc.update("UPDATE momo_orders SET status = 'REFUNDED', resolved_at = now(), resolved_by = ?, updated_at = now() WHERE order_id = ? AND status = 'NOT_APPLIED'",
                admin.id(), orderId);
        if (n != 1) throw ApiException.conflict("NOT_REFUNDABLE", "Giao dịch không tồn tại hoặc đã được xử lý");
        Long bookingId = jdbc.queryForObject("SELECT booking_id FROM momo_orders WHERE order_id = ?", Long.class, orderId);
        jdbc.update("INSERT INTO audit_logs(actor_id, action, entity, entity_id, details) VALUES (?,?,?,?,?)", admin.id(), "MOMO_REFUND_RECORDED", "booking", bookingId, orderId);
    }

    /** MoMo's test host over https, or a loopback stub. A substring check would also accept another host with that text in its path. */
    static boolean isTestEndpoint(String endpoint) {
        try {
            URI u = URI.create(endpoint);
            if (u.getUserInfo() != null || u.getHost() == null) return false;
            return ("https".equals(u.getScheme()) && "test-payment.momo.vn".equals(u.getHost())) || "127.0.0.1".equals(u.getHost());
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static java.time.Instant ts(java.sql.Timestamp t) { return t == null ? null : t.toInstant(); }
}

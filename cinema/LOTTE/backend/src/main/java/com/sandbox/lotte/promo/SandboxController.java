package com.sandbox.lotte.promo;

import com.sandbox.lotte.common.ApiException;
import com.sandbox.lotte.common.AuditService;
import com.sandbox.lotte.security.AppPrincipal;
import com.sandbox.lotte.seed.PublicDataImporter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/**
 * Promotions, vouchers, membership, data provenance and the remaining admin read models
 * (payments, tickets, users, audit log). All values are sandbox data.
 */
@RestController
public class SandboxController {
    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final PublicDataImporter importer;

    public SandboxController(JdbcTemplate jdbc, AuditService audit, PublicDataImporter importer) {
        this.jdbc = jdbc; this.audit = audit; this.importer = importer;
    }

    // ------------------------------------------------------------------ public

    @GetMapping("/api/promotions")
    public List<Map<String, Object>> promotions() {
        return jdbc.queryForList("""
            SELECT id, slug, title, summary, hue, starts_on AS "startsOn", ends_on AS "endsOn" FROM promotions
            WHERE active AND ends_on >= CURRENT_DATE ORDER BY starts_on DESC""");
    }

    @GetMapping("/api/promotions/{slug}")
    public Map<String, Object> promotion(@PathVariable String slug) {
        List<Map<String, Object>> r = jdbc.queryForList("""
            SELECT id, slug, title, summary, body, hue, starts_on AS "startsOn", ends_on AS "endsOn" FROM promotions
            WHERE slug = ? AND active""", slug);
        if (r.isEmpty()) throw ApiException.notFound("Ưu đãi");
        return r.get(0);
    }

    /** Where the public catalogue came from: shown in the footer/about and on admin. */
    @GetMapping("/api/meta/data-sources")
    public Map<String, Object> dataSources() {
        return Map.of(
                "sources", jdbc.queryForList("SELECT code, name, base_url AS \"baseUrl\", notes FROM data_sources ORDER BY id"),
                "movies", jdbc.queryForList("SELECT data_status AS status, count(*) AS n FROM movies GROUP BY data_status"),
                "cinemas", jdbc.queryForList("SELECT data_status AS status, count(*) AS n FROM cinemas GROUP BY data_status"),
                "lastImport", importer.summary());
    }

    @GetMapping("/api/my/membership")
    public Map<String, Object> membership(@AuthenticationPrincipal AppPrincipal p) {
        List<Map<String, Object>> r = jdbc.queryForList("SELECT points, tier, updated_at AS \"updatedAt\" FROM memberships WHERE user_id = ?", p.id());
        Map<String, Object> m = r.isEmpty() ? Map.of("points", 0, "tier", "MEMBER") : r.get(0);
        int points = ((Number) m.get("points")).intValue();
        return Map.of("points", points, "tier", m.get("tier"),
                "nextTier", points >= 4000 ? "" : points >= 1500 ? "VVIP" : "VIP",
                "pointsToNext", points >= 4000 ? 0 : (points >= 1500 ? 4000 : 1500) - points);
    }

    // ------------------------------------------------------------------ admin: promotions & vouchers

    public record PromotionRequest(@NotBlank @Pattern(regexp = "[a-z0-9-]{3,80}") String slug, @NotBlank @Size(max = 160) String title,
                                   @NotBlank @Size(max = 300) String summary, @Size(max = 4000) String body,
                                   @NotNull @Min(0) @Max(359) Integer hue, @NotNull LocalDate startsOn, @NotNull LocalDate endsOn, Boolean active) {}

    @GetMapping("/api/admin/promotions")
    public List<Map<String, Object>> adminPromotions() {
        return jdbc.queryForList("""
            SELECT id, slug, title, summary, body, hue, starts_on AS "startsOn", ends_on AS "endsOn", active FROM promotions ORDER BY id DESC""");
    }

    @PostMapping("/api/admin/promotions")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createPromotion(@Valid @RequestBody PromotionRequest r, @AuthenticationPrincipal AppPrincipal p) {
        if (r.endsOn().isBefore(r.startsOn())) throw ApiException.badRequest("INVALID_RANGE", "Ngày kết thúc trước ngày bắt đầu");
        Long id = jdbc.queryForObject("""
            INSERT INTO promotions(slug, title, summary, body, hue, starts_on, ends_on, active) VALUES (?,?,?,?,?,?,?,?) RETURNING id""",
                Long.class, r.slug(), r.title(), r.summary(), r.body(), r.hue(), r.startsOn(), r.endsOn(), r.active() == null || r.active());
        audit.record(p.id(), "PROMOTION_CREATE", "promotion", id, r.slug());
        return Map.of("id", id);
    }

    @PutMapping("/api/admin/promotions/{id}")
    @Transactional
    public Map<String, Object> updatePromotion(@PathVariable Long id, @Valid @RequestBody PromotionRequest r, @AuthenticationPrincipal AppPrincipal p) {
        int n = jdbc.update("UPDATE promotions SET slug=?, title=?, summary=?, body=?, hue=?, starts_on=?, ends_on=?, active=? WHERE id=?",
                r.slug(), r.title(), r.summary(), r.body(), r.hue(), r.startsOn(), r.endsOn(), r.active() == null || r.active(), id);
        if (n == 0) throw ApiException.notFound("Ưu đãi");
        audit.record(p.id(), "PROMOTION_UPDATE", "promotion", id, r.slug());
        return Map.of("id", id);
    }

    @DeleteMapping("/api/admin/promotions/{id}")
    @Transactional
    public void deletePromotion(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        if (jdbc.update("DELETE FROM promotions WHERE id = ?", id) == 0) throw ApiException.notFound("Ưu đãi");
        audit.record(p.id(), "PROMOTION_DELETE", "promotion", id, null);
    }

    public record VoucherRequest(@NotBlank @Pattern(regexp = "[A-Z0-9]{3,30}") String code, @NotBlank @Size(max = 200) String description,
                                 @NotBlank @Pattern(regexp = "PERCENT|AMOUNT") String discountType, @NotNull @Min(1) Integer discountValue,
                                 @NotNull @Min(0) Integer minTotal, @NotNull @Min(1) Integer maxRedemptions, @NotNull LocalDate validUntil, Boolean active,
                                 @Min(1) Integer perUserLimit) {}

    @GetMapping("/api/admin/vouchers")
    public List<Map<String, Object>> vouchers() {
        return jdbc.queryForList("""
            SELECT v.id, v.code, v.description, v.discount_type AS "discountType", v.discount_value AS "discountValue", v.min_total AS "minTotal",
                   v.max_redemptions AS "maxRedemptions", v.per_user_limit AS "perUserLimit", v.valid_until AS "validUntil", v.active,
                   (SELECT count(*) FROM voucher_redemptions r JOIN bookings b ON b.id = r.booking_id WHERE r.voucher_id = v.id AND b.status = 'CONFIRMED') AS redeemed
            FROM vouchers v ORDER BY v.id""");
    }

    @PostMapping("/api/admin/vouchers")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createVoucher(@Valid @RequestBody VoucherRequest r, @AuthenticationPrincipal AppPrincipal p) {
        if ("PERCENT".equals(r.discountType()) && r.discountValue() > 100) throw ApiException.badRequest("INVALID_PERCENT", "Phần trăm tối đa 100");
        Integer dup = jdbc.queryForObject("SELECT count(*) FROM vouchers WHERE code = ?", Integer.class, r.code());
        if (dup != null && dup > 0) throw ApiException.conflict("DUPLICATE_CODE", "Mã đã tồn tại");
        int perUser = r.perUserLimit() == null ? 1 : r.perUserLimit();
        Long id = jdbc.queryForObject("""
            INSERT INTO vouchers(code, description, discount_type, discount_value, min_total, max_redemptions, per_user_limit, valid_until, active)
            VALUES (?,?,?,?,?,?,?,?,?) RETURNING id""", Long.class, r.code(), r.description(), r.discountType(), r.discountValue(),
                r.minTotal(), r.maxRedemptions(), perUser, r.validUntil(), r.active() == null || r.active());
        audit.record(p.id(), "VOUCHER_CREATE", "voucher", id, r.code());
        return Map.of("id", id);
    }

    @PatchMapping("/api/admin/vouchers/{id}/active")
    @Transactional
    public void toggleVoucher(@PathVariable Long id, @RequestBody Map<String, Boolean> body, @AuthenticationPrincipal AppPrincipal p) {
        boolean active = Boolean.TRUE.equals(body.get("active"));
        if (jdbc.update("UPDATE vouchers SET active = ? WHERE id = ?", active, id) == 0) throw ApiException.notFound("Voucher");
        audit.record(p.id(), active ? "VOUCHER_ENABLE" : "VOUCHER_DISABLE", "voucher", id, null);
    }

    // ------------------------------------------------------------------ admin: read models

    @GetMapping("/api/admin/payments")
    public List<Map<String, Object>> payments(@RequestParam(required = false) String outcome) {
        return jdbc.queryForList("""
            SELECT p.id, p.outcome, p.amount, p.created_at AS "createdAt", b.reference, u.email
            FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN users u ON u.id = b.user_id
            WHERE (CAST(? AS VARCHAR) IS NULL OR p.outcome = ?) ORDER BY p.id DESC LIMIT 200""", outcome, outcome);
    }

    @GetMapping("/api/admin/tickets")
    public List<Map<String, Object>> tickets(@RequestParam(required = false) String status) {
        return jdbc.queryForList("""
            SELECT t.id, t.code, t.status, t.created_at AS "createdAt", t.redeemed_at AS "redeemedAt", b.reference,
                   se.row_label || se.seat_number AS seat, m.title AS movie, c.name AS cinema, s.starts_at AS "startsAt"
            FROM tickets t JOIN bookings b ON b.id = t.booking_id JOIN booking_seats bs ON bs.id = t.booking_seat_id
            JOIN seats se ON se.id = bs.seat_id JOIN showtimes s ON s.id = b.showtime_id JOIN movies m ON m.id = s.movie_id
            JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
            WHERE (CAST(? AS VARCHAR) IS NULL OR t.status = ?) ORDER BY t.id DESC LIMIT 200""", status, status);
    }

    @GetMapping("/api/admin/users")
    public List<Map<String, Object>> users() {
        return jdbc.queryForList("""
            SELECT u.id, u.email, u.full_name AS "fullName", u.role, u.created_at AS "createdAt",
                   coalesce(ms.points, 0) AS points, coalesce(ms.tier, 'MEMBER') AS tier,
                   (SELECT count(*) FROM bookings b WHERE b.user_id = u.id AND b.status = 'CONFIRMED') AS bookings
            FROM users u LEFT JOIN memberships ms ON ms.user_id = u.id ORDER BY u.id LIMIT 300""");
    }

    @GetMapping("/api/admin/audit-logs")
    public List<Map<String, Object>> auditLogs() {
        return jdbc.queryForList("""
            SELECT a.id, a.action, a.entity, a.entity_id AS "entityId", a.details, a.created_at AS "createdAt", u.email AS actor
            FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 200""");
    }

    @GetMapping("/api/admin/reports/revenue")
    public List<Map<String, Object>> revenueByMovie() {
        return jdbc.queryForList("""
            SELECT m.title, count(DISTINCT b.id) AS bookings, coalesce(sum(b.total), 0) AS revenue
            FROM bookings b JOIN showtimes s ON s.id = b.showtime_id JOIN movies m ON m.id = s.movie_id
            WHERE b.status = 'CONFIRMED' GROUP BY m.title ORDER BY revenue DESC LIMIT 20""");
    }

    /** Re-runs the public data import (idempotent: unchanged records are skipped). */
    @PostMapping("/api/admin/import")
    public PublicDataImporter.Result reimport(@AuthenticationPrincipal AppPrincipal p) {
        PublicDataImporter.Result r = importer.importAll();
        audit.record(p.id(), "DATA_IMPORT", "import", null, r.toString());
        return r;
    }
}

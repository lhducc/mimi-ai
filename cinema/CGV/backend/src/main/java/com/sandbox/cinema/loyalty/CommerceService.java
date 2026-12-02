package com.sandbox.cinema.loyalty;

import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.common.AuditService;
import com.sandbox.cinema.security.AppPrincipal;
import com.sandbox.cinema.showtime.ShowtimeService;
import com.sandbox.cinema.user.User;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Pricing adjustments and membership for a booking: ticket types, vouchers, loyalty points, refunds.
 * Rules:
 *  - Ticket type discount applies per seat to the seat-type price, rounded to 1,000 VND.
 *  - Voucher + points are only *attached* while PENDING; they are consumed atomically when payment succeeds.
 *  - 1 point = 1,000 VND. Points earned = tier % of ticket spend + tier % of F&B spend (after discounts), credited once per booking.
 *  - Refund allowed for the owner up to 60 minutes before showtime; everything consumed is reversed.
 */
@Service
public class CommerceService {
    public static final int POINT_VALUE = 1000;
    public static final int REFUND_CUTOFF_MINUTES = 60;

    public record TicketType(String code, String name, String description, int discountPct, boolean requiresId) {}
    public record Tier(String code, String name, long minAnnualSpend, int ticketPointPct, int fnbPointPct, String perks, int rank) {}
    public record VoucherView(Long id, String code, String title, String description, String kind, int value, Integer maxDiscount,
                              int minOrder, Integer usageLimit, int usedCount, int minTierRank, Integer weekdayOnly,
                              Instant startsAt, Instant endsAt, boolean isPublic, boolean active) {}
    public record VoucherCheck(boolean valid, String code, String reason, int discount, String title) {}
    public record LoyaltyTx(Long id, String kind, int points, String note, Long bookingId, Instant at) {}
    public record Membership(String memberCode, Tier tier, Tier nextTier, long annualSpend, long spendToNext, int points,
                             int pointsValue, List<LoyaltyTx> history) {}
    public record Notification(Long id, String title, String body, String link, Instant readAt, Instant createdAt) {}

    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final com.sandbox.cinema.movie.MovieAgeRestrictionPolicy agePolicy;

    public CommerceService(JdbcTemplate jdbc, AuditService audit, com.sandbox.cinema.movie.MovieAgeRestrictionPolicy agePolicy) {
        this.jdbc = jdbc; this.audit = audit; this.agePolicy = agePolicy;
    }

    // ------------------------------------------------------------------ catalogue

    public List<TicketType> ticketTypes() {
        return jdbc.query("SELECT code, name, description, discount_pct, requires_id FROM ticket_types WHERE active ORDER BY sort_order",
                (rs, i) -> new TicketType(rs.getString(1), rs.getString(2), rs.getString(3), rs.getInt(4), rs.getBoolean(5)));
    }

    public List<Tier> tiers() {
        return jdbc.query("SELECT code, name, min_annual_spend, ticket_point_pct, fnb_point_pct, perks, rank FROM membership_tiers ORDER BY rank",
                (rs, i) -> new Tier(rs.getString(1), rs.getString(2), rs.getLong(3), rs.getInt(4), rs.getInt(5), rs.getString(6), rs.getInt(7)));
    }

    private static final String VOUCHER_COLS = "id, code, title, description, kind, value, max_discount, min_order, usage_limit, used_count, min_tier_rank, weekday_only, starts_at, ends_at, public, active";

    private VoucherView mapVoucher(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new VoucherView(rs.getLong("id"), rs.getString("code"), rs.getString("title"), rs.getString("description"), rs.getString("kind"),
                rs.getInt("value"), (Integer) rs.getObject("max_discount"), rs.getInt("min_order"), (Integer) rs.getObject("usage_limit"),
                rs.getInt("used_count"), rs.getInt("min_tier_rank"), rs.getObject("weekday_only") == null ? null : rs.getInt("weekday_only"),
                rs.getTimestamp("starts_at").toInstant(), rs.getTimestamp("ends_at").toInstant(), rs.getBoolean("public"), rs.getBoolean("active"));
    }

    public List<VoucherView> publicVouchers() {
        return jdbc.query("SELECT " + VOUCHER_COLS + " FROM vouchers WHERE public AND active AND ends_at > now() ORDER BY ends_at",
                (rs, i) -> mapVoucher(rs));
    }

    public List<VoucherView> allVouchers() {
        return jdbc.query("SELECT " + VOUCHER_COLS + " FROM vouchers ORDER BY id DESC", (rs, i) -> mapVoucher(rs));
    }

    // ------------------------------------------------------------------ pending-booking adjustments

    @Transactional
    public void setTicketTypes(AppPrincipal user, Long bookingId, Map<Long, String> bySeat) {
        lockPending(user, bookingId);
        String ageRating = jdbc.queryForObject(
                "SELECT m.age_rating FROM bookings b JOIN showtimes s ON s.id = b.showtime_id JOIN movies m ON m.id = s.movie_id WHERE b.id = ?",
                String.class, bookingId);
        Map<String, Integer> pct = new HashMap<>();
        ticketTypes().forEach(t -> pct.put(t.code(), t.discountPct()));
        for (Map.Entry<Long, String> e : bySeat.entrySet()) {
            Integer p = pct.get(e.getValue());
            if (p == null) throw ApiException.badRequest("INVALID_TICKET_TYPE", "Loại vé không hợp lệ");
            agePolicy.validateTicketType(ageRating, e.getValue(), null, null);
            int n = jdbc.update("""
                    UPDATE booking_seats SET ticket_type = ?, price = round(base_price * (100 - ?) / 100.0 / 1000) * 1000
                    WHERE booking_id = ? AND seat_id = ? AND active""", e.getValue(), p, bookingId, e.getKey());
            if (n != 1) throw ApiException.badRequest("SEAT_NOT_IN_BOOKING", "Ghế không thuộc đơn này");
        }
        // Update child-only warning & counter verification flags (K guardian check is also enforced at payment).
        List<String> allTypes = jdbc.queryForList("SELECT ticket_type FROM booking_seats WHERE booking_id = ? AND active", String.class, bookingId);
        boolean allChild = !allTypes.isEmpty() && allTypes.stream().allMatch(t -> "CHILD".equalsIgnoreCase(t));
        jdbc.update("UPDATE bookings SET child_only_warning = ?, requires_counter_verification = ? WHERE id = ?", allChild, allChild, bookingId);
        recompute(bookingId);
    }

    /** Enforces F-008 age restriction & K-rated child-only guardian rule at checkout/payment. */
    public void validateBookingAgePolicy(Long bookingId) {
        String ageRating = jdbc.queryForObject(
                "SELECT m.age_rating FROM bookings b JOIN showtimes s ON s.id = b.showtime_id JOIN movies m ON m.id = s.movie_id WHERE b.id = ?",
                String.class, bookingId);
        List<String> allTypes = jdbc.queryForList("SELECT ticket_type FROM booking_seats WHERE booking_id = ? AND active", String.class, bookingId);
        var eval = agePolicy.evaluateBookingTickets(ageRating, allTypes);
        jdbc.update("UPDATE bookings SET child_only_warning = ?, requires_counter_verification = ? WHERE id = ?",
                eval.childOnlyWarning(), eval.requiresCounterVerification(), bookingId);
    }

    @Transactional
    public VoucherCheck applyVoucher(AppPrincipal user, Long bookingId, String code) {
        Map<String, Object> b = lockPending(user, bookingId);
        VoucherCheck check = evaluate(user.id(), b, code);
        if (!check.valid()) return check;
        Long vid = jdbc.queryForObject("SELECT id FROM vouchers WHERE upper(code) = upper(?)", Long.class, code.trim());
        // F-007: snapshot discount & reservation expiration so admin edits/deactivation don't break a live hold.
        jdbc.update("""
                UPDATE bookings SET voucher_id = ?, voucher_discount_snapshot = ?,
                       voucher_reserved_at = now(), voucher_reservation_expires_at = hold_expires_at
                WHERE id = ?""", vid, check.discount(), bookingId);
        recompute(bookingId);
        return check;
    }

    @Transactional
    public void removeVoucher(AppPrincipal user, Long bookingId) {
        lockPending(user, bookingId);
        jdbc.update("""
                UPDATE bookings SET voucher_id = NULL, voucher_discount_snapshot = NULL,
                       voucher_reserved_at = NULL, voucher_reservation_expires_at = NULL
                WHERE id = ?""", bookingId);
        recompute(bookingId);
    }

    /** Dry-run validation, used by POST /api/vouchers/validate and before attaching. */
    @Transactional(readOnly = true)
    public VoucherCheck validate(AppPrincipal user, Long bookingId, String code) {
        Map<String, Object> b = owned(user, bookingId, false);
        return evaluate(user.id(), b, code);
    }

    @Transactional
    public void setPoints(AppPrincipal user, Long bookingId, int points) {
        lockPending(user, bookingId);
        if (points < 0) throw ApiException.badRequest("INVALID_POINTS", "Số điểm không hợp lệ");
        int balance = jdbc.queryForObject("SELECT points FROM users WHERE id = ?", Integer.class, user.id());
        if (points > balance) throw ApiException.badRequest("NOT_ENOUGH_POINTS", "Bạn chỉ có " + balance + " điểm");
        recompute(bookingId);
        int payable = jdbc.queryForObject("SELECT seats_total + concessions_total - discount_total FROM bookings WHERE id = ?", Integer.class, bookingId);
        if ((long) points * POINT_VALUE > payable) {
            throw ApiException.badRequest("POINTS_EXCEED_TOTAL", "Điểm dùng tối đa " + (payable / POINT_VALUE) + " điểm cho đơn này");
        }
        jdbc.update("UPDATE bookings SET points_used = ? WHERE id = ?", points, bookingId);
        recompute(bookingId);
    }

    /** Recalculate seat subtotal, voucher discount and total. Drops a voucher that no longer qualifies. */
    public void recompute(Long bookingId) {
        jdbc.update("UPDATE bookings SET seats_total = (SELECT coalesce(sum(price),0) FROM booking_seats WHERE booking_id = ? AND active) WHERE id = ?", bookingId, bookingId);
        Map<String, Object> b = jdbc.queryForMap("SELECT * FROM bookings WHERE id = ?", bookingId);
        int subtotal = ((Number) b.get("seats_total")).intValue() + ((Number) b.get("concessions_total")).intValue();
        int discount = 0;
        if (b.get("voucher_id") != null) {
            Map<String, Object> v = jdbc.queryForMap("SELECT * FROM vouchers WHERE id = ?", b.get("voucher_id"));
            // F-007: honor snapshotted discount while reservation is still valid, even if voucher was deactivated/edited.
            boolean liveReservation = b.get("voucher_reservation_expires_at") != null
                    && ((java.sql.Timestamp) b.get("voucher_reservation_expires_at")).toInstant().isAfter(Instant.now());
            if (subtotal >= ((Number) v.get("min_order")).intValue()) {
                if (liveReservation && b.get("voucher_discount_snapshot") != null && !Boolean.TRUE.equals(v.get("active"))) {
                    discount = Math.min(((Number) b.get("voucher_discount_snapshot")).intValue(), subtotal);
                } else {
                    discount = discountFor(v, subtotal);
                }
            } else {
                jdbc.update("UPDATE bookings SET voucher_id = NULL, voucher_discount_snapshot = NULL, voucher_reserved_at = NULL, voucher_reservation_expires_at = NULL WHERE id = ?", bookingId);
            }
        }
        // F-005: never spend more points than the order still costs.
        int points = Math.min(((Number) b.get("points_used")).intValue(), Math.max(0, subtotal - discount) / POINT_VALUE);
        jdbc.update("UPDATE bookings SET points_used = ? WHERE id = ?", points, bookingId);
        int rawTotal = subtotal - discount - points * POINT_VALUE;
        int originalAmount = rawTotal;
        int adjustmentAmount = 0;
        int finalTotal = rawTotal;
        // Small-amount policy (1..999 VND below MoMo minimum): adjust to 0 VND and record original + adjustment amounts.
        if (rawTotal > 0 && rawTotal < 1000) {
            adjustmentAmount = rawTotal;
            finalTotal = 0;
        }
        jdbc.update("UPDATE bookings SET discount_total = ?, original_amount = ?, adjustment_amount = ?, total = ?, version = version + 1 WHERE id = ?",
                discount, originalAmount, adjustmentAmount, finalTotal, bookingId);
    }

    private static int discountFor(Map<String, Object> v, int subtotal) {
        int value = ((Number) v.get("value")).intValue();
        int d = "PERCENT".equals(v.get("kind")) ? subtotal * value / 100 : value;
        if (v.get("max_discount") != null) d = Math.min(d, ((Number) v.get("max_discount")).intValue());
        return Math.min(d, subtotal);
    }

    private VoucherCheck evaluate(Long userId, Map<String, Object> b, String rawCode) {
        String code = rawCode == null ? "" : rawCode.trim();
        if (code.isEmpty()) return new VoucherCheck(false, code, "Nhập mã voucher", 0, null);
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM vouchers WHERE upper(code) = upper(?)", code);
        if (rows.isEmpty()) return new VoucherCheck(false, code, "Mã voucher không tồn tại", 0, null);
        Map<String, Object> v = rows.get(0);
        String title = (String) v.get("title");
        Instant now = Instant.now();
        if (!(Boolean) v.get("active")) return new VoucherCheck(false, code, "Voucher đã bị vô hiệu", 0, title);
        if (now.isBefore(((java.sql.Timestamp) v.get("starts_at")).toInstant())) return new VoucherCheck(false, code, "Voucher chưa đến thời gian áp dụng", 0, title);
        if (!now.isBefore(((java.sql.Timestamp) v.get("ends_at")).toInstant())) return new VoucherCheck(false, code, "Voucher đã hết hạn", 0, title);
        Integer limit = (Integer) v.get("usage_limit");
        if (limit != null && ((Number) v.get("used_count")).intValue() >= limit) return new VoucherCheck(false, code, "Voucher đã hết lượt sử dụng", 0, title);
        int usedByMe = jdbc.queryForObject("SELECT count(*) FROM voucher_redemptions WHERE voucher_id = ? AND user_id = ? AND status = 'USED'",
                Integer.class, v.get("id"), userId);
        if (usedByMe >= ((Number) v.get("per_user_limit")).intValue()) return new VoucherCheck(false, code, "Bạn đã dùng hết lượt của voucher này", 0, title);
        int rank = jdbc.queryForObject("SELECT t.rank FROM users u JOIN membership_tiers t ON t.code = u.tier_code WHERE u.id = ?", Integer.class, userId);
        if (rank < ((Number) v.get("min_tier_rank")).intValue()) return new VoucherCheck(false, code, "Voucher chỉ dành cho hạng thành viên cao hơn", 0, title);
        Map<String, Object> show = jdbc.queryForMap("""
                SELECT s.movie_id, h.cinema_id, extract(isodow from s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS dow
                FROM showtimes s JOIN halls h ON h.id = s.hall_id WHERE s.id = ?""", b.get("showtime_id"));
        if (v.get("weekday_only") != null && ((Number) v.get("weekday_only")).intValue() != ((Number) show.get("dow")).intValue())
            return new VoucherCheck(false, code, "Voucher không áp dụng cho ngày chiếu này", 0, title);
        if (v.get("movie_id") != null && !v.get("movie_id").equals(show.get("movie_id"))) return new VoucherCheck(false, code, "Voucher không áp dụng cho phim này", 0, title);
        if (v.get("cinema_id") != null && !v.get("cinema_id").equals(show.get("cinema_id"))) return new VoucherCheck(false, code, "Voucher không áp dụng tại rạp này", 0, title);
        int subtotal = ((Number) b.get("seats_total")).intValue() + ((Number) b.get("concessions_total")).intValue();
        int minOrder = ((Number) v.get("min_order")).intValue();
        if (subtotal < minOrder) return new VoucherCheck(false, code, "Đơn tối thiểu " + String.format("%,d", minOrder).replace(',', '.') + "đ", 0, title);
        return new VoucherCheck(true, code.toUpperCase(), null, discountFor(v, subtotal), title);
    }

    // ------------------------------------------------------------------ payment hooks

    /** Called inside the payment transaction, after the booking row is locked and status set to CONFIRMED. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void onConfirmed(Long bookingId) {
        Map<String, Object> b = jdbc.queryForMap("SELECT * FROM bookings WHERE id = ?", bookingId);
        long userId = ((Number) b.get("user_id")).longValue();
        // Voucher: re-check limit under a row lock so concurrent payments cannot exceed usage_limit.
        if (b.get("voucher_id") != null) {
            Map<String, Object> v = jdbc.queryForMap("SELECT * FROM vouchers WHERE id = ? FOR UPDATE", b.get("voucher_id"));
            Integer limit = (Integer) v.get("usage_limit");
            int used = ((Number) v.get("used_count")).intValue();
            if (limit != null && used >= limit) throw ApiException.conflict("VOUCHER_EXHAUSTED", "Voucher vừa hết lượt. Vui lòng bỏ voucher và thanh toán lại.");
            // F-006: the voucher row is locked, so this count cannot race with another payment of the same customer.
            int mine = jdbc.queryForObject("SELECT count(*) FROM voucher_redemptions WHERE voucher_id = ? AND user_id = ? AND status = 'USED'", Integer.class, v.get("id"), userId);
            if (mine >= ((Number) v.get("per_user_limit")).intValue())
                throw ApiException.conflict("VOUCHER_USER_LIMIT", "Bạn đã dùng hết lượt của voucher này. Vui lòng bỏ voucher và thanh toán lại.");
            jdbc.update("UPDATE vouchers SET used_count = used_count + 1 WHERE id = ?", v.get("id"));
            jdbc.update("INSERT INTO voucher_redemptions(voucher_id, booking_id, user_id, discount) VALUES (?,?,?,?)",
                    v.get("id"), bookingId, userId, b.get("discount_total"));
        }
        int used = ((Number) b.get("points_used")).intValue();
        if (used > 0) {
            int n = jdbc.update("UPDATE users SET points = points - ? WHERE id = ? AND points >= ?", used, userId, used);
            if (n != 1) throw ApiException.conflict("NOT_ENOUGH_POINTS", "Số điểm không còn đủ. Vui lòng điều chỉnh và thanh toán lại.");
            jdbc.update("INSERT INTO loyalty_transactions(user_id, booking_id, kind, points, note) VALUES (?,?,'REDEEM',?,?)",
                    userId, bookingId, -used, "Dùng điểm cho đơn " + b.get("reference"));
        }
        Map<String, Object> tier = jdbc.queryForMap("SELECT t.* FROM users u JOIN membership_tiers t ON t.code = u.tier_code WHERE u.id = ?", userId);
        int seats = ((Number) b.get("seats_total")).intValue(), fnb = ((Number) b.get("concessions_total")).intValue();
        int paid = ((Number) b.get("total")).intValue();
        int gross = Math.max(1, seats + fnb);
        // Points are earned on the amount actually paid, split between tickets and F&B in proportion.
        double paidSeats = (double) paid * seats / gross, paidFnb = (double) paid * fnb / gross;
        int earned = (int) Math.floor((paidSeats * ((Number) tier.get("ticket_point_pct")).intValue()
                + paidFnb * ((Number) tier.get("fnb_point_pct")).intValue()) / 100.0 / POINT_VALUE);
        if (earned > 0) {
            jdbc.update("UPDATE users SET points = points + ? WHERE id = ?", earned, userId);
            jdbc.update("INSERT INTO loyalty_transactions(user_id, booking_id, kind, points, note) VALUES (?,?,'EARN',?,?)",
                    userId, bookingId, earned, "Tích điểm đơn " + b.get("reference"));
        }
        jdbc.update("UPDATE bookings SET points_earned = ? WHERE id = ?", earned, bookingId);
        jdbc.update("UPDATE users SET annual_spend = annual_spend + ? WHERE id = ?", paid, userId);
        String before = (String) tier.get("code");
        String after = recalculateTier(userId, before, "BOOKING_CONFIRMED", bookingId);
        notify(userId, "Đặt vé thành công", "Đơn " + b.get("reference") + " đã được xác nhận. +" + earned + " điểm.", "/booking/success/" + bookingId);
        if (!before.equals(after)) {
            notify(userId, "Chúc mừng lên hạng!", "Bạn đã lên hạng " + after + ".", "/membership");
        }
    }

    private String recalculateTier(long userId, String previousCode, String reason, Long bookingId) {
        jdbc.update("""
                UPDATE users u SET tier_code = (SELECT t.code FROM membership_tiers t WHERE t.min_annual_spend <= u.annual_spend ORDER BY t.rank DESC LIMIT 1)
                WHERE u.id = ?""", userId);
        Map<String, Object> cur = jdbc.queryForMap("SELECT u.tier_code, u.annual_spend, t.name FROM users u JOIN membership_tiers t ON t.code = u.tier_code WHERE u.id = ?", userId);
        String newCode = (String) cur.get("tier_code");
        if (previousCode == null || !previousCode.equals(newCode)) {
            jdbc.update("INSERT INTO membership_tier_history(user_id, previous_tier, new_tier, annual_spend, reason, booking_id) VALUES (?,?,?,?,?,?)",
                    userId, previousCode, newCode, ((Number) cur.get("annual_spend")).longValue(), reason, bookingId);
        }
        return (String) cur.get("name");
    }

    // ------------------------------------------------------------------ refund

    @Transactional
    public void refund(AppPrincipal user, Long bookingId) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT b.*, s.starts_at, s.starts_at > now() + make_interval(mins => ?) AS refundable_time, s.ends_at > now() AS not_ended
                FROM bookings b JOIN showtimes s ON s.id = b.showtime_id WHERE b.id = ? FOR UPDATE OF b""", REFUND_CUTOFF_MINUTES, bookingId);
        if (rows.isEmpty()) throw ApiException.notFound("Đơn đặt vé");
        Map<String, Object> b = rows.get(0);
        long owner = ((Number) b.get("user_id")).longValue();
        boolean admin = user.role() == User.Role.ADMIN;
        if (owner != user.id() && !admin) throw ApiException.notFound("Đơn đặt vé");
        if ("REFUNDED".equals(b.get("status"))) return; // idempotent
        if (!"CONFIRMED".equals(b.get("status"))) throw ApiException.conflict("NOT_REFUNDABLE", "Chỉ hoàn được đơn đã thanh toán");
        if (!admin && !Boolean.TRUE.equals(b.get("refundable_time")))
            throw ApiException.conflict("REFUND_WINDOW_CLOSED", "Chỉ hoàn vé trước giờ chiếu " + REFUND_CUTOFF_MINUTES + " phút");
        if (admin && !Boolean.TRUE.equals(b.get("not_ended"))) throw ApiException.conflict("REFUND_WINDOW_CLOSED", "Suất chiếu đã kết thúc");
        Integer usedTickets = jdbc.queryForObject("SELECT count(*) FROM tickets WHERE booking_id = ? AND status = 'USED'", Integer.class, bookingId);
        if (usedTickets != null && usedTickets > 0) throw ApiException.conflict("TICKET_USED", "Vé đã được soát, không thể hoàn");

        int paid = ((Number) b.get("total")).intValue();
        jdbc.update("UPDATE bookings SET status = 'REFUNDED', refunded_at = now(), refund_amount = ?, cancelled_at = now(), version = version + 1 WHERE id = ?", paid, bookingId);
        jdbc.update("UPDATE booking_seats SET active = false WHERE booking_id = ?", bookingId);
        jdbc.update("UPDATE tickets SET status = 'CANCELLED' WHERE booking_id = ? AND status = 'VALID'", bookingId);
        // F-015: standardized positive amount with tx_type = 'REFUND', tx_status = 'SUCCESS'.
        jdbc.update("INSERT INTO payments(booking_id, idempotency_key, outcome, amount, tx_type, tx_status) VALUES (?,?,'REFUND',?,'REFUND','SUCCESS') ON CONFLICT (idempotency_key) DO NOTHING",
                bookingId, "refund-" + bookingId, paid);
        int pointsUsed = ((Number) b.get("points_used")).intValue();
        int pointsEarned = ((Number) b.get("points_earned")).intValue();
        if (pointsUsed > 0) {
            jdbc.update("UPDATE users SET points = points + ? WHERE id = ?", pointsUsed, owner);
            jdbc.update("INSERT INTO loyalty_transactions(user_id, booking_id, kind, points, note) VALUES (?,?,'REVERT',?,?)",
                    owner, bookingId, pointsUsed, "Hoàn điểm đã dùng, đơn " + b.get("reference"));
        }
        if (pointsEarned > 0) {
            // F-016 / SD-04: never clamp to 0; record exact reversal so spent points remain auditable in the ledger.
            jdbc.update("UPDATE users SET points = points - ? WHERE id = ?", pointsEarned, owner);
            jdbc.update("INSERT INTO loyalty_transactions(user_id, booking_id, kind, points, note) VALUES (?,?,'REVERT',?,?)",
                    owner, bookingId, -pointsEarned, "Thu hồi điểm tích luỹ, đơn " + b.get("reference"));
        }
        if (b.get("voucher_id") != null) {
            int n = jdbc.update("UPDATE voucher_redemptions SET status = 'REVERSED' WHERE booking_id = ? AND status = 'USED'", bookingId);
            if (n > 0) jdbc.update("UPDATE vouchers SET used_count = greatest(0, used_count - 1) WHERE id = ?", b.get("voucher_id"));
        }
        String prevTier = jdbc.queryForObject("SELECT tier_code FROM users WHERE id = ?", String.class, owner);
        jdbc.update("UPDATE users SET annual_spend = greatest(0, annual_spend - ?) WHERE id = ?", paid, owner);
        // SD-05: recalculate membership tier (supports downgrade) and log tier history.
        recalculateTier(owner, prevTier, "REFUND", bookingId);
        notify(owner, "Hoàn vé thành công", "Đơn " + b.get("reference") + " đã được hoàn " + String.format("%,d", paid).replace(',', '.') + "đ (mô phỏng).", "/my-tickets");
        audit.record(user.id(), "BOOKING_REFUND", "booking", bookingId, "amount=" + paid);
    }

    // ------------------------------------------------------------------ membership + notifications

    @Transactional(readOnly = true)
    public Membership membership(Long userId) {
        Map<String, Object> u = jdbc.queryForMap("SELECT member_code, tier_code, points, annual_spend FROM users WHERE id = ?", userId);
        List<Tier> tiers = tiers();
        Tier current = tiers.stream().filter(t -> t.code().equals(u.get("tier_code"))).findFirst().orElse(tiers.get(0));
        Tier next = tiers.stream().filter(t -> t.rank() == current.rank() + 1).findFirst().orElse(null);
        long spend = ((Number) u.get("annual_spend")).longValue();
        int points = ((Number) u.get("points")).intValue();
        List<LoyaltyTx> history = jdbc.query("""
                SELECT id, kind, points, note, booking_id, created_at FROM loyalty_transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50""",
                (rs, i) -> new LoyaltyTx(rs.getLong(1), rs.getString(2), rs.getInt(3), rs.getString(4), (Long) rs.getObject(5), rs.getTimestamp(6).toInstant()), userId);
        return new Membership((String) u.get("member_code"), current, next, spend, next == null ? 0 : Math.max(0, next.minAnnualSpend() - spend),
                points, points * POINT_VALUE, history);
    }

    public void notify(long userId, String title, String body, String link) {
        jdbc.update("INSERT INTO notifications(user_id, title, body, link) VALUES (?,?,?,?)", userId, title, body, link);
    }

    public List<Notification> notifications(Long userId) {
        return jdbc.query("SELECT id, title, body, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30",
                (rs, i) -> new Notification(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
                        rs.getTimestamp(5) == null ? null : rs.getTimestamp(5).toInstant(), rs.getTimestamp(6).toInstant()), userId);
    }

    public void markAllRead(Long userId) {
        jdbc.update("UPDATE notifications SET read_at = now() WHERE user_id = ? AND read_at IS NULL", userId);
    }

    // ------------------------------------------------------------------ helpers

    private Map<String, Object> lockPending(AppPrincipal user, Long bookingId) {
        Map<String, Object> b = owned(user, bookingId, true);
        if (!"PENDING_PAYMENT".equals(b.get("status"))) throw ApiException.conflict("NOT_PENDING", "Đơn không còn chờ thanh toán");
        if (Boolean.TRUE.equals(b.get("lapsed"))) throw ApiException.conflict("HOLD_EXPIRED", "Thời gian giữ ghế đã hết. Vui lòng chọn lại ghế.");
        Integer open = jdbc.queryForObject("SELECT count(*) FROM momo_orders WHERE booking_id = ? AND status = 'CREATED'", Integer.class, bookingId);
        if (open != null && open > 0) throw ApiException.conflict("PAYMENT_IN_PROGRESS",
                "Đơn đang thanh toán qua MoMo nên không thể thay đổi. Hãy hoàn tất thanh toán hoặc huỷ đơn rồi đặt lại.");
        return b;
    }

    private Map<String, Object> owned(AppPrincipal user, Long bookingId, boolean lock) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT *, hold_expires_at <= now() AS lapsed FROM bookings WHERE id = ?" + (lock ? " FOR UPDATE" : ""), bookingId);
        if (rows.isEmpty() || ((Number) rows.get(0).get("user_id")).longValue() != user.id()) throw ApiException.notFound("Đơn đặt vé");
        return rows.get(0);
    }

    /** Reserved for future use by schedule-aware rules. */
    static java.time.ZoneId zone() { return ShowtimeService.ZONE; }
}

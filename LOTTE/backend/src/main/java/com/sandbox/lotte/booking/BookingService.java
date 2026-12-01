package com.sandbox.lotte.booking;

import com.sandbox.lotte.common.ApiException;
import com.sandbox.lotte.common.AuditService;
import com.sandbox.lotte.security.AppPrincipal;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Booking lifecycle: PENDING_PAYMENT (seats held until hold_expires_at) -> CONFIRMED | CANCELLED | EXPIRED.
 * Seat exclusivity is enforced by the partial unique index uq_booking_seats_live(showtime_id, seat_id) WHERE active,
 * so correctness never depends on application timing or frontend state. See docs/SEAT_CONCURRENCY.md.
 */
@Service
public class BookingService {
    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final SecureRandom RNG = new SecureRandom();
    private static final char[] REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    public static final int MAX_SEATS = 8;

    public record SeatLine(Long seatId, String label, String type, int price) {}
    public record ConcessionLine(Long concessionId, String name, int quantity, int unitPrice) {}
    public record TicketLine(Long id, String code, String seat, String status) {}
    public record BookingDetail(Long id, String reference, String status, Long userId, String customerName, String customerEmail,
                                Long showtimeId, Long movieId, String movieTitle, String ageRating, int posterHue, String posterUrl,
                                String cinemaName, String hallName, Instant startsAt, Instant endsAt,
                                List<SeatLine> seats, List<ConcessionLine> concessions, int seatsTotal, int concessionsTotal,
                                int total, Instant holdExpiresAt, Instant createdAt, Instant confirmedAt, List<TicketLine> tickets,
                                Instant serverTime, int discount, String voucherCode) {}
    public record ItemRequest(Long concessionId, int quantity) {}

    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final Duration holdDuration;

    public BookingService(JdbcTemplate jdbc, AuditService audit, @Value("${app.hold-minutes:5}") long holdMinutes) {
        this.jdbc = jdbc; this.audit = audit; this.holdDuration = Duration.ofMinutes(holdMinutes);
    }

    // ------------------------------------------------------------------ hold

    @Transactional
    public BookingDetail hold(Long userId, Long showtimeId, List<Long> seatIds) { return hold(userId, showtimeId, seatIds, null); }

    /** @param expectedCinemaId optional cinema the client believes it is booking at; must match the showtime's cinema. */
    @Transactional
    public BookingDetail hold(Long userId, Long showtimeId, List<Long> seatIds, Long expectedCinemaId) {
        if (seatIds == null || seatIds.isEmpty()) throw ApiException.badRequest("NO_SEATS", "Hãy chọn ít nhất 1 ghế");
        Set<Long> distinct = new LinkedHashSet<>(seatIds);
        if (distinct.size() != seatIds.size()) throw ApiException.badRequest("DUPLICATE_SEATS", "Ghế bị chọn trùng");
        if (distinct.size() > MAX_SEATS) throw ApiException.badRequest("TOO_MANY_SEATS", "Tối đa " + MAX_SEATS + " ghế mỗi đơn");

        // BR-04: serialise holds of one customer for one showtime, so a second tab replaces the first hold instead of adding one.
        // uq_bookings_one_pending backs this up in the database. FOR SHARE keeps an admin from rescheduling meanwhile.
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended(?, 0))", rs -> { }, "hold:" + userId + ":" + showtimeId);
        List<Map<String, Object>> st = jdbc.queryForList(
                """
                SELECT s.hall_id, s.starts_at > now() AS upcoming, s.published, h.active AND c.active AS venue_open,
                       c.id AS cinema_id, m.status AS movie_status, m.age_rating
                FROM showtimes s JOIN movies m ON m.id = s.movie_id JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
                WHERE s.id = ?
                FOR SHARE OF s""", showtimeId);
        if (st.isEmpty() || !(Boolean) st.get(0).get("published")) throw ApiException.notFound("Suất chiếu");
        if ("ARCHIVED".equals(st.get(0).get("movie_status"))) throw ApiException.conflict("MOVIE_ARCHIVED", "Phim đã lưu trữ, không thể đặt vé mới");
        if ("C".equalsIgnoreCase(String.valueOf(st.get(0).get("age_rating")))) throw ApiException.badRequest("MOVIE_PROHIBITED_C", "Phim phân loại C không được phép phổ biến");
        if (expectedCinemaId != null && expectedCinemaId != ((Number) st.get(0).get("cinema_id")).longValue())
            throw ApiException.badRequest("CINEMA_MISMATCH", "Suất chiếu không thuộc rạp đã chọn");
        if (!(Boolean) st.get(0).get("venue_open")) throw ApiException.badRequest("CINEMA_UNAVAILABLE", "Rạp hoặc phòng chiếu đang tạm ngưng");
        if (!(Boolean) st.get(0).get("upcoming")) throw ApiException.badRequest("SHOWTIME_STARTED", "Suất chiếu đã bắt đầu");
        long hallId = ((Number) st.get(0).get("hall_id")).longValue();

        Long[] ids = distinct.toArray(Long[]::new);
        // Seats must exist in this showtime's hall, be active, and have a configured price.
        List<SeatLine> lines = jdbc.query("""
                SELECT se.id, se.row_label || se.seat_number AS label, se.seat_type, tp.price
                FROM seats se LEFT JOIN ticket_prices tp ON tp.showtime_id = ? AND tp.seat_type = se.seat_type
                WHERE se.hall_id = ? AND se.active AND se.id = ANY(?)
                ORDER BY se.row_label, se.seat_number
                """, (rs, i) -> {
                    Object p = rs.getObject("price");
                    if (p == null) throw ApiException.conflict("PRICE_MISSING", "Suất chiếu chưa cấu hình giá cho loại ghế " + rs.getString("seat_type"));
                    return new SeatLine(rs.getLong("id"), rs.getString("label"), rs.getString("seat_type"), ((Number) p).intValue());
                }, showtimeId, hallId, ids);
        if (lines.size() != ids.length) throw ApiException.badRequest("INVALID_SEATS", "Có ghế không thuộc phòng chiếu hoặc đang khoá");

        // A customer keeps at most one open hold per showtime: replace the previous one.
        for (Long open : jdbc.queryForList("SELECT id FROM bookings WHERE user_id = ? AND showtime_id = ? AND status = 'PENDING_PAYMENT' AND hold_expires_at > now() FOR UPDATE",
                Long.class, userId, showtimeId)) requireNoOpenPayment(open);
        releasePendingOfUser(userId, showtimeId);
        // Recover seats whose holds have expired (lazy; the scheduled job also does this).
        expireStaleHolds(showtimeId, ids);

        int seatsTotal = lines.stream().mapToInt(SeatLine::price).sum();
        Instant expires = Instant.now().plus(holdDuration);
        // 32^6 references; a collision surfaces as a 409 via the UNIQUE constraint and the client can retry.
        Long bookingId = jdbc.queryForObject("""
                INSERT INTO bookings(reference, user_id, showtime_id, status, seats_total, total, hold_expires_at)
                VALUES (?,?,?,'PENDING_PAYMENT',?,?,?) RETURNING id
                """, Long.class, newReference(), userId, showtimeId, seatsTotal, seatsTotal, Timestamp.from(expires));
        try {
            for (SeatLine l : lines) {
                jdbc.update("INSERT INTO booking_seats(booking_id, showtime_id, seat_id, seat_type, price) VALUES (?,?,?,?,?)",
                        bookingId, showtimeId, l.seatId(), l.type(), l.price());
            }
        } catch (DuplicateKeyException e) {
            // Unique index uq_booking_seats_live rejected the claim: someone else holds or bought the seat.
            throw ApiException.conflict("SEAT_UNAVAILABLE", "Ghế vừa được người khác giữ hoặc đã bán. Vui lòng chọn ghế khác.");
        }
        audit.record(userId, "BOOKING_HOLD", "booking", bookingId, lines.stream().map(SeatLine::label).toList().toString());
        return detail(bookingId);
    }

    private void releasePendingOfUser(Long userId, Long showtimeId) {
        List<Long> released = jdbc.queryForList("""
                UPDATE bookings SET status = 'CANCELLED', cancelled_at = now()
                WHERE user_id = ? AND showtime_id = ? AND status = 'PENDING_PAYMENT' RETURNING id
                """, Long.class, userId, showtimeId);
        if (!released.isEmpty()) {
            jdbc.update("UPDATE booking_seats SET active = false WHERE booking_id = ANY(?)", (Object) released.toArray(Long[]::new));
        }
    }

    private void expireStaleHolds(Long showtimeId, Long[] seatIds) {
        List<Long> expired = jdbc.queryForList("""
                UPDATE bookings b SET status = 'EXPIRED'
                WHERE b.status = 'PENDING_PAYMENT' AND b.hold_expires_at <= now()
                  AND b.id IN (SELECT bs.booking_id FROM booking_seats bs
                               WHERE bs.showtime_id = ? AND bs.active AND bs.seat_id = ANY(?))
                RETURNING b.id
                """, Long.class, showtimeId, seatIds);
        if (!expired.isEmpty()) {
            jdbc.update("UPDATE booking_seats SET active = false WHERE booking_id = ANY(?)", (Object) expired.toArray(Long[]::new));
        }
    }

    /** Background sweep so expired holds free their seats even if nobody tries to take them. */
    @Scheduled(fixedDelayString = "${app.expiry-sweep-ms:30000}")
    @Transactional
    public int expireAll() {
        List<Long> expired = jdbc.queryForList("""
                UPDATE bookings SET status = 'EXPIRED'
                WHERE status = 'PENDING_PAYMENT' AND hold_expires_at <= now() RETURNING id
                """, Long.class);
        if (!expired.isEmpty()) {
            jdbc.update("UPDATE booking_seats SET active = false WHERE booking_id = ANY(?)", (Object) expired.toArray(Long[]::new));
            log.info("Expired {} seat holds", expired.size());
        }
        return expired.size();
    }

    // ------------------------------------------------------------------ concessions

    @Transactional
    public BookingDetail setConcessions(AppPrincipal user, Long bookingId, List<ItemRequest> items) {
        Map<String, Object> b = lockOwned(user, bookingId);
        requireLivePending(b);
        requireNoOpenPayment(bookingId);
        jdbc.update("DELETE FROM booking_concessions WHERE booking_id = ?", bookingId);
        int sum = 0;
        Set<Long> seen = new HashSet<>();
        for (ItemRequest it : items == null ? List.<ItemRequest>of() : items) {
            if (it.concessionId() == null || it.quantity() < 0 || it.quantity() > 20) throw ApiException.badRequest("INVALID_ITEM", "Số lượng 0–20");
            if (!seen.add(it.concessionId())) throw ApiException.badRequest("DUPLICATE_ITEM", "Sản phẩm bị lặp");
            if (it.quantity() == 0) continue;
            List<Integer> price = jdbc.queryForList("SELECT price FROM concessions WHERE id = ? AND available", Integer.class, it.concessionId());
            if (price.isEmpty()) throw ApiException.badRequest("ITEM_UNAVAILABLE", "Sản phẩm không còn bán");
            jdbc.update("INSERT INTO booking_concessions(booking_id, concession_id, quantity, unit_price) VALUES (?,?,?,?)",
                    bookingId, it.concessionId(), it.quantity(), price.get(0));
            sum += price.get(0) * it.quantity();
        }
        // Changing combos clears a previously applied voucher (its value depends on the total).
        jdbc.update("DELETE FROM voucher_redemptions WHERE booking_id = ?", bookingId);
        jdbc.update("UPDATE bookings SET concessions_total = ?, total = seats_total + ?, discount = 0, voucher_id = NULL, version = version + 1 WHERE id = ?", sum, sum, bookingId);
        return detail(bookingId);
    }

    // ------------------------------------------------------------------ payment (demo)

    public enum DemoOutcome { SUCCESS, FAILED, TIMEOUT, CANCELLED }

    /**
     * Idempotent: the same Idempotency-Key always returns the booking's current state without re-processing.
     * A confirmed booking never gets a second set of tickets (tickets.booking_seat_id is UNIQUE as well).
     */
    @Transactional
    public BookingDetail simulatePayment(AppPrincipal user, Long bookingId, DemoOutcome outcome, String idemKey) {
        if (idemKey == null || idemKey.isBlank() || idemKey.length() > 80) {
            throw ApiException.badRequest("IDEMPOTENCY_KEY_REQUIRED", "Thiếu header Idempotency-Key");
        }
        Map<String, Object> b = lockOwned(user, bookingId);   // row lock serialises concurrent callbacks
        List<Long> prior = jdbc.queryForList("SELECT booking_id FROM payments WHERE idempotency_key = ?", Long.class, idemKey);
        if (!prior.isEmpty()) {
            if (!prior.get(0).equals(bookingId)) throw ApiException.conflict("IDEMPOTENCY_KEY_REUSED", "Idempotency-Key đã dùng cho đơn khác");
            return detail(bookingId);
        }
        String status = (String) b.get("status");
        if ("CONFIRMED".equals(status)) {
            if (outcome == DemoOutcome.SUCCESS) return detail(bookingId); // duplicate success callback: no-op
            throw ApiException.conflict("ALREADY_CONFIRMED", "Đơn đã thanh toán");
        }
        requireLivePending(b);
        if (outcome == DemoOutcome.SUCCESS) requireShowNotStarted(bookingId);
        int amount = ((Number) b.get("total")).intValue();
        String txStatus = outcome == DemoOutcome.SUCCESS ? "SUCCESS" : "FAILED";
        jdbc.update("INSERT INTO payments(booking_id, idempotency_key, outcome, amount, tx_type, tx_status) VALUES (?,?,?,?,'PAYMENT',?)",
                bookingId, idemKey, outcome.name(), amount, txStatus);
        switch (outcome) {
            case SUCCESS -> {
                jdbc.update("UPDATE bookings SET status = 'CONFIRMED', confirmed_at = now(), version = version + 1 WHERE id = ?", bookingId);
                List<Long> bsIds = jdbc.queryForList("SELECT id FROM booking_seats WHERE booking_id = ? AND active", Long.class, bookingId);
                for (Long bsId : bsIds) {
                    jdbc.update("INSERT INTO tickets(booking_id, booking_seat_id, code, status) VALUES (?,?,?,'VALID') ON CONFLICT (booking_seat_id) DO NOTHING",
                            bookingId, bsId, newTicketCode());
                }
                int points = amount / 1000;
                jdbc.update("INSERT INTO memberships(user_id, points, tier) VALUES (?, ?, 'MEMBER') "
                        + "ON CONFLICT (user_id) DO UPDATE SET points = memberships.points + EXCLUDED.points, updated_at = now()",
                        b.get("user_id"), points);
                if (points > 0) {
                    jdbc.update("INSERT INTO loyalty_ledger(user_id, booking_id, kind, points, note) VALUES (?,?,'EARN',?,?)",
                            b.get("user_id"), bookingId, points, "Tích điểm đơn #" + bookingId);
                }
                jdbc.update("UPDATE memberships SET tier = CASE WHEN points >= 4000 THEN 'VVIP' WHEN points >= 1500 THEN 'VIP' ELSE 'MEMBER' END WHERE user_id = ?",
                        b.get("user_id"));
                audit.record(user.id(), "PAYMENT_SUCCESS", "booking", bookingId, "amount=" + amount);
            }
            case FAILED -> audit.record(user.id(), "PAYMENT_FAILED", "booking", bookingId, "hold kept until expiry");
            case TIMEOUT -> audit.record(user.id(), "PAYMENT_TIMEOUT", "booking", bookingId, "gateway timeout simulated; hold kept until expiry");
            case CANCELLED -> {
                cancelInternal(bookingId);
                audit.record(user.id(), "PAYMENT_CANCELLED", "booking", bookingId, null);
            }
        }
        return detail(bookingId);
    }


    /** A gateway order is being paid: the cart it was created for must not change (F-009). Cancelling the booking is still allowed. */
    public void requireNoOpenPayment(Long bookingId) {
        Integer open = jdbc.queryForObject("SELECT count(*) FROM momo_orders WHERE booking_id = ? AND status = 'CREATED'", Integer.class, bookingId);
        if (open != null && open > 0) throw ApiException.conflict("PAYMENT_IN_PROGRESS",
                "Đơn đang thanh toán qua MoMo nên không thể thay đổi. Hãy hoàn tất thanh toán hoặc huỷ đơn rồi đặt lại.");
    }

    /** Payment cutoff policy: no new payment creation or confirmation once showtime has started. */
    private void requireShowNotStarted(Long bookingId) {
        Boolean ok = jdbc.queryForObject("SELECT s.starts_at > clock_timestamp() FROM bookings bk JOIN showtimes s ON s.id = bk.showtime_id WHERE bk.id = ?", Boolean.class, bookingId);
        if (!Boolean.TRUE.equals(ok)) {
            Boolean notEnded = jdbc.queryForObject("SELECT s.ends_at > clock_timestamp() FROM bookings bk JOIN showtimes s ON s.id = bk.showtime_id WHERE bk.id = ?", Boolean.class, bookingId);
            if (!Boolean.TRUE.equals(notEnded)) throw ApiException.conflict("SHOWTIME_ENDED", "Suất chiếu đã kết thúc, không thể thanh toán");
            throw ApiException.conflict("SHOWTIME_STARTED", "Suất chiếu đã bắt đầu, ngừng nhận thanh toán mới");
        }
    }

    /** Confirms a booking whose total is 0 (fully covered by voucher/points or small-amount adjustment); there is nothing to charge. */
    @Transactional
    public BookingDetail confirmFree(AppPrincipal user, Long bookingId) {
        Map<String, Object> b = lockOwned(user, bookingId);
        if (((Number) b.get("user_id")).longValue() != user.id()) throw ApiException.notFound("Đơn đặt vé");
        if ("CONFIRMED".equals(b.get("status"))) return detail(bookingId);
        requireLivePending(b);
        requireNoOpenPayment(bookingId);
        if (((Number) b.get("total")).intValue() != 0) throw ApiException.conflict("PAYMENT_REQUIRED", "Đơn cần thanh toán trước khi xác nhận");
        return simulatePayment(user, bookingId, DemoOutcome.SUCCESS, "free-" + bookingId);
    }

    /** Locks the caller's live pending booking for a payment gateway and returns its total and reference. */
    @Transactional
    public Map<String, Object> pendingForPayment(AppPrincipal user, Long bookingId) {
        Map<String, Object> b = lockOwned(user, bookingId);
        requireLivePending(b);
        requireShowNotStarted(bookingId);
        Map<String, Object> out = new HashMap<>(b);
        out.put("reference", jdbc.queryForObject("SELECT reference FROM bookings WHERE id = ?", String.class, bookingId));
        return out;
    }

    /**
     * Applies a VERIFIED payment-gateway result as the booking owner, with the same rules as the demo simulator.
     * Runs in its own transaction so a rejection (hold expired, booking already paid by another order, amount no longer
     * matching the booking total) rolls back only this step: the caller can still record that the money must be refunded.
     * A success is applied only to a live pending booking whose current total equals the amount actually paid.
     */
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.REQUIRES_NEW)
    public BookingDetail applyGatewayResult(Long bookingId, DemoOutcome outcome, String idemKey, long paidAmount) {
        Long owner = jdbc.queryForObject("SELECT user_id FROM bookings WHERE id = ?", Long.class, bookingId);
        AppPrincipal p = new AppPrincipal(owner, "", "", com.sandbox.lotte.user.User.Role.CUSTOMER);
        if (outcome == DemoOutcome.SUCCESS) {
            Map<String, Object> b = lockOwned(p, bookingId);
            requireLivePending(b);
            if (((Number) b.get("total")).longValue() != paidAmount)
                throw ApiException.conflict("AMOUNT_MISMATCH", "Số tiền đã thanh toán không khớp tổng đơn hiện tại");
        }
        return simulatePayment(p, bookingId, outcome, idemKey);
    }

    // ------------------------------------------------------------------ cancel

    @Transactional
    public BookingDetail cancel(AppPrincipal user, Long bookingId) {
        Map<String, Object> b = lockOwned(user, bookingId);
        String status = (String) b.get("status");
        boolean admin = user.role() == com.sandbox.lotte.user.User.Role.ADMIN;
        if (admin && "CONFIRMED".equals(status)) {
            // A paid booking is never just cancelled: go through the refund so the money and points are reversed.
            return refund(user, bookingId);
        }
        if ("PENDING_PAYMENT".equals(status)) {
            cancelInternal(bookingId);
            audit.record(user.id(), "BOOKING_CANCEL", "booking", bookingId, "from " + status);
            return detail(bookingId);
        }
        throw ApiException.conflict("NOT_CANCELLABLE", "CONFIRMED".equals(status)
                ? "Vé đã thanh toán không thể tự huỷ" : "Đơn không còn ở trạng thái có thể huỷ");
    }

    /** Minutes before showtime start after which a refund is no longer allowed (sandbox policy). */
    public static final int REFUND_CUTOFF_MINUTES = 120;

    /**
     * SIMULATED refund of a confirmed booking: allowed up to 2 hours before the show. Releases seats, cancels tickets,
     * records a REFUNDED payment row (idempotent per booking through its fixed key) and removes earned points.
     */
    @Transactional
    public BookingDetail refund(AppPrincipal user, Long bookingId) {
        Map<String, Object> b = lockOwned(user, bookingId);
        if ("REFUNDED".equals(b.get("status"))) return detail(bookingId);
        if (!"CONFIRMED".equals(b.get("status"))) throw ApiException.conflict("NOT_REFUNDABLE", "Chỉ hoàn tiền đơn đã thanh toán");
        Boolean early = jdbc.queryForObject("SELECT s.starts_at > now() + make_interval(mins => ?) FROM bookings bk "
                + "JOIN showtimes s ON s.id = bk.showtime_id WHERE bk.id = ?", Boolean.class, REFUND_CUTOFF_MINUTES, bookingId);
        boolean admin = user.role() == com.sandbox.lotte.user.User.Role.ADMIN;
        if (!Boolean.TRUE.equals(early) && !admin) throw ApiException.conflict("REFUND_WINDOW_CLOSED", "Chỉ hoàn tiền trước giờ chiếu 2 tiếng");
        Boolean notEnded = jdbc.queryForObject("SELECT s.ends_at > now() FROM bookings bk JOIN showtimes s ON s.id = bk.showtime_id WHERE bk.id = ?", Boolean.class, bookingId);
        if (!Boolean.TRUE.equals(notEnded)) throw ApiException.conflict("REFUND_WINDOW_CLOSED", "Suất chiếu đã kết thúc");
        Integer used = jdbc.queryForObject("SELECT count(*) FROM tickets WHERE booking_id = ? AND status = 'USED'", Integer.class, bookingId);
        if (used != null && used > 0) throw ApiException.conflict("TICKET_USED", "Vé đã được soát, không thể hoàn");
        int amount = ((Number) b.get("total")).intValue();
        jdbc.update("INSERT INTO payments(booking_id, idempotency_key, outcome, amount, tx_type, tx_status) VALUES (?,?,'REFUND',?,'REFUND','SUCCESS') ON CONFLICT (idempotency_key) DO NOTHING",
                bookingId, "refund-" + bookingId, amount);
        jdbc.update("UPDATE bookings SET status = 'REFUNDED', refunded_at = now(), refund_amount = ?, version = version + 1 WHERE id = ?", amount, bookingId);
        jdbc.update("UPDATE booking_seats SET active = false WHERE booking_id = ?", bookingId);
        jdbc.update("UPDATE tickets SET status = 'CANCELLED' WHERE booking_id = ? AND status = 'VALID'", bookingId);
        int earnedPoints = amount / 1000;
        // F-016 / SD-04: never clamp to 0; record exact point deduction in ledger so spent points remain auditable.
        jdbc.update("INSERT INTO memberships(user_id, points, tier) VALUES (?, ?, 'MEMBER') "
                + "ON CONFLICT (user_id) DO UPDATE SET points = memberships.points - ?, updated_at = now()",
                b.get("user_id"), -earnedPoints, earnedPoints);
        if (earnedPoints > 0) {
            jdbc.update("INSERT INTO loyalty_ledger(user_id, booking_id, kind, points, note) VALUES (?,?,'REVERT',?,?)",
                    b.get("user_id"), bookingId, -earnedPoints, "Thu hồi điểm do hoàn vé đơn #" + bookingId);
        }
        // Tier is derived from points (V4), so it follows them down as well.
        jdbc.update("UPDATE memberships SET tier = CASE WHEN points >= 4000 THEN 'VVIP' WHEN points >= 1500 THEN 'VIP' ELSE 'MEMBER' END WHERE user_id = ?",
                b.get("user_id"));
        audit.record(user.id(), "BOOKING_REFUND", "booking", bookingId, "amount=" + amount);
        return detail(bookingId);
    }

    /** Applies (or, with a blank code, removes) a sandbox voucher on a pending booking. */
    @Transactional
    public BookingDetail applyVoucher(AppPrincipal user, Long bookingId, String code) {
        Map<String, Object> b = lockOwned(user, bookingId);
        requireLivePending(b);
        requireNoOpenPayment(bookingId);
        jdbc.update("DELETE FROM voucher_redemptions WHERE booking_id = ?", bookingId);
        jdbc.update("""
            UPDATE bookings SET discount = 0, voucher_id = NULL, voucher_discount_snapshot = NULL,
                   voucher_reserved_at = NULL, voucher_reservation_expires_at = NULL,
                   original_amount = NULL, adjustment_amount = 0, total = seats_total + concessions_total
            WHERE id = ?""", bookingId);
        if (code == null || code.isBlank()) return detail(bookingId);
        // Row lock on the voucher serialises concurrent redemptions against max_redemptions and per_user_limit (F-004).
        List<Map<String, Object>> vs = jdbc.queryForList("SELECT * FROM vouchers WHERE upper(code) = upper(?) FOR UPDATE", code.trim());
        if (vs.isEmpty() || !Boolean.TRUE.equals(vs.get(0).get("active"))) throw ApiException.badRequest("VOUCHER_INVALID", "Mã ưu đãi không hợp lệ");
        Map<String, Object> v = vs.get(0);
        if (((java.sql.Date) v.get("valid_until")).toLocalDate().isBefore(java.time.LocalDate.now(com.sandbox.lotte.showtime.ShowtimeService.ZONE)))
            throw ApiException.badRequest("VOUCHER_EXPIRED", "Mã ưu đãi đã hết hạn");
        long voucherId = ((Number) v.get("id")).longValue();
        long ownerId = ((Number) b.get("user_id")).longValue();
        // Only paid bookings and live holds use up a redemption; expired, cancelled and refunded ones give it back.
        Integer redeemed = jdbc.queryForObject("""
                SELECT count(*) FROM voucher_redemptions r JOIN bookings bk ON bk.id = r.booking_id
                WHERE r.voucher_id = ? AND (bk.status = 'CONFIRMED' OR (bk.status = 'PENDING_PAYMENT' AND bk.hold_expires_at > now()))
                """, Integer.class, voucherId);
        if (redeemed != null && redeemed >= ((Number) v.get("max_redemptions")).intValue())
            throw ApiException.conflict("VOUCHER_EXHAUSTED", "Mã ưu đãi đã hết lượt");
        // F-004 / SD-07: per-user limit (default 1, configurable).
        int perUserLimit = v.get("per_user_limit") == null ? 1 : ((Number) v.get("per_user_limit")).intValue();
        Integer userRedeemed = jdbc.queryForObject("""
                SELECT count(*) FROM voucher_redemptions r JOIN bookings bk ON bk.id = r.booking_id
                WHERE r.voucher_id = ? AND bk.user_id = ?
                  AND (bk.status = 'CONFIRMED' OR (bk.status = 'PENDING_PAYMENT' AND bk.hold_expires_at > now()))
                """, Integer.class, voucherId, ownerId);
        if (userRedeemed != null && userRedeemed >= perUserLimit)
            throw ApiException.conflict("VOUCHER_USER_LIMIT", "Bạn đã sử dụng hết lượt của mã ưu đãi này");
        Integer gross = jdbc.queryForObject("SELECT seats_total + concessions_total FROM bookings WHERE id = ?", Integer.class, bookingId);
        if (gross == null || gross < ((Number) v.get("min_total")).intValue()) throw ApiException.badRequest("VOUCHER_MIN_TOTAL", "Đơn chưa đạt giá trị tối thiểu");
        int value = ((Number) v.get("discount_value")).intValue();
        int discount = "PERCENT".equals(v.get("discount_type")) ? gross * value / 100 : Math.min(value, gross);
        int rawTotal = Math.max(0, gross - discount);
        int originalAmount = rawTotal;
        int adjustmentAmount = 0;
        int finalTotal = rawTotal;
        // Small-amount policy (1..999 VND below MoMo minimum): adjust to 0 VND and record original + adjustment amounts.
        if (rawTotal > 0 && rawTotal < 1000) {
            adjustmentAmount = rawTotal;
            finalTotal = 0;
        }
        jdbc.update("""
            UPDATE bookings SET discount = ?, voucher_id = ?, voucher_discount_snapshot = ?,
                   voucher_reserved_at = now(), voucher_reservation_expires_at = hold_expires_at,
                   original_amount = ?, adjustment_amount = ?, total = ?, version = version + 1
            WHERE id = ?""",
                discount, voucherId, discount, originalAmount, adjustmentAmount, finalTotal, bookingId);
        jdbc.update("INSERT INTO voucher_redemptions(voucher_id, booking_id, user_id, amount) VALUES (?,?,?,?)",
                voucherId, bookingId, ownerId, discount);
        audit.record(user.id(), "VOUCHER_APPLY", "booking", bookingId, v.get("code") + " -" + discount + (adjustmentAmount > 0 ? " adj=-" + adjustmentAmount : ""));
        return detail(bookingId);
    }

    private void cancelInternal(Long bookingId) {
        jdbc.update("DELETE FROM voucher_redemptions WHERE booking_id = ?", bookingId);
        jdbc.update("UPDATE bookings SET status = 'CANCELLED', cancelled_at = now(), version = version + 1 WHERE id = ?", bookingId);
        jdbc.update("UPDATE booking_seats SET active = false WHERE booking_id = ?", bookingId);
        jdbc.update("UPDATE tickets SET status = 'CANCELLED' WHERE booking_id = ? AND status = 'VALID'", bookingId);
    }

    // ------------------------------------------------------------------ helpers

    private Map<String, Object> lockOwned(AppPrincipal user, Long bookingId) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, user_id, status, total, hold_expires_at, hold_expires_at <= now() AS lapsed FROM bookings WHERE id = ? FOR UPDATE", bookingId);
        if (rows.isEmpty()) throw ApiException.notFound("Đơn đặt vé");
        Map<String, Object> b = rows.get(0);
        long owner = ((Number) b.get("user_id")).longValue();
        boolean privileged = user.role() == com.sandbox.lotte.user.User.Role.ADMIN;
        // Return 404 rather than 403 so booking ids cannot be probed.
        if (owner != user.id() && !privileged) throw ApiException.notFound("Đơn đặt vé");
        return b;
    }

    private void requireLivePending(Map<String, Object> b) {
        String status = (String) b.get("status");
        long id = ((Number) b.get("id")).longValue();
        if ("PENDING_PAYMENT".equals(status) && Boolean.TRUE.equals(b.get("lapsed"))) {
            jdbc.update("UPDATE bookings SET status = 'EXPIRED' WHERE id = ?", id);
            jdbc.update("UPDATE booking_seats SET active = false WHERE booking_id = ?", id);
            throw ApiException.conflict("HOLD_EXPIRED", "Thời gian giữ ghế đã hết. Vui lòng chọn lại ghế.");
        }
        if (!"PENDING_PAYMENT".equals(status)) throw ApiException.conflict("NOT_PENDING", "Đơn không còn chờ thanh toán");
    }

    private static String newReference() {
        char[] c = new char[8];
        for (int i = 0; i < c.length; i++) c[i] = REF_ALPHABET[RNG.nextInt(REF_ALPHABET.length)];
        return "LT" + new String(c, 0, 6);
    }

    /** Opaque random code; carries no personal data. Verification always goes through the backend. */
    private static String newTicketCode() {
        byte[] b = new byte[18];
        RNG.nextBytes(b);
        return "LTS-DEMO-" + Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    // ------------------------------------------------------------------ reads

    @Transactional(readOnly = true)
    public BookingDetail detailFor(AppPrincipal user, Long bookingId) {
        BookingDetail d = detail(bookingId);
        if (!d.userId().equals(user.id()) && !user.isStaffOrAdmin()) throw ApiException.notFound("Đơn đặt vé");
        return d;
    }

    @Transactional(readOnly = true)
    public BookingDetail detailByReference(String reference) {
        List<Long> id = jdbc.queryForList("SELECT id FROM bookings WHERE reference = ?", Long.class, reference.trim().toUpperCase());
        if (id.isEmpty()) throw ApiException.notFound("Đơn đặt vé");
        return detail(id.get(0));
    }

    public BookingDetail detail(Long bookingId) {
        List<BookingDetail> list = details("WHERE b.id = ?", bookingId);
        if (list.isEmpty()) throw ApiException.notFound("Đơn đặt vé");
        return list.get(0);
    }

    @Transactional(readOnly = true)
    public List<BookingDetail> listForUser(Long userId) {
        return details("WHERE b.user_id = ? ORDER BY s.starts_at DESC, b.id DESC", userId);
    }

    @Transactional(readOnly = true)
    public List<BookingDetail> listAdmin(String status, String q, int limit) {
        StringBuilder w = new StringBuilder("WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (status != null && !status.isBlank()) { w.append(" AND b.status = ?"); args.add(status); }
        if (q != null && !q.isBlank()) {
            w.append(" AND (b.reference ILIKE ? OR u.email ILIKE ? OR m.title ILIKE ?)");
            String like = "%" + q.trim() + "%";
            args.add(like); args.add(like); args.add(like);
        }
        w.append(" ORDER BY b.created_at DESC LIMIT ").append(Math.max(1, Math.min(limit, 200)));
        return details(w.toString(), args.toArray());
    }

    private List<BookingDetail> details(String where, Object... args) {
        List<BookingDetail> base = jdbc.query("""
                SELECT b.*, vo.code AS voucher_code, u.full_name, u.email, m.id AS movie_id, m.title, m.age_rating, m.poster_hue, m.poster_url,
                       c.name AS cinema_name, h.name AS hall_name, s.starts_at, s.ends_at
                FROM bookings b LEFT JOIN vouchers vo ON vo.id = b.voucher_id JOIN users u ON u.id = b.user_id JOIN showtimes s ON s.id = b.showtime_id
                JOIN movies m ON m.id = s.movie_id JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
                """ + where, (rs, i) -> new BookingDetail(
                        rs.getLong("id"), rs.getString("reference"), rs.getString("status"), rs.getLong("user_id"),
                        rs.getString("full_name"), rs.getString("email"), rs.getLong("showtime_id"), rs.getLong("movie_id"),
                        rs.getString("title"), rs.getString("age_rating"), rs.getInt("poster_hue"), rs.getString("poster_url"),
                        rs.getString("cinema_name"), rs.getString("hall_name"),
                        rs.getTimestamp("starts_at").toInstant(), rs.getTimestamp("ends_at").toInstant(),
                        new ArrayList<>(), new ArrayList<>(), rs.getInt("seats_total"), rs.getInt("concessions_total"), rs.getInt("total"),
                        rs.getTimestamp("hold_expires_at").toInstant(), rs.getTimestamp("created_at").toInstant(),
                        rs.getTimestamp("confirmed_at") == null ? null : rs.getTimestamp("confirmed_at").toInstant(),
                        new ArrayList<>(), Instant.now(), rs.getInt("discount"), rs.getString("voucher_code")), args);
        if (base.isEmpty()) return base;
        Map<Long, BookingDetail> byId = new LinkedHashMap<>();
        base.forEach(d -> byId.put(d.id(), d));
        Long[] ids = byId.keySet().toArray(Long[]::new);
        jdbc.query("""
                SELECT bs.booking_id, bs.seat_id, se.row_label || se.seat_number AS label, bs.seat_type, bs.price
                FROM booking_seats bs JOIN seats se ON se.id = bs.seat_id WHERE bs.booking_id = ANY(?)
                ORDER BY se.row_label, se.seat_number
                """, rs -> {
                    byId.get(rs.getLong(1)).seats().add(new SeatLine(rs.getLong(2), rs.getString(3), rs.getString(4), rs.getInt(5)));
                }, (Object) ids);
        jdbc.query("""
                SELECT bc.booking_id, bc.concession_id, c.name, bc.quantity, bc.unit_price
                FROM booking_concessions bc JOIN concessions c ON c.id = bc.concession_id WHERE bc.booking_id = ANY(?) ORDER BY c.id
                """, rs -> {
                    byId.get(rs.getLong(1)).concessions().add(new ConcessionLine(rs.getLong(2), rs.getString(3), rs.getInt(4), rs.getInt(5)));
                }, (Object) ids);
        jdbc.query("""
                SELECT t.booking_id, t.id, t.code, se.row_label || se.seat_number AS label, t.status
                FROM tickets t JOIN booking_seats bs ON bs.id = t.booking_seat_id JOIN seats se ON se.id = bs.seat_id
                WHERE t.booking_id = ANY(?) ORDER BY se.row_label, se.seat_number
                """, rs -> {
                    byId.get(rs.getLong(1)).tickets().add(new TicketLine(rs.getLong(2), rs.getString(3), rs.getString(4), rs.getString(5)));
                }, (Object) ids);
        return new ArrayList<>(byId.values());
    }
}

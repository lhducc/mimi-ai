package com.sandbox.cinema.ticket;

import com.sandbox.cinema.cinema.StaffCinemaService;
import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.common.AuditService;
import com.sandbox.cinema.security.AppPrincipal;
import com.sandbox.cinema.showtime.ShowtimeService;
import com.sandbox.cinema.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
public class TicketController {
    public record TicketView(Long ticketId, String code, String bookingReference, Long bookingId, String movieTitle,
                             String cinemaName, String hallName, Instant startsAt, Instant endsAt, String seat, String ticketType,
                             String ticketStatus, Instant redeemedAt, boolean requiresCounterVerification) {}
    public record VerifyRequest(@NotBlank @Size(max = 60) String code) {}
    /** result: VALID | ALREADY_USED | CANCELLED | EXPIRED | TOO_EARLY | NOT_FOUND (| REDEEMED on a successful redeem) */
    public record VerifyResult(String result, TicketView ticket) {}

    private static final String BASE = """
        SELECT t.id, t.code, b.reference, b.id AS booking_id, b.user_id, c.id AS cinema_id, m.title, c.name AS cinema, h.name AS hall,
               s.starts_at, s.ends_at, se.row_label || se.seat_number AS seat, bs.ticket_type, t.status, t.redeemed_at,
               coalesce(b.requires_counter_verification, false) AS requires_counter_verification
        FROM tickets t JOIN bookings b ON b.id = t.booking_id JOIN booking_seats bs ON bs.id = t.booking_seat_id
        JOIN seats se ON se.id = bs.seat_id JOIN showtimes s ON s.id = b.showtime_id JOIN movies m ON m.id = s.movie_id
        JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
        """;

    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final StaffCinemaService staffCinemas;
    private final int checkinOpenMinutesBefore;
    private Clock clock = Clock.systemUTC();

    @Autowired
    public TicketController(JdbcTemplate jdbc, AuditService audit, StaffCinemaService staffCinemas,
                            @Value("${app.checkin-open-minutes-before:60}") int checkinOpenMinutesBefore) {
        this.jdbc = jdbc; this.audit = audit; this.staffCinemas = staffCinemas;
        this.checkinOpenMinutesBefore = checkinOpenMinutesBefore;
    }

    public void setClock(Clock clock) { this.clock = clock == null ? Clock.systemUTC() : clock; }

    private record Row(long userId, long cinemaId, TicketView view) {}

    private List<Row> query(String where, Object... args) {
        return jdbc.query(BASE + where, (rs, i) -> new Row(rs.getLong("user_id"), rs.getLong("cinema_id"), new TicketView(
                rs.getLong("id"), rs.getString("code"), rs.getString("reference"), rs.getLong("booking_id"), rs.getString("title"),
                rs.getString("cinema"), rs.getString("hall"), rs.getTimestamp("starts_at").toInstant(), rs.getTimestamp("ends_at").toInstant(),
                rs.getString("seat"), rs.getString("ticket_type"), rs.getString("status"),
                rs.getTimestamp("redeemed_at") == null ? null : rs.getTimestamp("redeemed_at").toInstant(),
                rs.getBoolean("requires_counter_verification"))), args);
    }

    @GetMapping("/api/my/tickets")
    public List<TicketView> mine(@AuthenticationPrincipal AppPrincipal p) {
        return query("WHERE b.user_id = ? ORDER BY s.starts_at DESC, seat", p.id()).stream().map(Row::view).toList();
    }

    @GetMapping("/api/tickets/{id}")
    public TicketView get(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        List<Row> r = query("WHERE t.id = ?", id);
        if (r.isEmpty() || (r.get(0).userId() != p.id() && !p.isStaffOrAdmin())) throw ApiException.notFound("Vé");
        if (p.role() == User.Role.STAFF) staffCinemas.requireAccess(p, r.get(0).cinemaId());
        return r.get(0).view();
    }

    @PostMapping("/api/staff/tickets/verify")
    public VerifyResult verify(@Valid @RequestBody VerifyRequest r, @AuthenticationPrincipal AppPrincipal p) {
        List<Row> rows = query("WHERE t.code = ?", r.code().trim());
        if (rows.isEmpty()) return new VerifyResult("NOT_FOUND", null);
        staffCinemas.requireAccess(p, rows.get(0).cinemaId());
        return new VerifyResult(classify(rows.get(0).view()), rows.get(0).view());
    }

    /** Atomic: only one concurrent redeem of the same code can flip VALID -> USED inside [starts_at - 60m, ends_at). */
    @PostMapping("/api/staff/tickets/redeem")
    @Transactional
    public VerifyResult redeem(@Valid @RequestBody VerifyRequest r, @AuthenticationPrincipal AppPrincipal p) {
        String code = r.code().trim();
        jdbc.queryForList("SELECT id FROM bookings WHERE id = (SELECT booking_id FROM tickets WHERE code = ?) FOR UPDATE", Long.class, code);
        List<Row> pre = query("WHERE t.code = ?", code);
        if (pre.isEmpty()) return new VerifyResult("NOT_FOUND", null);
        staffCinemas.requireAccess(p, pre.get(0).cinemaId());
        Instant now = clock.instant();
        int updated = jdbc.update("""
            UPDATE tickets t SET status = 'USED', redeemed_at = ?, redeemed_by = ?
            FROM bookings b, showtimes s
            WHERE t.code = ? AND t.status = 'VALID' AND b.id = t.booking_id AND s.id = b.showtime_id
              AND b.status = 'CONFIRMED'
              AND s.starts_at - make_interval(mins => ?) <= ?
              AND s.ends_at > ?
            """, java.sql.Timestamp.from(now), p.id(), code, checkinOpenMinutesBefore, java.sql.Timestamp.from(now), java.sql.Timestamp.from(now));
        List<Row> rows = query("WHERE t.code = ?", code);
        if (rows.isEmpty()) return new VerifyResult("NOT_FOUND", null);
        TicketView v = rows.get(0).view();
        if (updated == 1) {
            audit.record(p.id(), "TICKET_REDEEM", "ticket", v.ticketId(), v.seat());
            return new VerifyResult("REDEEMED", v);
        }
        return new VerifyResult(classify(v), v);
    }

    private String classify(TicketView v) {
        Instant now = clock.instant();
        return switch (v.ticketStatus()) {
            case "USED" -> "ALREADY_USED";
            case "CANCELLED" -> "CANCELLED";
            default -> {
                if (!now.isBefore(v.endsAt())) yield "EXPIRED";
                if (now.isBefore(v.startsAt().minus(Duration.ofMinutes(checkinOpenMinutesBefore)))) yield "TOO_EARLY";
                yield "VALID";
            }
        };
    }

    public record TodayShowtime(Long id, String movieTitle, String cinemaName, String hallName, Instant startsAt, int sold, int redeemed) {}

    @GetMapping("/api/staff/showtimes/today")
    public List<TodayShowtime> today(@AuthenticationPrincipal AppPrincipal p) {
        LocalDate d = LocalDate.now(clock.withZone(ShowtimeService.ZONE));
        if (p != null && p.role() == User.Role.STAFF) {
            List<Long> allowed = staffCinemas.assignedCinemaIds(p);
            if (allowed.isEmpty()) return List.of();
            return jdbc.query("""
                SELECT s.id, m.title, c.name, h.name, s.starts_at,
                       (SELECT count(*) FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE b.showtime_id = s.id AND t.status <> 'CANCELLED') sold,
                       (SELECT count(*) FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE b.showtime_id = s.id AND t.status = 'USED') redeemed
                FROM showtimes s JOIN movies m ON m.id = s.movie_id JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
                WHERE s.starts_at >= ? AND s.starts_at < ? AND c.id = ANY(?) ORDER BY s.starts_at
                """, (rs, i) -> new TodayShowtime(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
                    rs.getTimestamp(5).toInstant(), rs.getInt(6), rs.getInt(7)),
                java.sql.Timestamp.from(d.atStartOfDay(ShowtimeService.ZONE).toInstant()),
                java.sql.Timestamp.from(d.plusDays(1).atStartOfDay(ShowtimeService.ZONE).toInstant()),
                allowed.toArray(Long[]::new));
        }
        return jdbc.query("""
            SELECT s.id, m.title, c.name, h.name, s.starts_at,
                   (SELECT count(*) FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE b.showtime_id = s.id AND t.status <> 'CANCELLED') sold,
                   (SELECT count(*) FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE b.showtime_id = s.id AND t.status = 'USED') redeemed
            FROM showtimes s JOIN movies m ON m.id = s.movie_id JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
            WHERE s.starts_at >= ? AND s.starts_at < ? ORDER BY s.starts_at
            """, (rs, i) -> new TodayShowtime(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getTimestamp(5).toInstant(), rs.getInt(6), rs.getInt(7)),
            java.sql.Timestamp.from(d.atStartOfDay(ShowtimeService.ZONE).toInstant()),
            java.sql.Timestamp.from(d.plusDays(1).atStartOfDay(ShowtimeService.ZONE).toInstant()));
    }
}

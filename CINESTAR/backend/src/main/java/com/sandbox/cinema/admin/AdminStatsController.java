package com.sandbox.cinema.admin;

import com.sandbox.cinema.showtime.ShowtimeService;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** All numbers are computed from the local database at request time. */
@RestController
public class AdminStatsController {
    public record DailyRevenue(LocalDate day, long revenue, int bookings) {}
    public record Occupancy(Long showtimeId, String movieTitle, String hallName, java.time.Instant startsAt, int capacity, int sold) {}
    public record AuditRow(Long id, String actor, String action, String entity, Long entityId, String details, java.time.Instant at) {}
    public record Stats(int totalMovies, int activeCinemas, int todayShowtimes, int confirmedBookings, long simulatedRevenue,
                        int ticketsRedeemed, List<DailyRevenue> revenueByDay, List<Occupancy> occupancy, List<AuditRow> recentActivity) {}

    private final JdbcTemplate jdbc;

    public AdminStatsController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @GetMapping("/api/admin/stats")
    public Stats stats() {
        LocalDate today = LocalDate.now(ShowtimeService.ZONE);
        Timestamp from = Timestamp.from(today.atStartOfDay(ShowtimeService.ZONE).toInstant());
        Timestamp to = Timestamp.from(today.plusDays(1).atStartOfDay(ShowtimeService.ZONE).toInstant());
        int movies = jdbc.queryForObject("SELECT count(*) FROM movies WHERE status <> 'ARCHIVED'", Integer.class);
        int cinemas = jdbc.queryForObject("SELECT count(*) FROM cinemas WHERE active", Integer.class);
        int todayShows = jdbc.queryForObject("SELECT count(*) FROM showtimes WHERE starts_at >= ? AND starts_at < ?", Integer.class, from, to);
        int confirmed = jdbc.queryForObject("SELECT count(*) FROM bookings WHERE status = 'CONFIRMED'", Integer.class);
        long revenue = jdbc.queryForObject("SELECT coalesce(sum(total),0) FROM bookings WHERE status = 'CONFIRMED'", Long.class);
        int redeemed = jdbc.queryForObject("SELECT count(*) FROM tickets WHERE status = 'USED'", Integer.class);
        List<DailyRevenue> byDay = jdbc.query("""
            SELECT d::date AS day, coalesce(sum(b.total),0) AS revenue, count(b.id) AS n
            FROM generate_series((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 6, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, interval '1 day') d
            LEFT JOIN bookings b ON b.status = 'CONFIRMED' AND (b.confirmed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date
            GROUP BY d ORDER BY d
            """, (rs, i) -> new DailyRevenue(rs.getDate(1).toLocalDate(), rs.getLong(2), rs.getInt(3)));
        List<Occupancy> occ = jdbc.query("""
            SELECT s.id, m.title, c.name || ' · ' || h.name, s.starts_at,
                   (SELECT count(*) FROM seats se WHERE se.hall_id = h.id AND se.active),
                   (SELECT count(*) FROM booking_seats bs JOIN bookings b ON b.id = bs.booking_id WHERE bs.showtime_id = s.id AND bs.active AND b.status = 'CONFIRMED')
            FROM showtimes s JOIN movies m ON m.id = s.movie_id JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
            WHERE s.ends_at > now() ORDER BY s.starts_at LIMIT 12
            """, (rs, i) -> new Occupancy(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).toInstant(), rs.getInt(5), rs.getInt(6)));
        List<AuditRow> audit = jdbc.query("""
            SELECT a.id, coalesce(u.email, 'system'), a.action, a.entity, a.entity_id, a.details, a.created_at
            FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 12
            """, (rs, i) -> new AuditRow(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
                (Long) rs.getObject(5), rs.getString(6), rs.getTimestamp(7).toInstant()));
        return new Stats(movies, cinemas, todayShows, confirmed, revenue, redeemed, byDay, occ, audit);
    }
}

package com.sandbox.cinema.admin;

import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.showtime.ShowtimeService;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

/**
 * Business report, computed from bookings, tickets, payments and showtimes at request time. Sales figures count CONFIRMED bookings by
 * confirmation date; order outcomes count bookings by creation date; occupancy counts showtimes by start date.
 */
@RestController
public class AdminAnalyticsController {
    public record Row(String label, long revenue, long count) {}
    public record Totals(long revenue, long ticketRevenue, long concessionRevenue, long discount, long bookings, long tickets, double occupancyPct,
                         double cancelRatePct, double refundRatePct, long newMembers) {}
    public record Analytics(LocalDate from, LocalDate to, Totals totals, List<Row> byDay, List<Row> byCinema, List<Row> byMovie, List<Row> byHour, List<Row> byPayment) {}

    private static final String TZ = "AT TIME ZONE 'Asia/Ho_Chi_Minh'";
    private static final String SOLD = " FROM bookings b JOIN showtimes s ON s.id = b.showtime_id JOIN movies m ON m.id = s.movie_id JOIN halls h ON h.id = s.hall_id "
            + "JOIN cinemas c ON c.id = h.cinema_id WHERE b.status = 'CONFIRMED' AND b.confirmed_at >= ? AND b.confirmed_at < ? ";

    private final JdbcTemplate jdbc;

    public AdminAnalyticsController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @GetMapping("/api/admin/analytics")
    public Analytics analytics(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate t = to != null ? to : LocalDate.now(ShowtimeService.ZONE), f = from != null ? from : t.minusDays(6);
        if (f.isAfter(t) || f.plusDays(92).isBefore(t)) throw ApiException.badRequest("INVALID_RANGE", "Khoảng ngày không hợp lệ (tối đa 92 ngày)");
        Timestamp a = Timestamp.from(f.atStartOfDay(ShowtimeService.ZONE).toInstant()), z = Timestamp.from(t.plusDays(1).atStartOfDay(ShowtimeService.ZONE).toInstant());
        long[] sale = jdbc.queryForObject("SELECT coalesce(sum(total),0), coalesce(sum(seats_total),0), coalesce(sum(concessions_total),0), coalesce(sum(seats_total + concessions_total - total),0), count(*) "
                + "FROM bookings WHERE status = 'CONFIRMED' AND confirmed_at >= ? AND confirmed_at < ?",
                (rs, i) -> new long[]{rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getLong(4), rs.getLong(5)}, a, z);
        Long tickets = jdbc.queryForObject("SELECT count(*) FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE b.status = 'CONFIRMED' AND b.confirmed_at >= ? AND b.confirmed_at < ?", Long.class, a, z);
        double[] out = jdbc.queryForObject("SELECT count(*) FILTER (WHERE status IN ('CANCELLED','EXPIRED')), count(*) FILTER (WHERE status = 'REFUNDED'), "
                + "count(*) FILTER (WHERE status IN ('CONFIRMED','REFUNDED')), count(*) FROM bookings WHERE created_at >= ? AND created_at < ?",
                (rs, i) -> new double[]{pct(rs.getLong(1), rs.getLong(4)), pct(rs.getLong(2), rs.getLong(3))}, a, z);
        Double occ = jdbc.queryForObject("SELECT coalesce(sum(x.n),0), coalesce(sum(k.n),0) FROM showtimes s "
                + "JOIN (SELECT hall_id, count(*) n FROM seats WHERE active GROUP BY hall_id) k ON k.hall_id = s.hall_id "
                + "LEFT JOIN (SELECT bs.showtime_id, count(*) n FROM booking_seats bs JOIN bookings b ON b.id = bs.booking_id WHERE bs.active AND b.status = 'CONFIRMED' GROUP BY 1) x ON x.showtime_id = s.id "
                + "WHERE s.published AND s.starts_at >= ? AND s.starts_at < ?", (rs, i) -> pct(rs.getLong(1), rs.getLong(2)), a, z);
        Long members = jdbc.queryForObject("SELECT count(*) FROM users WHERE role = 'CUSTOMER' AND created_at >= ? AND created_at < ?", Long.class, a, z);
        return new Analytics(f, t, new Totals(sale[0], sale[1], sale[2], sale[3], sale[4], tickets == null ? 0 : tickets, occ == null ? 0 : occ, out[0], out[1], members == null ? 0 : members),
                rows("SELECT to_char(b.confirmed_at " + TZ + ", 'YYYY-MM-DD'), sum(b.total), count(*)" + SOLD + "GROUP BY 1 ORDER BY 1", a, z),
                rows("SELECT c.name, sum(b.total), count(*)" + SOLD + "GROUP BY c.id, c.name ORDER BY 2 DESC, 1 LIMIT 20", a, z),
                rows("SELECT m.title, sum(b.total), count(*)" + SOLD + "GROUP BY m.id, m.title ORDER BY 2 DESC, 1 LIMIT 20", a, z),
                rows("SELECT to_char(s.starts_at " + TZ + ", 'HH24') || ':00', sum(b.total), count(*)" + SOLD + "GROUP BY 1 ORDER BY 1", a, z),
                rows("SELECT CASE WHEN p.idempotency_key LIKE 'momo-%' THEN 'MoMo' WHEN p.idempotency_key LIKE 'free-%' THEN 'Đơn 0đ' ELSE 'Mô phỏng' END, sum(p.amount), count(*) FROM payments p "
                        + "JOIN bookings b ON b.id = p.booking_id WHERE p.outcome = 'SUCCESS' AND b.status = 'CONFIRMED' AND b.confirmed_at >= ? AND b.confirmed_at < ? GROUP BY 1 ORDER BY 2 DESC", a, z));
    }

    private List<Row> rows(String sql, Timestamp a, Timestamp z) { return jdbc.query(sql, (rs, i) -> new Row(rs.getString(1), rs.getLong(2), rs.getLong(3)), a, z); }

    private static double pct(long n, long of) { return of == 0 ? 0 : Math.round(1000.0 * n / of) / 10.0; }
}

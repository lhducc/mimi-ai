package com.sandbox.cinema.showtime;

import com.sandbox.cinema.cinema.Hall;
import com.sandbox.cinema.cinema.HallRepository;
import com.sandbox.cinema.cinema.Seat;
import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.common.AuditService;
import com.sandbox.cinema.movie.Movie;
import com.sandbox.cinema.movie.MovieRepository;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShowtimeService {
    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final Duration TURNAROUND = Duration.ofMinutes(15);
    public static final Map<Seat.Type, Integer> DEFAULT_PRICES = Map.of(Seat.Type.STANDARD, 75000, Seat.Type.VIP, 95000, Seat.Type.COUPLE, 180000);

    public record ShowtimeSummary(Long id, Long movieId, String movieTitle, Long cinemaId, String cinemaName, String cinemaAddress, Long hallId,
                                  String hallName, String hallType, Instant startsAt, Instant endsAt, boolean published,
                                  int capacity, int booked, int held, Integer minPrice) {}

    public record SeatView(Long id, String row, int number, String type, String state, boolean mine, int price) {}

    public record SeatMap(ShowtimeSummary showtime, Map<String, Integer> prices, List<SeatView> seats, Instant serverTime) {}

    private final JdbcTemplate jdbc;
    private final ShowtimeRepository showtimes;
    private final TicketPriceRepository prices;
    private final HallRepository halls;
    private final MovieRepository movies;
    private final AuditService audit;

    public ShowtimeService(JdbcTemplate jdbc, ShowtimeRepository showtimes, TicketPriceRepository prices,
                           HallRepository halls, MovieRepository movies, AuditService audit) {
        this.jdbc = jdbc; this.showtimes = showtimes; this.prices = prices; this.halls = halls; this.movies = movies; this.audit = audit;
    }

    private static final String SUMMARY_SQL = """
        SELECT s.id, s.movie_id, m.title, c.id AS cinema_id, c.name AS cinema_name, c.address AS cinema_address, h.id AS hall_id, h.name AS hall_name,
               h.hall_type, s.starts_at, s.ends_at, s.published,
               (SELECT count(*) FROM seats se WHERE se.hall_id = h.id AND se.active) AS capacity,
               (SELECT count(*) FROM booking_seats bs JOIN bookings b ON b.id = bs.booking_id
                 WHERE bs.showtime_id = s.id AND bs.active AND b.status = 'CONFIRMED') AS booked,
               (SELECT count(*) FROM booking_seats bs JOIN bookings b ON b.id = bs.booking_id
                 WHERE bs.showtime_id = s.id AND bs.active AND b.status = 'PENDING_PAYMENT' AND b.hold_expires_at > now()) AS held,
               (SELECT min(tp.price) FROM ticket_prices tp WHERE tp.showtime_id = s.id) AS min_price
        FROM showtimes s JOIN movies m ON m.id = s.movie_id JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
        """;

    private List<ShowtimeSummary> querySummaries(String where, Object... args) {
        return jdbc.query(SUMMARY_SQL + where, (rs, i) -> new ShowtimeSummary(
                rs.getLong("id"), rs.getLong("movie_id"), rs.getString("title"), rs.getLong("cinema_id"), rs.getString("cinema_name"), rs.getString("cinema_address"),
                rs.getLong("hall_id"), rs.getString("hall_name"), rs.getString("hall_type"),
                rs.getTimestamp("starts_at").toInstant(), rs.getTimestamp("ends_at").toInstant(), rs.getBoolean("published"),
                rs.getInt("capacity"), rs.getInt("booked"), rs.getInt("held"), (Integer) rs.getObject("min_price")), args);
    }

    /** Public listing: published, not yet started, optionally filtered. */
    @Transactional(readOnly = true)
    public List<ShowtimeSummary> listPublic(Long movieId, Long cinemaId, LocalDate date) {
        StringBuilder w = new StringBuilder(" WHERE s.published AND s.starts_at > now() AND c.active AND h.active AND m.status <> 'ARCHIVED'");
        List<Object> args = new ArrayList<>();
        if (movieId != null) { w.append(" AND s.movie_id = ?"); args.add(movieId); }
        if (cinemaId != null) { w.append(" AND c.id = ?"); args.add(cinemaId); }
        if (date != null) {
            w.append(" AND s.starts_at >= ? AND s.starts_at < ?");
            args.add(java.sql.Timestamp.from(date.atStartOfDay(ZONE).toInstant()));
            args.add(java.sql.Timestamp.from(date.plusDays(1).atStartOfDay(ZONE).toInstant()));
        }
        w.append(" ORDER BY s.starts_at, c.id");
        if (movieId == null && cinemaId == null && date == null) w.append(" LIMIT 500"); // the whole chain is far too much for one response
        return querySummaries(w.toString(), args.toArray());
    }

    @Transactional(readOnly = true)
    public List<ShowtimeSummary> listAdmin(LocalDate from, LocalDate to) {
        return querySummaries(" WHERE s.starts_at >= ? AND s.starts_at < ? ORDER BY s.starts_at",
                java.sql.Timestamp.from(from.atStartOfDay(ZONE).toInstant()),
                java.sql.Timestamp.from(to.plusDays(1).atStartOfDay(ZONE).toInstant()));
    }

    @Transactional(readOnly = true)
    public ShowtimeSummary summary(Long id, boolean includeUnpublished) {
        List<ShowtimeSummary> r = querySummaries(" WHERE s.id = ?" + (includeUnpublished ? "" : " AND s.published AND c.active AND h.active"), id);
        if (r.isEmpty()) throw ApiException.notFound("Suất chiếu");
        return r.get(0);
    }

    @Transactional(readOnly = true)
    public Map<String, Integer> priceMap(Long showtimeId) {
        Map<String, Integer> m = new LinkedHashMap<>();
        for (Seat.Type t : Seat.Type.values()) m.put(t.name(), null);
        prices.findByShowtimeId(showtimeId).forEach(p -> m.put(p.getSeatType().name(), p.getPrice()));
        return m;
    }

    @Transactional(readOnly = true)
    public SeatMap seatMap(Long showtimeId, Long viewerId, boolean includeUnpublished) {
        ShowtimeSummary s = summary(showtimeId, includeUnpublished);
        Map<String, Integer> pm = priceMap(showtimeId);
        List<SeatView> seats = jdbc.query("""
            SELECT se.id, se.row_label, se.seat_number, se.seat_type, se.active,
                   b.status, b.user_id, b.hold_expires_at > now() AS hold_live
            FROM seats se
            LEFT JOIN booking_seats bs ON bs.seat_id = se.id AND bs.showtime_id = ? AND bs.active
            LEFT JOIN bookings b ON b.id = bs.booking_id
            WHERE se.hall_id = ?
            ORDER BY se.row_label, se.seat_number
            """, (rs, i) -> {
                String state;
                String bStatus = rs.getString("status");
                if (!rs.getBoolean("active")) state = "BLOCKED";
                else if ("CONFIRMED".equals(bStatus)) state = "BOOKED";
                else if ("PENDING_PAYMENT".equals(bStatus) && rs.getBoolean("hold_live")) state = "HELD";
                else state = "AVAILABLE";
                long uid = rs.getLong("user_id");
                boolean mine = viewerId != null && !rs.wasNull() && uid == viewerId && !"AVAILABLE".equals(state);
                Integer price = pm.get(rs.getString("seat_type"));
                return new SeatView(rs.getLong("id"), rs.getString("row_label"), rs.getInt("seat_number"),
                        rs.getString("seat_type"), state, mine, price == null ? 0 : price);
            }, showtimeId, s.hallId());
        return new SeatMap(s, pm, seats, Instant.now());
    }

    // ---------------------------------------------------------------- admin writes

    @Transactional
    public Showtime create(Long movieId, Long hallId, Instant startsAt, boolean published, Map<Seat.Type, Integer> priceInput, Long actor) {
        Movie movie = movies.findById(movieId).orElseThrow(() -> ApiException.notFound("Phim"));
        if (movie.getStatus() == Movie.Status.ARCHIVED) throw ApiException.conflict("MOVIE_ARCHIVED", "Phim đã lưu trữ (ARCHIVED), không thể tạo suất chiếu mới");
        if ("C".equalsIgnoreCase(movie.getAgeRating())) throw ApiException.badRequest("MOVIE_PROHIBITED_C", "Phim phân loại C không được phép phổ biến");
        Hall hall = halls.lockById(hallId).orElseThrow(() -> ApiException.notFound("Phòng chiếu"));
        Instant endsAt = validateSlot(movie, hall, startsAt, null);
        Showtime s = new Showtime(movieId, hallId, startsAt, endsAt);
        s.setPublished(published);
        s = showtimes.save(s);
        Map<Seat.Type, Integer> p = new EnumMap<>(DEFAULT_PRICES);
        if (priceInput != null) p.putAll(priceInput);
        savePrices(s.getId(), p);
        audit.record(actor, "SHOWTIME_CREATE", "showtime", s.getId(), movie.getTitle() + " @ " + startsAt);
        return s;
    }

    @Transactional
    public Showtime update(Long id, Long movieId, Long hallId, Instant startsAt, boolean published, Long actor) {
        // Waits for holds in progress (they take FOR SHARE) and blocks new ones until this change commits.
        jdbc.queryForList("SELECT id FROM showtimes WHERE id = ? FOR UPDATE", Long.class, id);
        Showtime s = showtimes.findById(id).orElseThrow(() -> ApiException.notFound("Suất chiếu"));
        boolean scheduleChanged = !s.getMovieId().equals(movieId) || !s.getHallId().equals(hallId) || !s.getStartsAt().equals(startsAt);
        if (scheduleChanged) {
            if (hasLiveBookings(id)) throw ApiException.conflict("HAS_BOOKINGS", "Suất đã có vé/giữ ghế, không thể đổi lịch");
            Movie movie = movies.findById(movieId).orElseThrow(() -> ApiException.notFound("Phim"));
            if (movie.getStatus() == Movie.Status.ARCHIVED) throw ApiException.conflict("MOVIE_ARCHIVED", "Phim đã lưu trữ (ARCHIVED)");
            Hall hall = halls.lockById(hallId).orElseThrow(() -> ApiException.notFound("Phòng chiếu"));
            s.setEndsAt(validateSlot(movie, hall, startsAt, id));
            s.setMovieId(movieId); s.setHallId(hallId); s.setStartsAt(startsAt);
        }
        if (!published && s.isPublished() && hasLiveBookings(id)) {
            throw ApiException.conflict("SHOWTIME_HAS_PAID_TICKETS", "Suất chiếu đang có vé đã bán hoặc đang giữ ghế, không thể ẩn");
        }
        s.setPublished(published);
        audit.record(actor, "SHOWTIME_UPDATE", "showtime", id, scheduleChanged ? "schedule" : "published=" + published);
        return s;
    }

    @Transactional
    public void delete(Long id, Long actor) {
        // Waits for holds in progress (they take FOR SHARE) and blocks new ones until this change commits.
        jdbc.queryForList("SELECT id FROM showtimes WHERE id = ? FOR UPDATE", Long.class, id);
        Showtime s = showtimes.findById(id).orElseThrow(() -> ApiException.notFound("Suất chiếu"));
        Integer any = jdbc.queryForObject("SELECT count(*) FROM bookings WHERE showtime_id = ?", Integer.class, id);
        if (any != null && any > 0) throw ApiException.conflict("HAS_BOOKINGS", "Suất đã có đơn, hãy ẩn thay vì xoá");
        showtimes.delete(s);
        audit.record(actor, "SHOWTIME_DELETE", "showtime", id, null);
    }

    @Transactional
    public void setPrices(Long showtimeId, Map<Seat.Type, Integer> p, Long actor) {
        if (!showtimes.existsById(showtimeId)) throw ApiException.notFound("Suất chiếu");
        savePrices(showtimeId, p);
        audit.record(actor, "PRICE_UPDATE", "showtime", showtimeId, p.toString());
    }

    private void savePrices(Long showtimeId, Map<Seat.Type, Integer> p) {
        Map<Seat.Type, TicketPrice> existing = new EnumMap<>(Seat.Type.class);
        prices.findByShowtimeId(showtimeId).forEach(tp -> existing.put(tp.getSeatType(), tp));
        p.forEach((type, price) -> {
            if (price == null || price < 0 || price > 5_000_000) throw ApiException.badRequest("INVALID_PRICE", "Giá vé không hợp lệ");
            TicketPrice tp = existing.get(type);
            if (tp == null) prices.save(new TicketPrice(showtimeId, type, price)); else tp.setPrice(price);
        });
    }

    private boolean hasLiveBookings(Long showtimeId) {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM booking_seats WHERE showtime_id = ? AND active", Integer.class, showtimeId);
        return n != null && n > 0;
    }

    private Instant validateSlot(Movie movie, Hall hall, Instant startsAt, Long excludeId) {
        if (startsAt == null || !startsAt.isAfter(Instant.now())) throw ApiException.badRequest("PAST_SHOWTIME", "Giờ chiếu phải ở tương lai");
        if (!hall.isActive()) throw ApiException.badRequest("HALL_INACTIVE", "Phòng chiếu đang tạm ngưng");
        if (movie.getStatus() == Movie.Status.ARCHIVED) throw ApiException.badRequest("MOVIE_ARCHIVED", "Phim đã lưu trữ");
        if (movie.getDurationMinutes() == null) throw ApiException.badRequest("DURATION_UNKNOWN", "Phim chưa có thời lượng, không thể xếp lịch");
        Instant endsAt = startsAt.plus(Duration.ofMinutes(movie.getDurationMinutes()));
        if (showtimes.overlaps(hall.getId(), excludeId, startsAt.minus(TURNAROUND), endsAt.plus(TURNAROUND))) {
            throw ApiException.conflict("HALL_OVERLAP", "Phòng đã có suất chiếu trùng giờ (tính cả 15 phút dọn phòng)");
        }
        return endsAt;
    }
}

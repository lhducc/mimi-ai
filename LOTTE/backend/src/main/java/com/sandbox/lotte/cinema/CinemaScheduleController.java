package com.sandbox.lotte.cinema;

import com.sandbox.lotte.common.ApiException;
import com.sandbox.lotte.movie.MovieController.MovieResponse;
import com.sandbox.lotte.showtime.ShowtimeService;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/**
 * Cinema-specific availability and location. A movie is "at" a cinema only through an eligible showtime:
 * published, not started, in an active hall of an active cinema, for a non-archived movie.
 * Every list is produced by one aggregate query (no N+1). User coordinates are request-scoped only:
 * never stored, logged or audited.
 */
@RestController
public class CinemaScheduleController {
    /** Eligible showtime predicate; aliases s = showtimes, h = halls, c = cinemas, m = movies. */
    public static final String ELIGIBLE = "s.published AND s.starts_at > now() AND h.active AND c.active AND m.status <> 'ARCHIVED'";

    /**
     * hasSchedule and hasShowtimes are the same flag (hasSchedule kept for existing clients).
     * latitude/longitude are null when the location is unknown; distanceKm is straight-line distance, only for nearby.
     */
    public record CinemaSummary(Long id, String slug, String name, String address, String city, String ward, String hotline,
                                String description, boolean active, boolean hasSchedule, boolean hasShowtimes, LocalDate nextShowDate,
                                Double latitude, Double longitude, boolean locationVerified, Double distanceKm,
                                int movieCount) {
        CinemaSummary withDistance(Double d) {
            return new CinemaSummary(id, slug, name, address, city, ward, hotline, description, active, hasSchedule, hasShowtimes,
                    nextShowDate, latitude, longitude, locationVerified, d, movieCount);
        }
    }

    /** scheduled=false means no confirmed showtime at this cinema (global coming-soon catalog entry). */
    public record CinemaMovie(MovieResponse movie, boolean scheduled, int showtimeCount, List<LocalDate> dates) {}

    public record MovieCinema(Long cinemaId, String name, String address, String city, String ward, int showtimeCount, LocalDate nextShowDate,
                              Double latitude, Double longitude, boolean locationVerified, Double distanceKm) {}

    private static final String LOCAL_DATE = "(s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date";
    /** Distinct regular movies with an eligible showtime at cinema c ("số phim đang chiếu"). */
    private static final String MOVIE_COUNT_SUBQUERY = """
        (SELECT count(DISTINCT s.movie_id) FROM showtimes s JOIN halls h ON h.id = s.hall_id JOIN movies m ON m.id = s.movie_id
         WHERE h.cinema_id = c.id AND m.status <> 'SPECIAL' AND %s)""".formatted(ELIGIBLE.replace("c.active", "true"));
    private static final String NEXT_DAY_SUBQUERY = """
        (SELECT min(%s) FROM showtimes s JOIN halls h ON h.id = s.hall_id JOIN movies m ON m.id = s.movie_id
         WHERE h.cinema_id = c.id AND %s%%s)""".formatted(LOCAL_DATE, ELIGIBLE.replace("c.active", "true"));

    private final JdbcTemplate jdbc;

    public CinemaScheduleController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** Active cinemas with availability; optional accent-insensitive search on name/address/ward/city, and city filter. */
    @GetMapping("/api/cinemas/overview")
    @Transactional(readOnly = true)
    public List<CinemaSummary> overview(@RequestParam(required = false) String search, @RequestParam(required = false) String city) {
        List<CinemaSummary> all = jdbc.query(("SELECT c.*, %s AS next_day, " + MOVIE_COUNT_SUBQUERY + " AS movie_count FROM cinemas c WHERE c.active ORDER BY c.id")
                .formatted(NEXT_DAY_SUBQUERY.formatted("")), this::mapSummary);
        return filter(all, search, city);
    }

    static List<CinemaSummary> filter(List<CinemaSummary> list, String search, String city) {
        String q = Geo.fold(search), cty = Geo.fold(city);
        return list.stream()
                .filter(c -> cty.isEmpty() || Geo.fold(c.city()).equals(cty))
                .filter(c -> q.isEmpty() || Arrays.stream(q.split("\\s+")).allMatch(t ->
                        Geo.fold(c.name() + " " + c.address() + " " + c.ward() + " " + c.city()).contains(t)))
                .toList();
    }

    @GetMapping("/api/cinemas/{id}/summary")
    @Transactional(readOnly = true)
    public CinemaSummary summary(@PathVariable Long id) {
        List<CinemaSummary> r = jdbc.query(("SELECT c.*, %s AS next_day, " + MOVIE_COUNT_SUBQUERY + " AS movie_count FROM cinemas c WHERE c.id = ?")
                .formatted(NEXT_DAY_SUBQUERY.formatted("")), this::mapSummary, id);
        if (r.isEmpty()) throw ApiException.notFound("Rạp");
        CinemaSummary c = r.get(0);
        // An inactive cinema is shown as unavailable, never with its leftover schedule.
        return c.active() ? c : new CinemaSummary(c.id(), c.slug(), c.name(), c.address(), c.city(), c.ward(), c.hotline(), c.description(),
                false, false, false, null, c.latitude(), c.longitude(), c.locationVerified(), null, 0);
    }

    /**
     * Active cinemas with known coordinates within radiusKm of (lat, lng), nearest first (straight-line Haversine).
     * movieId: only cinemas with an eligible showtime of that movie. hasShowtimes=true: only cinemas with any eligible showtime.
     */
    @GetMapping("/api/cinemas/nearby")
    @Transactional(readOnly = true)
    public List<CinemaSummary> nearby(@RequestParam Double lat, @RequestParam Double lng,
                                      @RequestParam(defaultValue = "20") Double radiusKm, @RequestParam(defaultValue = "20") Integer limit,
                                      @RequestParam(required = false) Long movieId, @RequestParam(required = false) Boolean hasShowtimes,
                                      @RequestParam(required = false) String city) {
        Geo.validate(lat, lng);
        if (radiusKm == null || radiusKm.isNaN() || radiusKm <= 0 || radiusKm > Geo.MAX_RADIUS_KM)
            throw ApiException.badRequest("INVALID_RADIUS", "Bán kính phải trong khoảng 0–" + (int) Geo.MAX_RADIUS_KM + " km");
        if (limit == null || limit < 1 || limit > 100) throw ApiException.badRequest("INVALID_LIMIT", "limit phải trong khoảng 1–100");

        String movieFilter = movieId == null ? "" : " AND s.movie_id = ?";
        List<Object> args = new ArrayList<>(List.of(lat, lat, lng));
        if (movieId != null) args.add(movieId);
        StringBuilder where = new StringBuilder(" WHERE x.distance_km <= ?");
        args.add(radiusKm);
        if (movieId != null || Boolean.TRUE.equals(hasShowtimes)) where.append(" AND x.next_day IS NOT NULL");
        args.add(limit);
        List<CinemaSummary> rows = jdbc.query("""
            SELECT * FROM (
              SELECT c.*, %s AS distance_km, %s AS next_day, %s AS movie_count FROM cinemas c
              WHERE c.active AND c.latitude IS NOT NULL) x
            %s ORDER BY x.distance_km, x.id LIMIT ?
            """.formatted(Geo.HAVERSINE_SQL, NEXT_DAY_SUBQUERY.formatted(movieFilter), MOVIE_COUNT_SUBQUERY, where), (rs, i) -> {
                CinemaSummary c = mapSummary(rs, i);
                return c.withDistance(Math.round(rs.getDouble("distance_km") * 100) / 100.0);
            }, args.toArray());
        return city == null || city.isBlank() ? rows : filter(rows, null, city);
    }

    /** Same as GET /nearby, but coordinates travel in the body so they never appear in URLs or access logs. */
    public record NearbyBody(@jakarta.validation.constraints.NotNull Double lat, @jakarta.validation.constraints.NotNull Double lng,
                             Double radiusKm, Integer limit, Long movieId, Boolean hasShowtimes, String city) {}

    @PostMapping("/api/cinemas/nearby")
    @Transactional(readOnly = true)
    public List<CinemaSummary> nearbyPost(@jakarta.validation.Valid @RequestBody NearbyBody b) {
        return nearby(b.lat(), b.lng(), b.radiusKm() == null ? 20.0 : b.radiusKm(), b.limit() == null ? 20 : b.limit(),
                b.movieId(), b.hasShowtimes(), b.city());
    }

    /** tab: now-showing | coming-soon | special */
    @GetMapping("/api/cinemas/{id}/movies")
    @Transactional(readOnly = true)
    public List<CinemaMovie> movies(@PathVariable Long id, @RequestParam(defaultValue = "now-showing") String tab) {
        CinemaSummary cinema = summary(id);
        if (!cinema.active()) return List.of();
        return switch (tab) {
            case "now-showing" -> scheduled(id, "m.status <> 'SPECIAL'");
            case "special" -> scheduled(id, "m.status = 'SPECIAL'");
            case "coming-soon" -> jdbc.query("""
                SELECT m.*, count(x.id) AS cnt, array_agg(DISTINCT x.day ORDER BY x.day) FILTER (WHERE x.id IS NOT NULL) AS days
                FROM movies m
                LEFT JOIN (SELECT s.id, s.movie_id, %s AS day FROM showtimes s JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
                           JOIN movies m ON m.id = s.movie_id WHERE c.id = ? AND %s) x ON x.movie_id = m.id
                WHERE m.status = 'COMING_SOON'
                GROUP BY m.id ORDER BY m.release_date NULLS LAST, m.id
                """.formatted(LOCAL_DATE, ELIGIBLE), this::cinemaMovie, id);
            default -> throw ApiException.badRequest("INVALID_TAB", "tab phải là now-showing, coming-soon hoặc special");
        };
    }

    private List<CinemaMovie> scheduled(Long cinemaId, String movieFilter) {
        return jdbc.query("""
            SELECT m.*, count(*) AS cnt, array_agg(DISTINCT %s ORDER BY %s) AS days
            FROM showtimes s JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id JOIN movies m ON m.id = s.movie_id
            WHERE c.id = ? AND %s AND %s
            GROUP BY m.id ORDER BY min(s.starts_at), m.id
            """.formatted(LOCAL_DATE, LOCAL_DATE, ELIGIBLE, movieFilter), this::cinemaMovie, cinemaId);
    }

    @GetMapping("/api/movies/{movieId}/available-cinemas")
    @Transactional(readOnly = true)
    public List<MovieCinema> availableCinemas(@PathVariable Long movieId,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        String dayFilter = date == null ? "" : " AND " + LOCAL_DATE + " = ?";
        Object[] args = date == null ? new Object[]{movieId} : new Object[]{movieId, date};
        return jdbc.query("""
            SELECT c.id, c.name, c.address, c.city, c.ward, c.latitude, c.longitude, c.location_verified, count(*) AS cnt, min(%s) AS next_day
            FROM showtimes s JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id JOIN movies m ON m.id = s.movie_id
            WHERE s.movie_id = ? AND %s%s
            GROUP BY c.id ORDER BY c.id
            """.formatted(LOCAL_DATE, ELIGIBLE, dayFilter), (rs, i) -> new MovieCinema(rs.getLong("id"), rs.getString("name"),
                rs.getString("address"), rs.getString("city"), rs.getString("ward"), rs.getInt("cnt"), rs.getObject("next_day", LocalDate.class),
                dbl(rs, "latitude"), dbl(rs, "longitude"), rs.getBoolean("location_verified"), null), args);
    }

    private static Double dbl(ResultSet rs, String col) throws SQLException {
        BigDecimal v = rs.getBigDecimal(col);
        return v == null ? null : v.doubleValue();
    }

    private CinemaSummary mapSummary(ResultSet rs, int i) throws SQLException {
        LocalDate next = rs.getObject("next_day", LocalDate.class);
        return new CinemaSummary(rs.getLong("id"), rs.getString("slug"), rs.getString("name"), rs.getString("address"), rs.getString("city"),
                rs.getString("ward"), rs.getString("hotline"), rs.getString("description"), rs.getBoolean("active"), next != null, next != null, next,
                dbl(rs, "latitude"), dbl(rs, "longitude"), rs.getBoolean("location_verified"), null, rs.getInt("movie_count"));
    }

    private CinemaMovie cinemaMovie(ResultSet rs, int i) throws SQLException {
        java.sql.Array arr = rs.getArray("days");
        List<LocalDate> days = arr == null ? List.of() : Arrays.stream((Object[]) arr.getArray())
                .map(o -> o instanceof java.sql.Date d ? d.toLocalDate() : LocalDate.parse(o.toString())).toList();
        int cnt = rs.getInt("cnt");
        java.sql.Date rel = rs.getDate("release_date");
        MovieResponse m = new MovieResponse(rs.getLong("id"), rs.getString("title"), rs.getString("original_title"), rs.getString("synopsis"),
                rs.getInt("duration_minutes"), rel == null ? null : rel.toLocalDate(), rs.getString("age_rating"), rs.getString("language"),
                rs.getString("country"), rs.getString("genres"), rs.getString("format"), rs.getInt("poster_hue"), rs.getString("trailer_url"),
                rs.getString("status"), rs.getString("slug") != null ? rs.getString("slug") : String.valueOf(rs.getLong("id")),
                rs.getString("director"), rs.getString("cast_list"), rs.getString("poster_url"), rs.getString("subtitle"),
                rs.getString("source_url"), rs.getString("source_provider"),
                rs.getTimestamp("last_verified_at") == null ? null : rs.getTimestamp("last_verified_at").toInstant(), rs.getString("data_status"));
        return new CinemaMovie(m, cnt > 0, cnt, days);
    }

    /** Exposed for tests: local calendar zone used for date grouping. */
    public static final java.time.ZoneId ZONE = ShowtimeService.ZONE;
}

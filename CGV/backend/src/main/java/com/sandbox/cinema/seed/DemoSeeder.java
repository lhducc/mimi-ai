package com.sandbox.cinema.seed;

import com.sandbox.cinema.cinema.Seat;
import com.sandbox.cinema.showtime.ShowtimeService;
import com.sandbox.cinema.user.User;
import com.sandbox.cinema.user.UserRepository;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds LOCAL DEMO data so every screen has something to show:
 * - accounts: admin, staff, customer + 40 extra customers (customer01..40@cgv.local)
 * - a cinema-specific schedule from 3 days ago to 14 days ahead (back-to-back shows, 15-min turnaround):
 *   each demo cinema only screens its own LINEUP, so cinemas differ (several movies / one movie / none,
 *   a weekday with no screenings, a movie shown at only one cinema, a sold-out showtime).
 * - confirmed / cancelled bookings with tickets and concessions, some tickets already redeemed for past shows
 * Idempotent: users only if missing, showtimes only for (hall, day) pairs that have none, bookings only once.
 * Demo passwords are documented in README.md and are not secrets.
 */
@Component
public class DemoSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoSeeder.class);
    public static final String DEMO_PASSWORD = "Demo@12345";
    private static final int EXTRA_CUSTOMERS = 40;
    private static final int PAST_DAYS = 3, FUTURE_DAYS = 14;

    /** Fixture version; bumping it rebuilds FUTURE fixture showtimes once (user bookings are kept). */
    static final String FIXTURE = "cinema-lineup-v2";
    /** Per-cinema programming by movie original_title. A cinema not listed here screens every regular movie. */
    static final Map<String, List<String>> LINEUP = Map.of(
            "cgv-campus", List.of("Trại Giam Hạnh Phúc", "Đấu Trường Sinh Tử: Bình Minh Ngày Chiêu Quân", "Ngày Con Còn Mẹ",
                    "Ma Mút Con Vượt Kỷ Băng Hà", "Godzilla Trừ Không", "Bò Sữa Bay", "Chị Chị Em Em 3", "Kẻ Hồi Sinh"),
            "cgv-riverside", List.of("Trại Giam Hạnh Phúc", "Đấu Trường Sinh Tử: Bình Minh Ngày Chiêu Quân", "Ramayana: Khởi Nguồn Một Huyền Thoại",
                    "Kiến Lé Phiêu Lưu Ké", "Bí Kíp Luyện Cướp", "Clayface"),
            "cgv-quang-trung", List.of("Ngày Con Còn Mẹ", "Chị Chị Em Em 3", "Thòng Lọng Ma: Quỷ Cái Đòi Mạng", "Khi Thần Chết Đổ Chuông", "Chàng Mèo Mang Mũ"),
            "cgv-thu-duc", List.of("Ma Mút Con Vượt Kỷ Băng Hà"),
            "cgv-hai-ba-trung", List.of("Trại Giam Hạnh Phúc", "Godzilla Trừ Không", "Ebenezer Phép Màu Đêm Giáng Sinh", "Kẻ Hồi Sinh"),
            "cgv-da-nang", List.of("Đấu Trường Sinh Tử: Bình Minh Ngày Chiêu Quân", "Kiến Lé Phiêu Lưu Ké", "Bí Kíp Luyện Cướp", "Shaun The Sheep: “Quái Lạ” Ghé Nhà"),
            "cgv-can-tho", List.of());
    /** Cinemas that never get SPECIAL screenings. */
    static final Set<String> NO_SPECIAL = Set.of("cgv-thu-duc", "cgv-can-tho");
    /** Hai Ba Trung has no screenings on every third calendar day (a "no showtimes on this date" scenario). */
    static boolean dayOff(String slug, LocalDate day) { return "cgv-hai-ba-trung".equals(slug) && Math.floorMod(day.toEpochDay(), 3) == 1; }

    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final boolean enabled;
    private final Random rnd = new Random(20261125L); // deterministic demo data

    public DemoSeeder(JdbcTemplate jdbc, UserRepository users, PasswordEncoder encoder, @Value("${app.seed-demo:true}") boolean enabled) {
        this.jdbc = jdbc; this.users = users; this.encoder = encoder; this.enabled = enabled;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled) return;
        String hash = encoder.encode(DEMO_PASSWORD);
        seedUser("admin@cgv.local", "Quản trị viên", User.Role.ADMIN, hash);
        seedUser("staff@cgv.local", "Nhân viên soát vé", User.Role.STAFF, hash);
        seedUser("customer@cgv.local", "Khách hàng", User.Role.CUSTOMER, hash);
        String[] last = {"Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Võ", "Đặng", "Bùi", "Đỗ"};
        String[] first = {"An", "Bình", "Chi", "Dũng", "Giang", "Hà", "Khoa", "Linh", "Minh", "Ngọc", "Phúc", "Quân", "Trang", "Vy"};
        for (int i = 1; i <= EXTRA_CUSTOMERS; i++) {
            seedUser(String.format("customer%02d@cgv.local", i), last[i % last.length] + " " + first[i % first.length], User.Role.CUSTOMER, hash);
        }
        seedSchedule();
        seedBookings();
        // Welcome points for demo customers (once), so the "use points" step has something to spend.
        jdbc.update("""
                INSERT INTO loyalty_transactions(user_id, kind, points, note)
                SELECT u.id, 'ADJUST', 50, 'Điểm chào mừng (dữ liệu demo)' FROM users u
                WHERE u.email LIKE 'customer%@cgv.local'
                  AND NOT EXISTS (SELECT 1 FROM loyalty_transactions t WHERE t.user_id = u.id AND t.kind = 'ADJUST')""");
        jdbc.update("""
                UPDATE users u SET points = (SELECT coalesce(sum(points), 0) FROM loyalty_transactions t WHERE t.user_id = u.id)
                WHERE u.email LIKE 'customer%@cgv.local' AND u.points = 0""");
    }

    private void seedUser(String email, String name, User.Role role, String hash) {
        if (!users.existsByEmailIgnoreCase(email)) users.save(new User(email, hash, name, null, role));
    }

    // ------------------------------------------------------------------ schedule

    private void seedSchedule() {
        boolean fresh = applyFixtureVersion();
        List<Map<String, Object>> movies = jdbc.queryForList(
                "SELECT id, title, duration_minutes, status, format, original_title FROM movies WHERE status IN ('NOW_SHOWING','SPECIAL') ORDER BY id");
        List<Map<String, Object>> halls = jdbc.queryForList(
                "SELECT h.id, h.hall_type, c.slug FROM halls h JOIN cinemas c ON c.id = h.cinema_id WHERE h.active AND c.active ORDER BY h.id");
        if (movies.isEmpty() || halls.isEmpty()) return;
        List<Map<String, Object>> regular = movies.stream().filter(m -> "NOW_SHOWING".equals(m.get("status"))).toList();
        List<Map<String, Object>> special = movies.stream().filter(m -> "SPECIAL".equals(m.get("status"))).toList();

        LocalDate today = LocalDate.now(ShowtimeService.ZONE);
        List<Object[]> priceRows = new ArrayList<>();
        int created = 0;
        for (int h = 0; h < halls.size(); h++) {
            String slug = (String) halls.get(h).get("slug");
            List<String> lineup = LINEUP.get(slug); // CGV: lineups match reference titles (V9), not original_title
            List<Map<String, Object>> program = lineup == null ? regular
                    : regular.stream().filter(m -> lineup.contains((String) m.get("title"))).toList();
            if (program.isEmpty()) continue; // a cinema with no programmed screenings
            boolean allowSpecial = !NO_SPECIAL.contains(slug) && !special.isEmpty();
            long hallId = ((Number) halls.get(h).get("id")).longValue();
            boolean premium = "PREMIUM".equals(halls.get(h).get("hall_type"));
            for (int d = -PAST_DAYS; d <= FUTURE_DAYS; d++) {
                LocalDate day = today.plusDays(d);
                if (dayOff(slug, day)) continue;
                Timestamp from = Timestamp.from(day.atStartOfDay(ShowtimeService.ZONE).toInstant());
                Timestamp to = Timestamp.from(day.plusDays(1).atStartOfDay(ShowtimeService.ZONE).toInstant());
                Map<String, Object> got = jdbc.queryForMap("""
                    SELECT count(*) AS n, count(*) FILTER (WHERE starts_at > now()) AS upcoming, max(ends_at) AS last_end
                    FROM showtimes WHERE hall_id = ? AND starts_at >= ? AND starts_at < ?""", hallId, from, to);
                long n = ((Number) got.get("n")).longValue(), upcoming = ((Number) got.get("upcoming")).longValue();
                LocalDateTime cursor = day.atTime(8 + (h % 3), (h * 10) % 60);
                if (n > 0) {
                    // Past days and days that still have upcoming shows are left as they are. Only today may be
                    // continued after its already-played shows (e.g. after a fixture rebuild).
                    if (d != 0 || upcoming > 0) continue;
                    LocalDateTime after = LocalDateTime.ofInstant(((Timestamp) got.get("last_end")).toInstant().plus(ShowtimeService.TURNAROUND), ShowtimeService.ZONE);
                    if (after.isAfter(cursor)) cursor = after;
                }
                if (d == 0) {
                    LocalDateTime soon = LocalDateTime.now(ShowtimeService.ZONE).plusMinutes(30);
                    if (soon.isAfter(cursor)) cursor = soon;
                    int mod0 = cursor.getMinute() % 5;
                    cursor = cursor.withSecond(0).withNano(0).plusMinutes(mod0 == 0 ? 0 : 5 - mod0);
                }
                int slot = 0;
                while (cursor.toLocalTime().isBefore(LocalTime.of(22, 45)) && cursor.toLocalDate().equals(day)) {
                    Map<String, Object> m = (premium && allowSpecial && slot >= 3 && rnd.nextInt(3) == 0)
                            ? special.get(rnd.nextInt(special.size()))
                            : program.get(Math.floorMod(h * 3 + slot * 2 + d + 100, program.size()));
                    int dur = ((Number) m.get("duration_minutes")).intValue();
                    Instant start = cursor.atZone(ShowtimeService.ZONE).toInstant();
                    Instant end = start.plus(Duration.ofMinutes(dur));
                    LocalDateTime next = LocalDateTime.ofInstant(end.plus(ShowtimeService.TURNAROUND), ShowtimeService.ZONE);
                    int mod = next.getMinute() % 5;
                    LocalDateTime nextCursor = next.withSecond(0).withNano(0).plusMinutes(mod == 0 ? 0 : 5 - mod);
                    Long id = jdbc.queryForObject("INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at) VALUES (?,?,?,?) RETURNING id",
                            Long.class, m.get("id"), hallId, Timestamp.from(start), Timestamp.from(end));
                    int evening = cursor.getHour() >= 18 ? 10000 : 0;
                    int hallExtra = premium ? 30000 : "3D".equals(halls.get(h).get("hall_type")) ? 15000 : 0;
                    int weekend = day.getDayOfWeek().getValue() >= 6 ? 10000 : 0;
                    for (Map.Entry<Seat.Type, Integer> e : ShowtimeService.DEFAULT_PRICES.entrySet()) {
                        priceRows.add(new Object[]{id, e.getKey().name(), e.getValue() + evening + hallExtra + weekend});
                    }
                    created++;
                    slot++;
                    cursor = nextCursor;
                }
            }
        }
        jdbc.batchUpdate("INSERT INTO ticket_prices(showtime_id, seat_type, price) VALUES (?,?,?)", priceRows);
        if (created > 0) log.info("Seeded {} demo showtimes", created);
        if (fresh) {
            seedBookings("SE", true);
            seedSoldOut();
        }
    }

    /**
     * First run of a new fixture version: remove FUTURE days of fixture showtimes so they are rebuilt with the
     * cinema lineups. A (hall, day) is rebuilt only when none of its showtimes has started and none carries a
     * user-created booking (fixture bookings use references SD/SE/SX + 6 digits). Past data is never removed.
     */
    private boolean applyFixtureVersion() {
        Integer done = jdbc.queryForObject("SELECT count(*) FROM demo_fixtures WHERE name = ?", Integer.class, FIXTURE);
        if (done != null && done > 0) return false;
        // Upcoming showtimes that carry no user-created booking (fixture references are SD/SE/SX + 6 digits).
        String doomed = """
            SELECT s.id FROM showtimes s WHERE s.starts_at > now()
              AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id = s.id AND b.reference !~ '^S[DEX][0-9]{6}$')""";
        String doomedBookings = "SELECT b.id FROM bookings b WHERE b.showtime_id IN (" + doomed + ")";
        jdbc.update("DELETE FROM tickets WHERE booking_id IN (" + doomedBookings + ")");
        jdbc.update("DELETE FROM payments WHERE booking_id IN (" + doomedBookings + ")");
        jdbc.update("DELETE FROM bookings WHERE id IN (" + doomedBookings + ")");
        int removed = jdbc.update("DELETE FROM showtimes WHERE id IN (" + doomed + ")");
        jdbc.update("INSERT INTO demo_fixtures(name) VALUES (?)", FIXTURE);
        log.info("Applied demo fixture {}: removed {} future fixture showtimes for rebuild", FIXTURE, removed);
        return true;
    }

    /** One fully booked showtime (tomorrow, first show at Thu Duc) for the sold-out scenario. */
    private void seedSoldOut() {
        LocalDate tomorrow = LocalDate.now(ShowtimeService.ZONE).plusDays(1);
        List<Long> show = jdbc.queryForList("""
            SELECT s.id FROM showtimes s JOIN halls h ON h.id = s.hall_id JOIN cinemas c ON c.id = h.cinema_id
            WHERE c.slug = 'cgv-thu-duc' AND s.published AND (s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = ?
            ORDER BY s.starts_at LIMIT 1""", Long.class, tomorrow);
        Long customer = jdbc.query("SELECT id FROM users WHERE email = 'customer01@cgv.local'", rs -> rs.next() ? rs.getLong(1) : null);
        if (show.isEmpty() || customer == null) return;
        long showId = show.get(0);
        List<Map<String, Object>> free = jdbc.queryForList("""
            SELECT se.id, se.seat_type, tp.price FROM seats se JOIN showtimes s ON s.hall_id = se.hall_id AND s.id = ?
            JOIN ticket_prices tp ON tp.showtime_id = s.id AND tp.seat_type = se.seat_type
            WHERE se.active AND NOT EXISTS (SELECT 1 FROM booking_seats bs WHERE bs.showtime_id = s.id AND bs.seat_id = se.id AND bs.active)""", showId);
        if (free.isEmpty()) return;
        int total = free.stream().mapToInt(f -> ((Number) f.get("price")).intValue()).sum();
        Long bookingId = jdbc.queryForObject("""
            INSERT INTO bookings(reference, user_id, showtime_id, status, seats_total, total, hold_expires_at, confirmed_at)
            VALUES (?,?,?,'CONFIRMED',?,?,now(),now()) RETURNING id""", Long.class,
                String.format("SX%06d", showId % 1_000_000), customer, showId, total, total);
        jdbc.update("INSERT INTO payments(booking_id, idempotency_key, outcome, amount) VALUES (?,?,'SUCCESS',?)", bookingId, "seed-" + bookingId, total);
        for (Map<String, Object> f : free) {
            Long bsId = jdbc.queryForObject("INSERT INTO booking_seats(booking_id, showtime_id, seat_id, seat_type, price) VALUES (?,?,?,?,?) RETURNING id",
                    Long.class, bookingId, showId, f.get("id"), f.get("seat_type"), f.get("price"));
            jdbc.update("INSERT INTO tickets(booking_id, booking_seat_id, code, status) VALUES (?,?,?,'VALID')", bookingId, bsId, newCode());
        }
        log.info("Seeded sold-out showtime {}", showId);
    }

    // ------------------------------------------------------------------ bookings

    private void seedBookings() { seedBookings("SD", false); }

    /** @param futureOnly only fill upcoming showtimes that have no booking yet (after a fixture rebuild). */
    private void seedBookings(String prefix, boolean futureOnly) {
        Integer existing = jdbc.queryForObject(
                "SELECT count(*) FROM bookings b JOIN users u ON u.id = b.user_id WHERE u.email LIKE 'customer%@cgv.local' AND b.reference LIKE ?", Integer.class, prefix + "%");
        if (existing != null && existing > 0) return;
        List<Long> customers = jdbc.queryForList("SELECT id FROM users WHERE role = 'CUSTOMER' AND email LIKE 'customer%@cgv.local' ORDER BY id", Long.class);
        List<Map<String, Object>> shows = jdbc.queryForList("""
                SELECT s.id, s.hall_id, s.starts_at, s.ends_at < now() AS past FROM showtimes s
                WHERE s.starts_at > now() - interval '3 days' AND s.starts_at < now() + interval '10 days'
                  AND (NOT ? OR (s.starts_at > now() AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id = s.id)))
                ORDER BY s.id""", futureOnly);
        List<Map<String, Object>> menu = jdbc.queryForList("SELECT id, price FROM concessions WHERE available ORDER BY id");
        if (customers.isEmpty() || shows.isEmpty()) return;

        Collections.shuffle(shows, rnd);
        int target = Math.min(shows.size(), 700), made = 0, tickets = 0;
        for (Map<String, Object> s : shows.subList(0, target)) {
            long showId = ((Number) s.get("id")).longValue();
            boolean past = Boolean.TRUE.equals(s.get("past"));
            int groups = 1 + rnd.nextInt(past ? 6 : 4); // several bookings per show so seat maps look busy
            for (int g = 0; g < groups; g++) {
                List<Map<String, Object>> free = jdbc.queryForList("""
                        SELECT se.id, se.row_label, se.seat_number, se.seat_type, tp.price FROM seats se
                        JOIN ticket_prices tp ON tp.showtime_id = ? AND tp.seat_type = se.seat_type
                        WHERE se.hall_id = ? AND se.active
                          AND NOT EXISTS (SELECT 1 FROM booking_seats bs WHERE bs.showtime_id = ? AND bs.seat_id = se.id AND bs.active)
                        ORDER BY se.row_label, se.seat_number""", showId, s.get("hall_id"), showId);
                if (free.size() < 4) break;
                int start = rnd.nextInt(free.size() - 3);
                int count = 1 + rnd.nextInt(4);
                List<Map<String, Object>> pick = new ArrayList<>();
                for (int i = start; i < start + count && i < free.size(); i++) {
                    if (!free.get(i).get("row_label").equals(free.get(start).get("row_label"))) break;
                    pick.add(free.get(i));
                }
                boolean cancelled = !past && rnd.nextInt(12) == 0;
                int seatsTotal = pick.stream().mapToInt(p -> ((Number) p.get("price")).intValue()).sum();
                int concTotal = 0;
                List<Object[]> conc = new ArrayList<>();
                if (!menu.isEmpty() && rnd.nextInt(10) < 6) {
                    int items = 1 + rnd.nextInt(2);
                    Set<Integer> used = new HashSet<>();
                    for (int i = 0; i < items; i++) {
                        int idx = rnd.nextInt(menu.size());
                        if (!used.add(idx)) continue;
                        int q = 1 + rnd.nextInt(2), price = ((Number) menu.get(idx).get("price")).intValue();
                        conc.add(new Object[]{menu.get(idx).get("id"), q, price});
                        concTotal += q * price;
                    }
                }
                Instant startsAt = ((Timestamp) s.get("starts_at")).toInstant();
                Instant bookedAt = startsAt.minus(Duration.ofHours(2 + rnd.nextInt(24 * 6)));
                if (bookedAt.isAfter(Instant.now())) bookedAt = Instant.now().minus(Duration.ofMinutes(5 + rnd.nextInt(600)));
                long customer = customers.get(rnd.nextInt(customers.size()));
                Long bookingId = jdbc.queryForObject("""
                        INSERT INTO bookings(reference, user_id, showtime_id, status, seats_total, concessions_total, total,
                                             hold_expires_at, created_at, confirmed_at, cancelled_at)
                        VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id""", Long.class,
                        String.format("%s%06d", prefix, made + 1), customer, showId, cancelled ? "CANCELLED" : "CONFIRMED",
                        seatsTotal, concTotal, seatsTotal + concTotal, Timestamp.from(bookedAt.plusSeconds(300)), Timestamp.from(bookedAt),
                        Timestamp.from(bookedAt.plusSeconds(90)), cancelled ? Timestamp.from(bookedAt.plusSeconds(3600)) : null);
                for (Object[] c : conc) {
                    jdbc.update("INSERT INTO booking_concessions(booking_id, concession_id, quantity, unit_price) VALUES (?,?,?,?)", bookingId, c[0], c[1], c[2]);
                }
                if (!cancelled) {
                    jdbc.update("INSERT INTO payments(booking_id, idempotency_key, outcome, amount, created_at) VALUES (?,?,'SUCCESS',?,?)",
                            bookingId, "seed-" + bookingId, seatsTotal + concTotal, Timestamp.from(bookedAt.plusSeconds(90)));
                }
                for (Map<String, Object> p : pick) {
                    Long bsId = jdbc.queryForObject("""
                            INSERT INTO booking_seats(booking_id, showtime_id, seat_id, seat_type, price, active) VALUES (?,?,?,?,?,?) RETURNING id""",
                            Long.class, bookingId, showId, p.get("id"), p.get("seat_type"), p.get("price"), !cancelled);
                    String status = cancelled ? "CANCELLED" : (past && rnd.nextInt(10) < 8 ? "USED" : "VALID");
                    jdbc.update("INSERT INTO tickets(booking_id, booking_seat_id, code, status, redeemed_at) VALUES (?,?,?,?,?)",
                            bookingId, bsId, newCode(), status, "USED".equals(status) ? Timestamp.from(startsAt.minusSeconds(600)) : null);
                    tickets++;
                }
                made++;
            }
        }
        log.info("Seeded {} demo bookings with {} tickets", made, tickets);
    }

    private static final SecureRandom CODE_RNG = new SecureRandom();

    private static String newCode() {
        byte[] b = new byte[18];
        CODE_RNG.nextBytes(b);
        return "CGV-" + Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }
}

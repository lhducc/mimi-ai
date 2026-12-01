package com.sandbox.lotte;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sandbox.lotte.booking.BookingService;
import com.sandbox.lotte.booking.BookingService.DemoOutcome;
import com.sandbox.lotte.common.ApiException;
import com.sandbox.lotte.security.AppPrincipal;
import com.sandbox.lotte.seed.PublicDataImporter;
import com.sandbox.lotte.user.User;
import com.sandbox.lotte.user.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

/** LOTTE-specific rules on real PostgreSQL: vouchers, refund window, TIMEOUT payment, membership points, re-runnable import. */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=1000"})
@ActiveProfiles("embedded")
class LotteFeaturesIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired BookingService bookings;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder encoder;
    @Autowired PublicDataImporter importer;

    AppPrincipal alice;
    long hall, movie;
    List<Long> seats;

    @BeforeEach
    void setUp() {
        alice = AppPrincipal.of(users.save(new User("lt-" + UUID.randomUUID() + "@test.local", encoder.encode("Password1!"), "T", null, User.Role.CUSTOMER)));
        hall = jdbc.queryForObject("SELECT id FROM halls ORDER BY id LIMIT 1", Long.class);
        movie = jdbc.queryForObject("SELECT id FROM movies WHERE status = 'NOW_SHOWING' ORDER BY id LIMIT 1", Long.class);
        seats = jdbc.queryForList("SELECT id FROM seats WHERE hall_id = ? ORDER BY id LIMIT 4", Long.class, hall);
    }

    long showtime(Instant start) {
        long id = jdbc.queryForObject("INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at) VALUES (?,?,?,?) RETURNING id", Long.class,
                movie, hall, java.sql.Timestamp.from(start), java.sql.Timestamp.from(start.plus(2, ChronoUnit.HOURS)));
        for (String t : List.of("STANDARD", "VIP", "COUPLE")) jdbc.update("INSERT INTO ticket_prices(showtime_id, seat_type, price) VALUES (?,?,80000)", id, t);
        return id;
    }
    long farShow() { return showtime(Instant.now().plus(500 + new Random().nextInt(90000), ChronoUnit.DAYS)); }

    @Test
    void voucherRules() {
        var b = bookings.hold(alice.id(), farShow(), seats.subList(0, 2)); // 160,000
        var d = bookings.applyVoucher(alice, b.id(), "welcome30");
        assertThat(d.discount()).isEqualTo(30000);
        assertThat(d.total()).isEqualTo(130000);
        assertThat(bookings.applyVoucher(alice, b.id(), "SVSANDBOX").discount()).isEqualTo(32000); // replaces, 20%
        assertThatThrownBy(() -> bookings.applyVoucher(alice, b.id(), "EXPIRED10")).hasMessageContaining("hết hạn");
        assertThatThrownBy(() -> bookings.applyVoucher(alice, b.id(), "NOPE")).isInstanceOf(ApiException.class);
        assertThat(bookings.applyVoucher(alice, b.id(), "").total()).isEqualTo(160000);
        var small = bookings.hold(alice.id(), farShow(), seats.subList(0, 1)); // 80,000 < 100,000 min
        assertThatThrownBy(() -> bookings.applyVoucher(alice, small.id(), "SVSANDBOX")).hasMessageContaining("tối thiểu");
    }

    @Test
    void timeoutKeepsHoldThenSuccessAwardsPointsAndRefundReturnsSeats() {
        long show = farShow();
        var b = bookings.hold(alice.id(), show, seats.subList(0, 2));
        assertThat(bookings.simulatePayment(alice, b.id(), DemoOutcome.TIMEOUT, "k-" + UUID.randomUUID()).status()).isEqualTo("PENDING_PAYMENT");
        String key = "k-" + UUID.randomUUID();
        var ok = bookings.simulatePayment(alice, b.id(), DemoOutcome.SUCCESS, key);
        assertThat(ok.status()).isEqualTo("CONFIRMED");
        assertThat(ok.tickets()).hasSize(2).allSatisfy(t -> assertThat(t.code()).startsWith("LTS-DEMO-"));
        assertThat(bookings.simulatePayment(alice, b.id(), DemoOutcome.SUCCESS, key).tickets()).hasSize(2); // idempotent replay
        assertThat(jdbc.queryForObject("SELECT points FROM memberships WHERE user_id = ?", Integer.class, alice.id())).isEqualTo(160);

        var r = bookings.refund(alice, b.id());
        assertThat(r.status()).isEqualTo("REFUNDED");
        assertThat(bookings.refund(alice, b.id()).status()).isEqualTo("REFUNDED"); // idempotent
        assertThat(jdbc.queryForObject("SELECT count(*) FROM payments WHERE booking_id = ? AND outcome = 'REFUNDED'", Integer.class, b.id())).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT points FROM memberships WHERE user_id = ?", Integer.class, alice.id())).isZero();
        // seats are free again
        assertThat(bookings.hold(alice.id(), show, seats.subList(0, 2)).status()).isEqualTo("PENDING_PAYMENT");
    }

    @Test
    void refundRejectedInsideTwoHourWindow() {
        var b = bookings.hold(alice.id(), showtime(Instant.now().plus(60, ChronoUnit.MINUTES)), seats.subList(2, 3));
        bookings.simulatePayment(alice, b.id(), DemoOutcome.SUCCESS, "k-" + UUID.randomUUID());
        assertThatThrownBy(() -> bookings.refund(alice, b.id())).hasMessageContaining("2 tiếng");
    }

    @Test
    void importIsIdempotentAndKeepsProvenance() {
        var second = importer.importAll();
        assertThat(second.movies()).isZero();
        assertThat(second.cinemas()).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM movies WHERE source_url IS NULL AND slug IS NOT NULL", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM cinemas WHERE data_status = 'VERIFIED'", Integer.class)).isGreaterThan(30);
        // never a fabricated coordinate: located cinemas always name their OSM source
        assertThat(jdbc.queryForObject("SELECT count(*) FROM cinemas WHERE latitude IS NOT NULL AND slug LIKE 'lotte-%' AND location_source IS NULL", Integer.class)).isZero();
    }

    @Test
    void notEveryCinemaScreensEveryMovie() {
        int movies = jdbc.queryForObject("SELECT count(*) FROM movies WHERE status = 'NOW_SHOWING'", Integer.class);
        Integer fullLineups = jdbc.queryForObject("""
            SELECT count(*) FROM (SELECT h.cinema_id FROM showtimes s JOIN halls h ON h.id = s.hall_id
              WHERE s.starts_at > now() GROUP BY h.cinema_id HAVING count(DISTINCT s.movie_id) = ?) x""", Integer.class, movies);
        Integer cinemas = jdbc.queryForObject("SELECT count(DISTINCT h.cinema_id) FROM showtimes s JOIN halls h ON h.id = s.hall_id WHERE s.starts_at > now()", Integer.class);
        assertThat(fullLineups).isLessThan(cinemas);
    }
}

package com.sandbox.cinema;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sandbox.cinema.booking.BookingService;
import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.security.AppPrincipal;
import com.sandbox.cinema.user.User;
import com.sandbox.cinema.user.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Runs against real PostgreSQL (embedded binaries), not H2. */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=1000"})
@ActiveProfiles("embedded")
@AutoConfigureMockMvc
class BookingFlowIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired BookingService bookings;
    @Autowired com.sandbox.cinema.payment.MomoService momo;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder encoder;

    AppPrincipal admin, staff, alice, bob;
    long showtimeId;
    List<Long> seats;

    @BeforeEach
    void setUp() {
        admin = principal("admin@cinestar.local");
        staff = principal("staff@cinestar.local");
        alice = customer("alice-" + UUID.randomUUID() + "@test.local");
        bob = customer("bob-" + UUID.randomUUID() + "@test.local");
        // A fresh showtime per test keeps tests independent of each other.
        long hall = jdbc.queryForObject("SELECT id FROM halls ORDER BY id LIMIT 1", Long.class);
        long movie = jdbc.queryForObject("SELECT id FROM movies WHERE status = 'NOW_SHOWING' ORDER BY id LIMIT 1", Long.class);
        Instant start = Instant.now().plus(400 + new Random().nextInt(100000), ChronoUnit.DAYS);
        showtimeId = jdbc.queryForObject("INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at) VALUES (?,?,?,?) RETURNING id", Long.class,
                movie, hall, java.sql.Timestamp.from(start), java.sql.Timestamp.from(start.plus(2, ChronoUnit.HOURS)));
        for (String t : List.of("STANDARD", "VIP", "COUPLE")) {
            jdbc.update("INSERT INTO ticket_prices(showtime_id, seat_type, price) VALUES (?,?,?)", showtimeId, t, 80000);
        }
        seats = jdbc.queryForList("SELECT id FROM seats WHERE hall_id = ? ORDER BY id LIMIT 6", Long.class, hall);
    }

    private AppPrincipal principal(String email) { return AppPrincipal.of(users.findByEmailIgnoreCase(email).orElseThrow()); }

    private AppPrincipal customer(String email) {
        return AppPrincipal.of(users.save(new User(email, encoder.encode("Password1!"), "Test", null, User.Role.CUSTOMER)));
    }

    private MockHttpServletRequestBuilder body(MockHttpServletRequestBuilder b, Object o) throws Exception {
        return b.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(o));
    }

    private JsonNode read(org.springframework.test.web.servlet.ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }

    // ------------------------------------------------------------- auth

    @Test
    void registerLoginMeLogout() throws Exception {
        String email = "new-" + UUID.randomUUID() + "@test.local";
        mvc.perform(body(post("/api/auth/register"), Map.of("email", email, "password", "Secret123", "fullName", "Người Mới")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("CUSTOMER"));
        mvc.perform(body(post("/api/auth/register"), Map.of("email", email, "password", "Secret123", "fullName", "Dup")))
                .andExpect(status().isConflict());

        MockHttpSession session = (MockHttpSession) mvc.perform(body(post("/api/auth/login"), Map.of("email", email, "password", "Secret123")))
                .andExpect(status().isOk()).andReturn().getRequest().getSession();
        mvc.perform(get("/api/auth/me").session(session)).andExpect(jsonPath("$.email").value(email));
        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/my/bookings").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void invalidLoginAndValidation() throws Exception {
        mvc.perform(body(post("/api/auth/login"), Map.of("email", "admin@cinestar.local", "password", "wrong-password")))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"));
        mvc.perform(body(post("/api/auth/register"), Map.of("email", "not-an-email", "password", "short", "fullName", "")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.email").exists());
    }

    @Test
    void roleChecks() throws Exception {
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/stats").with(user(alice))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/stats").with(user(staff))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/stats").with(user(admin))).andExpect(status().isOk());
        mvc.perform(body(post("/api/staff/tickets/verify"), Map.of("code", "x")).with(user(alice))).andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------- catalog + scheduling

    @Test
    void adminMovieCrudAndHallOverlap() throws Exception {
        Map<String, Object> movie = new HashMap<>(Map.of("title", "Phim Test", "durationMinutes", 100, "ageRating", "T13",
                "format", "2D", "posterHue", 120, "status", "NOW_SHOWING"));
        JsonNode created = read(mvc.perform(body(post("/api/admin/movies"), movie).with(user(admin))).andExpect(status().isCreated()));
        long movieId = created.get("id").asLong();
        movie.put("title", "Phim Test Sửa");
        mvc.perform(body(put("/api/admin/movies/" + movieId), movie).with(user(admin))).andExpect(jsonPath("$.title").value("Phim Test Sửa"));
        mvc.perform(get("/api/movies").param("q", "test sửa")).andExpect(jsonPath("$[0].id").value(movieId));

        long hall = jdbc.queryForObject("SELECT id FROM halls ORDER BY id DESC LIMIT 1", Long.class);
        Instant start = Instant.now().plus(900 + new Random().nextInt(5000), ChronoUnit.DAYS).truncatedTo(ChronoUnit.HOURS);
        mvc.perform(body(post("/api/admin/showtimes"), Map.of("movieId", movieId, "hallId", hall, "startsAt", start.toString())).with(user(admin)))
                .andExpect(status().isCreated());
        // 100 min film + 15 min turnaround: starting 110 min later overlaps, 115 min later is fine.
        mvc.perform(body(post("/api/admin/showtimes"), Map.of("movieId", movieId, "hallId", hall, "startsAt", start.plus(110, ChronoUnit.MINUTES).toString())).with(user(admin)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("HALL_OVERLAP"));
        mvc.perform(body(post("/api/admin/showtimes"), Map.of("movieId", movieId, "hallId", hall, "startsAt", start.plus(115, ChronoUnit.MINUTES).toString())).with(user(admin)))
                .andExpect(status().isCreated());
        mvc.perform(body(post("/api/admin/showtimes"), Map.of("movieId", movieId, "hallId", hall, "startsAt", Instant.now().minusSeconds(60).toString())).with(user(admin)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("PAST_SHOWTIME"));

        mvc.perform(delete("/api/admin/movies/" + movieId).with(user(admin))).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT status FROM movies WHERE id = ?", String.class, movieId)).isEqualTo("ARCHIVED");
    }

    // ------------------------------------------------------------- seats

    @Test
    void secondCustomerCannotHoldHeldSeat() throws Exception {
        mvc.perform(body(post("/api/bookings/hold"), Map.of("showtimeId", showtimeId, "seatIds", List.of(seats.get(0), seats.get(1)))).with(user(alice)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));
        mvc.perform(body(post("/api/bookings/hold"), Map.of("showtimeId", showtimeId, "seatIds", List.of(seats.get(1)))).with(user(bob)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SEAT_UNAVAILABLE"));
        JsonNode map = read(mvc.perform(get("/api/showtimes/" + showtimeId + "/seats").with(user(bob))));
        JsonNode s0 = null;
        for (JsonNode s : map.get("seats")) if (s.get("id").asLong() == seats.get(0)) s0 = s;
        assertThat(s0.get("state").asText()).isEqualTo("HELD");
        assertThat(s0.get("mine").asBoolean()).isFalse();
    }

    @Test
    void concurrentHoldsOnSameSeatExactlyOneWins() throws Exception {
        int n = 8;
        List<AppPrincipal> racers = new ArrayList<>();
        for (int i = 0; i < n; i++) racers.add(customer("racer-" + UUID.randomUUID() + "@test.local"));
        ExecutorService pool = Executors.newFixedThreadPool(n);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<String>> results = new ArrayList<>();
        for (AppPrincipal r : racers) {
            results.add(pool.submit(() -> {
                go.await();
                try { bookings.hold(r.id(), showtimeId, List.of(seats.get(2))); return "OK"; }
                catch (ApiException e) { return e.code(); }
            }));
        }
        go.countDown();
        List<String> outcomes = new ArrayList<>();
        for (Future<String> f : results) outcomes.add(f.get(30, TimeUnit.SECONDS));
        pool.shutdown();
        assertThat(outcomes).filteredOn("OK"::equals).hasSize(1);
        assertThat(outcomes).filteredOn("SEAT_UNAVAILABLE"::equals).hasSize(n - 1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM booking_seats WHERE showtime_id = ? AND seat_id = ? AND active", Integer.class,
                showtimeId, seats.get(2))).isEqualTo(1);
    }

    @Test
    void expiredHoldReleasesSeat() throws Exception {
        long id = bookings.hold(alice.id(), showtimeId, List.of(seats.get(3))).id();
        jdbc.update("UPDATE bookings SET hold_expires_at = now() - interval '1 second' WHERE id = ?", id);
        // Bob can now take it; Alice's booking becomes EXPIRED and her payment is refused.
        bookings.hold(bob.id(), showtimeId, List.of(seats.get(3)));
        assertThat(jdbc.queryForObject("SELECT status FROM bookings WHERE id = ?", String.class, id)).isEqualTo("EXPIRED");
        mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", "SUCCESS")).header("Idempotency-Key", UUID.randomUUID().toString()).with(user(alice)))
                .andExpect(status().isConflict());
    }

    @Test
    void sweepExpiresHolds() {
        long id = bookings.hold(alice.id(), showtimeId, List.of(seats.get(4))).id();
        jdbc.update("UPDATE bookings SET hold_expires_at = now() - interval '1 second' WHERE id = ?", id);
        assertThat(bookings.expireAll()).isGreaterThanOrEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM booking_seats WHERE booking_id = ? AND active", Integer.class, id)).isZero();
    }

    // ------------------------------------------------------------- payment + tickets

    @Test
    void paymentSuccessIsIdempotentAndTicketsVerifyOnce() throws Exception {
        long id = read(mvc.perform(body(post("/api/bookings/hold"), Map.of("showtimeId", showtimeId, "seatIds", List.of(seats.get(0), seats.get(5)))).with(user(alice)))).get("id").asLong();
        long popcorn = jdbc.queryForObject("SELECT id FROM concessions ORDER BY id LIMIT 1", Long.class);
        mvc.perform(body(put("/api/bookings/" + id + "/concessions"), Map.of("items", List.of(Map.of("concessionId", popcorn, "quantity", 2)))).with(user(alice)))
                .andExpect(jsonPath("$.concessionsTotal").value(178000)).andExpect(jsonPath("$.total").value(160000 + 178000));

        // Failed attempt keeps the hold.
        mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", "FAILED")).header("Idempotency-Key", "k-fail-" + id).with(user(alice)))
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));
        // Missing key rejected.
        mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", "SUCCESS")).with(user(alice)))
                .andExpect(status().isBadRequest());
        // Other customer cannot pay or view it.
        mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", "SUCCESS")).header("Idempotency-Key", "k-bob-" + id).with(user(bob)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/bookings/" + id).with(user(bob))).andExpect(status().isNotFound());

        String key = "k-ok-" + id;
        for (int i = 0; i < 3; i++) {
            mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", "SUCCESS")).header("Idempotency-Key", key).with(user(alice)))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CONFIRMED")).andExpect(jsonPath("$.tickets.length()").value(2));
        }
        // A different key for an already-confirmed booking still does not duplicate tickets.
        mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", "SUCCESS")).header("Idempotency-Key", key + "-retry").with(user(alice)))
                .andExpect(jsonPath("$.tickets.length()").value(2));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM tickets WHERE booking_id = ?", Integer.class, id)).isEqualTo(2);

        // Seat is BOOKED for everyone else.
        mvc.perform(body(post("/api/bookings/hold"), Map.of("showtimeId", showtimeId, "seatIds", List.of(seats.get(0)))).with(user(bob)))
                .andExpect(status().isConflict());

        String code = jdbc.queryForObject("SELECT code FROM tickets WHERE booking_id = ? ORDER BY id LIMIT 1", String.class, id);
        assertThat(code).doesNotContain("alice").startsWith("CINESTAR-");
        mvc.perform(body(post("/api/staff/tickets/verify"), Map.of("code", code)).with(user(staff))).andExpect(jsonPath("$.result").value("VALID"));
        mvc.perform(body(post("/api/staff/tickets/redeem"), Map.of("code", code)).with(user(staff))).andExpect(jsonPath("$.result").value("REDEEMED"));
        mvc.perform(body(post("/api/staff/tickets/redeem"), Map.of("code", code)).with(user(staff))).andExpect(jsonPath("$.result").value("ALREADY_USED"));
        mvc.perform(body(post("/api/staff/tickets/verify"), Map.of("code", "CINESTAR-doesnotexist")).with(user(staff))).andExpect(jsonPath("$.result").value("NOT_FOUND"));

        mvc.perform(get("/api/my/tickets").with(user(alice))).andExpect(jsonPath("$.length()").value(2));
        mvc.perform(get("/api/my/tickets").with(user(bob))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void cancelledPaymentReleasesSeatsAndCancelledTicketRejected() throws Exception {
        long id = bookings.hold(alice.id(), showtimeId, List.of(seats.get(1))).id();
        mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", "CANCELLED")).header("Idempotency-Key", "c-" + id).with(user(alice)))
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        long bobBooking = bookings.hold(bob.id(), showtimeId, List.of(seats.get(1))).id();
        bookings.simulatePayment(bob, bobBooking, BookingService.DemoOutcome.SUCCESS, "b-" + bobBooking);
        String code = jdbc.queryForObject("SELECT code FROM tickets WHERE booking_id = ?", String.class, bobBooking);
        // A paid booking cancelled by an admin is refunded, never silently cancelled.
        mvc.perform(post("/api/admin/bookings/" + bobBooking + "/cancel").with(user(admin))).andExpect(jsonPath("$.status").value("REFUNDED"));
        mvc.perform(body(post("/api/staff/tickets/redeem"), Map.of("code", code)).with(user(staff))).andExpect(jsonPath("$.result").value("CANCELLED"));
    }

    // ------------------------------------------------------------- MoMo results (signed like MoMo's test gateway)

    private Map<String, String> momoResult(String orderId, long amount, String resultCode) throws Exception {
        Map<String, String> p = new LinkedHashMap<>();
        p.put("partnerCode", "MOMO"); p.put("orderId", orderId); p.put("requestId", orderId); p.put("amount", String.valueOf(amount));
        p.put("orderInfo", "x"); p.put("orderType", "momo_wallet"); p.put("transId", "1"); p.put("resultCode", resultCode);
        p.put("message", "ok"); p.put("payType", "qr"); p.put("responseTime", "1"); p.put("extraData", "");
        String raw = "accessKey=F8BBA842ECF85&amount=" + amount + "&extraData=&message=ok&orderId=" + orderId + "&orderInfo=x"
                + "&orderType=momo_wallet&partnerCode=MOMO&payType=qr&requestId=" + orderId + "&responseTime=1&resultCode=" + resultCode + "&transId=1";
        javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
        mac.init(new javax.crypto.spec.SecretKeySpec("K951B6PE1waDMi640xX08PD3vg6EkVlz".getBytes(), "HmacSHA256"));
        p.put("signature", HexFormat.of().formatHex(mac.doFinal(raw.getBytes(java.nio.charset.StandardCharsets.UTF_8))));
        return p;
    }

    private String momoOrder(long bookingId, long amount) {
        String orderId = "T" + bookingId + "-" + UUID.randomUUID();
        jdbc.update("INSERT INTO momo_orders(order_id, booking_id, amount, status) VALUES (?,?,?,'CREATED')", orderId, bookingId, amount);
        return orderId;
    }

    private String orderStatus(String orderId) {
        return jdbc.queryForObject("SELECT status FROM momo_orders WHERE order_id = ?", String.class, orderId);
    }

    @Test
    void momoPaymentForAStaleAmountDoesNotConfirmTheBooking() throws Exception {
        var b = bookings.hold(alice.id(), showtimeId, List.of(seats.get(0)));
        String order = momoOrder(b.id(), b.total());
        // Cart changes after the MoMo order was created: the old amount no longer covers the booking.
        long combo = jdbc.queryForObject("SELECT id FROM concessions WHERE available ORDER BY id LIMIT 1", Long.class);
        assertThat(org.assertj.core.api.Assertions.catchThrowable(() -> bookings.setConcessions(alice, b.id(), List.of(new BookingService.ItemRequest(combo, 2)))))
                .isInstanceOf(ApiException.class); // F-009: cart is frozen while paying
        jdbc.update("UPDATE bookings SET total = total + 1000 WHERE id = ?", b.id()); // a stale amount must still be refused
        momo.handleResult(momoResult(order, b.total(), "0"));
        assertThat(bookings.detail(b.id()).status()).isEqualTo("PENDING_PAYMENT");
        assertThat(orderStatus(order)).isEqualTo("NOT_APPLIED");
    }

    @Test
    void momoPaymentAfterHoldExpiredIsRecordedForRefund() throws Exception {
        var b = bookings.hold(alice.id(), showtimeId, List.of(seats.get(0)));
        String order = momoOrder(b.id(), b.total());
        jdbc.update("UPDATE bookings SET hold_expires_at = now() - interval '1 minute' WHERE id = ?", b.id());
        momo.handleResult(momoResult(order, b.total(), "0"));   // must not throw / roll back the whole result
        assertThat(orderStatus(order)).isEqualTo("NOT_APPLIED");
        assertThat(bookings.detail(b.id()).status()).isNotEqualTo("CONFIRMED");
    }

    @Test
    void secondPaidMomoOrderForTheSameBookingIsFlaggedNotSwallowed() throws Exception {
        var b = bookings.hold(alice.id(), showtimeId, List.of(seats.get(0)));
        String first = momoOrder(b.id(), b.total());
        String second = momoOrder(b.id(), b.total());
        momo.handleResult(momoResult(first, b.total(), "0"));
        momo.handleResult(momoResult(first, b.total(), "0"));   // redirect + IPN of the same order: no-op
        assertThat(bookings.detail(b.id()).status()).isEqualTo("CONFIRMED");
        assertThat(orderStatus(first)).isEqualTo("PAID");
        momo.handleResult(momoResult(second, b.total(), "0"));
        assertThat(orderStatus(second)).isEqualTo("NOT_APPLIED");
        assertThat(momo.isApplied(second)).isFalse();
    }
}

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
import java.sql.Timestamp;
import java.time.*;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Ticket types, vouchers, loyalty points, tiers and refunds on real PostgreSQL (embedded). */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=1000", "app.seed-demo=false"})
@ActiveProfiles("embedded")
@AutoConfigureMockMvc
class CommerceIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired BookingService bookings;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder encoder;

    AppPrincipal alice;
    long showtimeId;
    List<Long> seats;

    @BeforeEach
    void setUp() {
        alice = customer();
        showtimeId = newShowtime(DayOfWeek.MONDAY);
        long hall = jdbc.queryForObject("SELECT hall_id FROM showtimes WHERE id = ?", Long.class, showtimeId);
        seats = jdbc.queryForList("SELECT id FROM seats WHERE hall_id = ? AND seat_type = 'STANDARD' ORDER BY id LIMIT 6", Long.class, hall);
    }

    private AppPrincipal customer() {
        return AppPrincipal.of(users.save(new User("c-" + UUID.randomUUID() + "@test.local", encoder.encode("Password1!"), "T", null, User.Role.CUSTOMER)));
    }

    /** A far-future showtime on the given weekday with price 100,000 for every seat type. */
    private long newShowtime(DayOfWeek dow) {
        long hall = jdbc.queryForObject("SELECT id FROM halls ORDER BY id LIMIT 1", Long.class);
        long movie = jdbc.queryForObject("SELECT id FROM movies WHERE duration_minutes IS NOT NULL AND status <> 'ARCHIVED' ORDER BY id LIMIT 1", Long.class);
        LocalDate d = LocalDate.now().plusDays(500 + new Random().nextInt(20000));
        while (d.getDayOfWeek() != dow) d = d.plusDays(1);
        Instant start = d.atTime(14, new Random().nextInt(50)).atZone(ZoneId.of("Asia/Ho_Chi_Minh")).toInstant();
        long id = jdbc.queryForObject("INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at) VALUES (?,?,?,?) RETURNING id", Long.class,
                movie, hall, Timestamp.from(start), Timestamp.from(start.plus(2, ChronoUnit.HOURS)));
        for (String t : List.of("STANDARD", "VIP", "COUPLE")) jdbc.update("INSERT INTO ticket_prices(showtime_id, seat_type, price) VALUES (?,?,100000)", id, t);
        return id;
    }

    private MockHttpServletRequestBuilder body(MockHttpServletRequestBuilder b, Object o) throws Exception {
        return b.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(o));
    }
    private JsonNode read(ResultActions r) throws Exception { return json.readTree(r.andReturn().getResponse().getContentAsString()); }
    private ResultActions pay(AppPrincipal p, long id, String outcome) throws Exception {
        return mvc.perform(body(post("/api/demo-payments/" + id + "/simulate"), Map.of("outcome", outcome)).header("Idempotency-Key", UUID.randomUUID().toString()).with(user(p)));
    }

    @Test
    void ticketTypesDiscountSeats() throws Exception {
        long id = bookings.hold(alice.id(), showtimeId, List.of(seats.get(0), seats.get(1))).id();
        mvc.perform(body(put("/api/bookings/" + id + "/ticket-types"), Map.of("seats", Map.of(String.valueOf(seats.get(0)), "STUDENT"))).with(user(alice)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.seatsTotal").value(180000)).andExpect(jsonPath("$.total").value(180000));
        mvc.perform(body(put("/api/bookings/" + id + "/ticket-types"), Map.of("seats", Map.of(String.valueOf(seats.get(0)), "VIP_FAKE"))).with(user(alice)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void voucherValidAndInvalidCases() throws Exception {
        long id = bookings.hold(alice.id(), showtimeId, List.of(seats.get(0), seats.get(1))).id(); // 200,000
        mvc.perform(body(put("/api/bookings/" + id + "/voucher"), Map.of("code", "NOPE")).with(user(alice)))
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.message").value("Mã voucher không tồn tại"));
        mvc.perform(body(put("/api/bookings/" + id + "/voucher"), Map.of("code", "EXPIRED10")).with(user(alice)))
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.message").value("Voucher đã hết hạn"));
        mvc.perform(body(put("/api/bookings/" + id + "/voucher"), Map.of("code", "WEDNESDAY")).with(user(alice)))
                .andExpect(status().isUnprocessableEntity());                         // Monday showtime
        mvc.perform(body(put("/api/bookings/" + id + "/voucher"), Map.of("code", "GOLD50K")).with(user(alice)))
                .andExpect(status().isUnprocessableEntity());                         // tier too low
        // 20% of 200,000 = 40,000 (cap 50,000)
        mvc.perform(body(put("/api/bookings/" + id + "/voucher"), Map.of("code", "cgv20")).with(user(alice)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.discountTotal").value(40000)).andExpect(jsonPath("$.total").value(160000))
                .andExpect(jsonPath("$.voucherCode").value("CGV20"));
        // Min order 150,000: after switching one seat to CHILD (70,000) subtotal 170,000 still qualifies; both CHILD = 140,000 drops it.
        mvc.perform(body(put("/api/bookings/" + id + "/ticket-types"), Map.of("seats", Map.of(String.valueOf(seats.get(0)), "CHILD", String.valueOf(seats.get(1)), "CHILD"))).with(user(alice)))
                .andExpect(jsonPath("$.discountTotal").value(0)).andExpect(jsonPath("$.voucherCode").doesNotExist());

        // Another customer's booking is invisible.
        mvc.perform(body(post("/api/vouchers/validate"), Map.of("bookingId", id, "code", "CGV20")).with(user(customer()))).andExpect(status().isNotFound());
    }

    @Test
    void wednesdayVoucherAndPerUserLimit() throws Exception {
        long wed = newShowtime(DayOfWeek.WEDNESDAY);
        long hall = jdbc.queryForObject("SELECT hall_id FROM showtimes WHERE id = ?", Long.class, wed);
        List<Long> s = jdbc.queryForList("SELECT id FROM seats WHERE hall_id = ? AND seat_type = 'STANDARD' ORDER BY id LIMIT 2", Long.class, hall);
        long id = bookings.hold(alice.id(), wed, List.of(s.get(0))).id();
        mvc.perform(body(put("/api/bookings/" + id + "/voucher"), Map.of("code", "WEDNESDAY")).with(user(alice)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(70000));
        pay(alice, id, "SUCCESS").andExpect(jsonPath("$.status").value("CONFIRMED"));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM voucher_redemptions WHERE booking_id = ?", Integer.class, id)).isEqualTo(1);
    }

    @Test
    void pointsEarnRedeemAndRefundReversal() throws Exception {
        long id = bookings.hold(alice.id(), showtimeId, List.of(seats.get(2), seats.get(3))).id();   // 200,000
        pay(alice, id, "SUCCESS").andExpect(jsonPath("$.pointsEarned").value(10));                  // MEMBER 5%
        JsonNode m = read(mvc.perform(get("/api/me/membership").with(user(alice))));
        assertThat(m.get("points").asInt()).isEqualTo(10);
        assertThat(m.get("tier").get("code").asText()).isEqualTo("MEMBER");
        assertThat(m.get("memberCode").asText()).startsWith("CGV");

        long id2 = bookings.hold(alice.id(), showtimeId, List.of(seats.get(4))).id();               // 100,000
        mvc.perform(body(put("/api/bookings/" + id2 + "/points"), Map.of("points", 11)).with(user(alice))).andExpect(status().isBadRequest());
        mvc.perform(body(put("/api/bookings/" + id2 + "/points"), Map.of("points", 10)).with(user(alice)))
                .andExpect(jsonPath("$.total").value(90000)).andExpect(jsonPath("$.pointsUsed").value(10));
        pay(alice, id2, "SUCCESS").andExpect(jsonPath("$.status").value("CONFIRMED"));
        // 10 spent, 90,000 * 5% = 4.5 -> 4 earned
        assertThat(jdbc.queryForObject("SELECT points FROM users WHERE id = ?", Integer.class, alice.id())).isEqualTo(4);

        mvc.perform(post("/api/bookings/" + id2 + "/refund").with(user(alice)))
                .andExpect(jsonPath("$.status").value("REFUNDED")).andExpect(jsonPath("$.refundAmount").value(90000));
        // used 10 returned, earned 4 taken back -> 10
        assertThat(jdbc.queryForObject("SELECT points FROM users WHERE id = ?", Integer.class, alice.id())).isEqualTo(10);
        // refund is idempotent and frees the seat
        mvc.perform(post("/api/bookings/" + id2 + "/refund").with(user(alice))).andExpect(jsonPath("$.status").value("REFUNDED"));
        bookings.hold(customer().id(), showtimeId, List.of(seats.get(4)));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM payments WHERE booking_id = ? AND outcome = 'REFUND'", Integer.class, id2)).isEqualTo(1);
    }

    @Test
    void refundWindowAndOwnership() throws Exception {
        long soon = jdbc.queryForObject("INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at) SELECT movie_id, hall_id, now() + interval '30 minutes', now() + interval '150 minutes' FROM showtimes WHERE id = ? RETURNING id", Long.class, showtimeId);
        for (String t : List.of("STANDARD", "VIP", "COUPLE")) jdbc.update("INSERT INTO ticket_prices(showtime_id, seat_type, price) VALUES (?,?,100000)", soon, t);
        long id = bookings.hold(alice.id(), soon, List.of(seats.get(0))).id();
        pay(alice, id, "SUCCESS");
        mvc.perform(post("/api/bookings/" + id + "/refund").with(user(customer()))).andExpect(status().isNotFound());
        mvc.perform(post("/api/bookings/" + id + "/refund").with(user(alice))).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("REFUND_WINDOW_CLOSED"));
    }

    @Test
    void tierUpgradeAfterSpend() throws Exception {
        jdbc.update("UPDATE users SET annual_spend = 3950000 WHERE id = ?", alice.id());
        long id = bookings.hold(alice.id(), showtimeId, List.of(seats.get(5))).id();
        pay(alice, id, "SUCCESS");
        assertThat(jdbc.queryForObject("SELECT tier_code FROM users WHERE id = ?", String.class, alice.id())).isEqualTo("GOLD");
        mvc.perform(get("/api/me/notifications").with(user(alice))).andExpect(jsonPath("$[0].title").value("Chúc mừng lên hạng!"));
    }

    @Test
    void limitedVoucherCannotBeOverRedeemedConcurrently() throws Exception {
        int n = 6;
        List<long[]> pending = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            AppPrincipal c = customer();
            long b = bookings.hold(c.id(), showtimeId, List.of(seats.get(i))).id();
            mvc.perform(body(put("/api/bookings/" + b + "/voucher"), Map.of("code", "LIMIT1")).with(user(c))).andExpect(status().isOk());
            pending.add(new long[]{c.id(), b});
        }
        Map<Long, AppPrincipal> byId = new HashMap<>();
        for (long[] p : pending) byId.put(p[0], AppPrincipal.of(users.findById(p[0]).orElseThrow()));
        ExecutorService pool = Executors.newFixedThreadPool(n);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<String>> res = new ArrayList<>();
        for (long[] p : pending) res.add(pool.submit(() -> {
            go.await();
            try { bookings.simulatePayment(byId.get(p[0]), p[1], BookingService.DemoOutcome.SUCCESS, UUID.randomUUID().toString()); return "OK"; }
            catch (ApiException e) { return e.code(); }
        }));
        go.countDown();
        List<String> out = new ArrayList<>();
        for (Future<String> f : res) out.add(f.get(30, TimeUnit.SECONDS));
        pool.shutdown();
        assertThat(out).filteredOn("OK"::equals).hasSize(1);
        assertThat(out).filteredOn("VOUCHER_EXHAUSTED"::equals).hasSize(n - 1);
        assertThat(jdbc.queryForObject("SELECT used_count FROM vouchers WHERE code = 'LIMIT1'", Integer.class)).isEqualTo(1);
    }
}

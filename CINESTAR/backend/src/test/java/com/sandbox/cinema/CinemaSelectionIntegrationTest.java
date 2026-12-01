package com.sandbox.cinema;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sandbox.cinema.security.AppPrincipal;
import java.sql.Timestamp;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Cinema-specific availability, against real PostgreSQL. Each test builds its own isolated cinemas far in the
 * future so the shared demo seed does not influence the assertions.
 */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=1000"})
@ActiveProfiles("embedded")
@AutoConfigureMockMvc
class CinemaSelectionIntegrationTest {
    static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;

    long cinemaA, cinemaB, cinemaEmpty, hallA, hallB, movieA, movieB, movieC;

    @BeforeEach
    void setUp() {
        String tag = UUID.randomUUID().toString().substring(0, 8);
        cinemaA = cinema("t-a-" + tag, true);
        cinemaB = cinema("t-b-" + tag, true);
        cinemaEmpty = cinema("t-e-" + tag, true);
        hallA = hall(cinemaA);
        hallB = hall(cinemaB);
        hall(cinemaEmpty);
        movieA = movie("A " + tag, "NOW_SHOWING");
        movieB = movie("B " + tag, "NOW_SHOWING");
        movieC = movie("C " + tag, "NOW_SHOWING");
    }

    // ------------------------------------------------------------ helpers

    long cinema(String slug, boolean active) {
        return jdbc.queryForObject("INSERT INTO cinemas(slug, name, address, city, active) VALUES (?,?,?,?,?) RETURNING id", Long.class,
                slug, "Test " + slug, "Addr " + slug, "Test City", active);
    }

    long hall(long cinemaId) {
        long h = jdbc.queryForObject("INSERT INTO halls(cinema_id, name, hall_type) VALUES (?, 'P1', '2D') RETURNING id", Long.class, cinemaId);
        jdbc.update("INSERT INTO seats(hall_id, row_label, seat_number, seat_type) SELECT ?, 'A', n, 'STANDARD' FROM generate_series(1, 4) n", h);
        return h;
    }

    long movie(String title, String status) {
        return jdbc.queryForObject("INSERT INTO movies(title, duration_minutes, age_rating, status) VALUES (?, 100, 'P', ?) RETURNING id", Long.class, title, status);
    }

    long show(long movie, long hall, Instant start, boolean published) {
        long id = jdbc.queryForObject("INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at, published) VALUES (?,?,?,?,?) RETURNING id", Long.class,
                movie, hall, Timestamp.from(start), Timestamp.from(start.plus(100, ChronoUnit.MINUTES)), published);
        jdbc.update("INSERT INTO ticket_prices(showtime_id, seat_type, price) VALUES (?, 'STANDARD', 80000)", id);
        return id;
    }

    Instant at(LocalDate day, int hour, int minute) { return day.atTime(hour, minute).atZone(VN).toInstant(); }

    LocalDate future(int days) { return LocalDate.now(VN).plusDays(days); }

    JsonNode get(String url) throws Exception {
        return json.readTree(mvc.perform(get_(url)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private static org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder get_(String url) {
        return org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(url);
    }

    List<Long> movieIds(long cinema, String tab) throws Exception {
        return StreamSupport.stream(get("/api/cinemas/" + cinema + "/movies?tab=" + tab).spliterator(), false)
                .map(n -> n.get("movie").get("id").asLong()).toList();
    }

    List<Long> showIds(String query) throws Exception {
        return StreamSupport.stream(get("/api/showtimes?" + query).spliterator(), false).map(n -> n.get("id").asLong()).toList();
    }

    AppPrincipal customer() {
        String email = "sel-" + UUID.randomUUID() + "@test.local";
        long id = jdbc.queryForObject("INSERT INTO users(email, password_hash, full_name, role) VALUES (?, 'x', 'Sel', 'CUSTOMER') RETURNING id", Long.class, email);
        return new AppPrincipal(id, email, "x", com.sandbox.cinema.user.User.Role.CUSTOMER);
    }

    // ------------------------------------------------------------ tests

    @Test // 01, 02, 03, 04, 09
    void availabilityIsDerivedFromShowtimesOnly() throws Exception {
        show(movieA, hallA, at(future(2), 10, 0), true);
        show(movieA, hallA, at(future(2), 14, 0), true);
        show(movieA, hallA, at(future(3), 10, 0), true);
        show(movieB, hallA, at(future(2), 18, 0), true);
        show(movieB, hallB, at(future(2), 19, 0), true);

        assertThat(movieIds(cinemaA, "now-showing")).containsExactly(movieA, movieB);     // 01 + 09: no duplicates
        assertThat(movieIds(cinemaB, "now-showing")).containsExactly(movieB);             // 02: A not at B
        assertThat(movieIds(cinemaEmpty, "now-showing")).isEmpty();                       // 04
        assertThat(movieIds(cinemaA, "now-showing")).doesNotContain(movieC);              // NOW_SHOWING globally, not here

        JsonNode cinemas = get("/api/movies/" + movieB + "/available-cinemas");           // 03
        assertThat(StreamSupport.stream(cinemas.spliterator(), false).map(n -> n.get("cinemaId").asLong()).toList())
                .containsExactly(cinemaA, cinemaB);
        JsonNode a = get("/api/cinemas/" + cinemaA + "/movies?tab=now-showing").get(0);
        assertThat(a.get("showtimeCount").asInt()).isEqualTo(3);
        assertThat(a.get("dates")).hasSize(2);
        assertThat(get("/api/cinemas/" + cinemaEmpty + "/summary").get("hasSchedule").asBoolean()).isFalse();
        assertThat(get("/api/cinemas/" + cinemaA + "/summary").get("nextShowDate").asText()).isEqualTo(future(2).toString());
    }

    @Test // 05, 13
    void showtimesAreCinemaScopedAndGroupedByVietnamDate() throws Exception {
        LocalDate day = future(4);
        long lateA = show(movieA, hallA, at(day, 23, 30), true);         // 16:30 UTC same day
        long earlyNextA = show(movieA, hallA, at(day.plusDays(1), 0, 30), true); // 17:30 UTC of `day` in UTC terms!
        long b = show(movieA, hallB, at(day, 20, 0), true);

        assertThat(showIds("cinemaId=" + cinemaA + "&date=" + day)).containsExactly(lateA);
        assertThat(showIds("cinemaId=" + cinemaA + "&date=" + day.plusDays(1))).containsExactly(earlyNextA);
        assertThat(showIds("cinemaId=" + cinemaB + "&date=" + day)).containsExactly(b);
        JsonNode dates = get("/api/cinemas/" + cinemaA + "/movies?tab=now-showing").get(0).get("dates");
        assertThat(dates.get(0).asText()).isEqualTo(day.toString());
        assertThat(dates.get(1).asText()).isEqualTo(day.plusDays(1).toString());
    }

    @Test // 06, 07, 08
    void pastUnpublishedAndInactiveAreNotBookable() throws Exception {
        show(movieA, hallA, Instant.now().minus(1, ChronoUnit.HOURS), true);
        long hidden = show(movieB, hallA, at(future(2), 10, 0), false);
        assertThat(movieIds(cinemaA, "now-showing")).isEmpty();
        mvc.perform(get_("/api/showtimes/" + hidden + "/seats")).andExpect(status().isNotFound());

        long inactive = cinema("t-x-" + UUID.randomUUID().toString().substring(0, 8), false);
        long hall = hall(inactive);
        long s = show(movieA, hall, at(future(2), 10, 0), true);
        assertThat(movieIds(inactive, "now-showing")).isEmpty();
        JsonNode summary = get("/api/cinemas/" + inactive + "/summary");
        assertThat(summary.get("active").asBoolean()).isFalse();
        assertThat(summary.get("hasSchedule").asBoolean()).isFalse();
        assertThat(showIds("movieId=" + movieA)).doesNotContain(s);
        mvc.perform(get_("/api/showtimes/" + s + "/seats")).andExpect(status().isNotFound());

        long seat = jdbc.queryForObject("SELECT id FROM seats WHERE hall_id = ? LIMIT 1", Long.class, hall);
        AppPrincipal p = customer();
        mvc.perform(post("/api/bookings/hold").with(user(p)).with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(Map.of("showtimeId", s, "seatIds", List.of(seat)))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("CINEMA_UNAVAILABLE"));
    }

    @Test // 10, 11, 12
    void seatMapAndHoldAreBoundToTheShowtimeHall() throws Exception {
        long s = show(movieA, hallA, at(future(2), 10, 0), true);
        JsonNode map = get("/api/showtimes/" + s + "/seats");
        assertThat(map.get("showtime").get("cinemaId").asLong()).isEqualTo(cinemaA);
        assertThat(map.get("showtime").get("hallId").asLong()).isEqualTo(hallA);
        List<Long> seatIds = StreamSupport.stream(map.get("seats").spliterator(), false).map(n -> n.get("id").asLong()).toList();
        assertThat(seatIds).hasSize(4).allMatch(id -> jdbc.queryForObject("SELECT hall_id FROM seats WHERE id = ?", Long.class, id) == hallA);

        AppPrincipal p = customer();
        var csrf = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf();
        // cinema mismatch is rejected
        mvc.perform(post("/api/bookings/hold").with(user(p)).with(csrf).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("showtimeId", s, "seatIds", List.of(seatIds.get(0)), "cinemaId", cinemaB))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("CINEMA_MISMATCH"));
        // a seat from another hall is rejected
        long foreignSeat = jdbc.queryForObject("SELECT id FROM seats WHERE hall_id = ? LIMIT 1", Long.class, hallB);
        mvc.perform(post("/api/bookings/hold").with(user(p)).with(csrf).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("showtimeId", s, "seatIds", List.of(foreignSeat), "cinemaId", cinemaA))))
                .andExpect(status().is4xxClientError());
        // matching cinema works
        mvc.perform(post("/api/bookings/hold").with(user(p)).with(csrf).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("showtimeId", s, "seatIds", List.of(seatIds.get(0)), "cinemaId", cinemaA))))
                .andExpect(status().isCreated());
    }

    @Test // coming soon / special are explicit
    void comingSoonIsLabelledUnscheduledAndSpecialUsesRealData() throws Exception {
        long soon = movie("Soon " + UUID.randomUUID(), "COMING_SOON");
        JsonNode list = get("/api/cinemas/" + cinemaA + "/movies?tab=coming-soon");
        JsonNode entry = StreamSupport.stream(list.spliterator(), false).filter(n -> n.get("movie").get("id").asLong() == soon).findFirst().orElseThrow();
        assertThat(entry.get("scheduled").asBoolean()).isFalse();
        assertThat(movieIds(cinemaA, "special")).isEmpty();
        long sp = movie("Special " + UUID.randomUUID(), "SPECIAL");
        show(sp, hallA, at(future(2), 21, 0), true);
        assertThat(movieIds(cinemaA, "special")).containsExactly(sp);
        assertThat(movieIds(cinemaA, "now-showing")).doesNotContain(sp);
        mvc.perform(get_("/api/cinemas/" + cinemaA + "/movies?tab=bogus")).andExpect(status().isBadRequest());
    }

    @Test // 14: the movie list is one aggregated row per movie (GROUP BY), not one row or query per showtime
    void manyShowtimesCollapseIntoOneRowPerMovie() throws Exception {
        for (int i = 0; i < 6; i++) show(i % 2 == 0 ? movieA : movieB, hallA, at(future(2 + i), 10, 0), true);
        JsonNode list = get("/api/cinemas/" + cinemaA + "/movies?tab=now-showing");
        assertThat(list).hasSize(2);
        assertThat(list.get(0).get("showtimeCount").asInt() + list.get(1).get("showtimeCount").asInt()).isEqualTo(6);
    }
}

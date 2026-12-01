package com.sandbox.cinema;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sandbox.cinema.cinema.Geo;
import com.sandbox.cinema.security.AppPrincipal;
import com.sandbox.cinema.user.UserRepository;
import java.lang.reflect.Proxy;
import java.sql.Connection;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.StreamSupport;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DelegatingDataSource;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/**
 * Location search against real PostgreSQL. Test cinemas sit far away (around 60°S, open ocean) so the
 * demo cinemas in Viet Nam never fall inside the test radius.
 */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=1000"})
@ActiveProfiles("embedded")
@AutoConfigureMockMvc
class CinemaLocationIntegrationTest {
    static final AtomicInteger STATEMENTS = new AtomicInteger();

    /** Counts JDBC statements prepared/created on every connection (N+1 guard). */
    @TestConfiguration
    static class CountingConfig {
        @Bean
        static BeanPostProcessor countingDataSource() {
            return new BeanPostProcessor() {
                @Override
                public Object postProcessAfterInitialization(Object bean, String name) {
                    if (!(bean instanceof DataSource ds) || bean instanceof DelegatingDataSource) return bean;
                    return new DelegatingDataSource(ds) {
                        @Override public Connection getConnection() throws java.sql.SQLException { return wrap(super.getConnection()); }
                        @Override public Connection getConnection(String u, String p) throws java.sql.SQLException { return wrap(super.getConnection(u, p)); }
                    };
                }
            };
        }

        static Connection wrap(Connection c) {
            return (Connection) Proxy.newProxyInstance(Connection.class.getClassLoader(), new Class<?>[]{Connection.class}, (p, m, a) -> {
                if (m.getName().equals("prepareStatement") || m.getName().equals("createStatement") || m.getName().equals("prepareCall"))
                    STATEMENTS.incrementAndGet();
                try { return m.invoke(c, a); } catch (java.lang.reflect.InvocationTargetException e) { throw e.getCause(); }
            });
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;

    static final double BASE_LAT = -60.0;
    static final AtomicInteger SLOT = new AtomicInteger();
    /** Each test gets its own patch of ocean (2° of longitude ≈ 111 km apart at 60°S) so tests never see each other. */
    double BASE_LNG;
    long near, mid, far, noShows, inactive, noCoords, movie, otherMovie;
    String tag;

    @BeforeEach
    void setUp() {
        tag = UUID.randomUUID().toString().substring(0, 8);
        BASE_LNG = -170.0 + 2.0 * SLOT.getAndIncrement();
        // offsets in latitude: 0.01° ≈ 1.11 km
        near = cinema("near", BASE_LAT + 0.01, BASE_LNG, true, "Thành Phố Kiểm Thử");   // ~1.1 km
        mid = cinema("mid", BASE_LAT + 0.05, BASE_LNG, true, "Thành Phố Kiểm Thử");     // ~5.6 km
        far = cinema("far", BASE_LAT + 0.30, BASE_LNG, true, "Thành Phố Khác " + tag);          // ~33 km
        noShows = cinema("noshows", BASE_LAT + 0.02, BASE_LNG, true, "Thành Phố Kiểm Thử"); // ~2.2 km, no showtimes
        inactive = cinema("inactive", BASE_LAT + 0.001, BASE_LNG, false, "Thành Phố Kiểm Thử");
        noCoords = cinema("nocoords", null, null, true, "Thành Phố Kiểm Thử");
        movie = jdbc.queryForObject("INSERT INTO movies(title, duration_minutes, age_rating, status) VALUES (?, 100, 'P', 'NOW_SHOWING') RETURNING id", Long.class, "Loc A " + tag);
        otherMovie = jdbc.queryForObject("INSERT INTO movies(title, duration_minutes, age_rating, status) VALUES (?, 100, 'P', 'NOW_SHOWING') RETURNING id", Long.class, "Loc B " + tag);
        show(mid, movie);
        show(far, movie);
        show(near, otherMovie);
        show(inactive, movie);
        show(noCoords, movie);
    }

    long cinema(String key, Double lat, Double lng, boolean active, String city) {
        return jdbc.queryForObject("""
            INSERT INTO cinemas(slug, name, address, city, ward, active, latitude, longitude, location_verified)
            VALUES (?,?,?,?,?,?,?,?,?) RETURNING id""", Long.class,
                "loc-" + key + "-" + tag, "Rạp " + key + " " + tag, "Số 1 Đường Thử Nghiệm " + key, city, "Phường Mẫu",
                active, lat, lng, lat != null);
    }

    void show(long cinema, long movieId) {
        long hall = jdbc.queryForObject("INSERT INTO halls(cinema_id, name, hall_type) VALUES (?, ?, '2D') RETURNING id", Long.class, cinema, "P-" + UUID.randomUUID());
        Instant start = Instant.now().plus(3, ChronoUnit.DAYS);
        jdbc.update("INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at) VALUES (?,?,?,?)", movieId, hall,
                Timestamp.from(start), Timestamp.from(start.plus(100, ChronoUnit.MINUTES)));
    }

    JsonNode get(String url) throws Exception {
        return json.readTree(mvc.perform(MockMvcRequestBuilders.get(url)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    List<Long> ids(JsonNode arr) { return StreamSupport.stream(arr.spliterator(), false).map(n -> n.get("id").asLong()).toList(); }

    String nearbyUrl(String extra) { return "/api/cinemas/nearby?lat=" + BASE_LAT + "&lng=" + BASE_LNG + extra; }

    @Test
    void nearbySortsByDistanceWithinRadiusAndSkipsInactiveAndUnknownLocations() throws Exception {
        JsonNode r = get(nearbyUrl("&radiusKm=10"));
        assertThat(ids(r)).containsExactly(near, noShows, mid);          // far (33 km) outside, inactive & no-coords excluded
        double d0 = r.get(0).get("distanceKm").asDouble();
        assertThat(d0).isCloseTo(Geo.haversineKm(BASE_LAT, BASE_LNG, BASE_LAT + 0.01, BASE_LNG), org.assertj.core.data.Offset.offset(0.01));
        assertThat(r.get(1).get("hasShowtimes").asBoolean()).isFalse();   // cinema without showtimes still listed
        assertThat(ids(get(nearbyUrl("&radiusKm=50")))).containsExactly(near, noShows, mid, far);
        assertThat(ids(get(nearbyUrl("&radiusKm=50&limit=2")))).containsExactly(near, noShows);
    }

    @Test
    void nearbyFilters() throws Exception {
        assertThat(ids(get(nearbyUrl("&radiusKm=50&hasShowtimes=true")))).containsExactly(near, mid, far);
        // movie filter: nearest cinema (near) does not screen it
        assertThat(ids(get(nearbyUrl("&radiusKm=50&movieId=" + movie)))).containsExactly(mid, far);
        assertThat(ids(get(nearbyUrl("&radiusKm=50&city=thanh pho khac " + tag)))).containsExactly(far);
        assertThat(ids(get(nearbyUrl("&radiusKm=0.5")))).isEmpty();
    }

    @Test
    void nearbyValidatesInput() throws Exception {
        for (String q : List.of("lat=91&lng=0", "lat=0&lng=-181", "lat=abc&lng=0", "lat=10&lng=106&radiusKm=0",
                "lat=10&lng=106&radiusKm=5000", "lat=10&lng=106&limit=0", "lat=10&lng=106&limit=1000", "lng=106")) {
            mvc.perform(MockMvcRequestBuilders.get("/api/cinemas/nearby?" + q)).andExpect(status().isBadRequest());
        }
    }

    @Test
    void searchIsAccentInsensitiveOverNameAddressAndCity() throws Exception {
        assertThat(ids(get("/api/cinemas/overview?search=duong thu nghiem far " + tag))).containsExactly(far);
        assertThat(ids(get("/api/cinemas/overview?city=" + "Thành Phố Khác " + tag))).containsExactly(far);
        assertThat(ids(get("/api/cinemas?search=rap mid " + tag))).containsExactly(mid);
        // inactive cinema never listed
        assertThat(ids(get("/api/cinemas/overview?search=" + tag))).doesNotContain(inactive).contains(near, noCoords);
        JsonNode s = get("/api/cinemas/" + noCoords + "/summary");
        assertThat(s.get("latitude").isNull()).isTrue();
        assertThat(s.get("locationVerified").asBoolean()).isFalse();
        JsonNode m = get("/api/cinemas/" + mid + "/summary");
        assertThat(m.get("latitude").asDouble()).isCloseTo(BASE_LAT + 0.05, org.assertj.core.data.Offset.offset(1e-6));
        assertThat(m.get("ward").asText()).isEqualTo("Phường Mẫu");
        assertThat(m.get("movieCount").asInt()).isEqualTo(1);                      // real count of movies with showtimes
        assertThat(get("/api/cinemas/" + noShows + "/summary").get("movieCount").asInt()).isZero();
    }

    @Test
    void availableCinemasCarryLocation() throws Exception {
        JsonNode r = get("/api/movies/" + movie + "/available-cinemas");
        List<Long> cs = StreamSupport.stream(r.spliterator(), false).map(n -> n.get("cinemaId").asLong()).toList();
        assertThat(cs).contains(mid, far, noCoords).doesNotContain(inactive, near);
        JsonNode midRow = StreamSupport.stream(r.spliterator(), false).filter(n -> n.get("cinemaId").asLong() == mid).findFirst().orElseThrow();
        assertThat(midRow.get("latitude").asDouble()).isCloseTo(BASE_LAT + 0.05, org.assertj.core.data.Offset.offset(1e-6));
    }

    @Test
    void eachListIsASingleSqlStatement() throws Exception {
        for (String url : List.of(nearbyUrl("&radiusKm=50"), "/api/cinemas/overview", "/api/movies/" + movie + "/available-cinemas")) {
            get(url); // warm-up
            STATEMENTS.set(0);
            get(url);
            assertThat(STATEMENTS.get()).as(url).isLessThanOrEqualTo(1);
        }
    }

    @Test
    void adminLocationValidationAndUpdate() throws Exception {
        AppPrincipal admin = AppPrincipal.of(users.findByEmailIgnoreCase("admin@cinestar.local").orElseThrow());
        Map<String, Object> body = new HashMap<>(Map.of("slug", "loc-adm-" + tag, "name", "Rạp admin " + tag, "address", "Địa chỉ",
                "city", "Hà Nội", "latitude", 21.0, "locationVerified", true));
        mvc.perform(MockMvcRequestBuilders.post("/api/admin/cinemas").with(user(admin)).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body))).andExpect(status().isBadRequest());   // longitude missing
        body.put("longitude", 200.0);
        mvc.perform(MockMvcRequestBuilders.post("/api/admin/cinemas").with(user(admin)).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body))).andExpect(status().isBadRequest());   // out of range
        body.put("longitude", 105.85);
        body.put("locationSource", "Kiểm tra thủ công");
        mvc.perform(MockMvcRequestBuilders.post("/api/admin/cinemas").with(user(admin)).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.latitude").value(21.0)).andExpect(jsonPath("$.locationVerified").value(true))
                .andExpect(jsonPath("$.locationUpdatedAt").isNotEmpty());
    }

    @Test
    void onlyAdminsCanChangeLocations() throws Exception {
        String body = "{\"slug\":\"loc-x-" + tag + "\",\"name\":\"X\",\"address\":\"A\",\"city\":\"B\",\"latitude\":10,\"longitude\":106}";
        mvc.perform(MockMvcRequestBuilders.put("/api/admin/cinemas/" + mid).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        AppPrincipal customer = AppPrincipal.of(users.findByEmailIgnoreCase("customer@cinestar.local").orElseThrow());
        mvc.perform(MockMvcRequestBuilders.put("/api/admin/cinemas/" + mid).with(user(customer)).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        assertThat(get("/api/cinemas/" + mid + "/summary").get("latitude").asDouble()).isCloseTo(BASE_LAT + 0.05, org.assertj.core.data.Offset.offset(1e-6));
    }
}

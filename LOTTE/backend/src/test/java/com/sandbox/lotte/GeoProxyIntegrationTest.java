package com.sandbox.lotte;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/** Geocoding / routing proxy against a local fake provider (deterministic: no network). */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=1000", "app.geo.timeout-ms=800"})
@ActiveProfiles("embedded")
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
class GeoProxyIntegrationTest {
    static final HttpServer FAKE;
    /** What the fake answers next: body, or "SLOW" to time out, or "STATUS:503". */
    static final AtomicReference<String> NEXT = new AtomicReference<>();
    static final AtomicReference<String> LAST_PATH = new AtomicReference<>();

    static {
        try {
            FAKE = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        } catch (IOException e) { throw new IllegalStateException(e); }
        FAKE.createContext("/", ex -> {
            LAST_PATH.set(ex.getRequestURI().toString());
            String next = NEXT.get();
            try {
                if ("SLOW".equals(next)) Thread.sleep(2000);
                int status = next != null && next.startsWith("STATUS:") ? Integer.parseInt(next.substring(7)) : 200;
                byte[] body = (next == null || next.startsWith("STATUS:") || "SLOW".equals(next) ? "{}" : next).getBytes(StandardCharsets.UTF_8);
                ex.getResponseHeaders().add("Content-Type", "application/json");
                ex.sendResponseHeaders(status, body.length);
                ex.getResponseBody().write(body);
            } catch (Exception ignored) { /* client gave up */ }
            ex.close();
        });
        FAKE.setExecutor(java.util.concurrent.Executors.newCachedThreadPool());
        FAKE.start();
    }

    @AfterAll static void stop() { FAKE.stop(0); }

    @DynamicPropertySource
    static void providers(DynamicPropertyRegistry r) {
        String base = "http://127.0.0.1:" + FAKE.getAddress().getPort();
        r.add("app.geo.geocoding.url", () -> base);
        r.add("app.geo.routing.osrm.car", () -> base + "/car");
        r.add("app.geo.routing.osrm.foot", () -> base + "/foot");
        r.add("app.geo.routing.osrm.bike", () -> "");
        r.add("app.geo.routing.osrm.motorbike", () -> "");
    }

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;

    @BeforeEach void reset() { NEXT.set(null); LAST_PATH.set(null); }

    static final String PHOTON = """
        {"features":[
          {"geometry":{"coordinates":[106.8098,10.8411]},"properties":{"name":"Đại học FPT","street":"Đường D1","district":"Tăng Nhơn Phú","city":"Thành phố Hồ Chí Minh","countrycode":"VN","osm_type":"W","osm_id":1,"osm_value":"university"}},
          {"geometry":{"coordinates":[105.5270,21.0130]},"properties":{"name":"Đại học FPT","city":"Hà Nội","countrycode":"VN","osm_type":"W","osm_id":2,"osm_value":"university"}},
          {"geometry":{"coordinates":[2.0,48.0]},"properties":{"name":"Elsewhere","countrycode":"FR"}},
          {"geometry":{"coordinates":["bad",1]},"properties":{"name":"Broken"}}
        ]}""";

    static final String OSRM = """
        {"code":"Ok","routes":[
          {"distance":12500,"duration":1500,"geometry":{"coordinates":[[106.80,10.84],[106.78,10.86],[106.80,10.875]]},
           "legs":[{"steps":[{"name":"Xa lộ Hà Nội","distance":5000,"duration":600,"maneuver":{"type":"depart"}},
                             {"name":"Lưu Hữu Phước","distance":7500,"duration":900,"maneuver":{"type":"turn","modifier":"right"}},
                             {"name":"","distance":0,"duration":0,"maneuver":{"type":"arrive"}}]}]},
          {"distance":14000,"duration":1600,"geometry":{"coordinates":[[106.80,10.84],[106.80,10.875]]},"legs":[]}
        ]}""";

    String post(String url, String json, int status) throws Exception { return postJson(url, json, status); }

    String postJson(String url, String json, int status) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(url).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().is(status)).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    @Test
    void searchReturnsVietnameseAddressesDistinguishesSameNamesAndDropsForeignOrBrokenResults() throws Exception {
        NEXT.set(PHOTON);
        String r = post("/api/geo/search", "{\"q\":\"Đại học FPT\",\"limit\":5}", 200);
        assertThat(r).contains("Đại học FPT, Đường D1, Tăng Nhơn Phú, Thành phố Hồ Chí Minh").contains("Hà Nội")
                .doesNotContain("Elsewhere").doesNotContain("Broken").contains("university");
        assertThat(LAST_PATH.get()).startsWith("/api?q=").contains("limit=");
        NEXT.set("{\"features\":[]}");
        assertThat(post("/api/geo/search", "{\"q\":\"zzzz khong co\"}", 200)).isEqualTo("[]");
    }

    @Test
    void providerTimeoutAndInvalidResponsesBecomeClearErrors() throws Exception {
        NEXT.set("SLOW");
        assertThat(post("/api/geo/search", "{\"q\":\"cham qua\"}", 504)).contains("GEO_PROVIDER_TIMEOUT");
        NEXT.set("STATUS:503");
        assertThat(post("/api/geo/search", "{\"q\":\"loi 503\"}", 502)).contains("GEO_PROVIDER_ERROR");
        NEXT.set("not json");
        assertThat(post("/api/geo/search", "{\"q\":\"khong phai json\"}", 502)).contains("GEO_PROVIDER_ERROR");
        NEXT.set("{\"code\":\"Ok\",\"routes\":[{\"distance\":\"x\"}]}");
        assertThat(post("/api/geo/route", "{\"from\":{\"lat\":10.84,\"lng\":106.81},\"to\":{\"lat\":10.87,\"lng\":106.80},\"profile\":\"car\"}", 502)).contains("GEO_PROVIDER_ERROR");
    }

    @Test
    void inputValidation() throws Exception {
        post("/api/geo/search", "{\"q\":\"a\"}", 400);
        post("/api/geo/search", "{\"q\":\"" + "x".repeat(200) + "\"}", 400);
        post("/api/geo/reverse", "{\"lat\":95,\"lng\":106}", 400);
        post("/api/geo/route", "{\"from\":{\"lat\":10.84,\"lng\":106.81},\"to\":{\"lat\":10.87,\"lng\":106.80},\"profile\":\"plane\"}", 400);
        post("/api/geo/route", "{\"from\":{\"lat\":10.84,\"lng\":106.81},\"profile\":\"car\"}", 400);
        post("/api/geo/route", "{\"from\":{\"lat\":10.84,\"lng\":106.81},\"to\":{\"lat\":48.8,\"lng\":2.3},\"profile\":\"car\"}", 400); // too far
        post("/api/cinemas/nearby", "{\"lat\":100,\"lng\":106}", 400);
    }

    @Test
    void routeUsesTheRequestedProfileServerOnlyAndReportsUnsupportedModes() throws Exception {
        String cfg = mvc.perform(get("/api/geo/config")).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(cfg).contains("\"id\":\"car\",\"label\":\"Ô tô\",\"supported\":true")
                .contains("\"id\":\"motorbike\",\"label\":\"Xe máy\",\"supported\":false")
                .contains("\"id\":\"bike\",\"label\":\"Xe đạp\",\"supported\":false");

        long cinema = jdbc.queryForObject("SELECT id FROM cinemas WHERE slug = 'lotte-cong-hoa'", Long.class);
        NEXT.set(OSRM);
        String r = post("/api/geo/route", "{\"from\":{\"lat\":10.8411,\"lng\":106.8098},\"cinemaId\":" + cinema + ",\"profile\":\"foot\",\"alternatives\":true}", 200);
        assertThat(LAST_PATH.get()).startsWith("/foot/route/v1/driving/106.809800,10.841100;"
                + jdbc.queryForObject("SELECT longitude || ',' || latitude FROM cinemas WHERE id = ?", String.class, cinema)).contains("steps=true").contains("alternatives=true");
        assertThat(r).contains("\"profile\":\"foot\"").contains("\"distanceKm\":12.5").contains("\"durationMin\":25.0")
                .contains("Rẽ phải vào Lưu Hữu Phước").contains("Đến nơi").contains("\"distanceKm\":14.0").contains("straightLineKm");

        assertThat(post("/api/geo/route", "{\"from\":{\"lat\":10.84,\"lng\":106.81},\"cinemaId\":" + cinema + ",\"profile\":\"motorbike\"}", 400))
                .contains("PROFILE_UNSUPPORTED");
        long inactive = jdbc.queryForObject("INSERT INTO cinemas(slug, name, address, city, active, latitude, longitude, location_verified) VALUES (?, 'Closed test', 'x', 'x', false, 10.35, 107.09, true) RETURNING id", Long.class, "t-closed-" + System.nanoTime());
        post("/api/geo/route", "{\"from\":{\"lat\":10.84,\"lng\":106.81},\"cinemaId\":" + inactive + ",\"profile\":\"car\"}", 404);
    }

    @Test
    void reverseIsApproximateAndCoordinatesNeverReachLogs(CapturedOutput out) throws Exception {
        int from = out.getAll().length(); // ignore what earlier tests of this class printed
        NEXT.set("{\"features\":[{\"geometry\":{\"coordinates\":[106.80981,10.84112]},\"properties\":{\"name\":\"Khu Công nghệ cao\",\"city\":\"Thành phố Hồ Chí Minh\",\"countrycode\":\"VN\"}}]}");
        String r = post("/api/geo/reverse", "{\"lat\":10.841123,\"lng\":106.809876}", 200);
        assertThat(r).contains("Khu Công nghệ cao").contains("\"approximate\":true");
        NEXT.set("STATUS:500");
        post("/api/geo/reverse", "{\"lat\":10.841123,\"lng\":106.809876}", 502);
        post("/api/cinemas/nearby", "{\"lat\":10.841123,\"lng\":106.809876,\"radiusKm\":30}", 200);
        assertThat(out.getAll().substring(from)).doesNotContain("10.841123").doesNotContain("106.809876").doesNotContain("10.8411");
    }

    @Test
    void postNearbyMatchesGetNearby() throws Exception {
        String viaPost = post("/api/cinemas/nearby", "{\"lat\":10.80,\"lng\":106.62,\"radiusKm\":50,\"limit\":5}", 200);
        String viaGet = mvc.perform(get("/api/cinemas/nearby?lat=10.80&lng=106.62&radiusKm=50&limit=5")).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(viaPost).isEqualTo(viaGet).contains("lotte-cong-hoa");
    }
}

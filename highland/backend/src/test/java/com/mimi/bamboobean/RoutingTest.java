package com.mimi.bamboobean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.routing.RouteGeometry;
import com.mimi.bamboobean.routing.RoutingService;
import com.sun.net.httpserver.HttpServer;

/** Dinh tuyen duong that: profile test tat OSRM (SANDBOX_ROUTING_ENABLED=false) nen khong test nao can mang. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoutingTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    @Test
    void cartDeliveryQuoteCarriesDurationAndRouteOnFallback() throws Exception {
        String token = login("0900000201", "user123");
        String cart = createCart(token);
        JsonNode dto = body(send(auth(patch("/api/v1/beverage/carts/" + cart), token),
                "{\"delivery_address\":{\"address_line\":\"DH Bach Khoa\",\"latitude\":10.7721,\"longitude\":106.6578}}")
                .andExpect(status().isOk()));
        JsonNode d = dto.get("delivery");
        assertThat(d.get("route_source").asText()).isEqualTo("FALLBACK");
        assertThat(d.get("duration_minutes").asInt()).isPositive();
        assertThat(d.get("route").size()).isBetween(2, 200);
        assertThat(d.get("route").get(0).size()).isEqualTo(2);
        double km = d.get("distance_km").asDouble();
        long fee = 15000 + (km > 3 ? (long) Math.ceil(km - 3) * 5000 : 0);
        assertThat(dto.get("pricing").get("delivery_fee").asLong()).isEqualTo(fee);
    }

    @Test
    void storeListWithLocationHasDurationAndSource() throws Exception {
        JsonNode list = body(mvc.perform(get("/api/v1/beverage/stores").param("lat", "10.7721").param("lng", "106.6578"))
                .andExpect(status().isOk()));
        assertThat(list.size()).isGreaterThan(5);
        double prev = -1;
        for (JsonNode s : list) {
            assertThat(s.get("duration_minutes").asInt()).isPositive();
            assertThat(s.get("route_source").asText()).isEqualTo("FALLBACK");
            assertThat(s.get("distance_km").asDouble()).isGreaterThanOrEqualTo(prev);
            prev = s.get("distance_km").asDouble();
        }
        JsonNode plain = body(mvc.perform(get("/api/v1/beverage/stores")).andExpect(status().isOk()));
        assertThat(plain.get(0).get("duration_minutes").isNull()).isTrue();
    }

    @Test
    void trackingReturnsRouteEtaAndLocationOnTheRoute() throws Exception {
        String token = login("0900000201", "user123");
        String cart = createCart(token);
        send(auth(patch("/api/v1/beverage/carts/" + cart), token),
                "{\"delivery_address\":{\"address_line\":\"DH Bach Khoa\",\"latitude\":10.7721,\"longitude\":106.6578,"
                        + "\"receiver_name\":\"Minh Anh\",\"receiver_phone\":\"0900000201\"}}")
                .andExpect(status().isOk());
        JsonNode order = body(send(auth(post("/api/v1/beverage/orders"), token),
                "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"Minh Anh\",\"phone\":\"0900000201\"}}")
                .andExpect(status().isCreated()));
        String id = order.get("id").asText();
        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + id + "\"}").andExpect(status().isCreated()));
        send(post("/api/v1/sandbox/payments/" + payment.get("id").asText() + "/simulate"),
                "{\"result\":\"SUCCESS\",\"checkout_token\":\"" + payment.get("checkout_token").asText() + "\"}")
                .andExpect(status().isOk());
        advance(id);
        advance(id);
        String shipperPhone = body(mvc.perform(get("/api/v1/beverage/orders/" + id))).get("delivery").get("shipper")
                .get("phone").asText();
        String shipper = login(shipperPhone, "shipper123");

        JsonNode assigned = body(mvc.perform(get("/api/v1/beverage/orders/" + id + "/tracking")).andExpect(status().isOk()));
        assertThat(assigned.get("route").size()).isGreaterThanOrEqualTo(2);
        int fullEta = assigned.get("eta_minutes").asInt();
        assertThat(fullEta).isPositive();

        mvc.perform(auth(post("/api/v1/shipper/jobs/" + id + "/pickup"), shipper)).andExpect(status().isOk());
        JsonNode t = body(mvc.perform(get("/api/v1/beverage/orders/" + id + "/tracking")).andExpect(status().isOk()));
        List<double[]> route = new ArrayList<>();
        t.get("route").forEach(p -> route.add(new double[] { p.get(0).asDouble(), p.get(1).asDouble() }));
        assertThat(route.size()).isBetween(2, 200);
        assertThat(t.get("route_source").asText()).isEqualTo("FALLBACK");
        assertThat(t.get("eta_minutes").asInt()).isBetween(0, fullEta);
        // Khong gui vi tri that: shipper_location nam tren route (khong phai duong thang tuy y) va path noi suy theo route.
        JsonNode loc = t.get("shipper_location");
        List<double[]> path = new ArrayList<>();
        t.get("path").forEach(p -> path.add(new double[] { p.get("latitude").asDouble(), p.get("longitude").asDouble() }));
        assertThat(path).isNotEmpty();
        double[] last = path.get(path.size() - 1);
        assertThat(loc.get("latitude").asDouble()).isEqualTo(last[0]);
        double f = RouteGeometry.nearestFraction(route, last[0], last[1]);
        double[] snapped = RouteGeometry.pointAt(route, f);
        assertThat(Math.abs(snapped[0] - last[0]) + Math.abs(snapped[1] - last[1])).isLessThan(0.01);
        // Route khong doi giua cac lan poll (da luu theo don).
        JsonNode t2 = body(mvc.perform(get("/api/v1/beverage/orders/" + id + "/tracking")));
        assertThat(t2.get("route")).isEqualTo(t.get("route"));
    }

    @Test
    void geometryInterpolatesAlongPolylineNotChord() {
        // Duong chu L: (0,0) -> (0,1) -> (1,1); hai canh dai bang nhau o gan xich dao.
        List<double[]> l = List.of(new double[] { 0, 0 }, new double[] { 0, 1 }, new double[] { 1, 1 });
        double[] mid = RouteGeometry.pointAt(l, 0.5);
        assertThat(mid[0]).isEqualTo(0, org.assertj.core.data.Offset.offset(0.01));
        assertThat(mid[1]).isEqualTo(1, org.assertj.core.data.Offset.offset(0.01));
        assertThat(RouteGeometry.pointAt(l, 0)).containsExactly(0, 0);
        assertThat(RouteGeometry.pointAt(l, 1)).containsExactly(1, 1);
        double[] q = RouteGeometry.pointAt(l, 0.75); // giua canh thu hai
        assertThat(q[1]).isEqualTo(1, org.assertj.core.data.Offset.offset(0.01));
        assertThat(q[0]).isEqualTo(0.5, org.assertj.core.data.Offset.offset(0.02));
        List<double[]> many = new ArrayList<>();
        for (int i = 0; i < 1000; i++) {
            many.add(new double[] { 10 + i * 1e-4, 106 + i * 1e-4 });
        }
        List<double[]> s = RouteGeometry.simplify(many, 200);
        assertThat(s).hasSize(200);
        assertThat(s.get(0)).isSameAs(many.get(0));
        assertThat(s.get(199)).isSameAs(many.get(999));
    }

    @Test
    void osrmResponseIsParsedCachedAndFallsBackOnError() throws Exception {
        AtomicInteger calls = new AtomicInteger();
        HttpServer srv = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        srv.createContext("/route/v1/driving", ex -> {
            calls.incrementAndGet();
            if (ex.getRequestURI().getPath().contains("/106.000000,")) {
                ex.sendResponseHeaders(500, -1);
                ex.close();
                return;
            }
            byte[] b = ("{\"code\":\"Ok\",\"routes\":[{\"distance\":4321.0,\"duration\":601.0,\"geometry\":"
                    + "{\"coordinates\":[[106.70,10.77],[106.69,10.77],[106.69,10.78]]}}]}")
                    .getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type", "application/json");
            ex.sendResponseHeaders(200, b.length);
            ex.getResponseBody().write(b);
            ex.close();
        });
        srv.start();
        try {
            String url = "http://127.0.0.1:" + srv.getAddress().getPort() + "/route/v1/driving";
            var props = new SandboxProperties(null, null, null, null, false, null, null, null, null, null,
                    new SandboxProperties.Routing(url, true, 1000), null);
            var svc = new RoutingService(props, json, Clock.systemUTC());
            var r = svc.route(10.77, 106.70, 10.78, 106.69);
            assertThat(r.source()).isEqualTo("OSRM");
            assertThat(r.distanceKm()).isEqualTo(4.321, org.assertj.core.data.Offset.offset(1e-9));
            assertThat(r.durationMinutes()).isEqualTo(11);
            assertThat(r.points()).hasSize(3);
            assertThat(r.points().get(0)).containsExactly(10.77, 106.70); // [lat,lng], OSRM tra [lng,lat]
            // Toa do lam tron 4 chu so -> cung cache entry.
            svc.route(10.77001, 106.70001, 10.78, 106.69);
            assertThat(calls.get()).isEqualTo(1);
            // Loi HTTP -> du phong haversine x 1.3.
            var f = svc.route(10.77, 106.0000, 10.78, 106.01);
            assertThat(f.source()).isEqualTo("FALLBACK");
            assertThat(f.distanceKm()).isEqualTo(
                    com.mimi.bamboobean.common.Support.distanceKm(10.77, 106.0, 10.78, 106.01) * 1.3,
                    org.assertj.core.data.Offset.offset(1e-9));
        } finally {
            srv.stop(0);
        }
    }

    // ---------- helpers ----------

    private String login(String phone, String password) throws Exception {
        return body(send(post("/api/v1/auth/login"), "{\"phone\":\"" + phone + "\",\"password\":\"" + password + "\"}")
                .andExpect(status().isOk())).get("token").asText();
    }

    private String createCart(String token) throws Exception {
        String cart = body(send(auth(post("/api/v1/beverage/carts"), token),
                "{\"store_id\":\"bb-nguyen-hue\",\"fulfillment_type\":\"DELIVERY\",\"session_id\":\"routing-test\"}")).get("id").asText();
        send(auth(post("/api/v1/beverage/carts/" + cart + "/items"), token),
                "{\"product_id\":\"ca-phe-sua-da\",\"size\":\"M\",\"quantity\":2}").andExpect(status().isOk());
        return cart;
    }

    private ResultActions advance(String orderId) throws Exception {
        return mvc.perform(post("/api/v1/admin/orders/" + orderId + "/advance").header("X-Admin-Key", "test-admin-key"))
                .andExpect(status().isOk());
    }

    private static MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder req, String token) {
        return req.header("Authorization", "Bearer " + token);
    }

    private ResultActions send(MockHttpServletRequestBuilder req, String body) throws Exception {
        return mvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
}

package com.mimi.bamboobean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.BooleanSupplier;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.bamboobean.notification.WebhookService;
import com.sun.net.httpserver.HttpServer;

/**
 * Webhook doi tac (muc 11.8) voi server HTTP gia chay tren 127.0.0.1: chu ky HMAC, thu lai va nhat ky webhook_delivery.
 * Khong goi ra internet; profile test mac dinh de SANDBOX_PARTNER_WEBHOOK_URL trong, chi lop nay tro vao server gia.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WebhookTest {

    private static final String SECRET = "test-webhook-secret";

    private record Received(String path, String signature, String event, String body) {
    }

    private static final List<Received> RECEIVED = new CopyOnWriteArrayList<>();
    /** So lan dau tra 500 cho /hook truoc khi tra 200. */
    private static final AtomicInteger FAILURES_LEFT = new AtomicInteger();
    private static HttpServer server;

    @DynamicPropertySource
    static void partner(DynamicPropertyRegistry registry) throws IOException {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/", exchange -> {
            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            String path = exchange.getRequestURI().getPath();
            RECEIVED.add(new Received(path, exchange.getRequestHeaders().getFirst("X-Signature"),
                    exchange.getRequestHeaders().getFirst("X-Webhook-Event"), body));
            boolean fail = path.equals("/always-fail") || (path.equals("/hook") && FAILURES_LEFT.getAndUpdate(n -> n > 0 ? n - 1 : 0) > 0);
            exchange.sendResponseHeaders(fail ? 500 : 200, -1);
            exchange.close();
        });
        server.start();
        String base = "http://127.0.0.1:" + server.getAddress().getPort();
        registry.add("sandbox.partner.webhook-url", () -> base + "/hook");
        registry.add("sandbox.partner.webhook-secret", () -> SECRET);
        registry.add("sandbox.partner.webhook-retries", () -> "3");
        registry.add("sandbox.partner.webhook-retry-delay-ms", () -> "20");
    }

    @AfterAll
    static void stop() {
        server.stop(0);
    }

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    WebhookService webhooks;

    @Test
    void orderEventsAreSignedAndLogged() throws Exception {
        FAILURES_LEFT.set(0);
        Order o = payNewOrder();

        awaitTrue(() -> forOrder(o.code(), "PAYMENT_SUCCESS").size() == 1);
        Received r = forOrder(o.code(), "PAYMENT_SUCCESS").get(0);
        assertThat(r.path()).isEqualTo("/hook");
        assertThat(r.signature()).isEqualTo(WebhookService.sign(r.body(), SECRET)).hasSize(64);
        assertThat(r.event()).isEqualTo("PAYMENT_SUCCESS");
        JsonNode b = json.readTree(r.body());
        assertThat(b.get("event").asText()).isEqualTo("PAYMENT_SUCCESS");
        assertThat(b.get("order_id").asText()).isEqualTo(o.id());
        assertThat(b.get("order_code").asText()).isEqualTo(o.code());
        assertThat(b.get("status").asText()).isEqualTo("CONFIRMED");
        assertThat(b.get("payment_status").asText()).isEqualTo("PAID");
        assertThat(b.get("occurred_at").asText()).isNotBlank();
        assertThat(b.get("data").get("store_id").asText()).isEqualTo("bb-nguyen-hue");
        assertThat(b.get("data").get("total").asLong()).isEqualTo(39_000);
        assertThat(b.get("data").get("message").asText()).contains(o.code());

        // Cac buoc don sau cung duoc gui: PREPARING, READY, COMPLETED.
        advance(o.id());
        advance(o.id());
        advance(o.id());
        awaitTrue(() -> forOrder(o.code(), "ORDER_COMPLETED").size() == 1);
        assertThat(forOrder(o.code(), "ORDER_PREPARING")).hasSize(1);
        assertThat(forOrder(o.code(), "ORDER_READY")).hasSize(1);

        // Nhat ky.
        awaitTrue(() -> countDeliveries(o.code(), "SUCCESS") == 4);
        Map<String, Object> row = jdbc.queryForMap("SELECT * FROM webhook_delivery WHERE order_code = ? AND event = ?",
                o.code(), "PAYMENT_SUCCESS");
        assertThat(row.get("status")).isEqualTo("SUCCESS");
        assertThat(((Number) row.get("attempts")).intValue()).isEqualTo(1);
        assertThat(((Number) row.get("last_http_status")).intValue()).isEqualTo(200);
        assertThat(row.get("url").toString()).endsWith("/hook");
        mvc.perform(get("/api/v1/admin/webhook-deliveries").header("X-Admin-Key", "test-admin-key"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/webhook-deliveries")).andExpect(status().isUnauthorized());
    }

    @Test
    void failedDeliveryIsRetriedWithSameSignedBody() throws Exception {
        FAILURES_LEFT.set(2); // 2 lan dau 500, lan 3 thanh cong
        Order o = payNewOrder();

        awaitTrue(() -> countDeliveries(o.code(), "SUCCESS") == 1);
        List<Received> attempts = forOrder(o.code(), "PAYMENT_SUCCESS");
        assertThat(attempts).hasSize(3);
        assertThat(attempts.stream().map(Received::body).distinct()).hasSize(1);
        assertThat(attempts.stream().map(Received::signature).distinct()).hasSize(1);
        Map<String, Object> row = jdbc.queryForMap("SELECT * FROM webhook_delivery WHERE order_code = ?", o.code());
        assertThat(row.get("status")).isEqualTo("SUCCESS");
        assertThat(((Number) row.get("attempts")).intValue()).isEqualTo(3);
    }

    @Test
    void givesUpAfterFirstTryPlusThreeRetries() {
        RECEIVED.clear();
        String url = "http://127.0.0.1:" + server.getAddress().getPort() + "/always-fail";
        String body = "{\"event\":\"PAYMENT_FAILED\",\"data\":{}}";
        long id = webhooks.deliver(url, SECRET, "PAYMENT_FAILED", UUID.randomUUID(), "TEST-FAIL", body, 3, 5);

        assertThat(RECEIVED.stream().filter(r -> r.path().equals("/always-fail"))).hasSize(4);
        Map<String, Object> row = jdbc.queryForMap("SELECT * FROM webhook_delivery WHERE id = ?", id);
        assertThat(row.get("status")).isEqualTo("FAILED");
        assertThat(((Number) row.get("attempts")).intValue()).isEqualTo(4);
        assertThat(((Number) row.get("last_http_status")).intValue()).isEqualTo(500);
        assertThat(row.get("last_error")).isEqualTo("HTTP 500");
        assertThat(row.get("completed_at")).isNotNull();
        // Chu ky doi voi khoa khac phai khac (nguoi nhan chi tin body ky bang secret chung).
        assertThat(WebhookService.sign(body, SECRET)).isNotEqualTo(WebhookService.sign(body, "secret-khac"));
        assertThat(RECEIVED.get(0).signature()).isEqualTo(WebhookService.sign(body, SECRET));
    }

    // ---------- helpers ----------

    private record Order(String id, String code) {
    }

    private Order payNewOrder() throws Exception {
        String phone = "09" + (10000000 + (int) (Math.random() * 89999999));
        String token = body(send(post("/api/v1/auth/register"),
                "{\"name\":\"Webhook\",\"phone\":\"" + phone + "\",\"password\":\"secret1\"}")).get("token").asText();
        String cart = body(send(post("/api/v1/beverage/carts").header("Authorization", "Bearer " + token),
                "{\"store_id\":\"bb-nguyen-hue\",\"fulfillment_type\":\"PICKUP\",\"session_id\":\"wh-" + UUID.randomUUID()
                        + "\"}")).get("id").asText();
        send(post("/api/v1/beverage/carts/" + cart + "/items"), "{\"product_id\":\"ca-phe-sua-da\",\"size\":\"M\",\"quantity\":1}");
        JsonNode order = body(send(post("/api/v1/beverage/orders").header("Authorization", "Bearer " + token),
                "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"Webhook\",\"phone\":\"0900000999\"}}")
                .andExpect(status().isCreated()));
        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + order.get("id").asText() + "\"}"));
        send(post("/api/v1/sandbox/payments/" + payment.get("id").asText() + "/simulate"),
                "{\"result\":\"SUCCESS\",\"checkout_token\":\"" + payment.get("checkout_token").asText() + "\"}")
                .andExpect(status().isOk());
        return new Order(order.get("id").asText(), order.get("code").asText());
    }

    private void advance(String orderId) throws Exception {
        mvc.perform(post("/api/v1/admin/orders/" + orderId + "/advance").header("X-Admin-Key", "test-admin-key"))
                .andExpect(status().isOk());
    }

    private List<Received> forOrder(String code, String event) {
        return RECEIVED.stream().filter(r -> r.event().equals(event) && r.body().contains("\"" + code + "\"")).toList();
    }

    private int countDeliveries(String code, String status) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM webhook_delivery WHERE order_code = ? AND status = ?",
                Integer.class, code, status);
        return n == null ? 0 : n;
    }

    private static void awaitTrue(BooleanSupplier cond) throws InterruptedException {
        long deadline = System.currentTimeMillis() + 10_000;
        while (System.currentTimeMillis() < deadline) {
            if (cond.getAsBoolean()) {
                return;
            }
            Thread.sleep(50);
        }
        assertThat(cond.getAsBoolean()).as("dieu kien khong dat sau 10s").isTrue();
    }

    private ResultActions send(MockHttpServletRequestBuilder req, String body) throws Exception {
        return mvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
}

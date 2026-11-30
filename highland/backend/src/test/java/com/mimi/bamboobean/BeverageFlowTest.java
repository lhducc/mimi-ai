package com.mimi.bamboobean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.UUID;

import org.hamcrest.Matchers;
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
import com.mimi.bamboobean.order.OrderRepository;
import com.mimi.bamboobean.order.OrderService;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BeverageFlowTest {

    private static final String ADMIN = "test-admin-key";

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    OrderRepository orderRepository;
    @Autowired
    OrderService orderService;

    // ---------- Catalog ----------

    @Test
    void catalogSupportsAccentInsensitiveSearchAndOptionGroups() throws Exception {
        mvc.perform(get("/api/v1/beverage/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6));

        mvc.perform(get("/api/v1/beverage/products").param("q", "tra dao"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", Matchers.containsInAnyOrder("tra-dao-thach", "tra-xanh-dao")));

        mvc.perform(get("/api/v1/beverage/products/ca-phe-sua-da"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sizes.length()").value(3))
                .andExpect(jsonPath("$.option_groups[*].id",
                        Matchers.contains("ice", "sugar", "topping-coffee")));

        mvc.perform(get("/api/v1/beverage/stores").param("lat", "10.7721").param("lng", "106.6578"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("bb-ly-thuong-kiet"))
                .andExpect(jsonPath("$[0].distance_km").isNumber());
    }

    // ---------- Scenario A: thành công ----------

    @Test
    void pickupHappyPathFromCartToCompleted() throws Exception {
        String cartId = createCart("bb-nguyen-hue", "PICKUP");

        JsonNode cart = body(send(post("/api/v1/beverage/carts/" + cartId + "/items"),
                """
                {"product_id":"ca-phe-sua-da","size":"M","options":["ice-less","topping-espresso-shot"],"quantity":2}
                """).andExpect(status().isOk()));
        JsonNode item = cart.get("items").get(0);
        assertThat(item.get("unit_price").asLong()).isEqualTo(39000 + 10000);
        assertThat(item.get("line_total").asLong()).isEqualTo(98000);
        // Nhóm bắt buộc không gửi (đường) được áp dụng mặc định.
        assertThat(item.get("options").findValuesAsText("option_id"))
                .containsExactly("ice-less", "sugar-100", "topping-espresso-shot");
        assertThat(cart.get("ready_to_checkout").asBoolean()).isTrue();
        assertThat(cart.get("pricing").get("total").asLong()).isEqualTo(98000);

        JsonNode order = body(createOrder(cartId, 98000L, null).andExpect(status().isCreated()));
        String orderId = order.get("id").asText();
        assertThat(order.get("status").asText()).isEqualTo("PENDING_PAYMENT");
        assertThat(order.get("payment_status").asText()).isEqualTo("UNPAID");
        assertThat(order.get("allowed_actions").toString()).contains("PAY", "CANCEL");

        JsonNode payment = body(createPayment(orderId, null).andExpect(status().isCreated()));
        assertThat(payment.get("status").asText()).isEqualTo("PENDING");
        assertThat(payment.get("amount").asLong()).isEqualTo(98000);
        assertThat(payment.get("checkout_url").asText()).contains("/thanh-toan/");

        simulate(payment.get("id").asText(), "SUCCESS", payment.get("checkout_token").asText())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.transaction_reference").value(Matchers.startsWith("SBX")));

        mvc.perform(get("/api/v1/beverage/orders/" + orderId))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.payment_status").value("PAID"))
                .andExpect(jsonPath("$.latest_payment.status").value("SUCCESS"));

        advance(orderId).andExpect(jsonPath("$.status").value("PREPARING"));
        advance(orderId).andExpect(jsonPath("$.status").value("READY_FOR_PICKUP"));
        advance(orderId).andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.status_history.length()").value(5));
        advance(orderId).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_CANNOT_ADVANCE"));
    }

    // ---------- Scenario B: hết sản phẩm ----------

    @Test
    void unavailableProductIsRejectedWithSuggestions() throws Exception {
        String cartId = createCart("bb-nguyen-hue", "PICKUP");
        send(post("/api/v1/beverage/carts/" + cartId + "/items"),
                """
                {"product_id":"tra-xanh-dau-do","size":"M"}
                """)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("PRODUCT_UNAVAILABLE"))
                .andExpect(jsonPath("$.details.suggestions.length()").value(3));
    }

    // ---------- Scenario C: thiếu địa chỉ ----------

    @Test
    void deliveryRequiresAddressAndChecksRange() throws Exception {
        String cartId = createCart("bb-ly-thuong-kiet", "DELIVERY");
        addItem(cartId, "tra-dao-thach", "L", 1);

        mvc.perform(get("/api/v1/beverage/carts/" + cartId))
                .andExpect(jsonPath("$.ready_to_checkout").value(false))
                .andExpect(jsonPath("$.issues[*].code", Matchers.hasItem("DELIVERY_ADDRESS_REQUIRED")));
        createOrder(cartId, null, null)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("CART_NOT_READY"));

        // Địa chỉ quá xa (Thủ Đức -> Quận 10 > 10 km)
        send(patch("/api/v1/beverage/carts/" + cartId),
                """
                {"delivery_address":{"address_line":"Làng Đại học","latitude":10.8700,"longitude":106.8030}}
                """)
                .andExpect(jsonPath("$.issues[*].code", Matchers.hasItem("OUT_OF_DELIVERY_RANGE")));

        // Địa chỉ gần: phí giao cơ bản
        send(patch("/api/v1/beverage/carts/" + cartId),
                """
                {"delivery_address":{"address_line":"ĐH Bách Khoa, 268 Lý Thường Kiệt","latitude":10.7721,"longitude":106.6578}}
                """)
                .andExpect(jsonPath("$.ready_to_checkout").value(true))
                .andExpect(jsonPath("$.pricing.delivery_fee").value(15000))
                .andExpect(jsonPath("$.pricing.total").value(65000 + 15000));

        createOrder(cartId, 80000L, null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.delivery_address.address_line").value("ĐH Bách Khoa, 268 Lý Thường Kiệt"))
                .andExpect(jsonPath("$.pricing.delivery_fee").value(15000));
    }

    // ---------- Scenario D: chỉnh sửa đơn ----------

    @Test
    void editingItemRecalculatesAndValidatesOptions() throws Exception {
        String cartId = createCart("bb-nguyen-hue", "PICKUP");
        JsonNode cart = addItem(cartId, "tra-sen-hat-sen", "S", 1);
        String itemId = cart.get("items").get(0).get("id").asText();
        assertThat(cart.get("pricing").get("total").asLong()).isEqualTo(45000);

        send(patch("/api/v1/beverage/carts/" + cartId + "/items/" + itemId),
                """
                {"size":"L","quantity":3,"options":["topping-thach-dao"]}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].unit_price").value(65000 + 10000))
                .andExpect(jsonPath("$.pricing.total").value(3 * 75000));

        send(patch("/api/v1/beverage/carts/" + cartId + "/items/" + itemId),
                """
                {"options":["topping-espresso-shot"]}
                """)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("OPTION_NOT_APPLICABLE"));

        send(patch("/api/v1/beverage/carts/" + cartId + "/items/" + itemId),
                """
                {"options":["ice-less","ice-more"]}
                """)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("TOO_MANY_OPTIONS"));

        send(post("/api/v1/beverage/carts/" + cartId + "/items"),
                """
                {"product_id":"tra-sen-hat-sen"}
                """)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("SIZE_REQUIRED"));
    }

    @Test
    void promoCodeAppliesDiscountAndIsReevaluated() throws Exception {
        mvc.perform(get("/api/v1/beverage/promotions"))
                .andExpect(jsonPath("$.length()").value(13))
                .andExpect(jsonPath("$[0].code").value("BBSANDBOX5"));

        String cartId = createCart("bb-nguyen-hue", "PICKUP");
        JsonNode cart = addItem(cartId, "tra-sen-hat-sen", "S", 1); // 45.000đ
        String itemId = cart.get("items").get(0).get("id").asText();

        send(post("/api/v1/beverage/carts/" + cartId + "/promotion"), "{\"code\":\"bbsandbox5\"}")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("PROMO_MIN_SUBTOTAL"));
        send(post("/api/v1/beverage/carts/" + cartId + "/promotion"), "{\"code\":\"KHONGCO\"}")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("PROMO_NOT_FOUND"));

        send(patch("/api/v1/beverage/carts/" + cartId + "/items/" + itemId), "{\"quantity\":3}"); // 135.000đ
        send(post("/api/v1/beverage/carts/" + cartId + "/promotion"), "{\"code\":\"bbsandbox5\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.promotion.applied").value(true))
                .andExpect(jsonPath("$.pricing.discount").value(6750))
                .andExpect(jsonPath("$.pricing.total").value(135000 - 6750));

        // Giảm số lượng xuống dưới ngưỡng: mã vẫn gắn nhưng không còn giảm, không chặn đặt hàng.
        send(patch("/api/v1/beverage/carts/" + cartId + "/items/" + itemId), "{\"quantity\":2}")
                .andExpect(jsonPath("$.promotion.applied").value(false))
                .andExpect(jsonPath("$.pricing.discount").value(0))
                .andExpect(jsonPath("$.ready_to_checkout").value(true));

        send(patch("/api/v1/beverage/carts/" + cartId + "/items/" + itemId), "{\"quantity\":3}");
        createOrder(cartId, 128250L, null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.promo_code").value("BBSANDBOX5"))
                .andExpect(jsonPath("$.pricing.discount").value(6750))
                .andExpect(jsonPath("$.pricing.total").value(128250));
    }

    @Test
    void priceMismatchIsRejected() throws Exception {
        String cartId = createCart("bb-nguyen-hue", "PICKUP");
        addItem(cartId, "banh-chuoi", null, 1);
        createOrder(cartId, 1000L, null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PRICE_CHANGED"))
                .andExpect(jsonPath("$.details.actual_total").value(29000));
    }

    // ---------- Idempotency ----------

    @Test
    void orderCreationIsIdempotent() throws Exception {
        String cartId = createCart("bb-nguyen-hue", "PICKUP");
        addItem(cartId, "ca-phe-den-da", "S", 1);
        String key = "order-" + UUID.randomUUID();

        String first = body(createOrder(cartId, null, key).andExpect(status().isCreated())).get("id").asText();
        createOrder(cartId, null, key)
                .andExpect(status().isOk())
                .andExpect(header().string("Idempotent-Replayed", "true"))
                .andExpect(jsonPath("$.id").value(first));

        send(post("/api/v1/beverage/orders").header("Idempotency-Key", key),
                orderBody(cartId, 999L))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REUSED"));

        createOrder(cartId, null, null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CART_ALREADY_CHECKED_OUT"))
                .andExpect(jsonPath("$.details.order_id").value(first));

        assertThat(orderRepository.findAll().stream().filter(o -> o.getCartId().toString().equals(cartId)))
                .hasSize(1);
    }

    // ---------- Payment failed -> retry ----------

    @Test
    void failedPaymentCanBeRetriedAndTokensAreChecked() throws Exception {
        String orderId = placeSimpleOrder();
        JsonNode p1 = body(createPayment(orderId, "pay-" + UUID.randomUUID()).andExpect(status().isCreated()));

        // Tạo lại khi đang PENDING: trả lại payment cũ, không tạo giao dịch thứ hai.
        createPayment(orderId, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(p1.get("id").asText()));

        simulate(p1.get("id").asText(), "SUCCESS", "wrong-token")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("INVALID_CHECKOUT_TOKEN"));

        simulate(p1.get("id").asText(), "FAILED", p1.get("checkout_token").asText())
                .andExpect(jsonPath("$.status").value("FAILED"));
        mvc.perform(get("/api/v1/beverage/orders/" + orderId))
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.payment_status").value("FAILED"));

        simulate(p1.get("id").asText(), "SUCCESS", p1.get("checkout_token").asText())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PAYMENT_ALREADY_FINALIZED"));

        JsonNode p2 = body(createPayment(orderId, null).andExpect(status().isCreated()));
        assertThat(p2.get("id").asText()).isNotEqualTo(p1.get("id").asText());

        // Admin key cũng được phép giả lập.
        mvc.perform(post("/api/v1/sandbox/payments/" + p2.get("id").asText() + "/simulate")
                .header("X-Admin-Key", ADMIN).contentType(MediaType.APPLICATION_JSON)
                .content("{\"result\":\"SUCCESS\"}"))
                .andExpect(jsonPath("$.status").value("SUCCESS"));
        mvc.perform(get("/api/v1/beverage/orders/" + orderId))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.payment_status").value("PAID"));

        createPayment(orderId, null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_ALREADY_PAID"));
    }

    @Test
    void cancelledOrderCannotBePaid() throws Exception {
        String orderId = placeSimpleOrder();
        JsonNode p = body(createPayment(orderId, null));
        send(post("/api/v1/beverage/orders/" + orderId + "/cancel"), "{\"reason\":\"đổi ý\"}")
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.allowed_actions.length()").value(0));
        mvc.perform(get("/api/v1/payments/" + p.get("id").asText()))
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.checkout_token").doesNotExist());
        createPayment(orderId, null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_NOT_PAYABLE"));
    }

    @Test
    void unpaidOrderExpiresAfterPaymentWindow() throws Exception {
        String orderId = placeSimpleOrder();
        var order = orderRepository.findById(UUID.fromString(orderId)).orElseThrow();
        order.setPaymentExpiresAt(Instant.now().minusSeconds(1));
        orderRepository.saveAndFlush(order);

        orderService.expireIfOverdue(order.getId());

        mvc.perform(get("/api/v1/beverage/orders/" + orderId))
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.payment_status").value("EXPIRED"));
    }

    @Test
    void closedStoreBlocksCheckout() throws Exception {
        String cartId = createCart("bb-phu-my-hung", "PICKUP");
        addItem(cartId, "banh-chuoi", null, 1);
        mvc.perform(get("/api/v1/beverage/carts/" + cartId))
                .andExpect(jsonPath("$.issues[*].code", Matchers.hasItem("STORE_CLOSED")));
    }

    @Test
    void adminEndpointsRequireKeyAndErrorsUseProblemJson() throws Exception {
        mvc.perform(post("/api/v1/admin/reset"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Content-Type", Matchers.containsString("application/problem+json")))
                .andExpect(jsonPath("$.code").value("INVALID_ADMIN_KEY"))
                .andExpect(jsonPath("$.request_id").isNotEmpty());

        mvc.perform(post("/api/v1/beverage/orders").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.details.fields[*].field", Matchers.hasItem("cart_id")));
    }

    @Test
    void resetRestoresSeedData() throws Exception {
        placeSimpleOrder();
        mvc.perform(patch("/api/v1/admin/products/ca-phe-sua-da").header("X-Admin-Key", ADMIN)
                .contentType(MediaType.APPLICATION_JSON).content("{\"available\":false}"))
                .andExpect(jsonPath("$.available").value(false));

        mvc.perform(post("/api/v1/admin/reset").header("X-Admin-Key", ADMIN))
                .andExpect(status().isOk());

        // Sau reset chi con cac don mau da hoan tat do seed tao (11 don), khong con don cua test.
        assertThat(orderRepository.count()).isEqualTo(11);
        mvc.perform(get("/api/v1/beverage/products/ca-phe-sua-da"))
                .andExpect(jsonPath("$.available").value(true));
        mvc.perform(get("/api/v1/beverage/products"))
                .andExpect(jsonPath("$.length()").value(43));
    }

    // ---------- helpers ----------

    private String placeSimpleOrder() throws Exception {
        String cartId = createCart("bb-nguyen-hue", "PICKUP");
        addItem(cartId, "ca-phe-sua-da", "S", 1);
        return body(createOrder(cartId, null, null).andExpect(status().isCreated())).get("id").asText();
    }

    private String createCart(String storeId, String fulfillment) throws Exception {
        return body(send(post("/api/v1/beverage/carts"),
                "{\"store_id\":\"" + storeId + "\",\"fulfillment_type\":\"" + fulfillment
                        + "\",\"session_id\":\"test-session\"}")
                .andExpect(status().isCreated())).get("id").asText();
    }

    private JsonNode addItem(String cartId, String productId, String size, int qty) throws Exception {
        String sizeJson = size == null ? "" : ",\"size\":\"" + size + "\"";
        return body(send(post("/api/v1/beverage/carts/" + cartId + "/items"),
                "{\"product_id\":\"" + productId + "\"" + sizeJson + ",\"quantity\":" + qty + "}")
                .andExpect(status().isOk()));
    }

    private ResultActions createOrder(String cartId, Long expectedTotal, String key) throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/beverage/orders");
        if (key != null) {
            req.header("Idempotency-Key", key);
        }
        return send(req, orderBody(cartId, expectedTotal));
    }

    private static String orderBody(String cartId, Long expectedTotal) {
        return "{\"cart_id\":\"" + cartId + "\",\"customer\":{\"name\":\"Minh\",\"phone\":\"0901234567\"}"
                + (expectedTotal == null ? "" : ",\"expected_total\":" + expectedTotal) + "}";
    }

    private ResultActions createPayment(String orderId, String key) throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/payments");
        if (key != null) {
            req.header("Idempotency-Key", key);
        }
        return send(req, "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + orderId + "\"}");
    }

    private ResultActions simulate(String paymentId, String result, String token) throws Exception {
        return send(post("/api/v1/sandbox/payments/" + paymentId + "/simulate"),
                "{\"result\":\"" + result + "\",\"checkout_token\":\"" + token + "\"}");
    }

    private ResultActions advance(String orderId) throws Exception {
        return mvc.perform(post("/api/v1/admin/orders/" + orderId + "/advance").header("X-Admin-Key", ADMIN));
    }

    private ResultActions send(MockHttpServletRequestBuilder req, String body) throws Exception {
        return mvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
}

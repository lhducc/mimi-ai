package com.mimi.bamboobean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.order.OrderService;
import com.mimi.bamboobean.store.StoreDutyService;

/** Vai tro STORE (man hinh quan): nhan don, pha xong, tu choi, phan quyen, truc va tu dong chuyen buoc. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StoreRoleTest {

    private static final String ADMIN_KEY = "test-admin-key";
    private static final String STORE = "bb-nguyen-hue";
    private static final String OTHER_STORE = "bb-pasteur";

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    OrderService orderService;
    @Autowired
    StoreDutyService duty;

    @Test
    void seededStoreAccountsAreBoundToTenStores() throws Exception {
        JsonNode list = body(mvc.perform(get("/api/v1/admin/store-accounts").header("X-Admin-Key", ADMIN_KEY))
                .andExpect(status().isOk()));
        assertThat(list.size()).isGreaterThanOrEqualTo(10);
        for (int i = 1; i <= 10; i++) {
            String phone = String.format("09000003%02d", i);
            JsonNode acc = null;
            for (JsonNode n : list) {
                if (n.get("phone").asText().equals(phone)) {
                    acc = n;
                }
            }
            assertThat(acc).as(phone).isNotNull();
            assertThat(acc.get("store").get("name").asText()).isNotBlank();
            login(phone, "store123");
        }
    }

    @Test
    void acceptThenReadyMovesOrderAndAssignsShipper() throws Exception {
        String store = storeToken(STORE);
        mvc.perform(auth(get("/api/v1/store/me"), store)).andExpect(status().isOk())
                .andExpect(jsonPath("$.store.id").value(STORE))
                .andExpect(jsonPath("$.on_duty").value(true))
                .andExpect(jsonPath("$.user.role").value("STORE"))
                .andExpect(jsonPath("$.today.new_orders").isNumber());

        String orderId = paidOrder(STORE, true);
        mvc.perform(auth(get("/api/v1/store/orders").param("scope", "new"), store)).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", Matchers.hasItem(orderId)));
        mvc.perform(auth(get("/api/v1/store/orders").param("scope", "bogus"), store))
                .andExpect(status().isBadRequest());

        mvc.perform(auth(post("/api/v1/store/orders/" + orderId + "/ready"), store)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_INVALID_STATE"));

        mvc.perform(auth(post("/api/v1/store/orders/" + orderId + "/accept"), store)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PREPARING"));
        mvc.perform(auth(post("/api/v1/store/orders/" + orderId + "/accept"), store)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_INVALID_STATE"));
        mvc.perform(auth(get("/api/v1/store/orders").param("scope", "preparing"), store))
                .andExpect(jsonPath("$[*].id", Matchers.hasItem(orderId)));

        mvc.perform(auth(post("/api/v1/store/orders/" + orderId + "/ready"), store)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY_FOR_PICKUP"))
                .andExpect(jsonPath("$.delivery.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.delivery.auto_assigned").value(true))
                .andExpect(jsonPath("$.delivery.shipper.id").isNotEmpty());
        mvc.perform(auth(get("/api/v1/store/orders").param("scope", "ready"), store))
                .andExpect(jsonPath("$[*].id", Matchers.hasItem(orderId)));
    }

    @Test
    void rejectCancelsAndFlagsRefund() throws Exception {
        String store = storeToken(STORE);
        String orderId = paidOrder(STORE, false);

        send(auth(post("/api/v1/store/orders/" + orderId + "/reject"), store), "{}")
                .andExpect(status().isBadRequest());
        send(auth(post("/api/v1/store/orders/" + orderId + "/reject"), store), "{\"reason\":\"Het mon\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.payment_status").value("REFUND_PENDING"));
        send(auth(post("/api/v1/store/orders/" + orderId + "/reject"), store), "{\"reason\":\"Het mon\"}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ORDER_INVALID_STATE"));
        mvc.perform(auth(get("/api/v1/store/orders").param("scope", "history"), store))
                .andExpect(jsonPath("$[*].id", Matchers.hasItem(orderId)));
    }

    @Test
    void storeCannotTouchAnotherStoresOrder() throws Exception {
        String store = storeToken(STORE);
        String foreign = paidOrder(OTHER_STORE, false);
        mvc.perform(auth(post("/api/v1/store/orders/" + foreign + "/accept"), store))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ORDER_NOT_IN_THIS_STORE"));
        mvc.perform(auth(post("/api/v1/store/orders/" + foreign + "/ready"), store))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ORDER_NOT_IN_THIS_STORE"));
        send(auth(post("/api/v1/store/orders/" + foreign + "/reject"), store), "{\"reason\":\"x\"}")
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ORDER_NOT_IN_THIS_STORE"));
        mvc.perform(get("/api/v1/beverage/orders/" + foreign)).andExpect(jsonPath("$.status").value("CONFIRMED"));
        mvc.perform(auth(get("/api/v1/store/orders").param("scope", "new"), store))
                .andExpect(jsonPath("$[*].id", Matchers.not(Matchers.hasItem(foreign))));
    }

    @Test
    void wrongRoleGets403AndAdminNeedsStoreId() throws Exception {
        String store = storeToken(STORE);
        String customer = login("0900000201", "user123");
        String shipper = login("0900000101", "shipper123");
        String admin = login("0900000001", "admin123");

        mvc.perform(get("/api/v1/store/me")).andExpect(status().isUnauthorized());
        mvc.perform(auth(get("/api/v1/store/me"), customer)).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN_ROLE"));
        mvc.perform(auth(get("/api/v1/store/orders"), shipper)).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN_ROLE"));
        mvc.perform(auth(get("/api/v1/admin/dashboard"), store)).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN_ROLE"));
        mvc.perform(auth(get("/api/v1/me/addresses"), store)).andExpect(status().isForbidden());
        mvc.perform(auth(get("/api/v1/shipper/me"), store)).andExpect(status().isForbidden());

        mvc.perform(auth(get("/api/v1/store/me"), admin)).andExpect(status().isBadRequest());
        mvc.perform(auth(get("/api/v1/store/me").param("store_id", STORE), admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.store.id").value(STORE));
    }

    @Test
    void autoAdvanceSkipsStoreStepsOnlyWhileOnDuty() throws Exception {
        String store = storeToken(STORE);
        String orderId = paidOrder(STORE, true);
        UUID id = UUID.fromString(orderId);

        backdate(id);
        orderService.autoAdvanceIfDue(id);
        assertThat(statusOf(id)).isEqualTo("CONFIRMED");

        mvc.perform(auth(post("/api/v1/store/orders/" + orderId + "/accept"), store)).andExpect(status().isOk());
        backdate(id);
        orderService.autoAdvanceIfDue(id);
        assertThat(statusOf(id)).isEqualTo("PREPARING");

        send(auth(post("/api/v1/store/me/duty"), store), "{\"on_duty\":false}").andExpect(status().isOk())
                .andExpect(jsonPath("$.on_duty").value(false));
        mvc.perform(auth(post("/api/v1/store/orders/" + orderId + "/ready"), store)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STORE_NOT_ON_DUTY"));
        orderService.autoAdvanceIfDue(id);
        assertThat(statusOf(id)).isEqualTo("READY_FOR_PICKUP");
        mvc.perform(get("/api/v1/beverage/orders/" + orderId)).andExpect(jsonPath("$.delivery.status").value("ASSIGNED"));

        // Dang truc nhung 5 phut khong goi API -> coi nhu tat, timer chay lai.
        send(auth(post("/api/v1/store/me/duty"), store), "{\"on_duty\":true}").andExpect(status().isOk());
        String second = paidOrder(STORE, false);
        UUID id2 = UUID.fromString(second);
        backdate(id2);
        orderService.autoAdvanceIfDue(id2);
        assertThat(statusOf(id2)).isEqualTo("CONFIRMED");
        jdbc.update("UPDATE store_duty SET last_seen_at = ? WHERE store_id = ?",
                Jx.ts(Instant.now().minusSeconds(6 * 60)), STORE);
        assertThat(duty.isOnDuty(STORE)).isFalse();
        orderService.autoAdvanceIfDue(id2);
        assertThat(statusOf(id2)).isEqualTo("PREPARING");
    }

    @Test
    void loginTurnsDutyOnAndLogoutTurnsItOff() throws Exception {
        String admin = login("0900000001", "admin123");
        String phone = phoneOf(STORE);
        String token = login(phone, "store123");
        assertThat(duty.isOnDuty(STORE)).isTrue();
        mvc.perform(auth(get("/api/v1/admin/store-accounts"), admin))
                .andExpect(jsonPath("$[?(@.phone=='" + phone + "')].on_duty").value(true));
        mvc.perform(auth(post("/api/v1/auth/logout"), token)).andExpect(status().isNoContent());
        assertThat(duty.isOnDuty(STORE)).isFalse();
        login(phone, "store123");
        assertThat(duty.isOnDuty(STORE)).isTrue();
    }

    @Test
    void storeCanMarkProductUnavailable() throws Exception {
        String store = storeToken(STORE);
        send(auth(patch("/api/v1/store/products/ca-phe-sua-da"), store), "{\"available\":false}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.available").value(false));
        send(auth(patch("/api/v1/store/products/ca-phe-sua-da"), store), "{\"available\":true}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.available").value(true));
        send(auth(patch("/api/v1/store/products/khong-co"), store), "{\"available\":true}")
                .andExpect(status().isNotFound());
    }

    @Test
    void adminOrderListFiltersByStoreAndStoreAccountCrud() throws Exception {
        String orderId = paidOrder(OTHER_STORE, false);
        mvc.perform(get("/api/v1/admin/orders").param("store_id", OTHER_STORE).param("size", "100")
                .header("X-Admin-Key", ADMIN_KEY)).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].id", Matchers.hasItem(orderId)))
                .andExpect(jsonPath("$.items[*].store.id", Matchers.everyItem(Matchers.is(OTHER_STORE))))
                .andExpect(jsonPath("$.items[0].store.name").isNotEmpty());

        JsonNode created = body(send(post("/api/v1/admin/store-accounts").header("X-Admin-Key", ADMIN_KEY),
                "{\"name\":\"Quan Thu\",\"phone\":\"0900000399\",\"password\":\"secret1\",\"store_id\":\"" + OTHER_STORE
                        + "\"}").andExpect(status().isCreated()).andExpect(jsonPath("$.store.id").value(OTHER_STORE)));
        String id = created.get("id").asText();
        send(post("/api/v1/admin/store-accounts").header("X-Admin-Key", ADMIN_KEY),
                "{\"name\":\"Trung\",\"phone\":\"0900000399\",\"password\":\"secret1\",\"store_id\":\"" + STORE + "\"}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PHONE_TAKEN"));
        login("0900000399", "secret1");
        send(patch("/api/v1/admin/store-accounts/" + id).header("X-Admin-Key", ADMIN_KEY),
                "{\"password\":\"secret2\",\"store_id\":\"" + STORE + "\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.store.id").value(STORE));
        send(post("/api/v1/auth/login"), "{\"phone\":\"0900000399\",\"password\":\"secret1\"}")
                .andExpect(status().isUnauthorized());
        login("0900000399", "secret2");
        mvc.perform(delete("/api/v1/admin/store-accounts/" + id).header("X-Admin-Key", ADMIN_KEY))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/admin/store-accounts/" + id).header("X-Admin-Key", ADMIN_KEY))
                .andExpect(status().isNotFound());
        duty.setOnDuty(STORE, true);
    }

    // ---------- helpers ----------

    private void backdate(UUID orderId) {
        jdbc.update("UPDATE orders SET status_updated_at = ? WHERE id = ?",
                Jx.ts(Instant.now().minusSeconds(3600)), orderId);
    }

    private String statusOf(UUID orderId) {
        return jdbc.queryForObject("SELECT status FROM orders WHERE id = ?", String.class, orderId);
    }

    private String phoneOf(String storeId) throws Exception {
        JsonNode list = body(mvc.perform(get("/api/v1/admin/store-accounts").header("X-Admin-Key", ADMIN_KEY)));
        for (JsonNode n : list) {
            if (n.get("store").get("id").asText().equals(storeId) && n.get("phone").asText().startsWith("09000003")
                    && !n.get("phone").asText().equals("0900000399")) {
                return n.get("phone").asText();
            }
        }
        throw new AssertionError("no store account for " + storeId);
    }

    private String storeToken(String storeId) throws Exception {
        return login(phoneOf(storeId), "store123");
    }

    /** Tao don, tra tien (thanh cong) va tra ve id; don o trang thai CONFIRMED. */
    private String paidOrder(String storeId, boolean delivery) throws Exception {
        String cart = body(send(post("/api/v1/beverage/carts"), "{\"store_id\":\"" + storeId + "\",\"fulfillment_type\":\""
                + (delivery ? "DELIVERY" : "PICKUP") + "\",\"session_id\":\"store-test\"}")
                .andExpect(status().isCreated())).get("id").asText();
        send(post("/api/v1/beverage/carts/" + cart + "/items"),
                "{\"product_id\":\"ca-phe-sua-da\",\"size\":\"M\",\"quantity\":2}").andExpect(status().isOk());
        if (delivery) {
            send(patch("/api/v1/beverage/carts/" + cart),
                    "{\"delivery_address\":{\"address_line\":\"DH Bach Khoa, 268 Ly Thuong Kiet\",\"latitude\":10.7721,"
                            + "\"longitude\":106.6578,\"receiver_name\":\"Minh Anh\",\"receiver_phone\":\"0900000201\"}}")
                    .andExpect(status().isOk());
        }
        JsonNode order = body(send(post("/api/v1/beverage/orders"),
                "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"Minh Anh\",\"phone\":\"0900000201\"}}")
                .andExpect(status().isCreated()));
        String orderId = order.get("id").asText();
        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + orderId + "\"}")
                .andExpect(status().isCreated()));
        send(post("/api/v1/sandbox/payments/" + payment.get("id").asText() + "/simulate"),
                "{\"result\":\"SUCCESS\",\"checkout_token\":\"" + payment.get("checkout_token").asText() + "\"}")
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/beverage/orders/" + orderId)).andExpect(jsonPath("$.status").value("CONFIRMED"));
        return orderId;
    }

    private String login(String phone, String password) throws Exception {
        return body(send(post("/api/v1/auth/login"), "{\"phone\":\"" + phone + "\",\"password\":\"" + password + "\"}")
                .andExpect(status().isOk())).get("token").asText();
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

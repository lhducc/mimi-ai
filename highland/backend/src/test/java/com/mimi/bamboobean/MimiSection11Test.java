package com.mimi.bamboobean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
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
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.order.OrderService;
import com.mimi.bamboobean.store.StoreDutyService;

/** Muc 11 (MiMi): goi y uu dai, dat lai, tim cua hang, dat truoc gio, dung diem, thong bao, ma don. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MimiSection11Test {

    private static final String ADMIN_KEY = "test-admin-key";
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String NGUYEN_HUE = "bb-nguyen-hue";

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    LoyaltyService loyalty;
    @Autowired
    OrderService orderService;
    @Autowired
    StoreDutyService duty;

    // ---------- 11.1 goi y uu dai ----------

    @Test
    void promoSuggestionsListBestUsableAndUpsell() throws Exception {
        String cart = createCart(null, NGUYEN_HUE, "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 1, null); // 39.000d

        JsonNode s = body(mvc.perform(get("/api/v1/beverage/carts/" + cart + "/promotions")).andExpect(status().isOk()));
        // Khach moi (don dau) dung duoc NEWUSER: 30% cua 39.000 = 11.700 la ma giam nhieu nhat.
        assertThat(s.get("best").get("code").asText()).isEqualTo("NEWUSER");
        assertThat(s.get("best").get("discount").asLong()).isEqualTo(11_700);
        assertThat(s.get("best").get("condition_text").asText()).isNotBlank();
        assertThat(codes(s.get("usable"))).contains("NEWUSER").doesNotContain("GIAM20K", "GOLDONLY", "FREESHIP");
        for (int i = 1; i < s.get("usable").size(); i++) {
            assertThat(s.get("usable").get(i - 1).get("discount").asLong())
                    .isGreaterThanOrEqualTo(s.get("usable").get(i).get("discount").asLong());
        }
        // Upsell: GIAM20K can them 60.000d (min 99.000d), khi do giam 20.000d; BBSANDBOX5 can them 61.000d, giam 5.000d.
        JsonNode up = s.get("upsell");
        assertThat(up.get(0).get("code").asText()).isEqualTo("GIAM20K");
        assertThat(up.get(0).get("add_more").asLong()).isEqualTo(60_000);
        assertThat(up.get(0).get("discount_if_reached").asLong()).isEqualTo(20_000);
        JsonNode sandbox5 = byCode(up, "BBSANDBOX5");
        assertThat(sandbox5.get("add_more").asLong()).isEqualTo(61_000);
        assertThat(sandbox5.get("discount_if_reached").asLong()).isEqualTo(5_000);
        assertThat(codes(up)).doesNotContain("NEWUSER", "FREESHIP", "TETSALE", "CHAOHE");

        // Them mon de vuot moc: GIAM20K chuyen sang usable, khong con upsell.
        addItem(cart, "ca-phe-sua-da", "M", 2, null); // 117.000d
        s = body(mvc.perform(get("/api/v1/beverage/carts/" + cart + "/promotions")));
        assertThat(byCode(s.get("usable"), "GIAM20K").get("discount").asLong()).isEqualTo(20_000);
        assertThat(byCode(s.get("usable"), "BBSANDBOX5").get("discount").asLong()).isEqualTo(5_850);
        assertThat(codes(s.get("upsell"))).doesNotContain("GIAM20K", "BBSANDBOX5");
        assertThat(s.get("best").get("code").asText()).isEqualTo("NEWUSER"); // 30% = 35.100 > 20.000
    }

    // ---------- 11.2 dat lai, ban chay, goi y ----------

    @Test
    void fromOrderRebuildsCartAndReportsSkippedItems() throws Exception {
        UserRef u = register();
        String cart = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 2, u.token);
        addItem(cart, "tra-sen-hat-sen", "M", 1, u.token);
        JsonNode order = placeOrder(cart, u, null);
        pay(order.get("id").asText());
        String admin = login("0900000001", "admin123");

        // Don khac chu khong dat lai duoc.
        UserRef other = register();
        send(auth(post("/api/v1/beverage/carts/from-order"), other.token),
                "{\"order_id\":\"" + order.get("id").asText() + "\"}")
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("NOT_ORDER_OWNER"));
        send(post("/api/v1/beverage/carts/from-order"), "{\"order_id\":\"" + UUID.randomUUID() + "\"}")
                .andExpect(status().isNotFound());

        // Du mon: gio moi giong don cu.
        JsonNode full = body(send(auth(post("/api/v1/beverage/carts/from-order"), u.token),
                "{\"order_id\":\"" + order.get("id").asText() + "\"}").andExpect(status().isCreated()));
        assertThat(full.get("items").size()).isEqualTo(2);
        assertThat(full.get("store").get("id").asText()).isEqualTo(NGUYEN_HUE);
        assertThat(full.get("fulfillment_type").asText()).isEqualTo("PICKUP");
        assertThat(full.get("pricing").get("subtotal").asLong()).isEqualTo(order.get("pricing").get("subtotal").asLong());
        assertThat(full.get("ready_to_checkout").asBoolean()).isTrue();

        // Mon het: bi bo qua va bao trong issues, gio van san sang dat.
        setAvailable(admin, "tra-sen-hat-sen", false);
        try {
            JsonNode partial = body(send(auth(post("/api/v1/beverage/carts/from-order"), u.token),
                    "{\"order_id\":\"" + order.get("id").asText() + "\",\"fulfillment_type\":\"PICKUP\","
                            + "\"store_id\":\"bb-pasteur\"}").andExpect(status().isCreated()));
            assertThat(partial.get("items").size()).isEqualTo(1);
            assertThat(partial.get("items").get(0).get("product_id").asText()).isEqualTo("ca-phe-sua-da");
            assertThat(partial.get("items").get(0).get("quantity").asInt()).isEqualTo(2);
            assertThat(partial.get("store").get("id").asText()).isEqualTo("bb-pasteur");
            assertThat(partial.get("ready_to_checkout").asBoolean()).isTrue();
            JsonNode skipped = byCode(partial.get("issues"), "ITEM_SKIPPED");
            assertThat(skipped.get("message").asText()).contains("Trà Sen Hạt Sen").contains("PRODUCT_UNAVAILABLE");
        } finally {
            setAvailable(admin, "tra-sen-hat-sen", true);
        }
    }

    @Test
    void trendingAndSuggestionsReflectPaidOrders() throws Exception {
        UserRef u = register();
        String cart = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(cart, "cacao-da", "M", 3, u.token);
        JsonNode order = placeOrder(cart, u, null);
        // Don chua tra tien chua tinh la da ban.
        mvc.perform(auth(get("/api/v1/me/suggestions"), u.token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.reorder.length()").value(0)).andExpect(jsonPath("$.favorites.length()").value(0));
        pay(order.get("id").asText());

        JsonNode trending = body(mvc.perform(get("/api/v1/beverage/products/trending").param("limit", "50"))
                .andExpect(status().isOk()));
        JsonNode cacao = byId(trending, "cacao-da");
        assertThat(cacao.get("sold_count").asLong()).isGreaterThanOrEqualTo(3);
        assertThat(cacao.get("name").asText()).isNotBlank();
        for (int i = 1; i < trending.size(); i++) {
            assertThat(trending.get(i - 1).get("sold_count").asLong())
                    .isGreaterThanOrEqualTo(trending.get(i).get("sold_count").asLong());
        }
        mvc.perform(get("/api/v1/beverage/products/trending").param("limit", "2").param("store_id", NGUYEN_HUE))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(Matchers.lessThanOrEqualTo(2)));
        mvc.perform(get("/api/v1/beverage/products/trending").param("store_id", "khong-co"))
                .andExpect(status().isNotFound());

        JsonNode sug = body(mvc.perform(auth(get("/api/v1/me/suggestions"), u.token)).andExpect(status().isOk()));
        assertThat(sug.get("reorder").get(0).get("order_code").asText()).isEqualTo(order.get("code").asText());
        assertThat(sug.get("reorder").get(0).get("items_summary").asText()).contains("3x").contains("(M)");
        assertThat(sug.get("reorder").get(0).get("store").get("id").asText()).isEqualTo(NGUYEN_HUE);
        assertThat(sug.get("favorites").get(0).get("id").asText()).isEqualTo("cacao-da");
        mvc.perform(get("/api/v1/me/suggestions")).andExpect(status().isUnauthorized());
    }

    // ---------- 11.3 tim va loc cua hang ----------

    @Test
    void storeSearchAndAreaFilters() throws Exception {
        // q khong dau theo ten / dia chi.
        mvc.perform(get("/api/v1/beverage/stores").param("q", "nguyen hue")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", Matchers.hasItem(NGUYEN_HUE)))
                .andExpect(jsonPath("$[*].id", Matchers.not(Matchers.hasItem("bb-pasteur"))));
        mvc.perform(get("/api/v1/beverage/stores").param("q", "XUAN THUY")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", Matchers.hasItem("bb-thao-dien")));

        // district trung khop (Quan 1 khong lay Quan 10), khong dau.
        JsonNode q1 = body(mvc.perform(get("/api/v1/beverage/stores").param("district", "quan 1"))
                .andExpect(status().isOk()));
        assertThat(ids(q1)).contains(NGUYEN_HUE, "bb-pasteur").doesNotContain("bb-ly-thuong-kiet");
        for (JsonNode s : q1) {
            assertThat(s.get("district").asText()).isEqualTo("Quận 1");
        }
        mvc.perform(get("/api/v1/beverage/stores").param("district", "Quận 10"))
                .andExpect(jsonPath("$[*].id", Matchers.hasItem("bb-ly-thuong-kiet")))
                .andExpect(jsonPath("$[*].id", Matchers.not(Matchers.hasItem(NGUYEN_HUE))));
        mvc.perform(get("/api/v1/beverage/stores").param("city", "ho chi minh").param("district", "TP. Thủ Đức"))
                .andExpect(jsonPath("$[*].id", Matchers.hasItems("bb-vo-van-ngan", "bb-thao-dien")));
        mvc.perform(get("/api/v1/beverage/stores").param("city", "ha noi")).andExpect(jsonPath("$.length()").value(0));

        // fulfillment_type va open_now (cua hang tam dong luon la khong mo).
        mvc.perform(get("/api/v1/beverage/stores").param("fulfillment_type", "DELIVERY"))
                .andExpect(jsonPath("$[*].id", Matchers.not(Matchers.hasItem("bb-cong-hoa"))));
        mvc.perform(get("/api/v1/beverage/stores").param("fulfillment_type", "pickup"))
                .andExpect(jsonPath("$[*].id", Matchers.hasItem("bb-cong-hoa")));
        mvc.perform(get("/api/v1/beverage/stores").param("fulfillment_type", "BAY"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/beverage/stores").param("open_now", "false"))
                .andExpect(jsonPath("$[*].id", Matchers.hasItem("bb-phu-my-hung")))
                .andExpect(jsonPath("$[*].id", Matchers.not(Matchers.hasItem(NGUYEN_HUE))));
        mvc.perform(get("/api/v1/beverage/stores").param("open_now", "true"))
                .andExpect(jsonPath("$[*].id", Matchers.not(Matchers.hasItem("bb-phu-my-hung"))));

        // Cac field can cho MiMi.
        mvc.perform(get("/api/v1/beverage/stores").param("q", "nguyen hue")).andExpect(jsonPath("$[0].city").value("TP. Hồ Chí Minh"))
                .andExpect(jsonPath("$[0].district").value("Quận 1"))
                .andExpect(jsonPath("$[0].opening_time").value("07:00"))
                .andExpect(jsonPath("$[0].closing_time").value("23:00"))
                .andExpect(jsonPath("$[0].supports_delivery").value(true))
                .andExpect(jsonPath("$[0].supports_pickup").value(true));

        JsonNode areas = body(mvc.perform(get("/api/v1/beverage/store-areas")).andExpect(status().isOk()));
        JsonNode hcm = null;
        for (JsonNode a : areas) {
            if (a.get("city").asText().equals("TP. Hồ Chí Minh")) {
                hcm = a;
            }
        }
        assertThat(hcm).isNotNull();
        List<String> districts = new ArrayList<>();
        hcm.get("districts").forEach(d -> districts.add(d.asText()));
        assertThat(districts).contains("Quận 1", "Quận 10", "TP. Thủ Đức");
    }

    // ---------- 11.4 dia diem giao gan day ----------

    @Test
    void recentLocationsDedupByAddressNewestFirst() throws Exception {
        UserRef u = register();
        placeDeliveryOrder(u, "12 Nguyễn Huệ, Quận 1", 10.7745, 106.7040);
        placeDeliveryOrder(u, "268 Lý Thường Kiệt, Quận 10", 10.7721, 106.6578);
        placeDeliveryOrder(u, "12 nguyễn huệ, quận 1", 10.7745, 106.7040); // trung dia chi (khac hoa thuong)

        JsonNode list = body(mvc.perform(auth(get("/api/v1/me/recent-locations"), u.token)).andExpect(status().isOk()));
        assertThat(list.size()).isEqualTo(2);
        assertThat(list.get(0).get("address_line").asText()).isEqualToIgnoringCase("12 Nguyễn Huệ, Quận 1");
        assertThat(list.get(1).get("address_line").asText()).isEqualTo("268 Lý Thường Kiệt, Quận 10");
        assertThat(list.get(0).get("latitude").asDouble()).isEqualTo(10.7745);
        assertThat(list.get(0).get("receiver_name").asText()).isEqualTo("Nguoi Nhan");
        assertThat(list.get(0).get("receiver_phone").asText()).isEqualTo("0900000999");
        assertThat(list.get(0).get("last_used_at").asText()).isNotBlank();
        mvc.perform(auth(get("/api/v1/me/recent-locations").param("limit", "1"), u.token))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/v1/me/recent-locations")).andExpect(status().isUnauthorized());
    }

    // ---------- 11.5 dat truoc gio nhan ----------

    @Test
    void scheduledValidationErrorsAndRounding() throws Exception {
        UserRef u = register();
        String cart = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 1, u.token);

        patchSchedule(cart, u.token, Instant.now().plusSeconds(5 * 60).toString())
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("SCHEDULED_TOO_SOON"));
        patchSchedule(cart, u.token, Instant.now().minusSeconds(3600).toString())
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("SCHEDULED_TOO_SOON"));
        patchSchedule(cart, u.token, Instant.now().plusSeconds(8 * 86400L).toString())
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("SCHEDULED_TOO_FAR"));
        // 03:00 sang mai: ngoai gio mo cua 07:00-23:00.
        patchSchedule(cart, u.token, at(1, 3, 0).toString())
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("SCHEDULED_STORE_CLOSED"));
        // Quan tam dong cua.
        String closedStore = createCart(u.token, "bb-phu-my-hung", "PICKUP");
        patchSchedule(closedStore, u.token, at(1, 10, 0).toString())
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("SCHEDULED_STORE_CLOSED"));
        patchSchedule(cart, u.token, "khong-phai-ngay").andExpect(status().isBadRequest());

        // 10:07 -> lam tron len 10:10.
        Instant requested = at(1, 10, 7);
        JsonNode ok = body(patchSchedule(cart, u.token, requested.toString()).andExpect(status().isOk())
                .andExpect(jsonPath("$.is_scheduled").value(true)));
        assertThat(Instant.parse(ok.get("scheduled_at").asText())).isEqualTo(at(1, 10, 10));
        assertThat(ok.get("ready_to_checkout").asBoolean()).isTrue();
        // Don dat truoc khong can quan dang mo luc nay, nhung don sai gio thi bi tu choi ngay luc tao don.
        send(auth(post("/api/v1/beverage/orders"), u.token), "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"A\","
                + "\"phone\":\"0900000999\"},\"scheduled_at\":\"" + Instant.now().plusSeconds(60) + "\"}")
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("SCHEDULED_TOO_SOON"));

        // Bo hen gio.
        patchSchedule(cart, u.token, "").andExpect(status().isOk()).andExpect(jsonPath("$.is_scheduled").value(false))
                .andExpect(jsonPath("$.scheduled_at").doesNotExist());
    }

    @Test
    void scheduledOrderStaysOutOfBaristaScreenAndAutoAdvanceUntilNearTime() throws Exception {
        UserRef u = register();
        String admin = login("0900000001", "admin123");
        duty.setOnDuty(NGUYEN_HUE, false); // timer chi bo qua buoc quan khi quan dang truc: tat de thay ro viec giu don hen

        // Don thuong (doi chung): cung tuoi, tu day duoc.
        String c1 = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(c1, "ca-phe-sua-da", "M", 1, u.token);
        JsonNode normal = placeOrder(c1, u, null);
        pay(normal.get("id").asText());

        // Don hen gio mai 10:00.
        String c2 = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(c2, "ca-phe-sua-da", "M", 1, u.token);
        JsonNode scheduled = placeOrder(c2, u, at(1, 10, 0).toString());
        assertThat(scheduled.get("is_scheduled").asBoolean()).isTrue();
        assertThat(Instant.parse(scheduled.get("scheduled_at").asText())).isEqualTo(at(1, 10, 0));
        String sid = scheduled.get("id").asText();
        pay(sid);
        mvc.perform(get("/api/v1/beverage/orders/" + sid)).andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.is_scheduled").value(true));

        // Man hinh quan: khong thay o "new", thay o "scheduled".
        JsonNode newList = body(mvc.perform(auth(get("/api/v1/store/orders").param("scope", "new")
                .param("store_id", NGUYEN_HUE), admin)).andExpect(status().isOk()));
        assertThat(orderIds(newList)).contains(normal.get("id").asText()).doesNotContain(sid);
        JsonNode schedList = body(mvc.perform(auth(get("/api/v1/store/orders").param("scope", "scheduled")
                .param("store_id", NGUYEN_HUE), admin)).andExpect(status().isOk()));
        assertThat(orderIds(schedList)).contains(sid).doesNotContain(normal.get("id").asText());
        mvc.perform(auth(get("/api/v1/store/me").param("store_id", NGUYEN_HUE), admin))
                .andExpect(jsonPath("$.today.scheduled").value(Matchers.greaterThanOrEqualTo(1)));

        // Tu day: don thuong tien len, don hen xa khong dong.
        agePast(normal.get("id").asText());
        agePast(sid);
        orderService.autoAdvanceIfDue(UUID.fromString(normal.get("id").asText()));
        orderService.autoAdvanceIfDue(UUID.fromString(sid));
        mvc.perform(get("/api/v1/beverage/orders/" + normal.get("id").asText()))
                .andExpect(jsonPath("$.status").value("PREPARING"));
        mvc.perform(get("/api/v1/beverage/orders/" + sid)).andExpect(jsonPath("$.status").value("CONFIRMED"));
        assertThat(orderService.findScheduledReminderDueIds()).doesNotContain(UUID.fromString(sid));

        // Sap den gio (scheduled_at trong vong 10 phut): vao man hinh quan, tu day duoc, va co nhac nho.
        jdbc.update("UPDATE orders SET scheduled_at = ? WHERE id = ?", Jx.ts(Instant.now().plusSeconds(5 * 60)),
                UUID.fromString(sid));
        newList = body(mvc.perform(auth(get("/api/v1/store/orders").param("scope", "new")
                .param("store_id", NGUYEN_HUE), admin)));
        assertThat(orderIds(newList)).contains(sid);
        schedList = body(mvc.perform(auth(get("/api/v1/store/orders").param("scope", "scheduled")
                .param("store_id", NGUYEN_HUE), admin)));
        assertThat(orderIds(schedList)).doesNotContain(sid);
        orderService.sendScheduledReminder(UUID.fromString(sid));
        orderService.sendScheduledReminder(UUID.fromString(sid)); // chi nhac mot lan
        orderService.autoAdvanceIfDue(UUID.fromString(sid));
        mvc.perform(get("/api/v1/beverage/orders/" + sid)).andExpect(jsonPath("$.status").value("PREPARING"));
        JsonNode notes = body(mvc.perform(auth(get("/api/v1/me/notifications"), u.token)));
        assertThat(types(notes).stream().filter("SCHEDULED_REMINDER"::equals).count()).isEqualTo(1);
        mvc.perform(auth(get("/api/v1/store/orders").param("scope", "xyz").param("store_id", NGUYEN_HUE), admin))
                .andExpect(status().isBadRequest());
    }

    // ---------- 11.6 dung diem ----------

    @Test
    void pointsRedemptionHappyPathCapAndRefundOnCancel() throws Exception {
        UserRef u = register();
        loyalty.add(UUID.fromString(u.id), 50_000, "Test tang diem", null, null, Instant.now());
        String cart = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 2, u.token); // 78.000d, toi da 39.000 diem

        // Khach chua dang nhap khong dung duoc diem.
        String guestCart = createCart(null, NGUYEN_HUE, "PICKUP");
        addItem(guestCart, "ca-phe-sua-da", "M", 2, null);
        patchPoints(guestCart, null, 100).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("POINTS_REQUIRE_LOGIN"));
        // Vuot 50% tam tinh.
        patchPoints(cart, u.token, 39_100).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("POINTS_LIMIT_EXCEEDED"));
        patchPoints(cart, u.token, 150).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_POINTS_AMOUNT"));
        // Khong du diem (nguoi khac chua co diem).
        UserRef poor = register();
        String poorCart = createCart(poor.token, NGUYEN_HUE, "PICKUP");
        addItem(poorCart, "ca-phe-sua-da", "M", 2, poor.token);
        patchPoints(poorCart, poor.token, 100).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("NOT_ENOUGH_POINTS"));

        // Happy path.
        JsonNode priced = body(patchPoints(cart, u.token, 1000).andExpect(status().isOk())
                .andExpect(jsonPath("$.pricing.points_discount").value(1000))
                .andExpect(jsonPath("$.pricing.total").value(77_000))
                .andExpect(jsonPath("$.points_available").value(50_000))
                .andExpect(jsonPath("$.points_to_use").value(1000)));
        assertThat(priced.get("pricing").get("subtotal").asLong()).isEqualTo(78_000);
        // Dung dung 50% thi van duoc.
        patchPoints(cart, u.token, 39_000).andExpect(status().isOk())
                .andExpect(jsonPath("$.pricing.total").value(39_000));
        patchPoints(cart, u.token, 1000).andExpect(status().isOk());

        JsonNode order = placeOrder(cart, u, null, 77_000L);
        String orderId = order.get("id").asText();
        assertThat(order.get("pricing").get("points_discount").asLong()).isEqualTo(1000);
        assertThat(order.get("pricing").get("total").asLong()).isEqualTo(77_000);
        assertThat(loyalty.points(UUID.fromString(u.id))).isEqualTo(49_000);
        JsonNode history = body(mvc.perform(auth(get("/api/v1/me/loyalty"), u.token))).get("history");
        assertThat(history.get(0).get("reason").asText()).isEqualTo("REDEEM");
        assertThat(history.get(0).get("delta").asInt()).isEqualTo(-1000);
        assertThat(history.get(0).get("order_code").asText()).isEqualTo(order.get("code").asText());
        // Thanh toan so tien da tru diem.
        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + orderId + "\"}")
                .andExpect(status().isCreated()));
        assertThat(payment.get("amount").asLong()).isEqualTo(77_000);

        // Huy don: tra lai diem (REDEEM_REVERT), chi mot lan.
        send(post("/api/v1/beverage/orders/" + orderId + "/cancel"), "{\"reason\":\"doi y\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        assertThat(loyalty.points(UUID.fromString(u.id))).isEqualTo(50_000);
        history = body(mvc.perform(auth(get("/api/v1/me/loyalty"), u.token))).get("history");
        assertThat(history.get(0).get("reason").asText()).isEqualTo("REDEEM_REVERT");
        assertThat(history.get(0).get("delta").asInt()).isEqualTo(1000);
        // Hang khong bi tut vi tieu diem roi hoan.
        assertThat(loyalty.tierOf(UUID.fromString(u.id)).name()).isEqualTo("DIAMOND");

        // Don da tra tien roi bi quan tu choi cung hoan diem.
        String cart2 = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(cart2, "ca-phe-sua-da", "M", 1, u.token);
        patchPoints(cart2, u.token, 500).andExpect(status().isOk());
        JsonNode paidOrder = placeOrder(cart2, u, null, 38_500L);
        pay(paidOrder.get("id").asText());
        assertThat(loyalty.points(UUID.fromString(u.id))).isEqualTo(49_500);
        send(auth(post("/api/v1/admin/orders/" + paidOrder.get("id").asText() + "/cancel"), login("0900000001", "admin123")),
                "{\"reason\":\"test\"}").andExpect(status().isOk());
        assertThat(loyalty.points(UUID.fromString(u.id))).isEqualTo(50_000);
    }

    // ---------- 11.7 ma don + note ----------

    @Test
    void orderCodeFormatAndNoteLimit() throws Exception {
        UserRef u = register();
        String cart = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 1, u.token);
        String long256 = "x".repeat(256);
        send(auth(post("/api/v1/beverage/orders"), u.token), "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"A\","
                + "\"phone\":\"0900000999\"},\"note\":\"" + long256 + "\"}").andExpect(status().isBadRequest());
        JsonNode order = placeOrder(cart, u, null, null, "y".repeat(255));
        String today = LocalDate.now(ZONE).format(DateTimeFormatter.ofPattern("ddMMyy"));
        assertThat(order.get("code").asText()).matches("^" + today + "-[A-Z]{3}[0-9]{4}$");
        assertThat(order.get("note").asText()).hasSize(255);
        mvc.perform(get("/api/v1/beverage/orders").param("code", order.get("code").asText().toLowerCase()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(order.get("id").asText()));
    }

    // ---------- 11.8 thong bao ----------

    @Test
    void notificationFeedFollowsOrderStatusChanges() throws Exception {
        UserRef u = register();
        String cart = createCart(u.token, NGUYEN_HUE, "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 1, u.token);
        JsonNode order = placeOrder(cart, u, null);
        String id = order.get("id").asText();
        mvc.perform(auth(get("/api/v1/me/notifications"), u.token)).andExpect(jsonPath("$.length()").value(0));
        pay(id);
        advance(id);
        advance(id);
        advance(id);

        JsonNode feed = body(mvc.perform(auth(get("/api/v1/me/notifications"), u.token)).andExpect(status().isOk()));
        assertThat(types(feed)).containsExactly("ORDER_COMPLETED", "ORDER_READY", "ORDER_PREPARING", "PAYMENT_SUCCESS");
        JsonNode first = feed.get(0);
        assertThat(first.get("order_id").asText()).isEqualTo(id);
        assertThat(first.get("order_code").asText()).isEqualTo(order.get("code").asText());
        assertThat(first.get("title").asText()).isNotBlank();
        assertThat(first.get("body").asText()).contains(order.get("code").asText());
        assertThat(first.get("read").asBoolean()).isFalse();
        assertThat(first.get("created_at").asText()).isNotBlank();

        // Doc mot thong bao, loc chua doc, doc het.
        mvc.perform(auth(post("/api/v1/me/notifications/" + first.get("id").asLong() + "/read"), u.token))
                .andExpect(status().isNoContent());
        JsonNode unread = body(mvc.perform(auth(get("/api/v1/me/notifications").param("unread_only", "true"), u.token)));
        assertThat(unread.size()).isEqualTo(3);
        assertThat(types(unread)).doesNotContain("ORDER_COMPLETED");
        mvc.perform(auth(get("/api/v1/me/notifications").param("limit", "2"), u.token))
                .andExpect(jsonPath("$.length()").value(2));
        // Thong bao cua nguoi khac: 404; khong dang nhap: 401.
        UserRef other = register();
        mvc.perform(auth(post("/api/v1/me/notifications/" + first.get("id").asLong() + "/read"), other.token))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOTIFICATION_NOT_FOUND"));
        mvc.perform(auth(get("/api/v1/me/notifications"), other.token)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/v1/me/notifications")).andExpect(status().isUnauthorized());
        mvc.perform(auth(post("/api/v1/me/notifications/read-all"), u.token)).andExpect(status().isNoContent());
        mvc.perform(auth(get("/api/v1/me/notifications").param("unread_only", "true"), u.token))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void notificationsCoverShipperAssignmentDeliveryAndCancellation() throws Exception {
        UserRef u = register();
        String admin = login("0900000001", "admin123");
        JsonNode order = placeDeliveryOrder(u, "10 Pasteur, Quận 1", 10.7830, 106.6980);
        String id = order.get("id").asText();
        pay(id);
        advance(id);
        advance(id);
        JsonNode ready = body(mvc.perform(get("/api/v1/beverage/orders/" + id)));
        if (!"ASSIGNED".equals(ready.get("delivery").get("status").asText())) { // khong shipper ranh: gan tay
            JsonNode shippers = body(mvc.perform(auth(get("/api/v1/admin/shippers"), admin)));
            String shipperId = byField(shippers, "phone", "0900000101").get("id").asText();
            send(auth(post("/api/v1/admin/orders/" + id + "/assign-shipper"), admin),
                    "{\"shipper_id\":\"" + shipperId + "\"}").andExpect(status().isOk());
            ready = body(mvc.perform(get("/api/v1/beverage/orders/" + id)));
        }
        String shipper = login(ready.get("delivery").get("shipper").get("phone").asText(), "shipper123");
        mvc.perform(auth(post("/api/v1/shipper/jobs/" + id + "/pickup"), shipper)).andExpect(status().isOk());
        send(auth(post("/api/v1/shipper/jobs/" + id + "/deliver"), shipper), "{}").andExpect(status().isOk());

        JsonNode feed = body(mvc.perform(auth(get("/api/v1/me/notifications"), u.token)));
        assertThat(types(feed)).contains("PAYMENT_SUCCESS", "ORDER_PREPARING", "ORDER_READY", "SHIPPER_ASSIGNED",
                "ORDER_DELIVERING", "ORDER_COMPLETED");
        assertThat(byField(feed, "type", "SHIPPER_ASSIGNED").get("body").asText()).contains("Shipper");

        // Huy don: thong bao ORDER_CANCELLED.
        UserRef v = register();
        String cart = createCart(v.token, NGUYEN_HUE, "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 1, v.token);
        JsonNode o2 = placeOrder(cart, v, null);
        send(post("/api/v1/beverage/orders/" + o2.get("id").asText() + "/cancel"), "{\"reason\":\"doi y\"}")
                .andExpect(status().isOk());
        mvc.perform(auth(get("/api/v1/me/notifications"), v.token)).andExpect(jsonPath("$[0].type").value("ORDER_CANCELLED"))
                .andExpect(jsonPath("$[0].body").value(Matchers.containsString("doi y")));
    }

    // ---------- helpers ----------

    private record UserRef(String id, String token) {
    }

    private UserRef register() throws Exception {
        String phone = "09" + (10000000 + (int) (Math.random() * 89999999));
        JsonNode r = body(send(post("/api/v1/auth/register"),
                "{\"name\":\"Nguoi Test\",\"phone\":\"" + phone + "\",\"password\":\"secret1\"}")
                .andExpect(status().isCreated()));
        return new UserRef(r.get("user").get("id").asText(), r.get("token").asText());
    }

    private String login(String phone, String password) throws Exception {
        return body(send(post("/api/v1/auth/login"), "{\"phone\":\"" + phone + "\",\"password\":\"" + password + "\"}")
                .andExpect(status().isOk())).get("token").asText();
    }

    private String createCart(String token, String store, String fulfillment) throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/beverage/carts");
        return body(send(token == null ? req : auth(req, token), "{\"store_id\":\"" + store + "\",\"fulfillment_type\":\""
                + fulfillment + "\",\"session_id\":\"s11-" + UUID.randomUUID() + "\"}")
                .andExpect(status().isCreated())).get("id").asText();
    }

    private void addItem(String cart, String product, String size, int qty, String token) throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/beverage/carts/" + cart + "/items");
        send(token == null ? req : auth(req, token),
                "{\"product_id\":\"" + product + "\",\"size\":\"" + size + "\",\"quantity\":" + qty + "}")
                .andExpect(status().isOk());
    }

    private ResultActions patchSchedule(String cart, String token, String scheduledAt) throws Exception {
        return send(auth(patch("/api/v1/beverage/carts/" + cart), token), "{\"scheduled_at\":\"" + scheduledAt + "\"}");
    }

    private ResultActions patchPoints(String cart, String token, int points) throws Exception {
        MockHttpServletRequestBuilder req = patch("/api/v1/beverage/carts/" + cart);
        return send(token == null ? req : auth(req, token), "{\"points_to_use\":" + points + "}");
    }

    private JsonNode placeOrder(String cart, UserRef u, String scheduledAt) throws Exception {
        return placeOrder(cart, u, scheduledAt, null);
    }

    private JsonNode placeOrder(String cart, UserRef u, String scheduledAt, Long expectedTotal) throws Exception {
        return placeOrder(cart, u, scheduledAt, expectedTotal, null);
    }

    private JsonNode placeOrder(String cart, UserRef u, String scheduledAt, Long expectedTotal, String note)
            throws Exception {
        StringBuilder b = new StringBuilder("{\"cart_id\":\"" + cart
                + "\",\"customer\":{\"name\":\"Nguoi Nhan\",\"phone\":\"0900000999\"}");
        if (scheduledAt != null) {
            b.append(",\"scheduled_at\":\"").append(scheduledAt).append('"');
        }
        if (expectedTotal != null) {
            b.append(",\"expected_total\":").append(expectedTotal);
        }
        if (note != null) {
            b.append(",\"note\":\"").append(note).append('"');
        }
        return body(send(auth(post("/api/v1/beverage/orders"), u.token), b.append('}').toString())
                .andExpect(status().isCreated()));
    }

    private JsonNode placeDeliveryOrder(UserRef u, String address, double lat, double lng) throws Exception {
        String cart = createCart(u.token, NGUYEN_HUE, "DELIVERY");
        addItem(cart, "ca-phe-sua-da", "M", 1, u.token);
        send(auth(patch("/api/v1/beverage/carts/" + cart), u.token), "{\"delivery_address\":{\"address_line\":\""
                + address + "\",\"latitude\":" + lat + ",\"longitude\":" + lng
                + ",\"receiver_name\":\"Nguoi Nhan\",\"receiver_phone\":\"0900000999\"}}").andExpect(status().isOk());
        return placeOrder(cart, u, null);
    }

    private void pay(String orderId) throws Exception {
        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + orderId + "\"}")
                .andExpect(status().isCreated()));
        send(post("/api/v1/sandbox/payments/" + payment.get("id").asText() + "/simulate"),
                "{\"result\":\"SUCCESS\",\"checkout_token\":\"" + payment.get("checkout_token").asText() + "\"}")
                .andExpect(status().isOk());
    }

    private void advance(String orderId) throws Exception {
        mvc.perform(post("/api/v1/admin/orders/" + orderId + "/advance").header("X-Admin-Key", ADMIN_KEY))
                .andExpect(status().isOk());
    }

    private void setAvailable(String adminToken, String productId, boolean available) throws Exception {
        send(auth(patch("/api/v1/store/products/" + productId), adminToken), "{\"available\":" + available + "}")
                .andExpect(status().isOk());
    }

    /** Dua status_updated_at lui 1 gio de job tu day coi la den han. */
    private void agePast(String orderId) {
        jdbc.update("UPDATE orders SET status_updated_at = ? WHERE id = ?", Jx.ts(Instant.now().minusSeconds(3600)),
                UUID.fromString(orderId));
    }

    /** Thoi diem {@code days} ngay nua luc {@code hour:minute} gio Viet Nam. */
    private static Instant at(int days, int hour, int minute) {
        return LocalDate.now(ZONE).plusDays(days).atTime(hour, minute).atZone(ZONE).toInstant();
    }

    private static List<String> codes(JsonNode arr) {
        List<String> r = new ArrayList<>();
        arr.forEach(n -> r.add(n.get("code").asText()));
        return r;
    }

    private static List<String> ids(JsonNode arr) {
        List<String> r = new ArrayList<>();
        arr.forEach(n -> r.add(n.get("id").asText()));
        return r;
    }

    private static List<String> orderIds(JsonNode arr) {
        return ids(arr);
    }

    private static List<String> types(JsonNode arr) {
        List<String> r = new ArrayList<>();
        arr.forEach(n -> r.add(n.get("type").asText()));
        return r;
    }

    private static JsonNode byCode(JsonNode arr, String code) {
        return byField(arr, "code", code);
    }

    private static JsonNode byId(JsonNode arr, String id) {
        return byField(arr, "id", id);
    }

    private static JsonNode byField(JsonNode arr, String field, String value) {
        for (JsonNode n : arr) {
            if (value.equals(n.path(field).asText())) {
                return n;
            }
        }
        throw new AssertionError("Khong tim thay " + field + "=" + value + " trong " + arr);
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

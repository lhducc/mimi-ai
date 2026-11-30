package com.mimi.bamboobean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/** Tich hop API v2: dang nhap/phan quyen, voucher, giao hang den COMPLETED, danh gia, admin CRUD, dashboard, upload. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiV2Test {

    private static final String ADMIN_KEY = "test-admin-key";

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    // ---------- Auth & roles ----------

    @Test
    void registerLoginMeLogoutAndRoleGuards() throws Exception {
        String phone = "09" + (10000000 + (int) (Math.random() * 89999999));
        JsonNode reg = body(send(post("/api/v1/auth/register"),
                "{\"name\":\"Khach Moi\",\"phone\":\"" + phone + "\",\"password\":\"secret1\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.user.password_hash").doesNotExist())
                .andExpect(jsonPath("$.token").isNotEmpty()));
        String token = reg.get("token").asText();

        send(post("/api/v1/auth/register"), "{\"name\":\"Trung\",\"phone\":\"" + phone + "\",\"password\":\"secret1\"}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PHONE_TAKEN"));
        send(post("/api/v1/auth/login"), "{\"phone\":\"" + phone + "\",\"password\":\"sai-mat-khau\"}")
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));

        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.phone").value(phone));
        mvc.perform(get("/api/v1/me/addresses").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        // Khong token / token sai -> 401; sai vai tro -> 403.
        mvc.perform(get("/api/v1/me/addresses")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        mvc.perform(get("/api/v1/me/addresses").header("Authorization", "Bearer khong-hop-le"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN_ROLE"));
        mvc.perform(get("/api/v1/shipper/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN_ROLE"));
        String shipper = login("0900000101", "shipper123");
        mvc.perform(get("/api/v1/me/loyalty").header("Authorization", "Bearer " + shipper))
                .andExpect(status().isForbidden());
        String admin = login("0900000001", "admin123");
        mvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk());
        // X-Admin-Key cu van dung duoc.
        mvc.perform(get("/api/v1/admin/dashboard").header("X-Admin-Key", ADMIN_KEY)).andExpect(status().isOk());

        mvc.perform(post("/api/v1/auth/logout").header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void addressBookKeepsExactlyOneDefault() throws Exception {
        String token = login("0900000201", "user123");
        JsonNode created = body(send(auth(post("/api/v1/me/addresses"), token),
                "{\"label\":\"Quan cafe\",\"address_line\":\"1 Le Loi, Q1\",\"latitude\":10.775,\"longitude\":106.700,"
                        + "\"is_default\":true}").andExpect(status().isCreated())
                .andExpect(jsonPath("$.is_default").value(true)));
        JsonNode list = body(mvc.perform(auth(get("/api/v1/me/addresses"), token)).andExpect(status().isOk()));
        assertThat(list.findValues("is_default").stream().filter(JsonNode::asBoolean).count()).isEqualTo(1);

        String id = created.get("id").asText();
        send(auth(patch("/api/v1/me/addresses/" + id), token), "{\"label\":\"Doi ten\"}")
                .andExpect(jsonPath("$.label").value("Doi ten"));
        mvc.perform(auth(delete("/api/v1/me/addresses/" + id), token)).andExpect(status().isNoContent());
        list = body(mvc.perform(auth(get("/api/v1/me/addresses"), token)));
        assertThat(list.findValues("is_default").stream().filter(JsonNode::asBoolean).count()).isEqualTo(1);
    }

    // ---------- Voucher rules ----------

    @Test
    void voucherConditionsReturnSpecificCodes() throws Exception {
        // Khach moi dang ky: hang MEMBER, chua co don nao.
        String phone = "09" + (10000000 + (int) (Math.random() * 89999999));
        String newbie = body(send(post("/api/v1/auth/register"),
                "{\"name\":\"Newbie\",\"phone\":\"" + phone + "\",\"password\":\"secret1\"}")).get("token").asText();
        String cart = createCart(newbie, "bb-nguyen-hue", "PICKUP");
        addItem(cart, "ca-phe-sua-da", "M", 2, newbie); // 78.000d (chi tiet tra o nhom Ca Phe)

        promo(cart, "NOPE", newbie).andExpect(jsonPath("$.code").value("PROMO_NOT_FOUND"));
        promo(cart, "CHAOHE", newbie).andExpect(jsonPath("$.code").value("PROMO_NOT_STARTED"));
        promo(cart, "TETSALE", newbie).andExpect(jsonPath("$.code").value("PROMO_EXPIRED"));
        promo(cart, "FLASH50", newbie).andExpect(jsonPath("$.code").value("PROMO_EXHAUSTED"));
        promo(cart, "FREESHIP", newbie).andExpect(jsonPath("$.code").value("PROMO_WRONG_FULFILLMENT"));
        promo(cart, "GOLDONLY", newbie).andExpect(jsonPath("$.code").value("PROMO_TIER_REQUIRED"));
        promo(cart, "TRAME", newbie).andExpect(jsonPath("$.code").value("PROMO_NO_ELIGIBLE_ITEMS"));
        promo(cart, "GIAM20K", newbie).andExpect(jsonPath("$.code").value("PROMO_MIN_SUBTOTAL"));
        promo(cart, "NEWUSER", newbie).andExpect(status().isOk())
                .andExpect(jsonPath("$.promotion.applied").value(true))
                .andExpect(jsonPath("$.pricing.discount").value(23400)); // 30% cua 78.000d (< tran 40.000d)

        // Mon thuoc danh muc Tra: TRAME chi tinh tren mon Tra.
        addItem(cart, "tra-sen-hat-sen", "S", 2, newbie); // +90.000d -> tam tinh 168.000d
        promo(cart, "TRAME", newbie).andExpect(status().isOk()).andExpect(jsonPath("$.pricing.discount").value(13500));
        promo(cart, "GIAM20K", newbie).andExpect(status().isOk()).andExpect(jsonPath("$.pricing.discount").value(20000));

        // Vi voucher: cho khach moi, GOLDONLY khong dung duoc va co ly do.
        mvc.perform(auth(get("/api/v1/me/vouchers"), newbie)).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.code=='GOLDONLY')].usable").value(false))
                .andExpect(jsonPath("$[?(@.code=='GOLDONLY')].unusable_reason").isNotEmpty())
                .andExpect(jsonPath("$[?(@.code=='NEWUSER')].usable").value(true));

        // Khach hang Vang (seed) dung duoc GOLDONLY; NEWUSER bi chan vi da co don.
        String gold = login("0900000201", "user123");
        String goldCart = createCart(gold, "bb-nguyen-hue", "PICKUP");
        addItem(goldCart, "ca-phe-sua-da", "M", 2, gold);
        promo(goldCart, "GOLDONLY", gold).andExpect(status().isOk()).andExpect(jsonPath("$.pricing.discount").value(7800));
        promo(goldCart, "NEWUSER", gold).andExpect(jsonPath("$.code").value("PROMO_FIRST_ORDER_ONLY"));

        // Giao hang: FREESHIP khop, giam toi da phi ship.
        String deliveryCart = createCart(gold, "bb-nguyen-hue", "DELIVERY");
        addItem(deliveryCart, "ca-phe-sua-da", "M", 2, gold);
        send(auth(patch("/api/v1/beverage/carts/" + deliveryCart), gold),
                "{\"delivery_address\":{\"address_line\":\"ÄH BÃ¡ch Khoa\",\"latitude\":10.7721,\"longitude\":106.6578}}");
        promo(deliveryCart, "FREESHIP", gold).andExpect(status().isOk())
                .andExpect(jsonPath("$.pricing.delivery_fee_discount").value(Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.pricing.total").value(Matchers.lessThanOrEqualTo(78000 + 30000)));

        // Public list co du trang thai.
        mvc.perform(get("/api/v1/beverage/promotions")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.code=='CHAOHE')].status").value("UPCOMING"))
                .andExpect(jsonPath("$[?(@.code=='TETSALE')].status").value("EXPIRED"))
                .andExpect(jsonPath("$[?(@.code=='FLASH50')].status").value("EXHAUSTED"))
                .andExpect(jsonPath("$[?(@.code=='GIAM20K')].condition_text").isNotEmpty());
    }

    // ---------- Giao hang end-to-end ----------

    @Test
    void deliveryOrderFlowsToCompletedWithLoyaltyAndReview() throws Exception {
        String token = login("0900000201", "user123");
        int pointsBefore = body(mvc.perform(auth(get("/api/v1/me/loyalty"), token))).get("points").asInt();

        String cart = createCart(token, "bb-nguyen-hue", "DELIVERY");
        addItem(cart, "ca-phe-sua-da", "M", 2, token); // 78.000d
        send(auth(patch("/api/v1/beverage/carts/" + cart), token),
                "{\"delivery_address\":{\"address_line\":\"ÄH BÃ¡ch Khoa, 268 LÃ½ ThÆ°á»ng Kiá»‡t\",\"latitude\":10.7721,"
                        + "\"longitude\":106.6578,\"receiver_name\":\"Minh Anh\",\"receiver_phone\":\"0900000201\"}}")
                .andExpect(status().isOk());
        JsonNode order = body(send(auth(post("/api/v1/beverage/orders"), token),
                "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"Minh Anh\",\"phone\":\"0900000201\"}}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.delivery.status").value("UNASSIGNED"))
                .andExpect(jsonPath("$.delivery.pickup.store_id").value("bb-nguyen-hue"))
                .andExpect(jsonPath("$.delivery.dropoff.receiver_name").value("Minh Anh"))
                .andExpect(jsonPath("$.user_id").isNotEmpty()));
        String orderId = order.get("id").asText();
        assertThat(order.get("pricing").get("delivery_fee_discount").asLong()).isPositive(); // hang Vang giam 5% ship

        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + orderId + "\"}")
                .andExpect(status().isCreated()));
        send(post("/api/v1/sandbox/payments/" + payment.get("id").asText() + "/simulate"),
                "{\"result\":\"SUCCESS\",\"checkout_token\":\"" + payment.get("checkout_token").asText() + "\"}")
                .andExpect(status().isOk());

        advance(orderId).andExpect(jsonPath("$.status").value("PREPARING"));
        advance(orderId).andExpect(jsonPath("$.status").value("READY_FOR_PICKUP"))
                .andExpect(jsonPath("$.delivery.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.delivery.auto_assigned").value(true))
                .andExpect(jsonPath("$.delivery.shipper.id").isNotEmpty());
        JsonNode ready = body(mvc.perform(get("/api/v1/beverage/orders/" + orderId)));
        String shipperPhone = ready.get("delivery").get("shipper").get("phone").asText();
        String shipper = login(shipperPhone, "shipper123");

        mvc.perform(auth(get("/api/v1/shipper/jobs").param("scope", "active"), shipper)).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].order_id", Matchers.hasItem(orderId)))
                .andExpect(jsonPath("$[?(@.order_id=='" + orderId + "')].shipper_fee").isNotEmpty());
        // Nguoi khac khong the lay don cua shipper nay.
        String other = login(shipperPhone.equals("0900000105") ? "0900000104" : "0900000105", "shipper123");
        mvc.perform(auth(post("/api/v1/shipper/jobs/" + orderId + "/pickup"), other))
                .andExpect(status().isNotFound());

        // Chua lay hang thi chua giao duoc.
        send(auth(post("/api/v1/shipper/jobs/" + orderId + "/deliver"), shipper), "{}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("JOB_INVALID_STATE"));

        mvc.perform(auth(post("/api/v1/shipper/jobs/" + orderId + "/pickup"), shipper)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PICKED_UP"))
                .andExpect(jsonPath("$.order_status").value("DELIVERING"));
        send(auth(post("/api/v1/shipper/me/location"), shipper), "{\"latitude\":10.7750,\"longitude\":106.6900}")
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/beverage/orders/" + orderId + "/tracking")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERING"))
                .andExpect(jsonPath("$.shipper_location.latitude").value(10.7750))
                .andExpect(jsonPath("$.path.length()").value(1))
                .andExpect(jsonPath("$.events.length()").value(Matchers.greaterThanOrEqualTo(4)));

        // Chua hoan tat thi chua danh gia duoc.
        send(auth(post("/api/v1/beverage/orders/" + orderId + "/review"), token), "{\"stars\":5}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ORDER_NOT_COMPLETED"));

        send(auth(post("/api/v1/shipper/jobs/" + orderId + "/deliver"), shipper), "{\"cod_collected\":false}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("DELIVERED"))
                .andExpect(jsonPath("$.order_status").value("COMPLETED"));
        mvc.perform(get("/api/v1/beverage/orders/" + orderId))
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.delivery.status").value("DELIVERED"));

        JsonNode loyalty = body(mvc.perform(auth(get("/api/v1/me/loyalty"), token)));
        assertThat(loyalty.get("points").asInt()).isEqualTo(pointsBefore + 78);
        assertThat(loyalty.get("history").get(0).get("order_code").asText()).isEqualTo(order.get("code").asText());
        assertThat(loyalty.get("tier").asText()).isEqualTo("GOLD");
        mvc.perform(auth(get("/api/v1/me/orders"), token)).andExpect(jsonPath("$[0].id").value(orderId));
        mvc.perform(auth(get("/api/v1/shipper/earnings"), shipper)).andExpect(jsonPath("$.jobs").value(Matchers.greaterThanOrEqualTo(1)));

        // Danh gia: chi chu don, 1 lan.
        String someoneElse = login("0900000202", "user123");
        send(auth(post("/api/v1/beverage/orders/" + orderId + "/review"), someoneElse), "{\"stars\":1}")
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("NOT_ORDER_OWNER"));
        send(post("/api/v1/beverage/orders/" + orderId + "/review"), "{\"stars\":5}").andExpect(status().isUnauthorized());
        send(auth(post("/api/v1/beverage/orders/" + orderId + "/review"), token), "{\"stars\":9}")
                .andExpect(status().isBadRequest());
        send(auth(post("/api/v1/beverage/orders/" + orderId + "/review"), token),
                "{\"stars\":5,\"comment\":\"Rat ngon\",\"shipper_stars\":5,\"shipper_comment\":\"Giao nhanh\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.order_code").value(order.get("code").asText()));
        send(auth(post("/api/v1/beverage/orders/" + orderId + "/review"), token), "{\"stars\":4}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ALREADY_REVIEWED"));
        mvc.perform(get("/api/v1/beverage/reviews").param("product_id", "ca-phe-sua-da")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].order_code", Matchers.hasItem(order.get("code").asText())));
        mvc.perform(get("/api/v1/beverage/orders/" + orderId)).andExpect(jsonPath("$.review.stars").value(5));
    }

    @Test
    void failedDeliveryCancelsOrderAndMarksRefund() throws Exception {
        String token = login("0900000202", "user123");
        String cart = createCart(token, "bb-nguyen-hue", "DELIVERY");
        addItem(cart, "tra-sen-hat-sen", "M", 1, token);
        send(auth(patch("/api/v1/beverage/carts/" + cart), token),
                "{\"delivery_address\":{\"address_line\":\"Pasteur\",\"latitude\":10.7835,\"longitude\":106.6945}}");
        String orderId = body(send(auth(post("/api/v1/beverage/orders"), token),
                "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"Huy\",\"phone\":\"0900000202\"}}")
                .andExpect(status().isCreated())).get("id").asText();
        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + orderId + "\"}"));
        send(post("/api/v1/sandbox/payments/" + payment.get("id").asText() + "/simulate"),
                "{\"result\":\"SUCCESS\",\"checkout_token\":\"" + payment.get("checkout_token").asText() + "\"}");
        advance(orderId);
        advance(orderId);
        String shipperPhone = body(mvc.perform(get("/api/v1/beverage/orders/" + orderId))).get("delivery")
                .get("shipper").get("phone").asText();
        String shipper = login(shipperPhone, "shipper123");
        send(auth(post("/api/v1/shipper/jobs/" + orderId + "/fail"), shipper), "{}").andExpect(status().isBadRequest());
        send(auth(post("/api/v1/shipper/jobs/" + orderId + "/fail"), shipper), "{\"reason\":\"Khach khong nghe may\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("FAILED"));
        mvc.perform(get("/api/v1/beverage/orders/" + orderId)).andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.payment_status").value("REFUND_PENDING"))
                .andExpect(jsonPath("$.delivery.failure_reason").value("Khach khong nghe may"));
    }

    @Test
    void unassignedJobCanBeAcceptedAndShipperLimitsApply() throws Exception {
        String admin = login("0900000001", "admin123");
        // Tat online toan bo shipper de don khong duoc tu gan.
        JsonNode shippers = body(mvc.perform(auth(get("/api/v1/admin/shippers"), admin)).andExpect(status().isOk()));
        for (JsonNode s : shippers) {
            send(auth(patch("/api/v1/admin/shippers/" + s.get("id").asText()), admin), "{\"online\":false}");
        }
        String token = login("0900000203", "user123");
        String cart = createCart(token, "bb-pasteur", "DELIVERY");
        addItem(cart, "latte-da", "M", 1, token);
        send(auth(patch("/api/v1/beverage/carts/" + cart), token),
                "{\"delivery_address\":{\"address_line\":\"Bitexco\",\"latitude\":10.7716,\"longitude\":106.7044}}");
        String orderId = body(send(auth(post("/api/v1/beverage/orders"), token),
                "{\"cart_id\":\"" + cart + "\",\"customer\":{\"name\":\"Ha\",\"phone\":\"0900000203\"}}")).get("id").asText();
        JsonNode payment = body(send(post("/api/v1/payments"),
                "{\"reference_type\":\"BEVERAGE_ORDER\",\"reference_id\":\"" + orderId + "\"}"));
        send(post("/api/v1/sandbox/payments/" + payment.get("id").asText() + "/simulate"),
                "{\"result\":\"SUCCESS\",\"checkout_token\":\"" + payment.get("checkout_token").asText() + "\"}");
        advance(orderId);
        advance(orderId).andExpect(jsonPath("$.delivery.status").value("UNASSIGNED"));

        String shipper = login("0900000103", "shipper123");
        mvc.perform(auth(post("/api/v1/shipper/jobs/" + orderId + "/accept"), shipper))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SHIPPER_OFFLINE"));
        send(auth(patch("/api/v1/shipper/me/status"), shipper), "{\"online\":true}").andExpect(status().isOk())
                .andExpect(jsonPath("$.online").value(true));
        mvc.perform(auth(get("/api/v1/shipper/jobs").param("scope", "available"), shipper))
                .andExpect(jsonPath("$[*].order_id", Matchers.hasItem(orderId)));
        mvc.perform(auth(post("/api/v1/shipper/jobs/" + orderId + "/accept"), shipper)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ASSIGNED"));
        mvc.perform(auth(post("/api/v1/shipper/jobs/" + orderId + "/accept"), shipper))
                .andExpect(status().isConflict());
        // Dung shipper de hoan tat don qua admin mo phong, tra lai trang thai cho cac test khac.
        send(auth(post("/api/v1/admin/orders/" + orderId + "/simulate-shipper"), admin), "{\"action\":\"deliver\"}")
                .andExpect(jsonPath("$.status").value("COMPLETED"));
        for (JsonNode s : shippers) {
            send(auth(patch("/api/v1/admin/shippers/" + s.get("id").asText()), admin),
                    "{\"online\":" + s.get("online").asBoolean() + "}");
        }
    }

    // ---------- Admin CRUD + settings + dashboard + upload ----------

    @Test
    void adminCrudCategoriesProductsOptionGroupsStoresPromotionsShippers() throws Exception {
        String admin = login("0900000001", "admin123");
        String suffix = UUID.randomUUID().toString().substring(0, 6);

        // Category
        send(auth(post("/api/v1/admin/categories"), admin),
                "{\"id\":\"cat-" + suffix + "\",\"name\":\"Danh muc thu\",\"image_url\":\"/images/categories/x.jpg\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.active").value(true));
        send(auth(post("/api/v1/admin/categories"), admin), "{\"id\":\"cat-" + suffix + "\",\"name\":\"Trung\"}")
                .andExpect(status().isConflict());
        send(auth(patch("/api/v1/admin/categories/cat-" + suffix), admin), "{\"name\":\"Ten moi\",\"active\":false}")
                .andExpect(jsonPath("$.name").value("Ten moi")).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/v1/beverage/categories"))
                .andExpect(jsonPath("$[*].id", Matchers.not(Matchers.hasItem("cat-" + suffix))));

        // Option group
        send(auth(post("/api/v1/admin/option-groups"), admin),
                "{\"id\":\"og-" + suffix + "\",\"name\":\"Do them\",\"required\":false,\"min_select\":0,\"max_select\":2,"
                        + "\"items\":[{\"name\":\"Pho mai\",\"extra_price\":8000},{\"name\":\"Trung\",\"extra_price\":5000}]}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.items.length()").value(2));

        // Product with sizes + option group
        send(auth(post("/api/v1/admin/products"), admin),
                "{\"id\":\"p-" + suffix + "\",\"name\":\"Mon thu\",\"category_id\":\"cat-" + suffix
                        + "\",\"base_price\":30000,\"featured\":true,\"sizes\":[{\"code\":\"S\",\"label\":\"Nho\",\"extra_price\":0},"
                        + "{\"code\":\"L\",\"label\":\"Lon\",\"extra_price\":10000}],\"option_group_ids\":[\"og-" + suffix + "\"]}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.base_price").value(30000))
                .andExpect(jsonPath("$.sizes[1].extra_price").value(10000));
        mvc.perform(get("/api/v1/beverage/products/p-" + suffix)).andExpect(jsonPath("$.price_from").value(30000))
                .andExpect(jsonPath("$.option_groups[0].id").value("og-" + suffix));
        send(auth(patch("/api/v1/admin/products/p-" + suffix), admin), "{\"base_price\":35000,\"available\":false}")
                .andExpect(jsonPath("$.base_price").value(35000)).andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.sizes[1].extra_price").value(10000));

        // IN_USE: khong xoa duoc khi con tham chieu
        mvc.perform(auth(delete("/api/v1/admin/categories/cat-" + suffix), admin)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IN_USE"));
        mvc.perform(auth(delete("/api/v1/admin/option-groups/og-" + suffix), admin)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IN_USE"));
        mvc.perform(auth(delete("/api/v1/admin/products/p-" + suffix), admin)).andExpect(status().isNoContent());
        mvc.perform(auth(delete("/api/v1/admin/option-groups/og-" + suffix), admin)).andExpect(status().isNoContent());
        mvc.perform(auth(delete("/api/v1/admin/categories/cat-" + suffix), admin)).andExpect(status().isNoContent());
        // Mon da co don khong xoa duoc
        mvc.perform(auth(delete("/api/v1/admin/products/ca-phe-sua-da"), admin)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IN_USE"));

        // Store
        send(auth(post("/api/v1/admin/stores"), admin),
                "{\"id\":\"st-" + suffix + "\",\"name\":\"Cua hang thu\",\"address_line\":\"1 Dong Khoi\","
                        + "\"latitude\":10.7765,\"longitude\":106.7030,\"phone\":\"028 1\",\"hours\":[{\"day_of_week\":1,"
                        + "\"open\":\"06:00\",\"close\":\"21:00\"}]}").andExpect(status().isCreated())
                .andExpect(jsonPath("$.hours.length()").value(7));
        send(auth(patch("/api/v1/admin/stores/st-" + suffix), admin), "{\"status\":\"TEMPORARILY_CLOSED\"}")
                .andExpect(jsonPath("$.status").value("TEMPORARILY_CLOSED"));
        mvc.perform(auth(delete("/api/v1/admin/stores/st-" + suffix), admin)).andExpect(status().isNoContent());

        // Promotion
        String code = "T" + suffix.toUpperCase();
        send(auth(post("/api/v1/admin/promotions"), admin),
                "{\"code\":\"" + code + "\",\"title\":\"Ma thu\",\"type\":\"FIXED\",\"discount_amount\":5000,"
                        + "\"min_subtotal\":10000,\"usage_limit\":3,\"min_tier\":\"SILVER\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.condition_text").isNotEmpty());
        send(auth(post("/api/v1/admin/promotions"), admin), "{\"code\":\"" + code + "\",\"title\":\"x\"}")
                .andExpect(status().isConflict());
        send(auth(post("/api/v1/admin/promotions"), admin), "{\"code\":\"BAD1\",\"title\":\"x\",\"type\":\"WAT\"}")
                .andExpect(status().isBadRequest());
        send(auth(patch("/api/v1/admin/promotions/" + code), admin), "{\"active\":false}")
                .andExpect(jsonPath("$.active").value(false));
        mvc.perform(auth(delete("/api/v1/admin/promotions/" + code), admin)).andExpect(status().isNoContent());

        // Shipper
        String phone = "09" + (20000000 + (int) (Math.random() * 79999999));
        JsonNode created = body(send(auth(post("/api/v1/admin/shippers"), admin),
                "{\"name\":\"Shipper Thu\",\"phone\":\"" + phone + "\",\"password\":\"abc12345\",\"vehicle_type\":\"Xe may\","
                        + "\"plate_number\":\"59A1-000.01\"}").andExpect(status().isCreated())
                .andExpect(jsonPath("$.jobs_total").value(0)));
        login(phone, "abc12345");
        String sid = created.get("id").asText();
        send(auth(patch("/api/v1/admin/shippers/" + sid), admin), "{\"password\":\"newpass99\",\"active\":true}")
                .andExpect(status().isOk());
        login(phone, "newpass99");
        mvc.perform(auth(delete("/api/v1/admin/shippers/" + sid), admin)).andExpect(status().isNoContent());

        // Customers / reviews
        mvc.perform(auth(get("/api/v1/admin/customers").param("q", "Minh Anh"), admin))
                .andExpect(jsonPath("$.items[0].phone").value("0900000201"))
                .andExpect(jsonPath("$.items[0].tier").value("GOLD"));
        mvc.perform(auth(get("/api/v1/admin/reviews").param("stars", "5"), admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(Matchers.greaterThanOrEqualTo(1)));
    }

    @Test
    void settingsChangeDeliveryFeeThenRestore() throws Exception {
        String admin = login("0900000001", "admin123");
        mvc.perform(auth(get("/api/v1/admin/settings"), admin)).andExpect(jsonPath("$.delivery_base_fee").value(15000))
                .andExpect(jsonPath("$.shipper_pay_per_km").value(3000));
        send(auth(put("/api/v1/admin/settings"), admin), "{\"delivery_base_fee\":20000}")
                .andExpect(jsonPath("$.delivery_base_fee").value(20000));
        try {
            String cart = createCart(null, "bb-ly-thuong-kiet", "DELIVERY");
            addItem(cart, "tra-dao-thach", "L", 1, null);
            send(patch("/api/v1/beverage/carts/" + cart),
                    "{\"delivery_address\":{\"address_line\":\"ÄH BÃ¡ch Khoa\",\"latitude\":10.7721,\"longitude\":106.6578}}")
                    .andExpect(jsonPath("$.pricing.delivery_fee").value(20000));
        } finally {
            send(auth(put("/api/v1/admin/settings"), admin), "{\"delivery_base_fee\":15000}");
        }
        send(auth(put("/api/v1/admin/settings"), admin), "{\"nope\":1}").andExpect(status().isBadRequest());
    }

    @Test
    void dashboardAggregatesSeedAndNewOrders() throws Exception {
        String admin = login("0900000001", "admin123");
        JsonNode d = body(mvc.perform(auth(get("/api/v1/admin/dashboard"), admin)).andExpect(status().isOk()));
        assertThat(d.get("kpis").get("revenue").asLong()).isPositive();
        assertThat(d.get("kpis").get("completed").asInt()).isGreaterThanOrEqualTo(10);
        assertThat(d.get("kpis").get("active_shippers").asInt()).isGreaterThanOrEqualTo(0);
        assertThat(d.get("revenue_per_day").size()).isEqualTo(30);
        assertThat(d.get("orders_by_hour").size()).isEqualTo(24);
        assertThat(d.get("orders_by_status").has("COMPLETED")).isTrue();
        assertThat(d.get("top_products").size()).isGreaterThan(0);
        assertThat(d.get("revenue_by_store").size()).isGreaterThan(0);
        assertThat(d.get("revenue_by_category").size()).isGreaterThan(0);
        assertThat(d.get("promo_usage").findValuesAsText("code")).contains("BBSANDBOX5", "TRAME");
        long perDaySum = 0;
        for (JsonNode day : d.get("revenue_per_day")) {
            perDaySum += day.get("revenue").asLong();
        }
        assertThat(perDaySum).isEqualTo(d.get("kpis").get("revenue").asLong());
        mvc.perform(auth(get("/api/v1/admin/dashboard").param("from", "2026-01-01").param("to", "2026-01-03"), admin))
                .andExpect(jsonPath("$.revenue_per_day.length()").value(3));
        mvc.perform(auth(get("/api/v1/admin/orders").param("status", "COMPLETED").param("size", "5"), admin))
                .andExpect(jsonPath("$.items.length()").value(5)).andExpect(jsonPath("$.total").isNumber());
    }

    @Test
    void uploadChecksMagicBytesSizeAndUsesRandomName() throws Exception {
        String admin = login("0900000001", "admin123");
        byte[] png = { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0 };
        String url = body(mvc.perform(auth(multipart("/api/v1/admin/uploads").file(
                new MockMultipartFile("file", "../../evil.php", "image/png", png)), admin))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.url").value(Matchers.matchesPattern("/uploads/[0-9a-f]{32}\\.png"))))
                .get("url").asText();
        mvc.perform(get(url)).andExpect(status().isOk());

        mvc.perform(auth(multipart("/api/v1/admin/uploads").file(
                new MockMultipartFile("file", "a.png", "image/png", "<?php echo 1;".getBytes())), admin))
                .andExpect(status().isUnsupportedMediaType()).andExpect(jsonPath("$.code").value("UNSUPPORTED_IMAGE_TYPE"));
        byte[] big = new byte[2 * 1024 * 1024 + 10];
        System.arraycopy(png, 0, big, 0, png.length);
        mvc.perform(auth(multipart("/api/v1/admin/uploads").file(new MockMultipartFile("file", "b.png", "image/png", big)),
                admin)).andExpect(status().isPayloadTooLarge());
        mvc.perform(multipart("/api/v1/admin/uploads").file(new MockMultipartFile("file", "a.png", "image/png", png)))
                .andExpect(status().isUnauthorized());
    }

    // ---------- helpers ----------

    private String login(String phone, String password) throws Exception {
        return body(send(post("/api/v1/auth/login"), "{\"phone\":\"" + phone + "\",\"password\":\"" + password + "\"}")
                .andExpect(status().isOk())).get("token").asText();
    }

    private String createCart(String token, String store, String fulfillment) throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/beverage/carts");
        return body(send(token == null ? req : auth(req, token),
                "{\"store_id\":\"" + store + "\",\"fulfillment_type\":\"" + fulfillment + "\",\"session_id\":\"v2-test\"}")
                .andExpect(status().isCreated())).get("id").asText();
    }

    private void addItem(String cart, String product, String size, int qty, String token) throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/beverage/carts/" + cart + "/items");
        send(token == null ? req : auth(req, token),
                "{\"product_id\":\"" + product + "\",\"size\":\"" + size + "\",\"quantity\":" + qty + "}")
                .andExpect(status().isOk());
    }

    private ResultActions promo(String cart, String code, String token) throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/beverage/carts/" + cart + "/promotion");
        return send(token == null ? req : auth(req, token), "{\"code\":\"" + code + "\"}");
    }

    private ResultActions advance(String orderId) throws Exception {
        return mvc.perform(post("/api/v1/admin/orders/" + orderId + "/advance").header("X-Admin-Key", ADMIN_KEY));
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

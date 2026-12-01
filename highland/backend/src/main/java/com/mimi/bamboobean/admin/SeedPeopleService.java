package com.mimi.bamboobean.admin;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AppUser.Role;
import com.mimi.bamboobean.auth.AuthService;
import com.mimi.bamboobean.catalog.CatalogRepositories.ProductRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.StoreRepository;
import com.mimi.bamboobean.catalog.DeliveryService;
import com.mimi.bamboobean.catalog.DeliveryService.DeliveryQuote;
import com.mimi.bamboobean.catalog.Product;
import com.mimi.bamboobean.catalog.ProductSize;
import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.delivery.DeliveryStore;
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.review.ReviewService;
import com.mimi.bamboobean.settings.SettingsService;

import jakarta.persistence.EntityManager;

/**
 * Seed tài khoản (admin, 5 shipper, 3 khách), cấu hình, đơn mẫu đã hoàn tất, đánh giá và điểm thành viên.
 * Chạy sau khi catalog + khuyến mãi đã được lưu (cùng transaction).
 */
@Service
public class SeedPeopleService {

    private record Line(String product, String size, int qty) {
    }

    private record Sample(int daysAgo, int hour, int user, String store, String address, Double lat, Double lng,
            List<Line> lines, String promo, int shipper, Integer stars, String comment, Integer shipperStars,
            String shipperComment, boolean cancelled) {
        boolean delivery() {
            return address != null;
        }
    }

    private static final String[][] SHIPPERS = {
            { "Nguyễn Văn Tài", "0900000101", "Honda Wave Alpha", "59P1-123.45", "4.9", "10.7765", "106.7010" },
            { "Trần Quốc Bảo", "0900000102", "Yamaha Exciter", "59X1-678.90", "4.8", "10.7820", "106.6900" },
            { "Lê Hoàng Phúc", "0900000103", "Honda Vision", "59C2-345.67", "4.7", "10.8010", "106.7130" },
            { "Phạm Minh Khang", "0900000104", "Honda Air Blade", "59H1-246.80", "4.9", "10.7740", "106.6650" },
            { "Võ Thanh Sơn", "0900000105", "Yamaha Janus", "59E1-135.79", "4.6", "10.8480", "106.7700" } };

    private static final String[][] CUSTOMERS = {
            { "Nguyễn Minh Anh", "0900000201", "minhanh@example.com" },
            { "Trần Quốc Huy", "0900000202", "quochuy@example.com" },
            { "Lê Thu Hà", "0900000203", "thuha@example.com" } };

    private static final List<Sample> SAMPLES = List.of(
            new Sample(12, 8, 0, "bb-nguyen-hue", null, null, null,
                    List.of(new Line("ca-phe-sua-da", "M", 2), new Line("banh-chuoi", "STD", 1)), null, 0, 5,
                    "Cà phê phin đậm vị, lên món nhanh.", null, null, false),
            new Sample(11, 12, 1, "bb-ly-thuong-kiet", "ĐH Bách Khoa, 268 Lý Thường Kiệt, Quận 10", 10.7721, 106.6578,
                    List.of(new Line("tra-dao-thach", "M", 2)), null, 3, 4, "Trà ngon, thạch hơi ít.", 5,
                    "Shipper thân thiện.", false),
            new Sample(9, 15, 0, "bb-pasteur", "10 Nguyễn Thị Minh Khai, Quận 1", 10.7830, 106.6980,
                    List.of(new Line("latte-da", "M", 1), new Line("tiramisu", "STD", 1)), null, 1, 5,
                    "Tiramisu rất ngon.", 5, "Giao nhanh, đóng gói cẩn thận.", false),
            new Sample(8, 9, 2, "bb-thao-dien", null, null, null,
                    List.of(new Line("ca-phe-muoi-da", "M", 1), new Line("banh-croissant", "STD", 1)), null, 0, null,
                    null, null, null, false),
            new Sample(7, 18, 0, "bb-nguyen-hue", "72 Lê Thánh Tôn, Quận 1", 10.7782, 106.7020,
                    List.of(new Line("ca-phe-kem-sua", "L", 2), new Line("da-xay-tra-xanh", "M", 1)), "BBSANDBOX5", 0,
                    4, "Đá xay mát lạnh, giá ổn.", 4, null, false),
            new Sample(6, 13, 1, "bb-dien-bien-phu", null, null, null,
                    List.of(new Line("matcha-latte-da", "M", 2)), null, 2, null, null, null, null, false),
            new Sample(5, 20, 0, "bb-landmark-81", "Vinhomes Central Park, 208 Nguyễn Hữu Cảnh, Bình Thạnh", 10.7960,
                    106.7190, List.of(new Line("nuoc-ep-cam", "M", 2), new Line("nuoc-ep-dua", "M", 1)), null, 2, 5,
                    "Nước ép tươi, sinh tố bơ béo.", 5, "Rất lịch sự.", false),
            new Sample(3, 10, 2, "bb-quang-trung", null, null, null,
                    List.of(new Line("ca-phe-den-da", "S", 1), new Line("bac-xiu-da", "M", 1)), null, 0, null, null,
                    null, null, false),
            new Sample(2, 16, 0, "bb-nguyen-hue", null, null, null, List.of(new Line("tra-sen-hat-sen", "L", 3)),
                    "TRAME", 0, 5, "Trà hạt sen thơm, uống rất hợp khẩu vị.", null, null, false),
            new Sample(1, 11, 1, "bb-pasteur", "Tòa nhà Bitexco, 2 Hải Triều, Quận 1", 10.7716, 106.7044,
                    List.of(new Line("caramel-macchiato-da", "L", 2)), "FREESHIP", 1, 3, "Hơi ngọt so với mình.", 4,
                    null, false),
            new Sample(4, 19, 0, "bb-nguyen-hue", null, null, null, List.of(new Line("da-xay-socola", "M", 1)), null,
                    0, null, null, null, null, true));

    private final JdbcTemplate jdbc;
    private final AuthService auth;
    private final SettingsService settings;
    private final LoyaltyService loyalty;
    private final ReviewService reviews;
    private final DeliveryService deliveryService;
    private final DeliveryStore deliveryStore;
    private final EntityManager em;
    private final StoreRepository stores;
    private final ProductRepository products;
    private final SandboxProperties props;

    public SeedPeopleService(JdbcTemplate jdbc, AuthService auth, SettingsService settings, LoyaltyService loyalty,
            ReviewService reviews, DeliveryService deliveryService, DeliveryStore deliveryStore, EntityManager em,
            StoreRepository stores, ProductRepository products, SandboxProperties props) {
        this.jdbc = jdbc;
        this.auth = auth;
        this.settings = settings;
        this.loyalty = loyalty;
        this.reviews = reviews;
        this.deliveryService = deliveryService;
        this.deliveryStore = deliveryStore;
        this.em = em;
        this.stores = stores;
        this.products = products;
        this.props = props;
    }

    @Transactional
    public void seed() {
        em.flush();
        settings.resetDefaults();

        auth.createUser("Quản trị viên Bamboo Bean Sandbox", "0900000001", "admin@bamboobean-sandbox.local", "admin123",
                Role.ADMIN, "/images/avatars/admin-1.jpg");

        List<AppUser> shippers = new ArrayList<>();
        Instant now = Instant.now();
        for (int i = 0; i < SHIPPERS.length; i++) {
            String[] s = SHIPPERS[i];
            AppUser u = auth.createUser(s[0], s[1], null, "shipper123", Role.SHIPPER,
                    "/images/avatars/shipper-" + (i + 1) + ".jpg");
            jdbc.update("INSERT INTO shipper (user_id, vehicle_type, plate_number, rating, latitude, longitude, online,"
                    + " location_updated_at) VALUES (?,?,?,?,?,?,TRUE,?)", u.id(), s[2], s[3], Double.parseDouble(s[4]),
                    Double.parseDouble(s[5]), Double.parseDouble(s[6]), Jx.ts(now));
            shippers.add(u);
        }

        // 10 tai khoan quan 0900000301..310 / store123, moi tai khoan gan mot cua hang (theo id tang dan).
        List<Store> allStores = stores.findAllByOrderByIdAsc();
        for (int i = 0; i < Math.min(10, allStores.size()); i++) {
            Store st = allStores.get(i);
            auth.createUser("Quản lý " + st.getName(), String.format("09000003%02d", i + 1), null, "store123",
                    Role.STORE, null, st.getId());
        }

        List<AppUser> customers = new ArrayList<>();
        for (int i = 0; i < CUSTOMERS.length; i++) {
            String[] c = CUSTOMERS[i];
            customers.add(auth.createUser(c[0], c[1], c[2], "user123", Role.CUSTOMER,
                    i == 0 ? "/images/avatars/customer-1.jpg" : null));
        }
        AppUser main = customers.getFirst();
        loyalty.add(main.id(), 900, "Quà chào mừng thành viên mới", null, null, now.minusSeconds(13L * 86400));
        addAddress(main, "Nhà", "25 Nguyễn Huệ, Phường Bến Nghé, Quận 1", 10.7743, 106.7030, true);
        addAddress(main, "Công ty", "Tòa nhà Bitexco, 2 Hải Triều, Quận 1", 10.7716, 106.7044, false);
        addAddress(main, "Trường học", "ĐH Bách Khoa, 268 Lý Thường Kiệt, Quận 10", 10.7721, 106.6578, false);

        int n = 0;
        for (Sample s : SAMPLES) {
            insertOrder(s, ++n, customers.get(s.user()), shippers.get(s.shipper()));
        }
        reviews.refreshShipperRatings();
    }

    private void addAddress(AppUser u, String label, String line, double lat, double lng, boolean def) {
        jdbc.update("INSERT INTO user_address (id, user_id, label, address_line, latitude, longitude, receiver_name,"
                + " receiver_phone, is_default, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)", UUID.randomUUID(), u.id(),
                label, line, lat, lng, u.name(), u.phone(), def, Jx.ts(Instant.now()));
    }

    private void insertOrder(Sample s, int seq, AppUser customer, AppUser shipper) {
        var zone = props.zoneId();
        ZonedDateTime created = LocalDate.now(zone).minusDays(s.daysAgo()).atTime(s.hour(), 10).atZone(zone);
        Store store = stores.findById(s.store()).orElseThrow();
        UUID orderId = UUID.randomUUID();
        String code = created.format(java.time.format.DateTimeFormatter.ofPattern("ddMMyy")) + "-DEM"
                + String.format("%04d", seq);

        long subtotal = 0;
        List<Object[]> items = new ArrayList<>();
        long teaTotal = 0;
        int pos = 0;
        for (Line l : s.lines()) {
            Product p = products.findById(l.product()).orElseThrow();
            ProductSize size = p.getSizes().stream().filter(x -> x.getCode().equals(l.size())).findFirst().orElseThrow();
            long lineTotal = size.getPrice() * l.qty();
            subtotal += lineTotal;
            if (p.getCategory().getId().equals("tra-trai-cay")) {
                teaTotal += lineTotal;
            }
            items.add(new Object[] { UUID.randomUUID(), orderId, pos++, p.getId(), p.getName(), size.getCode(),
                    size.getLabel(), size.getPrice(), l.qty(), lineTotal });
        }
        DeliveryQuote quote = s.delivery() ? deliveryService.quoteOffline(store, s.lat(), s.lng()) : null;
        long fee = quote == null ? 0 : quote.fee();
        long discount = switch (s.promo() == null ? "" : s.promo()) {
            case "BBSANDBOX5" -> subtotal * 5 / 100;
            case "TRAME" -> teaTotal * 15 / 100;
            case "FREESHIP" -> Math.min(fee, 30_000);
            default -> 0;
        };
        long total = subtotal - discount + fee;
        String status = s.cancelled() ? "CANCELLED" : "COMPLETED";
        String pay = s.cancelled() ? "REFUND_PENDING" : "PAID";

        Instant t0 = created.toInstant();
        Instant tConfirm = t0.plusSeconds(60);
        Instant tPrep = t0.plusSeconds(180);
        Instant tReady = t0.plusSeconds(600);
        Instant tPick = t0.plusSeconds(900);
        Instant tDone = t0.plusSeconds(1800);
        Instant tLast = s.cancelled() ? tConfirm.plusSeconds(120) : tDone;

        jdbc.update("INSERT INTO orders (id, code, session_id, cart_id, store_id, fulfillment_type,"
                + " delivery_address_line, delivery_latitude, delivery_longitude, delivery_distance_km, customer_name,"
                + " customer_phone, subtotal, delivery_fee, discount, total_amount, currency, status, payment_status,"
                + " payment_expires_at, status_updated_at, created_at, updated_at, version, promo_code, user_id,"
                + " delivery_receiver_name, delivery_receiver_phone, delivery_fee_discount)"
                + " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", orderId, code,
                "seed-" + customer.phone(), UUID.randomUUID(), store.getId(), s.delivery() ? "DELIVERY" : "PICKUP",
                s.address(), s.lat(), s.lng(), quote == null ? null : quote.distanceKm(), customer.name(),
                customer.phone(), subtotal, fee, discount, total, "VND", status, pay,
                Jx.ts(t0.plusSeconds(900)), Jx.ts(tLast), Jx.ts(t0), Jx.ts(tLast), 0L, s.promo(), customer.id(),
                s.delivery() ? customer.name() : null, s.delivery() ? customer.phone() : null, 0L);
        for (Object[] it : items) {
            jdbc.update("INSERT INTO order_item (id, order_id, position, product_id, product_name, size_code,"
                    + " size_label, unit_price, quantity, line_total) VALUES (?,?,?,?,?,?,?,?,?,?)", it);
        }
        history(orderId, "PENDING_PAYMENT", "Đã tạo đơn, chờ thanh toán", t0);
        history(orderId, "CONFIRMED", "Thanh toán thành công", tConfirm);
        if (s.cancelled()) {
            history(orderId, "CANCELLED", "Khách hủy đơn: đổi ý", tLast);
        } else {
            history(orderId, "PREPARING", null, tPrep);
            history(orderId, "READY_FOR_PICKUP", null, tReady);
            if (s.delivery()) {
                history(orderId, "DELIVERING", "Shipper đã lấy hàng", tPick);
            }
            history(orderId, "COMPLETED", null, tDone);
        }

        if (s.delivery() && !s.cancelled()) {
            double km = quote.distanceKm();
            jdbc.update("INSERT INTO delivery (order_id, status, shipper_id, assigned_at, picked_up_at, delivered_at,"
                    + " distance_km, eta_minutes, shipping_fee, shipper_pay, auto_assigned, created_at)"
                    + " VALUES (?,?,?,?,?,?,?,?,?,?,TRUE,?)", orderId, "DELIVERED", shipper.id(), Jx.ts(tReady),
                    Jx.ts(tPick), Jx.ts(tDone), km, DeliveryStore.etaMinutes(km), fee, deliveryStore.shipperPay(km),
                    Jx.ts(t0));
        }
        if (!s.cancelled()) {
            loyalty.add(customer.id(), (int) (subtotal / 1000), "Tích điểm đơn " + code, orderId, code, tDone);
            if (s.promo() != null) {
                jdbc.update("UPDATE promotion SET used_count = used_count + 1 WHERE code = ?", s.promo());
            }
        }
        if (s.stars() != null) {
            jdbc.update("INSERT INTO review (id, order_id, user_id, stars, comment_text, shipper_stars,"
                    + " shipper_comment, created_at) VALUES (?,?,?,?,?,?,?,?)", UUID.randomUUID(), orderId,
                    customer.id(), s.stars(), s.comment(), s.delivery() ? s.shipperStars() : null,
                    s.delivery() ? s.shipperComment() : null, Jx.ts(tDone.plusSeconds(7200)));
        }
    }

    private void history(UUID orderId, String status, String note, Instant at) {
        jdbc.update("INSERT INTO order_status_history (order_id, status, note, created_at) VALUES (?,?,?,?)", orderId,
                status, note, Jx.ts(at));
    }
}

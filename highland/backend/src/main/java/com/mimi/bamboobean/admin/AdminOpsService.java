package com.mimi.bamboobean.admin;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AppUser.Role;
import com.mimi.bamboobean.auth.AuthService;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.loyalty.LoyaltyService.Tier;
import com.mimi.bamboobean.me.AddressService;
import com.mimi.bamboobean.order.OrderService;
import com.mimi.bamboobean.order.OrderStatus;

/** Shipper, khach hang va dashboard cho admin. */
@Service
@Transactional
public class AdminOpsService {

    private final JdbcTemplate jdbc;
    private final AuthService auth;
    private final AddressService addresses;
    private final OrderService orders;
    private final SandboxProperties props;
    private final Clock clock;

    public AdminOpsService(JdbcTemplate jdbc, AuthService auth, AddressService addresses, OrderService orders,
            SandboxProperties props, Clock clock) {
        this.jdbc = jdbc;
        this.auth = auth;
        this.addresses = addresses;
        this.orders = orders;
        this.props = props;
        this.clock = clock;
    }

    // ================= shippers =================

    private static final String SHIPPER_SQL = "SELECT u.id, u.name, u.phone, u.avatar_url, u.active, s.vehicle_type,"
            + " s.plate_number, s.rating, s.latitude, s.longitude, s.online,"
            + " (SELECT COUNT(*) FROM delivery d WHERE d.shipper_id = u.id AND d.status = 'DELIVERED'"
            + "   AND d.delivered_at >= ?) AS jobs_today,"
            + " (SELECT COUNT(*) FROM delivery d WHERE d.shipper_id = u.id AND d.status = 'DELIVERED') AS jobs_total"
            + " FROM shipper s JOIN app_user u ON u.id = s.user_id";

    @Transactional(readOnly = true)
    public List<Map<String, Object>> shippers() {
        return jdbc.query(SHIPPER_SQL + " ORDER BY u.name", (rs, i) -> shipperRow(rs), startOfToday());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> shipper(UUID id) {
        return jdbc.query(SHIPPER_SQL + " WHERE u.id = ?", (rs, i) -> shipperRow(rs), startOfToday(), id).stream()
                .findFirst().orElseThrow(() -> ApiException.notFound("SHIPPER_NOT_FOUND", "Khong tim thay shipper."));
    }

    public Map<String, Object> createShipper(JsonNode b) {
        String name = text(b, "name");
        String phone = text(b, "phone");
        String password = text(b, "password");
        if (name == null || phone == null || password == null || password.length() < 6) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Can name, phone, password (>= 6 ky tu).");
        }
        AppUser u = auth.createUser(name, AuthService.normalizePhone(phone), null, password, Role.SHIPPER,
                text(b, "avatar_url"));
        jdbc.update("INSERT INTO shipper (user_id, vehicle_type, plate_number, rating, latitude, longitude, online,"
                + " location_updated_at) VALUES (?,?,?,?,?,?,?,?)", u.id(),
                b.has("vehicle_type") ? text(b, "vehicle_type") : "Xe máy",
                b.has("plate_number") ? text(b, "plate_number") : "", b.path("rating").asDouble(5.0),
                b.has("latitude") ? b.get("latitude").asDouble() : 10.7769,
                b.has("longitude") ? b.get("longitude").asDouble() : 106.7009, b.path("online").asBoolean(false),
                Jx.ts(clock.instant()));
        return shipper(u.id());
    }

    public Map<String, Object> patchShipper(UUID id, JsonNode b) {
        shipper(id);
        if (b.has("name") && text(b, "name") != null) {
            jdbc.update("UPDATE app_user SET name = ? WHERE id = ?", text(b, "name"), id);
        }
        if (b.has("phone") && text(b, "phone") != null) {
            try {
                jdbc.update("UPDATE app_user SET phone = ? WHERE id = ?", AuthService.normalizePhone(text(b, "phone")), id);
            } catch (org.springframework.dao.DuplicateKeyException e) {
                throw ApiException.conflict("PHONE_TAKEN", "So dien thoai da duoc dang ky.");
            }
        }
        if (b.has("password") && text(b, "password") != null) {
            if (text(b, "password").length() < 6) {
                throw ApiException.badRequest("VALIDATION_ERROR", "Mat khau toi thieu 6 ky tu.");
            }
            auth.setPassword(id, text(b, "password"));
        }
        if (b.has("active")) {
            jdbc.update("UPDATE app_user SET active = ? WHERE id = ?", b.get("active").asBoolean(), id);
            if (!b.get("active").asBoolean()) {
                jdbc.update("UPDATE shipper SET online = FALSE WHERE user_id = ?", id);
            }
        }
        if (b.has("online")) {
            jdbc.update("UPDATE shipper SET online = ? WHERE user_id = ?", b.get("online").asBoolean(), id);
        }
        if (b.has("vehicle_type")) {
            jdbc.update("UPDATE shipper SET vehicle_type = ? WHERE user_id = ?", text(b, "vehicle_type"), id);
        }
        if (b.has("plate_number")) {
            jdbc.update("UPDATE shipper SET plate_number = ? WHERE user_id = ?", text(b, "plate_number"), id);
        }
        if (b.has("rating")) {
            jdbc.update("UPDATE shipper SET rating = ? WHERE user_id = ?", b.get("rating").asDouble(), id);
        }
        if (b.has("latitude") && b.has("longitude")) {
            jdbc.update("UPDATE shipper SET latitude = ?, longitude = ?, location_updated_at = ? WHERE user_id = ?",
                    b.get("latitude").asDouble(), b.get("longitude").asDouble(), Jx.ts(clock.instant()), id);
        }
        return shipper(id);
    }

    public void deleteShipper(UUID id) {
        shipper(id);
        Integer jobs = jdbc.queryForObject("SELECT COUNT(*) FROM delivery WHERE shipper_id = ?", Integer.class, id);
        if (jobs != null && jobs > 0) {
            throw ApiException.conflict("IN_USE", "Shipper da co lich su giao hang. Hay chuyen sang active=false.");
        }
        jdbc.update("DELETE FROM auth_session WHERE user_id = ?", id);
        jdbc.update("DELETE FROM shipper WHERE user_id = ?", id);
        jdbc.update("DELETE FROM app_user WHERE id = ?", id);
    }

    private Map<String, Object> shipperRow(java.sql.ResultSet rs) throws java.sql.SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", Jx.uuid(rs, "id"));
        m.put("name", rs.getString("name"));
        m.put("phone", rs.getString("phone"));
        m.put("avatar_url", rs.getString("avatar_url"));
        m.put("vehicle_type", rs.getString("vehicle_type"));
        m.put("plate_number", rs.getString("plate_number"));
        m.put("active", rs.getBoolean("active"));
        m.put("online", rs.getBoolean("online"));
        m.put("latitude", Jx.dbl(rs, "latitude"));
        m.put("longitude", Jx.dbl(rs, "longitude"));
        m.put("rating", rs.getDouble("rating"));
        m.put("jobs_today", rs.getInt("jobs_today"));
        m.put("jobs_total", rs.getInt("jobs_total"));
        return m;
    }

    private Object startOfToday() {
        return Jx.ts(LocalDate.now(clock.withZone(props.zoneId())).atStartOfDay(props.zoneId()).toInstant());
    }

    // ================= customers =================

    @Transactional(readOnly = true)
    public Map<String, Object> customers(String q, int page, int size) {
        int p = Math.max(page, 1);
        int s = Math.min(Math.max(size, 1), 100);
        List<Object> args = new ArrayList<>();
        String where = " WHERE u.role = 'CUSTOMER'";
        if (q != null && !q.isBlank()) {
            where += " AND (UPPER(u.name) LIKE ? OR u.phone LIKE ?)";
            args.add("%" + q.trim().toUpperCase() + "%");
            args.add("%" + q.trim() + "%");
        }
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM app_user u" + where, Integer.class, args.toArray());
        args.add(s);
        args.add((p - 1) * s);
        List<Map<String, Object>> items = jdbc.query("SELECT u.id, u.name, u.phone, u.email, u.created_at,"
                + " (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders_count,"
                + " (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE o.user_id = u.id"
                + "   AND o.status = 'COMPLETED') AS spent,"
                + " (SELECT COALESCE(SUM(l.delta), 0) FROM loyalty_txn l WHERE l.user_id = u.id) AS points,"
                + " (SELECT COALESCE(SUM(l.delta), 0) FROM loyalty_txn l WHERE l.user_id = u.id"
                + "   AND l.reason NOT IN ('REDEEM', 'REDEEM_REVERT')) AS lifetime"
                + " FROM app_user u" + where + " ORDER BY u.created_at DESC LIMIT ? OFFSET ?", (rs, i) -> {
                    int points = rs.getInt("points");
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", Jx.uuid(rs, "id"));
                    m.put("name", rs.getString("name"));
                    m.put("phone", rs.getString("phone"));
                    m.put("email", rs.getString("email"));
                    m.put("tier", Tier.forPoints(rs.getInt("lifetime")).name());
                    m.put("points", points);
                    m.put("orders", rs.getInt("orders_count"));
                    m.put("total_spent", rs.getLong("spent"));
                    m.put("created_at", Jx.inst(rs, "created_at"));
                    return m;
                }, args.toArray());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", items);
        result.put("total", total == null ? 0 : total);
        result.put("page", p);
        result.put("size", s);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> customer(UUID id, LoyaltyService loyalty) {
        AppUser u = auth.findById(id).filter(x -> x.role() == Role.CUSTOMER)
                .orElseThrow(() -> ApiException.notFound("CUSTOMER_NOT_FOUND", "Khong tim thay khach hang."));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("user", u.view());
        m.put("loyalty", loyalty.summary(id));
        m.put("addresses", addresses.list(id));
        m.put("recent_orders", orders.listByUser(id).stream().limit(10).toList());
        return m;
    }

    // ================= dashboard =================

    @Transactional(readOnly = true)
    public Map<String, Object> dashboard(LocalDate from, LocalDate to) {
        var zone = props.zoneId();
        LocalDate end = to != null ? to : LocalDate.now(clock.withZone(zone));
        LocalDate start = from != null ? from : end.minusDays(29);
        if (end.isBefore(start) || start.plusDays(366).isBefore(end)) {
            throw ApiException.badRequest("INVALID_PARAMETER", "Khoang ngay khong hop le (toi da 366 ngay).");
        }
        Object a = Jx.ts(start.atStartOfDay(zone).toInstant());
        Object b = Jx.ts(end.plusDays(1).atStartOfDay(zone).toInstant());

        record O(java.time.Instant at, OrderStatus status, String pay, long total) {
        }
        List<O> rows = jdbc.query("SELECT created_at, status, payment_status, total_amount FROM orders"
                + " WHERE created_at >= ? AND created_at < ?", (rs, i) -> new O(Jx.inst(rs, "created_at"),
                        OrderStatus.valueOf(rs.getString("status")), rs.getString("payment_status"),
                        rs.getLong("total_amount")), a, b);

        Map<OrderStatus, Integer> byStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus s : OrderStatus.values()) {
            byStatus.put(s, 0);
        }
        Map<LocalDate, long[]> perDay = new TreeMap<>();
        for (LocalDate d = start; !d.isAfter(end); d = d.plusDays(1)) {
            perDay.put(d, new long[2]);
        }
        int[] byHour = new int[24];
        long revenue = 0;
        int completed = 0;
        int cancelled = 0;
        int placed = 0;
        for (O o : rows) {
            byStatus.merge(o.status(), 1, Integer::sum);
            boolean isPlaced = o.status() != OrderStatus.PENDING_PAYMENT && !(o.status() == OrderStatus.CANCELLED
                    && List.of("UNPAID", "FAILED", "EXPIRED", "PENDING").contains(o.pay()));
            var local = o.at().atZone(zone);
            if (isPlaced) {
                placed++;
                perDay.get(local.toLocalDate())[1]++;
                byHour[local.getHour()]++;
            }
            if (o.status() == OrderStatus.COMPLETED) {
                completed++;
                revenue += o.total();
                perDay.get(local.toLocalDate())[0] += o.total();
            }
            if (o.status() == OrderStatus.CANCELLED) {
                cancelled++;
            }
        }

        Map<String, Object> kpis = new LinkedHashMap<>();
        kpis.put("revenue", revenue);
        kpis.put("orders", placed);
        kpis.put("aov", completed == 0 ? 0 : revenue / completed);
        kpis.put("completed", completed);
        kpis.put("cancelled", cancelled);
        kpis.put("new_customers", jdbc.queryForObject("SELECT COUNT(*) FROM app_user WHERE role = 'CUSTOMER'"
                + " AND created_at >= ? AND created_at < ?", Integer.class, a, b));
        kpis.put("active_shippers", jdbc.queryForObject("SELECT COUNT(*) FROM shipper s JOIN app_user u ON u.id = s.user_id"
                + " WHERE s.online = TRUE AND u.active = TRUE", Integer.class));

        List<Map<String, Object>> days = new ArrayList<>();
        perDay.forEach((d, v) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("date", d.toString());
            m.put("revenue", v[0]);
            m.put("orders", v[1]);
            days.add(m);
        });
        Map<String, Integer> statusMap = new LinkedHashMap<>();
        byStatus.forEach((k, v) -> statusMap.put(k.name(), v));
        List<Map<String, Object>> hours = new ArrayList<>();
        for (int h = 0; h < 24; h++) {
            hours.add(Map.of("hour", h, "orders", byHour[h]));
        }

        String done = " o.status = 'COMPLETED' AND o.created_at >= ? AND o.created_at < ?";
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("kpis", kpis);
        result.put("revenue_per_day", days);
        result.put("orders_by_status", statusMap);
        result.put("orders_by_hour", hours);
        result.put("top_products", jdbc.query("SELECT i.product_id, i.product_name, SUM(i.quantity) AS qty,"
                + " SUM(i.line_total) AS rev FROM order_item i JOIN orders o ON o.id = i.order_id WHERE" + done
                + " GROUP BY i.product_id, i.product_name ORDER BY qty DESC, rev DESC LIMIT 10", (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("product_id", rs.getString("product_id"));
                    m.put("name", rs.getString("product_name"));
                    m.put("quantity", rs.getLong("qty"));
                    m.put("revenue", rs.getLong("rev"));
                    return m;
                }, a, b));
        result.put("revenue_by_store", jdbc.query("SELECT s.id, s.name, SUM(o.total_amount) AS rev FROM orders o"
                + " JOIN store s ON s.id = o.store_id WHERE" + done + " GROUP BY s.id, s.name ORDER BY rev DESC",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("store_id", rs.getString("id"));
                    m.put("name", rs.getString("name"));
                    m.put("revenue", rs.getLong("rev"));
                    return m;
                }, a, b));
        result.put("revenue_by_category", jdbc.query("SELECT c.id, c.name, SUM(i.line_total) AS rev FROM order_item i"
                + " JOIN orders o ON o.id = i.order_id JOIN product p ON p.id = i.product_id"
                + " JOIN category c ON c.id = p.category_id WHERE" + done + " GROUP BY c.id, c.name ORDER BY rev DESC",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("category_id", rs.getString("id"));
                    m.put("name", rs.getString("name"));
                    m.put("revenue", rs.getLong("rev"));
                    return m;
                }, a, b));
        result.put("promo_usage", jdbc.query("SELECT o.promo_code, COUNT(*) AS used, SUM(o.discount) AS disc"
                + " FROM orders o WHERE o.promo_code IS NOT NULL AND o.status NOT IN ('PENDING_PAYMENT', 'CANCELLED')"
                + " AND o.created_at >= ? AND o.created_at < ? GROUP BY o.promo_code ORDER BY used DESC", (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("code", rs.getString("promo_code"));
                    m.put("used", rs.getInt("used"));
                    m.put("discount_total", rs.getLong("disc"));
                    return m;
                }, a, b));
        return result;
    }

    private static String text(JsonNode b, String f) {
        JsonNode n = b.get(f);
        return n == null || n.isNull() || n.asText().isBlank() ? null : n.asText().trim();
    }
}

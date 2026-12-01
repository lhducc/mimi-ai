package com.mimi.bamboobean.delivery;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.bamboobean.routing.RoutingService;
import com.mimi.bamboobean.routing.RoutingService.RouteResult;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.order.BeverageOrder;
import com.mimi.bamboobean.settings.SettingsService;

/** Truy cap bang delivery / shipper va dung DTO giao hang (doc/ghi don gian bang JDBC). */
@Component
public class DeliveryStore {

    public record ShipperDto(UUID id, String name, String phone, String avatarUrl, String vehicleType,
            String plateNumber, double rating, Double latitude, Double longitude, boolean online) {
    }

    public record PickupDto(String storeId, String storeName, double latitude, double longitude) {
    }

    public record DropoffDto(String addressLine, Double latitude, Double longitude, String receiverName,
            String receiverPhone, String note) {
    }

    public record DeliveryDto(String status, ShipperDto shipper, Instant assignedAt, Instant pickedUpAt,
            Instant deliveredAt, Double distanceKm, Integer etaMinutes, long shippingFee, String failureReason,
            boolean autoAssigned, PickupDto pickup, DropoffDto dropoff) {
    }

    /** Hang trong bang delivery. */
    public record Row(UUID orderId, String status, UUID shipperId, Instant assignedAt, Instant pickedUpAt,
            Instant deliveredAt, Double distanceKm, Integer etaMinutes, long shippingFee, long shipperPay,
            String failureReason, boolean autoAssigned, Instant createdAt) {
    }

    static final RowMapper<Row> ROW = (rs, i) -> new Row(Jx.uuid(rs, "order_id"), rs.getString("status"),
            Jx.uuid(rs, "shipper_id"), Jx.inst(rs, "assigned_at"), Jx.inst(rs, "picked_up_at"),
            Jx.inst(rs, "delivered_at"), Jx.dbl(rs, "distance_km"), Jx.integer(rs, "eta_minutes"),
            rs.getLong("shipping_fee"), rs.getLong("shipper_pay"), rs.getString("failure_reason"),
            rs.getBoolean("auto_assigned"), Jx.inst(rs, "created_at"));

    private static final String SHIPPER_SQL = "SELECT u.id, u.name, u.phone, u.avatar_url, s.vehicle_type,"
            + " s.plate_number, s.rating, s.latitude, s.longitude, s.online FROM shipper s"
            + " JOIN app_user u ON u.id = s.user_id";

    static final RowMapper<ShipperDto> SHIPPER = (rs, i) -> new ShipperDto(Jx.uuid(rs, "id"), rs.getString("name"),
            rs.getString("phone"), rs.getString("avatar_url"), rs.getString("vehicle_type"),
            rs.getString("plate_number"), rs.getDouble("rating"), Jx.dbl(rs, "latitude"), Jx.dbl(rs, "longitude"),
            rs.getBoolean("online"));

    private final JdbcTemplate jdbc;
    private final SettingsService settings;
    private final Clock clock;
    private final RoutingService routing;
    private final ObjectMapper json;

    public DeliveryStore(JdbcTemplate jdbc, SettingsService settings, Clock clock, RoutingService routing,
            ObjectMapper json) {
        this.jdbc = jdbc;
        this.settings = settings;
        this.clock = clock;
        this.routing = routing;
        this.json = json;
    }

    /** Duong di da luu cho don (null neu chua co, vd don seed cu). */
    public RouteResult savedRoute(UUID orderId) {
        return jdbc.query("SELECT route_json, route_duration_minutes, route_source, distance_km FROM delivery"
                + " WHERE order_id = ?", (rs, i) -> {
                    String js = rs.getString("route_json");
                    if (js == null) {
                        return null;
                    }
                    try {
                        return new RouteResult(rs.getDouble("distance_km"), rs.getInt("route_duration_minutes"),
                                rs.getString("route_source"), json.readValue(js, new TypeReference<List<double[]>>() {
                                }));
                    } catch (JsonProcessingException e) {
                        return null;
                    }
                }, orderId).stream().filter(java.util.Objects::nonNull).findFirst().orElse(null);
    }

    public void saveRoute(UUID orderId, RouteResult r) {
        try {
            jdbc.update("UPDATE delivery SET route_json = ?, route_duration_minutes = ?, route_source = ?"
                    + " WHERE order_id = ?", json.writeValueAsString(r.points()), r.durationMinutes(), r.source(),
                    orderId);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Thu nhap shipper cho mot don: base + per_km * km, lam tron 500d. */
    public long shipperPay(double distanceKm) {
        double raw = settings.lng("shipper_base_pay") + settings.lng("shipper_pay_per_km") * distanceKm;
        return Math.round(raw / 500.0) * 500;
    }

    public static int etaMinutes(double distanceKm) {
        return (int) Math.max(8, Math.round(distanceKm / 20.0 * 60) + 8);
    }

    /** Tao ban ghi giao hang UNASSIGNED cho don DELIVERY. */
    public void create(BeverageOrder o) {
        double km = o.getDeliveryDistanceKm() == null ? 0 : o.getDeliveryDistanceKm();
        // Cung toa do voi bao gia trong gio hang nen thuong trung cache, khong goi OSRM lai.
        Store s = o.getStore();
        RouteResult route = routing.route(s.getLatitude(), s.getLongitude(), o.getDeliveryLatitude(),
                o.getDeliveryLongitude());
        jdbc.update("INSERT INTO delivery (order_id, status, distance_km, eta_minutes, shipping_fee, shipper_pay,"
                + " auto_assigned, created_at) VALUES (?,?,?,?,?,?,FALSE,?)", o.getId(), "UNASSIGNED", km,
                Math.max(5, route.durationMinutes()), o.getDeliveryFee() - o.getDeliveryFeeDiscount(), shipperPay(km),
                Jx.ts(clock.instant()));
        saveRoute(o.getId(), route);
    }

    public Row find(UUID orderId) {
        return jdbc.query("SELECT * FROM delivery WHERE order_id = ?", ROW, orderId).stream().findFirst()
                .orElse(null);
    }

    public ShipperDto shipper(UUID id) {
        if (id == null) {
            return null;
        }
        return jdbc.query(SHIPPER_SQL + " WHERE u.id = ?", SHIPPER, id).stream().findFirst().orElse(null);
    }

    public List<ShipperDto> onlineShippers() {
        return jdbc.query(SHIPPER_SQL + " WHERE s.online = TRUE AND u.active = TRUE", SHIPPER);
    }

    public int activeJobs(UUID shipperId) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM delivery WHERE shipper_id = ?"
                + " AND status IN ('ASSIGNED', 'PICKED_UP')", Integer.class, shipperId);
        return n == null ? 0 : n;
    }

    public DeliveryDto view(BeverageOrder o) {
        Row r = find(o.getId());
        if (r == null) {
            return null;
        }
        Store s = o.getStore();
        return new DeliveryDto(r.status(), shipper(r.shipperId()), r.assignedAt(), r.pickedUpAt(), r.deliveredAt(),
                r.distanceKm(), r.etaMinutes(), r.shippingFee(), r.failureReason(), r.autoAssigned(),
                new PickupDto(s.getId(), s.getName(), s.getLatitude(), s.getLongitude()),
                new DropoffDto(o.getDeliveryAddressLine(), o.getDeliveryLatitude(), o.getDeliveryLongitude(),
                        o.getDeliveryReceiverName() != null ? o.getDeliveryReceiverName() : o.getCustomerName(),
                        o.getDeliveryReceiverPhone() != null ? o.getDeliveryReceiverPhone() : o.getCustomerPhone(),
                        o.getDeliveryNote()));
    }
}

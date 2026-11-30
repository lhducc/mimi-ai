package com.mimi.bamboobean.delivery;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;

import io.swagger.v3.oas.annotations.media.Schema;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.delivery.DeliveryStore.DeliveryDto;
import com.mimi.bamboobean.delivery.DeliveryStore.Row;
import com.mimi.bamboobean.delivery.DeliveryStore.ShipperDto;
import com.mimi.bamboobean.notification.NotificationService;
import com.mimi.bamboobean.order.BeverageOrder;
import com.mimi.bamboobean.order.OrderDtos.OrderDto;
import com.mimi.bamboobean.order.OrderLifecycle.OrderStatusChanged;
import com.mimi.bamboobean.order.OrderRepository;
import com.mimi.bamboobean.order.OrderService;
import com.mimi.bamboobean.order.OrderStatus;
import com.mimi.bamboobean.routing.RouteGeometry;
import com.mimi.bamboobean.routing.RoutingService;
import com.mimi.bamboobean.routing.RoutingService.RouteResult;

/** Vong doi giao hang: tu gan shipper gan nhat, viec cua shipper, theo doi, thu nhap. */
@Service
@Transactional
public class ShippingService {

    public static final int MAX_ACTIVE_JOBS = 2;

    private final JdbcTemplate jdbc;
    private final DeliveryStore ds;
    private final OrderService orders;
    private final OrderRepository orderRepo;
    private final SandboxProperties props;
    private final Clock clock;
    private final RoutingService routing;
    private final NotificationService notifications;

    public ShippingService(JdbcTemplate jdbc, DeliveryStore ds, OrderService orders, OrderRepository orderRepo,
            SandboxProperties props, Clock clock, RoutingService routing, NotificationService notifications) {
        this.notifications = notifications;
        this.jdbc = jdbc;
        this.ds = ds;
        this.orders = orders;
        this.orderRepo = orderRepo;
        this.props = props;
        this.clock = clock;
        this.routing = routing;
    }

    public record Customer(String name, String phone) {
    }

    public record Job(UUID orderId, String orderCode, String status, OrderStatus orderStatus, String itemsSummary,
            long total, String paymentStatus, DeliveryDto delivery, Customer customer, long shipperFee,
            Instant createdAt) {
    }

    public record Location(double latitude, double longitude, Instant updatedAt) {
    }

    public record Point(double latitude, double longitude, Instant at) {
    }

    public record Event(String status, String label, Instant at) {
    }

    public record Tracking(UUID orderId, String orderCode, OrderStatus status, DeliveryDto delivery,
            Location shipperLocation, List<Point> path, List<Event> events,
            @Schema(description = "Duong di [[lat,lng],...] tu quan toi khach (toi da 200 diem); null neu khong phai don giao") List<double[]> route,
            @Schema(description = "Phut con lai, tinh theo phan route chua di") Integer etaMinutes,
            @Schema(description = "OSRM | FALLBACK") String routeSource) {
    }

    // ---------- su kien don hang ----------

    @EventListener
    public void onOrderStatus(OrderStatusChanged e) {
        BeverageOrder o = e.order();
        Row row = ds.find(o.getId());
        if (row == null) {
            return;
        }
        if (e.to() == OrderStatus.READY_FOR_PICKUP) {
            autoAssign(o);
        } else if (e.to() == OrderStatus.CANCELLED && List.of("UNASSIGNED", "ASSIGNED", "PICKED_UP").contains(row.status())) {
            jdbc.update("UPDATE delivery SET status = 'FAILED', failure_reason = ? WHERE order_id = ?",
                    "Don hang da bi huy", o.getId());
        }
    }

    /** Gan shipper online, ranh (khong co don dang giao) va gan cua hang nhat. Khong co ai thi giu UNASSIGNED. */
    public boolean autoAssign(BeverageOrder o) {
        Row row = ds.find(o.getId());
        if (row == null || !row.status().equals("UNASSIGNED")) {
            return false;
        }
        var store = o.getStore();
        ShipperDto best = ds.onlineShippers().stream()
                .filter(s -> s.latitude() != null && s.longitude() != null && ds.activeJobs(s.id()) == 0)
                .min(Comparator.comparingDouble(
                        s -> Support.distanceKm(s.latitude(), s.longitude(), store.getLatitude(), store.getLongitude())))
                .orElse(null);
        if (best == null) {
            return false;
        }
        return assignRow(o.getId(), best.id(), true);
    }

    private boolean assignRow(UUID orderId, UUID shipperId, boolean auto) {
        boolean ok = jdbc.update("UPDATE delivery SET status = 'ASSIGNED', shipper_id = ?, assigned_at = ?,"
                + " auto_assigned = ? WHERE order_id = ? AND status IN ('UNASSIGNED', 'ASSIGNED')", shipperId,
                Jx.ts(clock.instant()), auto, orderId) == 1;
        if (ok) {
            notifyShipperAssigned(orderId, shipperId);
        }
        return ok;
    }

    private void notifyShipperAssigned(UUID orderId, UUID shipperId) {
        String name = jdbc.queryForList("SELECT name FROM app_user WHERE id = ?", String.class, shipperId).stream()
                .findFirst().orElse("");
        orderRepo.findById(orderId).ifPresent(o -> notifications.shipperAssigned(o, name));
    }

    // ---------- shipper ----------

    public Map<String, Object> me(UUID shipperId) {
        Instant startOfDay = LocalDate.now(clock.withZone(props.zoneId())).atStartOfDay(props.zoneId()).toInstant();
        Map<String, Object> today = jdbc.queryForObject("SELECT COUNT(*) AS c, COALESCE(SUM(shipper_pay), 0) AS e,"
                + " COALESCE(SUM(distance_km), 0) AS k FROM delivery WHERE shipper_id = ? AND status = 'DELIVERED'"
                + " AND delivered_at >= ?", (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("delivered", rs.getInt("c"));
                    m.put("earnings", rs.getLong("e"));
                    m.put("distance_km", Support.round1(rs.getDouble("k")));
                    return m;
                }, shipperId, Jx.ts(startOfDay));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("shipper", ds.shipper(shipperId));
        result.put("today", today);
        result.put("active_jobs", jobs(shipperId, "active"));
        return result;
    }

    public ShipperDto setOnline(UUID shipperId, boolean online) {
        if (!online && ds.activeJobs(shipperId) > 0) {
            throw ApiException.conflict("SHIPPER_HAS_ACTIVE_JOBS", "Con don dang giao, chua the tat online.");
        }
        jdbc.update("UPDATE shipper SET online = ? WHERE user_id = ?", online, shipperId);
        return ds.shipper(shipperId);
    }

    public void updateLocation(UUID shipperId, double lat, double lng) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Toa do khong hop le.");
        }
        Instant now = clock.instant();
        jdbc.update("UPDATE shipper SET latitude = ?, longitude = ?, location_updated_at = ? WHERE user_id = ?", lat,
                lng, Jx.ts(now), shipperId);
        for (UUID orderId : jdbc.queryForList("SELECT order_id FROM delivery WHERE shipper_id = ?"
                + " AND status = 'PICKED_UP'", UUID.class, shipperId)) {
            jdbc.update("INSERT INTO delivery_point (order_id, latitude, longitude, recorded_at) VALUES (?,?,?,?)",
                    orderId, lat, lng, Jx.ts(now));
        }
    }

    public List<Job> jobs(UUID shipperId, String scope) {
        String sql;
        Object[] args;
        switch (scope == null ? "active" : scope) {
            case "available" -> {
                sql = "SELECT d.order_id FROM delivery d JOIN orders o ON o.id = d.order_id WHERE d.status = 'UNASSIGNED'"
                        + " AND o.status = 'READY_FOR_PICKUP' ORDER BY o.created_at";
                args = new Object[0];
            }
            case "active" -> {
                sql = "SELECT order_id FROM delivery WHERE shipper_id = ? AND status IN ('ASSIGNED', 'PICKED_UP')"
                        + " ORDER BY assigned_at";
                args = new Object[] { shipperId };
            }
            case "history" -> {
                sql = "SELECT order_id FROM delivery WHERE shipper_id = ? AND status IN ('DELIVERED', 'FAILED')"
                        + " ORDER BY created_at DESC FETCH FIRST 50 ROWS ONLY";
                args = new Object[] { shipperId };
            }
            default -> throw ApiException.badRequest("INVALID_PARAMETER", "scope phai la available, active hoac history.");
        }
        List<Job> list = jdbc.queryForList(sql, UUID.class, args).stream().map(this::job).toList();
        if (scope != null && scope.equals("available")) {
            ShipperDto me = ds.shipper(shipperId);
            if (me != null && me.latitude() != null) {
                return list.stream().sorted(Comparator.comparingDouble(j -> Support.distanceKm(me.latitude(),
                        me.longitude(), j.delivery().pickup().latitude(), j.delivery().pickup().longitude()))).toList();
            }
        }
        return list;
    }

    public Job accept(UUID shipperId, UUID orderId) {
        ShipperDto me = ds.shipper(shipperId);
        if (me == null || !me.online()) {
            throw ApiException.conflict("SHIPPER_OFFLINE", "Hay bat online truoc khi nhan don.");
        }
        if (ds.activeJobs(shipperId) >= MAX_ACTIVE_JOBS) {
            throw ApiException.conflict("MAX_ACTIVE_JOBS", "Moi shipper chi giao toi da " + MAX_ACTIVE_JOBS
                    + " don cung luc.");
        }
        BeverageOrder o = requireOrder(orderId);
        Row row = ds.find(orderId);
        if (row == null || !row.status().equals("UNASSIGNED") || o.getStatus() != OrderStatus.READY_FOR_PICKUP) {
            throw ApiException.conflict("JOB_NOT_AVAILABLE", "Don nay khong con o trang thai cho nhan.");
        }
        if (jdbc.update("UPDATE delivery SET status = 'ASSIGNED', shipper_id = ?, assigned_at = ?, auto_assigned = FALSE"
                + " WHERE order_id = ? AND status = 'UNASSIGNED'", shipperId, Jx.ts(clock.instant()), orderId) != 1) {
            throw ApiException.conflict("JOB_NOT_AVAILABLE", "Don da co shipper khac nhan.");
        }
        notifyShipperAssigned(orderId, shipperId);
        return job(orderId);
    }

    public Job pickup(UUID shipperId, UUID orderId) {
        Row row = requireMine(shipperId, orderId, "ASSIGNED");
        BeverageOrder o = requireOrder(orderId);
        if (o.getStatus() != OrderStatus.READY_FOR_PICKUP) {
            throw ApiException.conflict("ORDER_NOT_READY", "Cua hang chua pha che xong, chua the lay hang.");
        }
        jdbc.update("UPDATE delivery SET status = 'PICKED_UP', picked_up_at = ? WHERE order_id = ?",
                Jx.ts(clock.instant()), row.orderId());
        orders.moveTo(orderId, OrderStatus.DELIVERING, "Shipper da lay hang");
        return job(orderId);
    }

    public Job deliver(UUID shipperId, UUID orderId, Boolean codCollected) {
        Row row = requireMine(shipperId, orderId, "PICKED_UP");
        jdbc.update("UPDATE delivery SET status = 'DELIVERED', delivered_at = ? WHERE order_id = ?",
                Jx.ts(clock.instant()), row.orderId());
        orders.moveTo(orderId, OrderStatus.COMPLETED, "Shipper da giao hang");
        return job(orderId);
    }

    public Job fail(UUID shipperId, UUID orderId, String reason) {
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Can nhap ly do giao that bai.");
        }
        Row row = ds.find(orderId);
        if (row == null || !shipperId.equals(row.shipperId()) || !List.of("ASSIGNED", "PICKED_UP").contains(row.status())) {
            throw ApiException.conflict("JOB_INVALID_STATE", "Khong the bao that bai cho don nay.");
        }
        jdbc.update("UPDATE delivery SET status = 'FAILED', failure_reason = ? WHERE order_id = ?", reason.trim(),
                orderId);
        orders.markRefundPending(orderId);
        orders.moveTo(orderId, OrderStatus.CANCELLED, "Giao that bai: " + reason.trim());
        return job(orderId);
    }

    private Row requireMine(UUID shipperId, UUID orderId, String expectedStatus) {
        Row row = ds.find(orderId);
        if (row == null || !shipperId.equals(row.shipperId())) {
            throw ApiException.notFound("JOB_NOT_FOUND", "Khong tim thay viec giao hang cua ban.");
        }
        if (!row.status().equals(expectedStatus)) {
            throw ApiException.conflict("JOB_INVALID_STATE",
                    "Viec giao dang o trang thai " + row.status() + ", can " + expectedStatus + ".");
        }
        return row;
    }

    public Map<String, Object> earnings(UUID shipperId, LocalDate from, LocalDate to) {
        ZoneId zone = props.zoneId();
        LocalDate end = to != null ? to : LocalDate.now(clock.withZone(zone));
        LocalDate start = from != null ? from : end.minusDays(29);
        List<Map<String, Object>> perJob = new ArrayList<>();
        Map<LocalDate, long[]> perDay = new TreeMap<>();
        long total = 0;
        var rows = jdbc.query("SELECT d.order_id, o.code, d.delivered_at, d.shipper_pay, d.distance_km FROM delivery d"
                + " JOIN orders o ON o.id = d.order_id WHERE d.shipper_id = ? AND d.status = 'DELIVERED'"
                + " AND d.delivered_at >= ? AND d.delivered_at < ? ORDER BY d.delivered_at DESC", (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("order_code", rs.getString("code"));
                    m.put("delivered_at", Jx.inst(rs, "delivered_at"));
                    m.put("fee", rs.getLong("shipper_pay"));
                    m.put("distance_km", Support.round1(rs.getDouble("distance_km")));
                    return m;
                }, shipperId, Jx.ts(start.atStartOfDay(zone).toInstant()),
                Jx.ts(end.plusDays(1).atStartOfDay(zone).toInstant()));
        for (Map<String, Object> m : rows) {
            perJob.add(m);
            long fee = (Long) m.get("fee");
            total += fee;
            LocalDate day = ((Instant) m.get("delivered_at")).atZone(zone).toLocalDate();
            long[] agg = perDay.computeIfAbsent(day, k -> new long[2]);
            agg[0]++;
            agg[1] += fee;
        }
        List<Map<String, Object>> days = perDay.entrySet().stream().map(e -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("date", e.getKey().toString());
            m.put("jobs", e.getValue()[0]);
            m.put("earnings", e.getValue()[1]);
            return m;
        }).collect(Collectors.toList());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", total);
        result.put("jobs", perJob.size());
        result.put("per_day", days);
        result.put("per_job", perJob);
        return result;
    }

    // ---------- admin ----------

    public OrderDto assignByAdmin(UUID orderId, UUID shipperId) {
        BeverageOrder o = requireOrder(orderId);
        Row row = ds.find(orderId);
        if (row == null) {
            throw ApiException.conflict("NOT_A_DELIVERY_ORDER", "Don tu den lay khong can shipper.");
        }
        if (!List.of("UNASSIGNED", "ASSIGNED").contains(row.status())
                || List.of(OrderStatus.PENDING_PAYMENT, OrderStatus.COMPLETED, OrderStatus.CANCELLED).contains(o.getStatus())) {
            throw ApiException.conflict("JOB_INVALID_STATE", "Khong the gan shipper o trang thai hien tai.");
        }
        ShipperDto s = ds.shipper(shipperId);
        if (s == null) {
            throw ApiException.notFound("SHIPPER_NOT_FOUND", "Khong tim thay shipper.");
        }
        int active = ds.activeJobs(shipperId) - (shipperId.equals(row.shipperId()) ? 1 : 0);
        if (active >= MAX_ACTIVE_JOBS) {
            throw ApiException.conflict("MAX_ACTIVE_JOBS", "Shipper dang giao toi da " + MAX_ACTIVE_JOBS + " don.");
        }
        assignRow(orderId, shipperId, false);
        return orders.dto(o);
    }

    /** Demo: thay shipper bam "da lay hang" / "da giao". */
    public OrderDto simulate(UUID orderId, String action) {
        BeverageOrder o = requireOrder(orderId);
        Row row = ds.find(orderId);
        if (row == null) {
            throw ApiException.conflict("NOT_A_DELIVERY_ORDER", "Don tu den lay khong co shipper.");
        }
        if (action == null || !List.of("pickup", "deliver").contains(action)) {
            throw ApiException.badRequest("INVALID_PARAMETER", "action phai la pickup hoac deliver.");
        }
        if (row.status().equals("UNASSIGNED")) {
            if (o.getStatus() != OrderStatus.READY_FOR_PICKUP || !autoAssign(o)) {
                throw ApiException.conflict("NO_SHIPPER_AVAILABLE", "Chua co shipper nao duoc gan cho don nay.");
            }
            row = ds.find(orderId);
        }
        UUID sid = row.shipperId();
        if (action.equals("pickup")) {
            pickup(sid, orderId);
        } else {
            if (row.status().equals("ASSIGNED")) {
                pickup(sid, orderId);
            }
            deliver(sid, orderId, null);
        }
        return orders.dto(requireOrder(orderId));
    }

    /** Admin "advance": don giao hang o READY/DELIVERING thi mo phong shipper, con lai theo state machine. */
    public OrderDto advance(UUID orderId) {
        BeverageOrder o = requireOrder(orderId);
        if (ds.find(orderId) != null) {
            if (o.getStatus() == OrderStatus.READY_FOR_PICKUP) {
                return simulate(orderId, "pickup");
            }
            if (o.getStatus() == OrderStatus.DELIVERING) {
                return simulate(orderId, "deliver");
            }
        }
        return orders.advance(orderId);
    }

    // ---------- theo doi ----------

    /**
     * Theo doi don: duong di that (luu theo don, khong goi lai OSRM moi lan poll), vi tri shipper noi suy DOC THEO
     * route khi shipper chua gui vi tri that, va eta_minutes tinh tu phan route con lai.
     */
    public Tracking tracking(UUID orderId) {
        BeverageOrder o = requireOrder(orderId);
        DeliveryDto d = ds.view(o);
        Instant now = clock.instant();
        Location loc = null;
        List<Point> path = new ArrayList<>();
        RouteResult rr = null;
        Integer eta = null;
        if (d != null) {
            rr = ds.savedRoute(orderId);
            if (rr == null && d.dropoff().latitude() != null && d.dropoff().longitude() != null) {
                // Don cu (vd seed) chua co route: tinh mot lan roi luu lai.
                rr = routing.route(d.pickup().latitude(), d.pickup().longitude(), d.dropoff().latitude(),
                        d.dropoff().longitude());
                ds.saveRoute(orderId, rr);
            }
            List<double[]> route = rr == null ? List.of() : rr.points();
            double dLat = d.dropoff().latitude() == null ? d.pickup().latitude() : d.dropoff().latitude();
            double dLng = d.dropoff().longitude() == null ? d.pickup().longitude() : d.dropoff().longitude();
            var real = jdbc.query("SELECT latitude, longitude, recorded_at FROM delivery_point WHERE order_id = ?"
                    + " ORDER BY recorded_at, id", (rs, i) -> new Point(rs.getDouble(1), rs.getDouble(2),
                            Jx.inst(rs, "recorded_at")), orderId);
            int duration = rr == null ? d.etaMinutes() : rr.durationMinutes();
            switch (d.status()) {
                case "ASSIGNED" -> {
                    eta = duration;
                    if (d.shipper() != null && d.shipper().latitude() != null) {
                        Instant at = jdbc.queryForObject("SELECT location_updated_at FROM shipper WHERE user_id = ?",
                                (rs, i) -> Jx.inst(rs, "location_updated_at"), d.shipper().id());
                        loc = new Location(d.shipper().latitude(), d.shipper().longitude(), at == null ? d.assignedAt() : at);
                    }
                }
                case "PICKED_UP" -> {
                    if (!real.isEmpty()) {
                        path.addAll(real);
                        Point last = real.getLast();
                        loc = new Location(last.latitude(), last.longitude(), last.at());
                        double frac = RouteGeometry.nearestFraction(route, last.latitude(), last.longitude());
                        eta = (int) Math.ceil(duration * (1 - frac));
                    } else {
                        double total = Math.max(5, Math.min(duration * 60.0, props.progress().stepSeconds() * 4.0));
                        double elapsed = (now.toEpochMilli() - d.pickedUpAt().toEpochMilli()) / 1000.0;
                        double p = Math.max(0, Math.min(1, elapsed / total));
                        for (double[] q : RouteGeometry.prefix(route, p)) {
                            path.add(new Point(q[0], q[1], d.pickedUpAt().plusMillis((long) (q[2] * total * 1000))));
                        }
                        if (!path.isEmpty()) {
                            Point last = path.getLast();
                            loc = new Location(last.latitude(), last.longitude(), now);
                        }
                        eta = (int) Math.ceil(duration * (1 - p));
                    }
                }
                case "DELIVERED" -> {
                    eta = 0;
                    if (!real.isEmpty()) {
                        path.addAll(real);
                    } else {
                        double total = Math.max(5, Math.min(duration * 60.0, props.progress().stepSeconds() * 4.0));
                        Instant start = d.pickedUpAt() == null ? d.deliveredAt() : d.pickedUpAt();
                        for (double[] q : RouteGeometry.prefix(route, 1)) {
                            path.add(new Point(q[0], q[1], start.plusMillis((long) (q[2] * total * 1000))));
                        }
                    }
                    loc = new Location(dLat, dLng, d.deliveredAt());
                }
                default -> {
                }
            }
        }
        List<Event> events = new ArrayList<>();
        o.getHistory().forEach(h -> events.add(new Event(h.getStatus().name(), h.getStatus().label(), h.getCreatedAt())));
        if (d != null) {
            if (d.assignedAt() != null && d.shipper() != null) {
                events.add(new Event("SHIPPER_ASSIGNED", "Đã gán shipper " + d.shipper().name(), d.assignedAt()));
            }
            if (d.pickedUpAt() != null) {
                events.add(new Event("PICKED_UP", "Shipper đã lấy hàng", d.pickedUpAt()));
            }
            if (d.deliveredAt() != null) {
                events.add(new Event("DELIVERED", "Đã giao hàng", d.deliveredAt()));
            }
        }
        events.sort(Comparator.comparing(Event::at));
        return new Tracking(o.getId(), o.getCode(), o.getStatus(), d, loc, path, events,
                rr == null ? null : rr.points(), eta, rr == null ? null : rr.source());
    }
    // ---------- helpers ----------

    private BeverageOrder requireOrder(UUID id) {
        return orderRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Khong tim thay don hang."));
    }

    private Job job(UUID orderId) {
        BeverageOrder o = requireOrder(orderId);
        DeliveryDto d = ds.view(o);
        Row row = ds.find(orderId);
        String summary = o.getItems().stream().map(i -> i.getQuantity() + "x " + i.getProductName())
                .collect(Collectors.joining(", "));
        return new Job(o.getId(), o.getCode(), d.status(), o.getStatus(), summary, o.getTotalAmount(),
                o.getPaymentStatus().name(), d, new Customer(o.getCustomerName(), o.getCustomerPhone()),
                row.shipperPay(), o.getCreatedAt());
    }
}

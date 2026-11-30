package com.mimi.bamboobean.store;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.admin.AdminService;
import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.catalog.CatalogDtos.ProductSummaryDto;
import com.mimi.bamboobean.catalog.CatalogService;
import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.order.OrderDtos.OrderDto;
import com.mimi.bamboobean.order.OrderService;
import com.mimi.bamboobean.order.OrderStatus;

/**
 * Nghiep vu man hinh quan (barista): xem don theo cot, nhan don, pha xong, tu choi, bat/tat truc, bao het mon.
 * Moi thao tac don kiem tra don co thuoc cua hang cua tai khoan hay khong (403 ORDER_NOT_IN_THIS_STORE).
 */
@Service
@Transactional
public class StoreOpsService {

    private static final int LIST_LIMIT = 100;

    private final JdbcTemplate jdbc;
    private final OrderService orders;
    private final StoreDutyService duty;
    private final CatalogService catalog;
    private final AdminService admin;
    private final SandboxProperties props;
    private final Clock clock;

    public StoreOpsService(JdbcTemplate jdbc, OrderService orders, StoreDutyService duty, CatalogService catalog,
            AdminService admin, SandboxProperties props, Clock clock) {
        this.jdbc = jdbc;
        this.orders = orders;
        this.duty = duty;
        this.catalog = catalog;
        this.admin = admin;
        this.props = props;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> me(AppUser user, String storeId) {
        Store s = catalog.requireStore(storeId);
        Instant startOfDay = LocalDate.now(clock.withZone(props.zoneId())).atStartOfDay(props.zoneId()).toInstant();
        Map<String, Object> store = new LinkedHashMap<>();
        store.put("id", s.getId());
        store.put("name", s.getName());
        store.put("address", s.getAddress());
        store.put("phone", s.getPhone());
        store.put("latitude", s.getLatitude());
        store.put("longitude", s.getLongitude());
        store.put("image_url", s.getImageUrl());
        store.put("status", s.getStatus());

        // Doanh thu hom nay: don da tra tien va chua huy (ke ca dang lam/giao), tinh theo ngay tao don.
        Map<String, Object> today = new LinkedHashMap<>();
        Object threshold = Jx.ts(orders.scheduledDueThreshold());
        today.put("new_orders", jdbc.queryForObject("SELECT COUNT(*) FROM orders WHERE store_id = ?"
                + " AND status = 'CONFIRMED' AND (scheduled_at IS NULL OR scheduled_at <= ?)", Long.class, storeId,
                threshold));
        today.put("scheduled", jdbc.queryForObject("SELECT COUNT(*) FROM orders WHERE store_id = ?"
                + " AND status = 'CONFIRMED' AND scheduled_at IS NOT NULL AND scheduled_at > ?", Long.class, storeId,
                threshold));
        today.put("preparing", count(storeId, "status = 'PREPARING'"));
        today.put("ready", count(storeId, "status = 'READY_FOR_PICKUP'"));
        today.put("completed", jdbc.queryForObject("SELECT COUNT(*) FROM orders WHERE store_id = ?"
                + " AND status = 'COMPLETED' AND status_updated_at >= ?", Long.class, storeId, Jx.ts(startOfDay)));
        today.put("revenue", jdbc.queryForObject("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE store_id = ?"
                + " AND created_at >= ? AND status IN ('CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERING',"
                + " 'COMPLETED')", Long.class, storeId, Jx.ts(startOfDay)));
        today.put("orders", jdbc.queryForObject("SELECT COUNT(*) FROM orders WHERE store_id = ?"
                + " AND created_at >= ? AND status IN ('CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERING',"
                + " 'COMPLETED')", Long.class, storeId, Jx.ts(startOfDay)));

        StoreDutyService.Duty d = duty.get(storeId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("user", user.view());
        result.put("store", store);
        result.put("on_duty", d.onDuty());
        result.put("last_seen_at", d.lastSeenAt());
        result.put("today", today);
        return result;
    }

    public Map<String, Object> setDuty(AppUser user, String storeId, boolean onDuty) {
        catalog.requireStore(storeId);
        duty.setOnDuty(storeId, onDuty);
        return me(user, storeId);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> orders(String storeId, String scope) {
        String sc = scope == null ? "new" : scope.toLowerCase();
        Object threshold = Jx.ts(orders.scheduledDueThreshold());
        // Don hen gio chua den (scheduled_at - thoi gian pha) khong vao cac cot lam viec cua quan.
        String notScheduledYet = " AND (scheduled_at IS NULL OR scheduled_at <= ?)";
        String sql;
        Object[] args;
        switch (sc) {
            case "new" -> {
                sql = "SELECT id FROM orders WHERE store_id = ? AND status = 'CONFIRMED'" + notScheduledYet
                        + " ORDER BY created_at DESC";
                args = new Object[] { storeId, threshold };
            }
            case "preparing" -> {
                sql = "SELECT id FROM orders WHERE store_id = ? AND status = 'PREPARING' ORDER BY created_at DESC";
                args = new Object[] { storeId };
            }
            case "ready" -> {
                sql = "SELECT id FROM orders WHERE store_id = ? AND status = 'READY_FOR_PICKUP' ORDER BY created_at DESC";
                args = new Object[] { storeId };
            }
            case "history" -> {
                sql = "SELECT id FROM orders WHERE store_id = ? AND status IN ('DELIVERING', 'COMPLETED', 'CANCELLED')"
                        + " ORDER BY created_at DESC";
                args = new Object[] { storeId };
            }
            case "scheduled" -> {
                sql = "SELECT id FROM orders WHERE store_id = ? AND status = 'CONFIRMED' AND scheduled_at IS NOT NULL"
                        + " AND scheduled_at > ? ORDER BY scheduled_at ASC";
                args = new Object[] { storeId, threshold };
            }
            default -> throw ApiException.badRequest("INVALID_PARAMETER",
                    "scope phai la new, preparing, ready, scheduled hoac history.");
        }
        return jdbc.queryForList(sql + " LIMIT " + LIST_LIMIT, UUID.class, args).stream()
                .map(orders::get).toList();
    }

    /** CONFIRMED -> PREPARING. */
    public OrderDto accept(UUID orderId, String storeId, boolean bypassDuty) {
        guard(orderId, storeId, bypassDuty, OrderStatus.CONFIRMED);
        return orders.dto(orders.moveTo(orderId, OrderStatus.PREPARING, "Quan nhan don"));
    }

    /** PREPARING -> READY_FOR_PICKUP (su kien chuyen trang thai se tu gan shipper cho don giao hang). */
    public OrderDto ready(UUID orderId, String storeId, boolean bypassDuty) {
        guard(orderId, storeId, bypassDuty, OrderStatus.PREPARING);
        return orders.dto(orders.moveTo(orderId, OrderStatus.READY_FOR_PICKUP, "Quan pha xong"));
    }

    /** CONFIRMED hoac PREPARING -> CANCELLED; don da tra tien duoc danh dau REFUND_PENDING. */
    public OrderDto reject(UUID orderId, String storeId, boolean bypassDuty, String reason) {
        OrderDto o = guard(orderId, storeId, bypassDuty, OrderStatus.CONFIRMED, OrderStatus.PREPARING);
        orders.markRefundPending(o.id());
        return orders.dto(orders.moveTo(o.id(), OrderStatus.CANCELLED, "Quan tu choi: " + reason.trim()));
    }

    /** Mon dung chung moi cua hang: bao het mon la tat mon o tat ca cua hang. */
    public ProductSummaryDto setProductAvailable(String productId, boolean available) {
        return admin.setProductAvailability(productId, available);
    }

    private OrderDto guard(UUID orderId, String storeId, boolean bypassDuty, OrderStatus... allowed) {
        OrderDto o = orders.get(orderId);
        if (!o.store().id().equals(storeId)) {
            throw ApiException.forbidden("ORDER_NOT_IN_THIS_STORE", "Don hang khong thuoc cua hang nay.");
        }
        if (!bypassDuty && !duty.isOnDuty(storeId)) {
            throw ApiException.conflict("STORE_NOT_ON_DUTY", "Cua hang dang tat truc, hay bat truc truoc.");
        }
        if (!List.of(allowed).contains(o.status())) {
            throw ApiException.conflict("ORDER_INVALID_STATE",
                    "Don dang o trang thai '" + o.status().label() + "', khong thao tac duoc.",
                    Map.of("status", o.status().name()));
        }
        return o;
    }

    private long count(String storeId, String cond) {
        Long n = jdbc.queryForObject("SELECT COUNT(*) FROM orders WHERE store_id = ? AND " + cond, Long.class, storeId);
        return n == null ? 0 : n;
    }
}

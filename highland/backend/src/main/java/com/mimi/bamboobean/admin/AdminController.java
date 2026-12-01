package com.mimi.bamboobean.admin;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.delivery.ShippingService;
import com.mimi.bamboobean.order.OrderDtos.OrderDto;
import com.mimi.bamboobean.order.OrderRepository;
import com.mimi.bamboobean.order.OrderService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin - orders", description = "Quan tri don hang. Can Bearer ADMIN hoac header X-Admin-Key.")
@SecurityRequirement(name = "adminKey")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {

    private final AdminService admin;
    private final OrderService orders;
    private final OrderRepository orderRepo;
    private final ShippingService shipping;
    private final JdbcTemplate jdbc;
    private final SandboxProperties props;

    public AdminController(AdminService admin, OrderService orders, OrderRepository orderRepo,
            ShippingService shipping, JdbcTemplate jdbc, SandboxProperties props) {
        this.admin = admin;
        this.orders = orders;
        this.orderRepo = orderRepo;
        this.shipping = shipping;
        this.jdbc = jdbc;
        this.props = props;
    }

    public record ReasonRequest(String reason) {
    }

    public record AssignRequest(UUID shipperId) {
    }

    public record SimulateRequest(String action) {
    }

    @PostMapping("/reset")
    @Operation(summary = "Xoa du lieu va nap lai seed (tai khoan, khuyen mai, cua hang, don mau...)")
    public Map<String, Object> reset() {
        admin.reset();
        return Map.of("status", "ok", "reset_at", Instant.now().toString());
    }

    @GetMapping("/orders")
    @Operation(summary = "Danh sach don co loc va phan trang",
            description = "status, store_id, fulfillment_type, q (ma don / ten / so dien thoai), from, to (yyyy-MM-dd), page (tu 1), size")
    public Map<String, Object> orders(@RequestParam(required = false) String status,
            @RequestParam(name = "store_id", required = false) String storeId,
            @RequestParam(name = "fulfillment_type", required = false) String fulfillmentType,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int size) {
        StringBuilder where = new StringBuilder(" WHERE 1 = 1");
        List<Object> args = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            where.append(" AND status = ?");
            args.add(status.trim().toUpperCase());
        }
        if (storeId != null && !storeId.isBlank()) {
            where.append(" AND store_id = ?");
            args.add(storeId);
        }
        if (fulfillmentType != null && !fulfillmentType.isBlank()) {
            where.append(" AND fulfillment_type = ?");
            args.add(fulfillmentType.trim().toUpperCase());
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (UPPER(code) LIKE ? OR UPPER(customer_name) LIKE ? OR customer_phone LIKE ?)");
            String like = "%" + q.trim().toUpperCase().replace("%", "") + "%";
            args.add(like);
            args.add(like);
            args.add("%" + q.trim() + "%");
        }
        if (from != null) {
            where.append(" AND created_at >= ?");
            args.add(Jx.ts(from.atStartOfDay(props.zoneId()).toInstant()));
        }
        if (to != null) {
            where.append(" AND created_at < ?");
            args.add(Jx.ts(to.plusDays(1).atStartOfDay(props.zoneId()).toInstant()));
        }
        int p = Math.max(page, 1);
        int s = Math.min(Math.max(size, 1), 100);
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM orders" + where, Integer.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(s);
        pageArgs.add((p - 1) * s);
        List<UUID> ids = jdbc.queryForList("SELECT id FROM orders" + where + " ORDER BY created_at DESC LIMIT ? OFFSET ?",
                UUID.class, pageArgs.toArray());
        List<OrderDto> items = new ArrayList<>();
        for (UUID id : ids) {
            items.add(orders.get(id));
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", items);
        result.put("total", total == null ? 0 : total);
        result.put("page", p);
        result.put("size", s);
        return result;
    }

    @GetMapping("/orders/{orderId}")
    public OrderDto order(@PathVariable UUID orderId) {
        return orders.get(orderId);
    }

    @PostMapping("/orders/{orderId}/advance")
    @Operation(summary = "Day don sang buoc ke tiep (don giao hang o READY/DELIVERING thi mo phong shipper)")
    public OrderDto advance(@PathVariable UUID orderId) {
        return shipping.advance(orderId);
    }

    @PostMapping("/orders/{orderId}/cancel")
    public OrderDto cancel(@PathVariable UUID orderId, @RequestBody(required = false) ReasonRequest req) {
        return orders.cancelByAdmin(orderId, req == null ? null : req.reason());
    }

    @PostMapping("/orders/{orderId}/assign-shipper")
    public OrderDto assign(@PathVariable UUID orderId, @RequestBody AssignRequest req) {
        if (req == null || req.shipperId() == null) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Can shipper_id.");
        }
        return shipping.assignByAdmin(orderId, req.shipperId());
    }

    @PostMapping("/orders/{orderId}/simulate-shipper")
    @Operation(summary = "Demo: thay shipper bam da lay hang / da giao", description = "action = pickup | deliver")
    public OrderDto simulate(@PathVariable UUID orderId, @RequestBody SimulateRequest req) {
        return shipping.simulate(orderId, req == null ? null : req.action());
    }
}

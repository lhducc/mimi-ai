package com.mimi.bamboobean.me;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.catalog.CatalogDtos.ProductSummaryDto;
import com.mimi.bamboobean.catalog.CatalogDtos.TrendingProductDto;
import com.mimi.bamboobean.catalog.CatalogRepositories.ProductRepository;
import com.mimi.bamboobean.catalog.CatalogService;
import com.mimi.bamboobean.catalog.Product;
import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.catalog.StoreHours;
import com.mimi.bamboobean.common.Dtos.StoreRef;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.common.Support;

/** Du lieu goi y cho MiMi (muc 11.2 / 11.4): mon ban chay, mon hay dat, don de dat lai, dia diem giao gan day. */
@Service
@Transactional(readOnly = true)
public class DiscoveryService {

    public static final int TRENDING_DAYS = 30;
    private static final int TRENDING_MAX = 50;
    private static final int REORDER_COUNT = 5;
    private static final int FAVORITES_COUNT = 5;
    /** Don da thanh toan va chua huy (don cho thanh toan / da huy khong tinh la da ban). */
    private static final String SOLD = "o.status NOT IN ('CANCELLED', 'PENDING_PAYMENT')";

    private final JdbcTemplate jdbc;
    private final ProductRepository products;
    private final CatalogService catalog;
    private final StoreHours storeHours;
    private final Clock clock;

    public DiscoveryService(JdbcTemplate jdbc, ProductRepository products, CatalogService catalog,
            StoreHours storeHours, Clock clock) {
        this.jdbc = jdbc;
        this.products = products;
        this.catalog = catalog;
        this.storeHours = storeHours;
        this.clock = clock;
    }

    public record ReorderDto(UUID orderId, String orderCode, String itemsSummary, long total, StoreRef store,
            Instant createdAt) {
    }

    public record SuggestionsDto(List<ReorderDto> reorder, List<ProductSummaryDto> favorites) {
    }

    public record RecentLocationDto(String addressLine, Double latitude, Double longitude, String receiverName,
            String receiverPhone, Instant lastUsedAt) {
    }

    /** Mon ban chay theo so luong 30 ngay gan nhat (don khong huy), tuy chon theo cua hang; chi mon con ban. */
    public List<TrendingProductDto> trending(String storeId, Integer limit) {
        int n = limit == null ? 10 : Math.min(Math.max(limit, 1), TRENDING_MAX);
        if (storeId != null && !storeId.isBlank()) {
            catalog.requireStore(storeId);
        }
        List<Object> args = new ArrayList<>();
        args.add(Jx.ts(clock.instant().minus(Duration.ofDays(TRENDING_DAYS))));
        String storeCond = "";
        if (storeId != null && !storeId.isBlank()) {
            storeCond = " AND o.store_id = ?";
            args.add(storeId);
        }
        List<TrendingProductDto> result = new ArrayList<>();
        for (Map.Entry<String, Long> row : soldByProduct("o.created_at >= ?" + storeCond, args.toArray(), 200)
                .entrySet()) {
            Product p = products.findById(row.getKey()).orElse(null);
            if (p != null && p.isAvailable()) {
                result.add(new TrendingProductDto(CatalogService.toSummary(p), row.getValue()));
                if (result.size() == n) {
                    break;
                }
            }
        }
        return result;
    }

    /** Don de dat lai (5 don gan nhat) va 5 mon nguoi do dat nhieu nhat. */
    public SuggestionsDto suggestions(UUID userId) {
        List<UUID> ids = jdbc.queryForList("SELECT o.id FROM orders o WHERE o.user_id = ? AND " + SOLD
                + " ORDER BY o.created_at DESC LIMIT " + REORDER_COUNT, UUID.class, userId);
        List<ReorderDto> reorder = new ArrayList<>();
        for (UUID id : ids) {
            reorder.add(jdbc.queryForObject("SELECT code, total_amount, store_id, created_at FROM orders WHERE id = ?",
                    (rs, i) -> {
                        Store s = catalog.requireStore(rs.getString("store_id"));
                        return new ReorderDto(id, rs.getString("code"), itemsSummary(id), rs.getLong("total_amount"),
                                new StoreRef(s.getId(), s.getName(), s.getAddress(), storeHours.isOpenNow(s)),
                                Jx.inst(rs, "created_at"));
                    }, id));
        }
        List<ProductSummaryDto> favorites = new ArrayList<>();
        for (String productId : soldByProduct("o.user_id = ?", new Object[] { userId }, 50).keySet()) {
            Product p = products.findById(productId).orElse(null);
            if (p != null && p.isAvailable()) {
                favorites.add(CatalogService.toSummary(p));
                if (favorites.size() == FAVORITES_COUNT) {
                    break;
                }
            }
        }
        return new SuggestionsDto(reorder, favorites);
    }

    /** Dia diem giao gan day tu cac don giao hang cua nguoi do, bo trung theo dia chi. */
    public List<RecentLocationDto> recentLocations(UUID userId, Integer limit) {
        int n = limit == null ? 5 : Math.min(Math.max(limit, 1), 20);
        List<RecentLocationDto> all = jdbc.query("SELECT delivery_address_line, delivery_latitude, delivery_longitude,"
                + " delivery_receiver_name, delivery_receiver_phone, customer_name, customer_phone, created_at"
                + " FROM orders WHERE user_id = ? AND fulfillment_type = 'DELIVERY' AND delivery_address_line IS NOT NULL"
                + " ORDER BY created_at DESC LIMIT 200", (rs, i) -> {
                    String rn = rs.getString("delivery_receiver_name");
                    String rp = rs.getString("delivery_receiver_phone");
                    return new RecentLocationDto(rs.getString("delivery_address_line"),
                            Jx.dbl(rs, "delivery_latitude"), Jx.dbl(rs, "delivery_longitude"),
                            rn != null ? rn : rs.getString("customer_name"),
                            rp != null ? rp : rs.getString("customer_phone"), Jx.inst(rs, "created_at"));
                }, userId);
        Set<String> seen = new LinkedHashSet<>();
        List<RecentLocationDto> result = new ArrayList<>();
        for (RecentLocationDto d : all) {
            if (seen.add(Support.normalizeText(d.addressLine())) && result.size() < n) {
                result.add(d);
            }
        }
        return result;
    }

    private Map<String, Long> soldByProduct(String where, Object[] args, int max) {
        Map<String, Long> sold = new LinkedHashMap<>();
        jdbc.query("SELECT i.product_id, SUM(i.quantity) AS sold FROM order_item i JOIN orders o ON o.id = i.order_id"
                + " WHERE " + SOLD + " AND " + where + " GROUP BY i.product_id ORDER BY sold DESC, i.product_id"
                + " LIMIT " + max, rs -> {
                    sold.put(rs.getString("product_id"), rs.getLong("sold"));
                }, args);
        return sold;
    }

    private String itemsSummary(UUID orderId) {
        return String.join(", ", jdbc.query("SELECT product_name, size_code, quantity FROM order_item"
                + " WHERE order_id = ? ORDER BY position",
                (rs, i) -> rs.getInt("quantity") + "x " + rs.getString("product_name") + " ("
                        + rs.getString("size_code") + ")",
                orderId));
    }
}

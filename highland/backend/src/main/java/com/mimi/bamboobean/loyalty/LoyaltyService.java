package com.mimi.bamboobean.loyalty;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.order.BeverageOrder;
import com.mimi.bamboobean.order.OrderLifecycle.OrderStatusChanged;
import com.mimi.bamboobean.order.OrderStatus;

/** Hang thanh vien va tich diem: 1 diem / 1.000d tien hang (truoc ship) khi don COMPLETED. */
@Service
public class LoyaltyService {

    public enum Tier {
        MEMBER(0, "Thành viên"), SILVER(500, "Bạc"), GOLD(1500, "Vàng"), DIAMOND(4000, "Kim cương");

        private final int minPoints;
        private final String label;

        Tier(int minPoints, String label) {
            this.minPoints = minPoints;
            this.label = label;
        }

        public int minPoints() {
            return minPoints;
        }

        public String label() {
            return label;
        }

        public static Tier forPoints(int points) {
            Tier result = MEMBER;
            for (Tier t : values()) {
                if (points >= t.minPoints) {
                    result = t;
                }
            }
            return result;
        }
    }

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public LoyaltyService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public static final String REDEEM = "REDEEM";
    public static final String REDEEM_REVERT = "REDEEM_REVERT";

    /** Diem dang co (so du, da tru diem da dung). */
    public int points(UUID userId) {
        Integer p = jdbc.queryForObject("SELECT COALESCE(SUM(delta), 0) FROM loyalty_txn WHERE user_id = ?",
                Integer.class, userId);
        return p == null ? 0 : p;
    }

    /** Diem tich luy tron doi dung xep hang: khong tinh dung diem (REDEEM) va hoan diem (REDEEM_REVERT). */
    public int lifetimePoints(UUID userId) {
        Integer p = jdbc.queryForObject("SELECT COALESCE(SUM(delta), 0) FROM loyalty_txn WHERE user_id = ?"
                + " AND reason NOT IN ('REDEEM', 'REDEEM_REVERT')", Integer.class, userId);
        return p == null ? 0 : p;
    }

    public Tier tierOf(UUID userId) {
        return userId == null ? Tier.MEMBER : Tier.forPoints(lifetimePoints(userId));
    }

    /** Tru diem khi dat don co dung diem (reason = REDEEM). */
    public void redeem(UUID userId, int points, UUID orderId, String orderCode, Instant at) {
        add(userId, -points, REDEEM, orderId, orderCode, at);
    }

    /** Giam phi ship theo hang: GOLD -5%, DIAMOND mien phi ship khi tam tinh >= 100.000d. */
    public static long deliveryFeeDiscount(Tier tier, long subtotal, long fee) {
        if (tier == Tier.DIAMOND && subtotal >= 100_000) {
            return fee;
        }
        if (tier == Tier.GOLD) {
            return fee * 5 / 100;
        }
        return 0;
    }

    public Map<String, Object> summary(UUID userId) {
        int points = points(userId);
        int lifetime = lifetimePoints(userId);
        Tier tier = Tier.forPoints(lifetime);
        Tier next = tier.ordinal() + 1 < Tier.values().length ? Tier.values()[tier.ordinal() + 1] : null;
        List<Map<String, Object>> history = new ArrayList<>();
        jdbc.query("SELECT id, delta, reason, order_code, created_at FROM loyalty_txn WHERE user_id = ?"
                + " ORDER BY created_at DESC, id DESC FETCH FIRST 50 ROWS ONLY", rs -> {
                    Map<String, Object> h = new LinkedHashMap<>();
                    h.put("id", rs.getLong("id"));
                    h.put("delta", rs.getInt("delta"));
                    h.put("reason", rs.getString("reason"));
                    h.put("order_code", rs.getString("order_code"));
                    h.put("created_at", Jx.inst(rs, "created_at"));
                    history.add(h);
                }, userId);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("points", points);
        m.put("tier", tier.name());
        m.put("tier_label", tier.label());
        m.put("next_tier", next == null ? null : next.name());
        m.put("points_to_next", next == null ? null : next.minPoints - lifetime);
        m.put("history", history);
        return m;
    }

    public void add(UUID userId, int delta, String reason, UUID orderId, String orderCode, Instant at) {
        jdbc.update("INSERT INTO loyalty_txn (user_id, delta, reason, order_id, order_code, created_at)"
                + " VALUES (?,?,?,?,?,?)", userId, delta, reason, orderId, orderCode, Jx.ts(at));
    }

    @EventListener
    public void onOrderStatus(OrderStatusChanged e) {
        BeverageOrder o = e.order();
        if (o.getUserId() == null) {
            return;
        }
        if (e.to() == OrderStatus.COMPLETED) {
            Integer existing = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM loyalty_txn WHERE order_id = ? AND delta > 0", Integer.class, o.getId());
            int pts = (int) (o.getSubtotal() / 1000);
            if ((existing == null || existing == 0) && pts > 0) {
                add(o.getUserId(), pts, "Tích điểm đơn " + o.getCode(), o.getId(), o.getCode(), clock.instant());
            }
        } else if (e.to() == OrderStatus.CANCELLED) {
            Integer earned = jdbc.queryForObject("SELECT COALESCE(SUM(delta), 0) FROM loyalty_txn WHERE order_id = ?"
                    + " AND reason NOT IN ('REDEEM', 'REDEEM_REVERT')", Integer.class, o.getId());
            if (earned != null && earned > 0) {
                add(o.getUserId(), -earned, "Hoàn điểm đơn hủy " + o.getCode(), o.getId(), o.getCode(),
                        clock.instant());
            }
            // Tra lai diem da dung (REDEEM) mot lan: don huy / het han thanh toan / quan tu choi / giao that bai.
            Integer redeemed = jdbc.queryForObject("SELECT COALESCE(SUM(-delta), 0) FROM loyalty_txn"
                    + " WHERE order_id = ? AND reason = 'REDEEM'", Integer.class, o.getId());
            Integer reverted = jdbc.queryForObject("SELECT COALESCE(SUM(delta), 0) FROM loyalty_txn"
                    + " WHERE order_id = ? AND reason = 'REDEEM_REVERT'", Integer.class, o.getId());
            int back = (redeemed == null ? 0 : redeemed) - (reverted == null ? 0 : reverted);
            if (back > 0) {
                add(o.getUserId(), back, REDEEM_REVERT, o.getId(), o.getCode(), clock.instant());
            }
        }
    }
}

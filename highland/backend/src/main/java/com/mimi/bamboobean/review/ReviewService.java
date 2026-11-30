package com.mimi.bamboobean.review;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;

import com.mimi.bamboobean.order.BeverageOrder;
import com.mimi.bamboobean.order.OrderRepository;
import com.mimi.bamboobean.order.OrderStatus;

@Service
public class ReviewService {

    public record ReviewDto(UUID id, UUID orderId, String orderCode, String userName, int stars, String comment,
            Integer shipperStars, String shipperComment, Instant createdAt) {
    }

    private static final String SELECT = "SELECT r.id, r.order_id, o.code AS order_code, u.name AS user_name,"
            + " r.stars, r.comment_text, r.shipper_stars, r.shipper_comment, r.created_at FROM review r"
            + " JOIN orders o ON o.id = r.order_id JOIN app_user u ON u.id = r.user_id";

    private static final RowMapper<ReviewDto> MAPPER = (rs, i) -> new ReviewDto(Jx.uuid(rs, "id"),
            Jx.uuid(rs, "order_id"), rs.getString("order_code"), rs.getString("user_name"), rs.getInt("stars"),
            rs.getString("comment_text"), Jx.integer(rs, "shipper_stars"), rs.getString("shipper_comment"),
            Jx.inst(rs, "created_at"));

    private final JdbcTemplate jdbc;
    private final OrderRepository orders;
    private final Clock clock;

    public ReviewService(JdbcTemplate jdbc, OrderRepository orders, Clock clock) {
        this.jdbc = jdbc;
        this.orders = orders;
        this.clock = clock;
    }

    @Transactional
    public ReviewDto create(UUID orderId, AppUser user, int stars, String comment, Integer shipperStars,
            String shipperComment) {
        BeverageOrder o = orders.findById(orderId)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng."));
        if (o.getUserId() == null || !o.getUserId().equals(user.id())) {
            throw ApiException.forbidden("NOT_ORDER_OWNER", "Chỉ được đánh giá đơn hàng của chính mình.");
        }
        if (o.getStatus() != OrderStatus.COMPLETED) {
            throw ApiException.conflict("ORDER_NOT_COMPLETED", "Chỉ đánh giá được đơn đã hoàn tất.");
        }
        if (stars < 1 || stars > 5 || (shipperStars != null && (shipperStars < 1 || shipperStars > 5))) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Số sao phải từ 1 đến 5.");
        }
        Integer existing = jdbc.queryForObject("SELECT COUNT(*) FROM review WHERE order_id = ?", Integer.class,
                orderId);
        if (existing != null && existing > 0) {
            throw ApiException.conflict("ALREADY_REVIEWED", "Đơn hàng này đã được đánh giá.");
        }
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO review (id, order_id, user_id, stars, comment_text, shipper_stars, shipper_comment,"
                + " created_at) VALUES (?,?,?,?,?,?,?,?)", id, orderId, user.id(), stars, blankToNull(comment),
                shipperStars, blankToNull(shipperComment), Jx.ts(clock.instant()));
        refreshShipperRatings();
        return find(id);
    }

    /** Diem shipper = trung binh shipper_stars cua cac don shipper da giao (neu co danh gia). */
    public void refreshShipperRatings() {
        jdbc.update("UPDATE shipper SET rating = COALESCE((SELECT ROUND(CAST(AVG(r.shipper_stars) AS NUMERIC(5, 2)), 1)"
                + " FROM review r JOIN delivery d ON d.order_id = r.order_id WHERE d.shipper_id = shipper.user_id"
                + " AND r.shipper_stars IS NOT NULL), rating)");
    }

    public ReviewDto find(UUID id) {
        return jdbc.query(SELECT + " WHERE r.id = ?", MAPPER, id).stream().findFirst().orElse(null);
    }

    public ReviewDto forOrder(UUID orderId) {
        return jdbc.query(SELECT + " WHERE r.order_id = ?", MAPPER, orderId).stream().findFirst().orElse(null);
    }

    /** Danh gia cong khai: theo mon (don co chua mon) hoac moi nhat. */
    public List<ReviewDto> list(String productId) {
        if (productId == null || productId.isBlank()) {
            return jdbc.query(SELECT + " ORDER BY r.created_at DESC FETCH FIRST 50 ROWS ONLY", MAPPER);
        }
        return jdbc.query(SELECT + " WHERE EXISTS (SELECT 1 FROM order_item oi WHERE oi.order_id = r.order_id"
                + " AND oi.product_id = ?) ORDER BY r.created_at DESC FETCH FIRST 50 ROWS ONLY", MAPPER, productId);
    }

    public Map<String, Object> adminList(Integer stars, int page, int size) {
        int p = Math.max(page, 1);
        int s = Math.min(Math.max(size, 1), 100);
        List<Object> args = new ArrayList<>();
        String where = "";
        if (stars != null) {
            where = " WHERE r.stars = ?";
            args.add(stars);
        }
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM review r" + where, Integer.class, args.toArray());
        args.add(s);
        args.add((p - 1) * s);
        List<ReviewDto> items = jdbc.query(SELECT + where + " ORDER BY r.created_at DESC LIMIT ? OFFSET ?", MAPPER,
                args.toArray());
        return Map.of("items", items, "total", total == null ? 0 : total, "page", p, "size", s);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}

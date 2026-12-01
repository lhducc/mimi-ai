package com.mimi.bamboobean.notification;

import java.text.NumberFormat;
import java.time.Clock;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.mimi.bamboobean.cart.FulfillmentType;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.order.BeverageOrder;
import com.mimi.bamboobean.order.OrderLifecycle.OrderStatusChanged;
import com.mimi.bamboobean.order.OrderStatus;

/**
 * Thong bao cho nguoi dung (bang notification) va webhook cho MiMi (muc 11.8). Moi su kien don hang sinh mot thong bao
 * (neu don co user) va mot webhook cung ten su kien:
 * PAYMENT_SUCCESS, PAYMENT_FAILED, ORDER_PREPARING (quan nhan don + dang pha), ORDER_READY, SHIPPER_ASSIGNED,
 * ORDER_DELIVERING, ORDER_COMPLETED, ORDER_CANCELLED, SCHEDULED_REMINDER.
 */
@Service
public class NotificationService {

    public static final int MAX_LIMIT = 100;

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final WebhookService webhook;
    private final SandboxProperties props;

    public NotificationService(JdbcTemplate jdbc, Clock clock, WebhookService webhook, SandboxProperties props) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.webhook = webhook;
        this.props = props;
    }

    public record NotificationDto(long id, String type, String title, String body, UUID orderId, String orderCode,
            boolean read, Instant createdAt) {
    }

    // ---------- sinh thong bao ----------

    @EventListener
    public void onOrderStatus(OrderStatusChanged e) {
        BeverageOrder o = e.order();
        String code = o.getCode();
        boolean delivery = o.getFulfillmentType() == FulfillmentType.DELIVERY;
        OrderStatus to = e.to();
        if (to == OrderStatus.CONFIRMED && e.from() == OrderStatus.PENDING_PAYMENT) {
            String when = o.getScheduledAt() == null ? "Quán sẽ sớm nhận đơn."
                    : "Đơn hẹn nhận lúc " + local(o.getScheduledAt()) + ".";
            notifyOrder(o, "PAYMENT_SUCCESS", "Thanh toán thành công",
                    "Đơn " + code + " đã được thanh toán " + money(o.getTotalAmount()) + ". " + when);
        } else if (to == OrderStatus.PREPARING) {
            notifyOrder(o, "ORDER_PREPARING", "Quán đã nhận đơn", "Đơn " + code + " đang được pha chế.");
        } else if (to == OrderStatus.READY_FOR_PICKUP) {
            notifyOrder(o, "ORDER_READY", "Đơn đã sẵn sàng", delivery
                    ? "Đơn " + code + " đã pha xong, đang chờ shipper lấy hàng."
                    : "Đơn " + code + " đã pha xong, mời bạn đến quán lấy.");
        } else if (to == OrderStatus.DELIVERING) {
            notifyOrder(o, "ORDER_DELIVERING", "Shipper đang giao đơn", "Đơn " + code + " đang trên đường đến bạn.");
        } else if (to == OrderStatus.COMPLETED) {
            notifyOrder(o, "ORDER_COMPLETED", delivery ? "Giao hàng thành công" : "Đơn đã hoàn tất",
                    "Đơn " + code + " đã hoàn tất. Cảm ơn bạn!");
        } else if (to == OrderStatus.CANCELLED) {
            String reason = o.getHistory().isEmpty() ? null : o.getHistory().get(o.getHistory().size() - 1).getNote();
            notifyOrder(o, "ORDER_CANCELLED", "Đơn đã bị hủy",
                    "Đơn " + code + " đã bị hủy" + (reason == null || reason.isBlank() ? "." : " (" + reason + ")."));
        }
    }

    /** Thanh toan that bai (khong doi trang thai don nen khong qua OrderStatusChanged). */
    public void paymentFailed(BeverageOrder o, String reason) {
        notifyOrder(o, "PAYMENT_FAILED", "Thanh toán thất bại", "Thanh toán đơn " + o.getCode() + " không thành công"
                + (reason == null || reason.isBlank() ? "." : " (" + reason + ")."));
    }

    public void shipperAssigned(BeverageOrder o, String shipperName) {
        notifyOrder(o, "SHIPPER_ASSIGNED", "Shipper đã nhận đơn",
                "Shipper " + shipperName + " đã nhận đơn " + o.getCode() + ".");
    }

    public void scheduledReminder(BeverageOrder o) {
        notifyOrder(o, "SCHEDULED_REMINDER", "Sắp đến giờ nhận đơn", "Đơn " + o.getCode() + " hẹn nhận lúc "
                + (o.getScheduledAt() == null ? "" : local(o.getScheduledAt())) + " sắp được chuẩn bị.");
    }

    /** Ghi thong bao (neu don co tai khoan) va dat lich goi webhook cho MiMi. */
    public void notifyOrder(BeverageOrder o, String type, String title, String body) {
        Instant now = clock.instant();
        if (o.getUserId() != null) {
            jdbc.update("INSERT INTO notification (user_id, type, title, body, order_id, order_code, is_read,"
                    + " created_at) VALUES (?,?,?,?,?,?,FALSE,?)", o.getUserId(), type, title, body, o.getId(),
                    o.getCode(), Jx.ts(now));
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("title", title);
        data.put("message", body);
        data.put("user_id", o.getUserId());
        data.put("store_id", o.getStore().getId());
        data.put("store_name", o.getStore().getName());
        data.put("fulfillment_type", o.getFulfillmentType().name());
        data.put("total", o.getTotalAmount());
        data.put("scheduled_at", o.getScheduledAt());
        webhook.publish(type, o.getId(), o.getCode(), o.getStatus().name(), o.getPaymentStatus().name(), now, data);
    }

    // ---------- doc / danh dau da doc ----------

    public List<NotificationDto> list(UUID userId, boolean unreadOnly, Integer limit) {
        int n = limit == null ? 20 : Math.min(Math.max(limit, 1), MAX_LIMIT);
        return jdbc.query("SELECT id, type, title, body, order_id, order_code, is_read, created_at FROM notification"
                + " WHERE user_id = ?" + (unreadOnly ? " AND is_read = FALSE" : "")
                + " ORDER BY created_at DESC, id DESC LIMIT " + n,
                (rs, i) -> new NotificationDto(rs.getLong("id"), rs.getString("type"), rs.getString("title"),
                        rs.getString("body"), Jx.uuid(rs, "order_id"), rs.getString("order_code"),
                        rs.getBoolean("is_read"), Jx.inst(rs, "created_at")),
                userId);
    }

    public void markRead(UUID userId, long id) {
        if (jdbc.update("UPDATE notification SET is_read = TRUE WHERE id = ? AND user_id = ?", id, userId) == 0) {
            throw ApiException.notFound("NOTIFICATION_NOT_FOUND", "Khong tim thay thong bao.");
        }
    }

    public void markAllRead(UUID userId) {
        jdbc.update("UPDATE notification SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE", userId);
    }

    private String local(Instant at) {
        return DateTimeFormatter.ofPattern("HH:mm dd/MM").format(at.atZone(props.zoneId()));
    }

    private static String money(long v) {
        return NumberFormat.getIntegerInstance(Locale.GERMANY).format(v) + "đ";
    }
}

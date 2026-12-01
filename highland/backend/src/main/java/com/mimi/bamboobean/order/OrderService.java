package com.mimi.bamboobean.order;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.cart.Cart;
import com.mimi.bamboobean.cart.CartRepository;
import com.mimi.bamboobean.cart.CartService;
import com.mimi.bamboobean.cart.CartService.CartEvaluation;
import com.mimi.bamboobean.cart.CartService.EvaluatedItem;
import com.mimi.bamboobean.cart.FulfillmentType;
import com.mimi.bamboobean.catalog.OptionItem;
import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.catalog.StoreHours;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Dtos.CreateResult;
import com.mimi.bamboobean.common.Dtos.DeliveryAddressDto;
import com.mimi.bamboobean.common.Dtos.PricingDto;
import com.mimi.bamboobean.common.Dtos.SelectedOptionDto;
import com.mimi.bamboobean.common.Dtos.StoreRef;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.order.OrderDtos.CreateOrderRequest;
import com.mimi.bamboobean.order.OrderDtos.CustomerDto;
import com.mimi.bamboobean.order.OrderDtos.OrderAction;
import com.mimi.bamboobean.order.OrderDtos.OrderDto;
import com.mimi.bamboobean.order.OrderDtos.OrderItemDto;
import com.mimi.bamboobean.order.OrderDtos.StatusHistoryDto;
import com.mimi.bamboobean.payment.Payment;
import com.mimi.bamboobean.payment.PaymentService;
import com.mimi.bamboobean.delivery.DeliveryStore;
import com.mimi.bamboobean.review.ReviewService;
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.notification.NotificationService;
import com.mimi.bamboobean.settings.SettingsService;
import com.mimi.bamboobean.store.StoreDutyService;

@Service
@Transactional
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final Set<OrderStatus> AUTO_ADVANCE_STATUSES = EnumSet.of(OrderStatus.CONFIRMED,
            OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP, OrderStatus.DELIVERING);

    private final OrderRepository orders;
    private final CartRepository carts;
    private final CartService cartService;
    private final PaymentService payments;
    private final StoreHours storeHours;
    private final SandboxProperties props;
    private final Clock clock;
    private final OrderLifecycle lifecycle;
    private final DeliveryStore deliveries;
    private final ReviewService reviews;
    private final SettingsService settings;
    private final StoreDutyService storeDuty;
    private final LoyaltyService loyalty;
    private final NotificationService notifications;

    public OrderService(OrderRepository orders, CartRepository carts, CartService cartService,
            PaymentService payments, StoreHours storeHours, SandboxProperties props, Clock clock,
            OrderLifecycle lifecycle, DeliveryStore deliveries, ReviewService reviews, SettingsService settings,
            StoreDutyService storeDuty, LoyaltyService loyalty, NotificationService notifications) {
        this.loyalty = loyalty;
        this.notifications = notifications;
        this.storeDuty = storeDuty;
        this.lifecycle = lifecycle;
        this.deliveries = deliveries;
        this.reviews = reviews;
        this.settings = settings;
        this.orders = orders;
        this.carts = carts;
        this.cartService = cartService;
        this.payments = payments;
        this.storeHours = storeHours;
        this.props = props;
        this.clock = clock;
    }

    public CreateResult<OrderDto> create(CreateOrderRequest req, String idempotencyKey, UUID userId) {
        String hash = Support.sha256(String.join("|", req.cartId().toString(), req.customer().name().trim(),
                req.customer().phone().trim(), String.valueOf(req.expectedTotal()), String.valueOf(req.note()),
                String.valueOf(req.scheduledAt())));

        if (idempotencyKey != null) {
            Optional<BeverageOrder> previous = orders.findByIdempotencyKey(idempotencyKey);
            if (previous.isPresent()) {
                if (!hash.equals(previous.get().getRequestHash())) {
                    throw ApiException.unprocessable("IDEMPOTENCY_KEY_REUSED",
                            "Idempotency-Key này đã được dùng cho một yêu cầu đặt hàng khác.");
                }
                return new CreateResult<>(toDto(previous.get()), false);
            }
        }

        Cart cart = cartService.require(req.cartId());
        if (cart.getStatus() != Cart.Status.ACTIVE) {
            UUID existingOrderId = orders.findByCartId(cart.getId()).map(BeverageOrder::getId).orElse(null);
            throw ApiException.conflict("CART_ALREADY_CHECKED_OUT", "Giỏ hàng này đã được đặt thành đơn.",
                    existingOrderId == null ? Map.of() : Map.of("order_id", existingOrderId));
        }

        cartService.attachUser(cart, userId);
        if (req.scheduledAt() != null) {
            cart.setScheduledAt(cartService.resolveSchedule(cart, req.scheduledAt()));
        }
        CartEvaluation eval = cartService.evaluate(cart);
        if (!eval.readyToCheckout()) {
            throw ApiException.unprocessable("CART_NOT_READY", "Giỏ hàng chưa đủ điều kiện đặt.",
                    Map.of("issues", eval.issues()));
        }
        if (req.expectedTotal() != null && req.expectedTotal() != eval.total()) {
            throw ApiException.conflict("PRICE_CHANGED",
                    "Tổng tiền đã thay đổi so với lúc xác nhận. Vui lòng xác nhận lại với khách.",
                    Map.of("expected_total", req.expectedTotal(), "actual_total", eval.total()));
        }

        Instant now = clock.instant();
        BeverageOrder order = new BeverageOrder();
        order.setCode(newOrderCode(now));
        order.setScheduledAt(cart.getScheduledAt());
        order.setPointsDiscount(eval.pointsDiscount());
        order.setSessionId(cart.getSessionId());
        order.setUserId(cart.getUserId());
        order.setCartId(cart.getId());
        order.setStore(cart.getStore());
        order.setFulfillmentType(cart.getFulfillmentType());
        if (cart.getFulfillmentType() == FulfillmentType.DELIVERY) {
            order.setDeliveryAddressLine(cart.getDeliveryAddressLine());
            order.setDeliveryLatitude(cart.getDeliveryLatitude());
            order.setDeliveryLongitude(cart.getDeliveryLongitude());
            order.setDeliveryNote(cart.getDeliveryNote());
            order.setDeliveryDistanceKm(eval.deliveryQuote().distanceKm());
            order.setDeliveryReceiverName(cart.getDeliveryReceiverName());
            order.setDeliveryReceiverPhone(cart.getDeliveryReceiverPhone());
        }
        order.setCustomerName(req.customer().name().trim());
        order.setCustomerPhone(req.customer().phone().trim());
        order.setNote(req.note() == null || req.note().isBlank() ? null : req.note().trim());
        order.setSubtotal(eval.subtotal());
        order.setDeliveryFee(eval.deliveryFee());
        order.setDiscount(eval.discount());
        order.setDeliveryFeeDiscount(eval.deliveryFeeDiscount());
        order.setPromoCode(eval.promotion() != null && eval.promotion().applied() ? eval.promotion().code() : null);
        order.setTotalAmount(eval.total());
        order.setCurrency(CartService.CURRENCY);
        order.setPaymentStatus(OrderPaymentStatus.UNPAID);
        order.setIdempotencyKey(idempotencyKey);
        order.setRequestHash(hash);
        order.setPaymentExpiresAt(now.plus(Duration.ofMinutes(settings.lng("payment_expiry_minutes"))));
        order.setCreatedAt(now);

        int position = 0;
        for (EvaluatedItem e : eval.items()) {
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setPosition(position++);
            item.setProductId(e.line().product().getId());
            item.setProductName(e.line().product().getName());
            item.setSizeCode(e.line().size().getCode());
            item.setSizeLabel(e.line().size().getLabel());
            item.setUnitPrice(e.line().unitPrice());
            item.setQuantity(e.item().getQuantity());
            item.setLineTotal(e.lineTotal());
            item.setNote(e.item().getNote());
            for (OptionItem o : e.line().options()) {
                item.getOptions().add(new OrderItem.Option(o.getId(), o.getName(), o.getGroup().getId(),
                        o.getGroup().getName(), o.getPrice()));
            }
            order.getItems().add(item);
        }
        order.transitionTo(OrderStatus.PENDING_PAYMENT, "Đã tạo đơn, chờ thanh toán", now);

        cart.setStatus(Cart.Status.CHECKED_OUT);
        cart.setUpdatedAt(now);
        carts.save(cart);
        orders.saveAndFlush(order);
        if (order.getFulfillmentType() == FulfillmentType.DELIVERY) {
            deliveries.create(order);
        }
        if (eval.pointsDiscount() > 0) {
            // Tru diem ngay khi dat don; huy / het han thanh toan se tra lai (REDEEM_REVERT) qua LoyaltyService.
            loyalty.redeem(order.getUserId(), (int) eval.pointsDiscount(), order.getId(), order.getCode(), now);
        }
        log.info("operation=order_created order_id={} code={} total={}", order.getId(), order.getCode(),
                order.getTotalAmount());
        return new CreateResult<>(toDto(order), true);
    }

    @Transactional(readOnly = true)
    public OrderDto get(UUID orderId) {
        return toDto(require(orderId));
    }

    @Transactional(readOnly = true)
    public OrderDto getByCode(String code) {
        return toDto(orders.findByCode(code.trim().toUpperCase())
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.")));
    }

    @Transactional(readOnly = true)
    public List<OrderDto> listBySession(String sessionId) {
        return orders.findTop50BySessionIdOrderByCreatedAtDesc(sessionId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> listRecent(OrderStatus status) {
        List<BeverageOrder> list = status == null ? orders.findTop100ByOrderByCreatedAtDesc()
                : orders.findTop100ByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(this::toDto).toList();
    }

    /**
     * Hủy đơn. Chỉ được hủy khi chưa bắt đầu pha chế. Hủy đơn đã thanh toán chỉ đánh dấu REFUND_PENDING:
     * hoàn tiền là nghiệp vụ riêng, sandbox chưa giả lập.
     */
    public OrderDto cancel(UUID orderId, String reason) {
        BeverageOrder order = require(orderId);
        Instant now = clock.instant();
        String note = reason == null || reason.isBlank() ? "Khách hủy đơn" : "Khách hủy đơn: " + reason.trim();
        switch (order.getStatus()) {
            case PENDING_PAYMENT -> {
                payments.closePendingFor(Payment.ReferenceType.BEVERAGE_ORDER, order.getId(),
                        Payment.Status.CANCELLED, "Đơn hàng đã bị hủy");
                if (order.getPaymentStatus() == OrderPaymentStatus.PENDING) {
                    order.setPaymentStatus(OrderPaymentStatus.UNPAID);
                }
            }
            case CONFIRMED -> order.setPaymentStatus(OrderPaymentStatus.REFUND_PENDING);
            default -> throw ApiException.conflict("ORDER_CANNOT_BE_CANCELLED",
                    "Đơn đang ở trạng thái '" + order.getStatus().label() + "', không thể hủy.",
                    Map.of("status", order.getStatus().name()));
        }
        lifecycle.transition(order, OrderStatus.CANCELLED, note, now);
        orders.saveAndFlush(order);
        log.info("operation=order_cancelled order_id={}", order.getId());
        return toDto(order);
    }

    /** Admin huy don o bat ky buoc nao chua ket thuc; don da tra tien danh dau REFUND_PENDING. */
    public OrderDto cancelByAdmin(UUID orderId, String reason) {
        BeverageOrder order = require(orderId);
        if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELLED) {
            throw ApiException.conflict("ORDER_CANNOT_BE_CANCELLED",
                    "Don dang o trang thai '" + order.getStatus().label() + "', khong the huy.",
                    Map.of("status", order.getStatus().name()));
        }
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
            return cancel(orderId, reason);
        }
        order.setPaymentStatus(OrderPaymentStatus.REFUND_PENDING);
        lifecycle.transition(order, OrderStatus.CANCELLED,
                "Admin huy don" + (reason == null || reason.isBlank() ? "" : ": " + reason.trim()), clock.instant());
        orders.saveAndFlush(order);
        return toDto(order);
    }

    /** Chuyen trang thai theo nghiep vu giao hang (shipper nhan/giao/that bai). */
    public BeverageOrder moveTo(UUID orderId, OrderStatus next, String note) {
        BeverageOrder order = require(orderId);
        lifecycle.transition(order, next, note, clock.instant());
        return orders.saveAndFlush(order);
    }

    public BeverageOrder markRefundPending(UUID orderId) {
        BeverageOrder order = require(orderId);
        if (order.getPaymentStatus() == OrderPaymentStatus.PAID) {
            order.setPaymentStatus(OrderPaymentStatus.REFUND_PENDING);
        }
        return orders.saveAndFlush(order);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> listByUser(UUID userId) {
        return orders.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public OrderDto dto(BeverageOrder order) {
        return toDto(order);
    }

    /** Chuyển đơn sang bước kế tiếp (dùng cho admin và job tự động). */
    public OrderDto advance(UUID orderId) {
        BeverageOrder order = require(orderId);
        OrderStatus next = nextStatus(order);
        if (next == null) {
            throw ApiException.conflict("ORDER_CANNOT_ADVANCE",
                    "Đơn ở trạng thái '" + order.getStatus().label() + "' không có bước tiếp theo.");
        }
        lifecycle.transition(order, next, null, clock.instant());
        orders.saveAndFlush(order);
        return toDto(order);
    }

    public void expireIfOverdue(UUID orderId) {
        BeverageOrder order = require(orderId);
        Instant now = clock.instant();
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT || order.getPaymentExpiresAt().isAfter(now)) {
            return;
        }
        payments.closePendingFor(Payment.ReferenceType.BEVERAGE_ORDER, order.getId(), Payment.Status.EXPIRED,
                "Đơn hàng hết thời gian thanh toán");
        order.setPaymentStatus(OrderPaymentStatus.EXPIRED);
        lifecycle.transition(order, OrderStatus.CANCELLED, "Hết thời gian thanh toán", now);
        log.info("operation=order_expired order_id={}", order.getId());
    }

    public void autoAdvanceIfDue(UUID orderId) {
        BeverageOrder order = require(orderId);
        Instant due = clock.instant().minusSeconds(props.progress().stepSeconds());
        if (order.getScheduledAt() != null && order.getScheduledAt().isAfter(scheduledDueThreshold())) {
            // Don hen gio: chua den scheduled_at - thoi gian pha thi khong tu day.
            return;
        }
        if (AUTO_ADVANCE_STATUSES.contains(order.getStatus()) && !order.getStatusUpdatedAt().isAfter(due)) {
            // Cua hang dang truc: quan tu bam Nhan don / Pha xong, timer bo qua hai buoc nay.
            if ((order.getStatus() == OrderStatus.CONFIRMED || order.getStatus() == OrderStatus.PREPARING)
                    && storeDuty.isOnDuty(order.getStore().getId())) {
                return;
            }
            OrderStatus next = nextStatus(order);
            if (next != null) {
                lifecycle.transition(order, next, "Tự động (sandbox)", clock.instant());
            }
        }
    }

    /** Don hen gio co scheduled_at sau moc nay thi chua vao man hinh quan va chua duoc tu day. */
    public Instant scheduledDueThreshold() {
        return clock.instant().plus(Duration.ofMinutes(props.ordering().scheduledLeadMinutes()));
    }

    @Transactional(readOnly = true)
    public List<UUID> findScheduledReminderDueIds() {
        return orders.findIdsScheduledReminderDue(
                EnumSet.of(OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP),
                scheduledDueThreshold());
    }

    /** Thong bao (mot lan) khi don hen gio sap toi gio. */
    public void sendScheduledReminder(UUID orderId) {
        BeverageOrder order = require(orderId);
        if (order.getScheduledReminderSentAt() != null) {
            return;
        }
        order.setScheduledReminderSentAt(clock.instant());
        orders.saveAndFlush(order);
        notifications.scheduledReminder(order);
    }

    private String newOrderCode(Instant now) {
        String date = java.time.format.DateTimeFormatter.ofPattern("ddMMyy").format(now.atZone(props.zoneId()));
        for (int i = 0; i < 20; i++) {
            String code = Support.orderCode(date);
            if (orders.findByCode(code).isEmpty()) {
                return code;
            }
        }
        throw ApiException.conflict("ORDER_CODE_UNAVAILABLE", "Khong tao duoc ma don, hay thu lai.");
    }

    @Transactional(readOnly = true)
    public List<UUID> findPaymentOverdueIds() {
        return orders.findIdsPaymentOverdue(OrderStatus.PENDING_PAYMENT, clock.instant());
    }

    @Transactional(readOnly = true)
    public List<UUID> findIdsToAdvance() {
        return orders.findIdsToAdvance(AUTO_ADVANCE_STATUSES,
                clock.instant().minusSeconds(props.progress().stepSeconds()));
    }

    BeverageOrder require(UUID orderId) {
        return orders.findById(orderId)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng."));
    }

    private static OrderStatus nextStatus(BeverageOrder order) {
        return switch (order.getStatus()) {
            case CONFIRMED -> OrderStatus.PREPARING;
            case PREPARING -> OrderStatus.READY_FOR_PICKUP;
            // Don giao hang: sau READY_FOR_PICKUP do shipper (hoac admin mo phong shipper) hoan tat.
            case READY_FOR_PICKUP, DELIVERING -> order.getFulfillmentType() == FulfillmentType.DELIVERY
                    ? null : OrderStatus.COMPLETED;
            default -> null;
        };
    }

    private OrderDto toDto(BeverageOrder o) {
        Store store = o.getStore();
        List<OrderItemDto> items = o.getItems().stream()
                .map(i -> new OrderItemDto(i.getProductId(), i.getProductName(), i.getSizeCode(), i.getSizeLabel(),
                        i.getOptions().stream()
                                .map(op -> new SelectedOptionDto(op.getGroupId(), op.getGroupName(),
                                        op.getOptionId(), op.getOptionName(), op.getPrice()))
                                .toList(),
                        i.getQuantity(), i.getUnitPrice(), i.getLineTotal(), i.getNote()))
                .toList();
        DeliveryAddressDto address = o.getFulfillmentType() == FulfillmentType.DELIVERY
                ? new DeliveryAddressDto(o.getDeliveryAddressLine(), o.getDeliveryLatitude(),
                        o.getDeliveryLongitude(), o.getDeliveryNote(), o.getDeliveryReceiverName(),
                        o.getDeliveryReceiverPhone())
                : null;
        var latestPayment = payments.latestFor(Payment.ReferenceType.BEVERAGE_ORDER, o.getId()).orElse(null);
        List<StatusHistoryDto> history = o.getHistory().stream()
                .map(h -> new StatusHistoryDto(h.getStatus(), h.getStatus().label(), h.getNote(), h.getCreatedAt()))
                .toList();
        return new OrderDto(o.getId(), o.getCode(), o.getStatus(), o.getStatus().label(), o.getPaymentStatus(),
                new StoreRef(store.getId(), store.getName(), store.getAddress(), storeHours.isOpenNow(store)),
                o.getFulfillmentType(), address, o.getDeliveryDistanceKm(),
                new CustomerDto(o.getCustomerName(), o.getCustomerPhone()), items,
                new PricingDto(o.getSubtotal(), o.getDeliveryFee(), o.getDeliveryFeeDiscount(), o.getDiscount(),
                        o.getPointsDiscount(), o.getTotalAmount(), o.getCurrency()),
                o.getPromoCode(), o.getNote(), o.getPaymentExpiresAt(), allowedActions(o),
                latestPayment, history, o.getSessionId(), o.getCreatedAt(), o.getUpdatedAt(), o.getUserId(),
                deliveries.view(o), reviews.forOrder(o.getId()), latestPayment, o.getScheduledAt(),
                o.getScheduledAt() != null);
    }

    private List<OrderAction> allowedActions(BeverageOrder o) {
        List<OrderAction> actions = new ArrayList<>();
        if (o.getStatus() == OrderStatus.PENDING_PAYMENT && o.getPaymentStatus() != OrderPaymentStatus.PAID
                && o.getPaymentExpiresAt().isAfter(clock.instant())) {
            actions.add(OrderAction.PAY);
        }
        if (o.getStatus() == OrderStatus.PENDING_PAYMENT || o.getStatus() == OrderStatus.CONFIRMED) {
            actions.add(OrderAction.CANCEL);
        }
        return actions;
    }
}

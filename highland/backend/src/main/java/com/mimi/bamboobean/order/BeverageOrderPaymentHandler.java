package com.mimi.bamboobean.order;

import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.notification.NotificationService;
import com.mimi.bamboobean.payment.Payment;
import com.mimi.bamboobean.payment.PaymentReferenceHandler;

/** Áp dụng kết quả thanh toán lên đơn đồ uống. Chạy trong transaction của PaymentService. */
@Component
class BeverageOrderPaymentHandler implements PaymentReferenceHandler {

    private static final Logger log = LoggerFactory.getLogger(BeverageOrderPaymentHandler.class);

    private final OrderRepository orders;
    private final Clock clock;
    private final OrderLifecycle lifecycle;

    private final NotificationService notifications;

    BeverageOrderPaymentHandler(OrderRepository orders, Clock clock, OrderLifecycle lifecycle,
            NotificationService notifications) {
        this.notifications = notifications;
        this.orders = orders;
        this.clock = clock;
        this.lifecycle = lifecycle;
    }

    @Override
    public Payment.ReferenceType type() {
        return Payment.ReferenceType.BEVERAGE_ORDER;
    }

    @Override
    public PayableReference loadPayable(UUID referenceId) {
        BeverageOrder o = require(referenceId);
        if (o.getPaymentStatus() == OrderPaymentStatus.PAID) {
            throw ApiException.conflict("ORDER_ALREADY_PAID", "Đơn hàng đã được thanh toán.");
        }
        if (o.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw ApiException.conflict("ORDER_NOT_PAYABLE",
                    "Đơn đang ở trạng thái '" + o.getStatus().label() + "', không thể thanh toán.",
                    Map.of("status", o.getStatus().name()));
        }
        if (!o.getPaymentExpiresAt().isAfter(clock.instant())) {
            throw ApiException.conflict("ORDER_PAYMENT_WINDOW_EXPIRED",
                    "Đơn hàng đã hết thời gian thanh toán, vui lòng đặt lại.");
        }
        return new PayableReference(o.getId(), o.getTotalAmount(), o.getCurrency(), o.getPaymentExpiresAt());
    }

    @Override
    public void onPaymentCreated(UUID referenceId, Payment payment) {
        BeverageOrder o = require(referenceId);
        o.setPaymentStatus(OrderPaymentStatus.PENDING);
        // Luôn chạm updated_at để tăng version: hai request tạo payment song song sẽ có một bên bị từ chối.
        o.setUpdatedAt(clock.instant());
    }

    @Override
    public void onPaymentSucceeded(UUID referenceId, Payment payment) {
        BeverageOrder o = require(referenceId);
        Instant now = clock.instant();
        if (o.getStatus() == OrderStatus.PENDING_PAYMENT) {
            o.setPaymentStatus(OrderPaymentStatus.PAID);
            lifecycle.transition(o, OrderStatus.CONFIRMED, "Thanh toán thành công (" + payment.getTransactionReference() + ")",
                    now);
        } else {
            // Thanh toán thành công đến sau khi đơn đã hủy/hết hạn: không mở lại đơn, đánh dấu cần hoàn tiền.
            o.setPaymentStatus(OrderPaymentStatus.REFUND_PENDING);
            o.setUpdatedAt(now);
            log.warn("operation=late_payment_success order_id={} payment_id={}", o.getId(), payment.getId());
        }
    }

    @Override
    public void onPaymentFailed(UUID referenceId, Payment payment) {
        BeverageOrder o = require(referenceId);
        if (o.getStatus() == OrderStatus.PENDING_PAYMENT && o.getPaymentStatus() != OrderPaymentStatus.PAID) {
            o.setPaymentStatus(payment.getStatus() == Payment.Status.CANCELLED
                    ? OrderPaymentStatus.UNPAID : OrderPaymentStatus.FAILED);
            o.setUpdatedAt(clock.instant());
            if (payment.getStatus() != Payment.Status.CANCELLED) {
                notifications.paymentFailed(o, payment.getFailureReason());
            }
        }
    }

    @Override
    public void onPaymentExpired(UUID referenceId, Payment payment) {
        BeverageOrder o = require(referenceId);
        if (o.getStatus() == OrderStatus.PENDING_PAYMENT && o.getPaymentStatus() == OrderPaymentStatus.PENDING) {
            o.setPaymentStatus(OrderPaymentStatus.EXPIRED);
            o.setUpdatedAt(clock.instant());
        }
    }

    private BeverageOrder require(UUID id) {
        return orders.findById(id)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng."));
    }
}

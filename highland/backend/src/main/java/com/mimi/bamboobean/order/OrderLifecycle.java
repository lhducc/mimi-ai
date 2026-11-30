package com.mimi.bamboobean.order;

import java.time.Instant;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/** Noi duy nhat chuyen trang thai don: ghi lich su roi phat su kien (tich diem, gan shipper, dem ma uu dai...). */
@Component
public class OrderLifecycle {

    /** Phat dong bo trong cung transaction. {@code from} la trang thai truoc khi chuyen. */
    public record OrderStatusChanged(BeverageOrder order, OrderStatus from, OrderStatus to) {
    }

    private final ApplicationEventPublisher publisher;

    public OrderLifecycle(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    public void transition(BeverageOrder order, OrderStatus next, String note, Instant now) {
        OrderStatus from = order.getStatus();
        order.transitionTo(next, note, now);
        publisher.publishEvent(new OrderStatusChanged(order, from, next));
    }
}

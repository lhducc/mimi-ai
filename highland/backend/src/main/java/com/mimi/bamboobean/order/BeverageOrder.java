package com.mimi.bamboobean.order;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.mimi.bamboobean.cart.FulfillmentType;
import com.mimi.bamboobean.catalog.Store;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "orders")
@Getter
@Setter
public class BeverageOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Mã đơn dễ đọc cho người dùng, dạng ddMMyy-XXXNNNN, ví dụ 291126-UAS1239. */
    private String code;
    private String sessionId;
    private UUID cartId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "store_id")
    private Store store;

    @Enumerated(EnumType.STRING)
    private FulfillmentType fulfillmentType;
    private String deliveryAddressLine;
    private Double deliveryLatitude;
    private Double deliveryLongitude;
    private String deliveryNote;
    private Double deliveryDistanceKm;
    private String deliveryReceiverName;
    private String deliveryReceiverPhone;
    private java.util.UUID userId;
    private long deliveryFeeDiscount;
    /** Gio nhan hen truoc (null = nhan ngay). */
    private Instant scheduledAt;
    private Instant scheduledReminderSentAt;
    /** Tien giam tu diem (1 diem = 1d). */
    private long pointsDiscount;

    private String customerName;
    private String customerPhone;
    private String note;

    private long subtotal;
    private long deliveryFee;
    private long discount;
    private String promoCode;
    private long totalAmount;
    private String currency;

    @Enumerated(EnumType.STRING)
    private OrderStatus status;
    @Enumerated(EnumType.STRING)
    private OrderPaymentStatus paymentStatus;

    private String idempotencyKey;
    private String requestHash;

    private Instant paymentExpiresAt;
    private Instant statusUpdatedAt;
    private Instant createdAt;
    private Instant updatedAt;

    @Version
    private Long version;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<OrderStatusHistory> history = new ArrayList<>();

    public void transitionTo(OrderStatus next, String note, Instant now) {
        this.status = next;
        this.statusUpdatedAt = now;
        this.updatedAt = now;
        this.history.add(new OrderStatusHistory(this, next, note, now));
    }
}

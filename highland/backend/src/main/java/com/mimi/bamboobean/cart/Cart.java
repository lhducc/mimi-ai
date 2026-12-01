package com.mimi.bamboobean.cart;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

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
@Table(name = "cart")
@Getter
@Setter
public class Cart {

    public enum Status { ACTIVE, CHECKED_OUT }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String sessionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    private Store store;

    @Enumerated(EnumType.STRING)
    private Status status;

    @Enumerated(EnumType.STRING)
    private FulfillmentType fulfillmentType;

    private String deliveryAddressLine;
    private Double deliveryLatitude;
    private Double deliveryLongitude;
    private String deliveryNote;
    private String promoCode;
    private String deliveryReceiverName;
    private String deliveryReceiverPhone;
    private java.util.UUID userId;
    /** Gio nhan hen truoc (null = nhan ngay). Da lam tron 5 phut. */
    private Instant scheduledAt;
    /** So diem muon dung (1 diem = 1d), boi so cua 100. */
    private int pointsToUse;

    @OneToMany(mappedBy = "cart", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC")
    private List<CartItem> items = new ArrayList<>();

    private Instant createdAt;
    private Instant updatedAt;

    @Version
    private Long version;

    public boolean hasDeliveryAddress() {
        return deliveryAddressLine != null && deliveryLatitude != null && deliveryLongitude != null;
    }
}

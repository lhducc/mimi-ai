package com.mimi.bamboobean.payment;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Nhật ký sự kiện thanh toán (append-only) để truy vết khi demo. */
@Entity
@Table(name = "payment_event")
@Getter
@Setter
@NoArgsConstructor
public class PaymentEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private UUID paymentId;
    private String eventType;
    private String payload;
    private Instant createdAt;

    public PaymentEvent(UUID paymentId, String eventType, String payload, Instant createdAt) {
        this.paymentId = paymentId;
        this.eventType = eventType;
        this.payload = payload;
        this.createdAt = createdAt;
    }
}

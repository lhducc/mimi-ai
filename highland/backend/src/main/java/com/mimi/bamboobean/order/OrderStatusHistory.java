package com.mimi.bamboobean.order;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "order_status_history")
@Getter
@NoArgsConstructor
public class OrderStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private BeverageOrder order;

    @Enumerated(EnumType.STRING)
    private OrderStatus status;
    private String note;
    private Instant createdAt;

    public OrderStatusHistory(BeverageOrder order, OrderStatus status, String note, Instant createdAt) {
        this.order = order;
        this.status = status;
        this.note = note;
        this.createdAt = createdAt;
    }
}

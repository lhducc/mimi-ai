package com.mimi.bamboobean.order;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Snapshot của món tại thời điểm đặt: đổi giá catalog sau này không ảnh hưởng đơn cũ. */
@Entity
@Table(name = "order_item")
@Getter
@Setter
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private BeverageOrder order;

    private int position;
    private String productId;
    private String productName;
    private String sizeCode;
    private String sizeLabel;
    private long unitPrice;
    private int quantity;
    private long lineTotal;
    private String note;

    @ElementCollection
    @CollectionTable(name = "order_item_option", joinColumns = @JoinColumn(name = "order_item_id"))
    @OrderColumn(name = "position")
    private List<Option> options = new ArrayList<>();

    @Embeddable
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Option {
        private String optionId;
        private String optionName;
        private String groupId;
        private String groupName;
        private long price;
    }
}

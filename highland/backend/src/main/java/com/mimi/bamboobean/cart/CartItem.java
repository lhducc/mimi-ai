package com.mimi.bamboobean.cart;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/** Dòng giỏ hàng chỉ lưu lựa chọn; giá luôn được tính lại từ catalog khi đọc. */
@Entity
@Table(name = "cart_item")
@Getter
@Setter
public class CartItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cart_id")
    private Cart cart;

    private String productId;
    private String sizeCode;
    private int quantity;
    private String note;

    @ElementCollection
    @CollectionTable(name = "cart_item_option", joinColumns = @JoinColumn(name = "cart_item_id"))
    @Column(name = "option_id")
    private Set<String> optionIds = new LinkedHashSet<>();

    private Instant createdAt;
}

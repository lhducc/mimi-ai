package com.mimi.bamboobean.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "option_item")
@Getter
@Setter
public class OptionItem {

    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id")
    private OptionGroup group;

    private String name;
    /** Giá cộng thêm (VND). */
    private long price;
    @Column(name = "is_default")
    private boolean defaultOption;
    private boolean available;
    private int sortOrder;
}

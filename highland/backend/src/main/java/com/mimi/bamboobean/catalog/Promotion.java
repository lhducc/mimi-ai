package com.mimi.bamboobean.catalog;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/** Mã giảm giá theo % trên tạm tính (không tính phí giao), có điều kiện tạm tính tối thiểu. */
@Entity
@Table(name = "promotion")
@Getter
@Setter
public class Promotion {

    @Id
    private String code;
    private String title;
    private String description;
    private int discountPercent;
    private long minSubtotal;
    /** null = không giới hạn số tiền giảm. */
    private Long maxDiscount;
    private boolean active;
    private int sortOrder;

    /** PERCENT | FIXED | FREE_SHIP. */
    @jakarta.persistence.Column(name = "promo_type")
    private String type = "PERCENT";
    /** FIXED: so tien giam; FREE_SHIP: giam toi da phi ship (0 = mien phi toan bo). */
    private long discountAmount;
    private java.time.Instant validFrom;
    private java.time.Instant validTo;
    private Integer usageLimit;
    private Integer perUserLimit;
    private int usedCount;
    private boolean firstOrderOnly;
    /** null = ca hai | PICKUP | DELIVERY. */
    private String fulfillmentType;
    private String categoryId;
    /** Danh muc bi loai khoi phan giam gia (null = khong loai tru). */
    private String excludedCategoryId;
    private String minTier;
    private String imageUrl;
    private java.time.LocalTime dailyFrom;
    private java.time.LocalTime dailyTo;
}

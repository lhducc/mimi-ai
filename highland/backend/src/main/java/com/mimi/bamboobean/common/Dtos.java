package com.mimi.bamboobean.common;

import java.util.UUID;

/** DTO dùng chung giữa cart và order. */
public final class Dtos {

    private Dtos() {
    }

    public record StoreRef(String id, String name, String address, boolean isOpenNow) {
    }

    public record SelectedOptionDto(String groupId, String groupName, String optionId, String name, long price) {
    }

    /** total = subtotal + delivery_fee - delivery_fee_discount - discount - points_discount. */
    public record PricingDto(long subtotal, long deliveryFee, long deliveryFeeDiscount, long discount,
            long pointsDiscount, long total, String currency) {
    }

    public record DeliveryAddressDto(String addressLine, Double latitude, Double longitude, String note,
            String receiverName, String receiverPhone) {
    }

    public record IssueDto(String code, String message, UUID itemId) {
    }

    /** Mã ưu đãi đang gắn vào giỏ; applied=false khi giỏ chưa đủ điều kiện (message giải thích). */
    public record AppliedPromotionDto(String code, String title, boolean applied, long discount, String message,
            String reasonCode) {
    }

    /** Kết quả tạo tài nguyên có hỗ trợ idempotency: created=false nghĩa là trả lại bản đã tạo trước đó. */
    public record CreateResult<T>(T body, boolean created) {
    }
}

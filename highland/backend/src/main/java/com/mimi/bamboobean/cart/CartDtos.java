package com.mimi.bamboobean.cart;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.mimi.bamboobean.common.Dtos.AppliedPromotionDto;
import com.mimi.bamboobean.common.Dtos.DeliveryAddressDto;
import com.mimi.bamboobean.common.Dtos.IssueDto;
import com.mimi.bamboobean.common.Dtos.PricingDto;
import com.mimi.bamboobean.common.Dtos.SelectedOptionDto;
import com.mimi.bamboobean.common.Dtos.StoreRef;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class CartDtos {

    private CartDtos() {
    }

    public record CreateCartRequest(
            @Size(max = 64) String storeId,
            @Size(max = 128) String sessionId,
            FulfillmentType fulfillmentType) {
    }

    /** Chỉ cập nhật các trường được gửi (khác null). */
    public record UpdateCartRequest(
            @Size(max = 64) String storeId,
            FulfillmentType fulfillmentType,
            @Valid DeliveryAddressInput deliveryAddress,
            @Schema(description = "Gio nhan hen truoc, ISO-8601 (vd 2026-11-30T03:30:00Z). Chuoi rong \"\" = bo hen, nhan ngay. "
                    + "Sai: SCHEDULED_TOO_SOON / SCHEDULED_TOO_FAR / SCHEDULED_STORE_CLOSED.") @Size(max = 40) String scheduledAt,
            @Schema(description = "So diem dung de giam tien (1 diem = 1d), boi so cua 100, toi da 50% tam tinh. 0 = bo dung diem. "
                    + "Loi: NOT_ENOUGH_POINTS, POINTS_LIMIT_EXCEEDED, POINTS_REQUIRE_LOGIN.") @Min(0) Integer pointsToUse) {
    }

    @Schema(description = "Dung lai gio tu mot don cu. Mon da het / khong con hop le bi bo qua va nam trong issues (code ITEM_SKIPPED).")
    public record FromOrderRequest(
            @NotNull UUID orderId,
            FulfillmentType fulfillmentType,
            @Size(max = 64) String storeId) {
    }

    public record DeliveryAddressInput(
            @NotBlank @Size(max = 500) String addressLine,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @Size(max = 300) String note,
            @Size(max = 100) String receiverName,
            @Size(max = 20) String receiverPhone) {
    }

    public record AddCartItemRequest(
            @NotBlank @Size(max = 64) String productId,
            @Size(max = 8) String size,
            @Size(max = 10) List<@NotBlank @Size(max = 64) String> options,
            @Min(1) @Max(20) Integer quantity,
            @Size(max = 200) String note) {
    }

    /** options=null giữ nguyên; options=[] bỏ hết tùy chọn (nhóm bắt buộc sẽ về mặc định). */
    public record UpdateCartItemRequest(
            @Size(max = 8) String size,
            @Size(max = 10) List<@NotBlank @Size(max = 64) String> options,
            @Min(1) @Max(20) Integer quantity,
            @Size(max = 200) String note) {
    }

    public record ApplyPromoRequest(@NotBlank @Size(max = 32) String code) {
    }

    public record CartItemDto(UUID id, String productId, String productName, String size, String sizeLabel,
            List<SelectedOptionDto> options, int quantity, Long unitPrice, Long lineTotal, String note,
            boolean valid, String issueCode) {
    }

    @Schema(description = "Bao gia giao hang theo duong di that (OSRM) hoac du phong haversine x 1.3")
    public record DeliveryInfoDto(
            @Schema(description = "Km theo duong di (hoac du phong)") Double distanceKm,
            boolean deliverable, double maxDistanceKm,
            @Schema(description = "Thoi gian di xe may (phut)") Integer durationMinutes,
            @Schema(description = "OSRM | FALLBACK") String routeSource,
            @Schema(description = "Duong di [[lat,lng],...], toi da 200 diem, tu cua hang den dia chi") List<double[]> route) {
    }

    public record CartDto(UUID id, String sessionId, Cart.Status status, StoreRef store,
            FulfillmentType fulfillmentType, DeliveryAddressDto deliveryAddress, List<CartItemDto> items,
            int itemCount, PricingDto pricing, AppliedPromotionDto promotion, DeliveryInfoDto delivery,
            boolean readyToCheckout, List<IssueDto> issues, Instant updatedAt,
            @Schema(description = "Gio nhan hen truoc (null = nhan ngay)") Instant scheduledAt,
            boolean isScheduled,
            @Schema(description = "Diem dang co cua nguoi dung (0 neu chua dang nhap)") int pointsAvailable,
            @Schema(description = "Diem dang xin dung") int pointsToUse) {
    }
}

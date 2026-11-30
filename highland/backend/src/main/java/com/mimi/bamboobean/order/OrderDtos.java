package com.mimi.bamboobean.order;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.mimi.bamboobean.delivery.DeliveryStore.DeliveryDto;
import com.mimi.bamboobean.review.ReviewService.ReviewDto;

import com.mimi.bamboobean.cart.FulfillmentType;
import com.mimi.bamboobean.common.Dtos.DeliveryAddressDto;
import com.mimi.bamboobean.common.Dtos.PricingDto;
import com.mimi.bamboobean.common.Dtos.SelectedOptionDto;
import com.mimi.bamboobean.common.Dtos.StoreRef;
import com.mimi.bamboobean.payment.PaymentDtos.PaymentSummary;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public final class OrderDtos {

    private OrderDtos() {
    }

    public record CustomerInput(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Pattern(regexp = "^(0|\\+84)[0-9]{9,10}$", message = "Số điện thoại không hợp lệ") String phone) {
    }

    /**
     * expected_total: tổng tiền mà người dùng đã xác nhận. Nếu khác tổng backend tính, đơn bị từ chối
     * (PRICE_CHANGED) để MiMi xác nhận lại với người dùng.
     */
    public record CreateOrderRequest(
            @NotNull UUID cartId,
            @NotNull @Valid CustomerInput customer,
            @PositiveOrZero Long expectedTotal,
            @Schema(description = "Ghi chu cho quan, toi da 255 ky tu (khop app that)") @Size(max = 255) String note,
            @Schema(description = "Gio nhan hen truoc ISO-8601 (ghi de gio da hen trong gio); bo trong = giu nhu gio. "
                    + "Sai: SCHEDULED_TOO_SOON / SCHEDULED_TOO_FAR / SCHEDULED_STORE_CLOSED.") @Size(max = 40) String scheduledAt) {
    }

    public record CancelOrderRequest(@Size(max = 200) String reason) {
    }

    public enum OrderAction { PAY, CANCEL }

    public record CustomerDto(String name, String phone) {
    }

    public record OrderItemDto(String productId, String productName, String size, String sizeLabel,
            List<SelectedOptionDto> options, int quantity, long unitPrice, long lineTotal, String note) {
    }

    public record StatusHistoryDto(OrderStatus status, String statusLabel, String note, Instant at) {
    }

    public record OrderDto(UUID id, String code, OrderStatus status, String statusLabel,
            OrderPaymentStatus paymentStatus, StoreRef store, FulfillmentType fulfillmentType,
            DeliveryAddressDto deliveryAddress, Double deliveryDistanceKm, CustomerDto customer,
            List<OrderItemDto> items, PricingDto pricing, String promoCode, String note, Instant paymentExpiresAt,
            List<OrderAction> allowedActions, PaymentSummary latestPayment, List<StatusHistoryDto> statusHistory,
            String sessionId, Instant createdAt, Instant updatedAt, UUID userId, DeliveryDto delivery,
            ReviewDto review, PaymentSummary payment,
            @Schema(description = "Gio nhan hen truoc (null = nhan ngay)") Instant scheduledAt,
            boolean isScheduled) {
    }
}

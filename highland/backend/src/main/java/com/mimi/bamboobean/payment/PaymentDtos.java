package com.mimi.bamboobean.payment;

import java.time.Instant;
import java.util.UUID;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    public record CreatePaymentRequest(
            @NotNull Payment.ReferenceType referenceType,
            @NotNull UUID referenceId,
            Payment.Method paymentMethod) {
    }

    public enum SimulationResult { SUCCESS, FAILED, CANCELLED }

    public record SimulatePaymentRequest(
            @NotNull SimulationResult result,
            @Size(max = 64) String checkoutToken,
            @Size(max = 200) String reason) {
    }

    /**
     * checkout_token và checkout_url chỉ trả về khi tạo payment (hoặc khi gọi lại tạo payment và nhận lại
     * payment PENDING cũ). GET /payments/{id} không trả bí mật này.
     */
    public record PaymentDto(UUID id, Payment.ReferenceType referenceType, UUID referenceId, long amount,
            String currency, Payment.Method paymentMethod, Payment.Status status, String checkoutUrl,
            String checkoutToken, String transactionReference, String failureReason, Instant expiresAt,
            Instant createdAt, Instant completedAt) {
    }

    public record PaymentSummary(UUID id, Payment.Status status, long amount, String failureReason,
            Instant expiresAt) {
    }
}

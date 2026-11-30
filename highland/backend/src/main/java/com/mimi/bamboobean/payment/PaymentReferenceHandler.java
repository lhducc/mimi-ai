package com.mimi.bamboobean.payment;

import java.time.Instant;
import java.util.UUID;

/**
 * Cầu nối giữa module thanh toán và nghiệp vụ được thanh toán (đơn đồ uống, sau này có thể là vé phim).
 * Module thanh toán không biết chi tiết đơn hàng; nó chỉ hỏi số tiền và báo kết quả qua interface này.
 */
public interface PaymentReferenceHandler {

    Payment.ReferenceType type();

    /** Ném ApiException nếu tham chiếu không tồn tại hoặc không còn thanh toán được. */
    PayableReference loadPayable(UUID referenceId);

    void onPaymentCreated(UUID referenceId, Payment payment);

    void onPaymentSucceeded(UUID referenceId, Payment payment);

    /** Gọi khi thanh toán FAILED hoặc CANCELLED. */
    void onPaymentFailed(UUID referenceId, Payment payment);

    void onPaymentExpired(UUID referenceId, Payment payment);

    record PayableReference(UUID referenceId, long amount, String currency, Instant payBefore) {
    }
}

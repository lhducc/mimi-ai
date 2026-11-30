package com.mimi.bamboobean.payment;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "payment")
@Getter
@Setter
public class Payment {

    public enum Status { PENDING, SUCCESS, FAILED, CANCELLED, EXPIRED }

    public enum ReferenceType { BEVERAGE_ORDER }

    /** Chỉ có phương thức giả lập. Không kết nối cổng thanh toán thật. */
    public enum Method { SANDBOX_WALLET }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    private ReferenceType referenceType;
    private UUID referenceId;

    private long amount;
    private String currency;

    @Enumerated(EnumType.STRING)
    private Method paymentMethod;

    @Enumerated(EnumType.STRING)
    private Status status;

    /** Bí mật một lần để trang thanh toán giả lập xác nhận giao dịch (thay cho đăng nhập ví). */
    private String checkoutToken;
    private String transactionReference;
    private String failureReason;

    private String idempotencyKey;
    private String requestHash;

    private Instant expiresAt;
    private Instant createdAt;
    private Instant completedAt;
    private Instant updatedAt;

    @Version
    private Long version;
}

package com.mimi.bamboobean.payment;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.common.AdminGuard;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Dtos.CreateResult;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.payment.PaymentDtos.CreatePaymentRequest;
import com.mimi.bamboobean.payment.PaymentDtos.PaymentDto;
import com.mimi.bamboobean.payment.PaymentDtos.PaymentSummary;
import com.mimi.bamboobean.payment.PaymentDtos.SimulatePaymentRequest;
import com.mimi.bamboobean.payment.PaymentReferenceHandler.PayableReference;
import com.mimi.bamboobean.payment.PaymentRepositories.PaymentEventRepository;
import com.mimi.bamboobean.payment.PaymentRepositories.PaymentRepository;

/**
 * Thanh toán giả lập. Payment Service là nguồn xác định trạng thái thanh toán:
 * đơn hàng chỉ chuyển sang PAID khi payment ở đây chuyển sang SUCCESS.
 */
@Service
@Transactional
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final DateTimeFormatter TX_DATE = DateTimeFormatter.ofPattern("yyMMdd").withZone(ZoneOffset.UTC);

    private final PaymentRepository payments;
    private final PaymentEventRepository events;
    private final Map<Payment.ReferenceType, PaymentReferenceHandler> handlers;
    private final SandboxProperties props;
    private final AdminGuard adminGuard;
    private final Clock clock;

    public PaymentService(PaymentRepository payments, PaymentEventRepository events,
            List<PaymentReferenceHandler> handlers, SandboxProperties props, AdminGuard adminGuard, Clock clock) {
        this.payments = payments;
        this.events = events;
        this.handlers = handlers.stream()
                .collect(Collectors.toMap(PaymentReferenceHandler::type, Function.identity()));
        this.props = props;
        this.adminGuard = adminGuard;
        this.clock = clock;
    }

    public CreateResult<PaymentDto> create(CreatePaymentRequest req, String idempotencyKey) {
        Payment.Method method = req.paymentMethod() == null ? Payment.Method.SANDBOX_WALLET : req.paymentMethod();
        String hash = Support.sha256(req.referenceType() + "|" + req.referenceId() + "|" + method);

        if (idempotencyKey != null) {
            Optional<Payment> previous = payments.findByIdempotencyKey(idempotencyKey);
            if (previous.isPresent()) {
                if (!hash.equals(previous.get().getRequestHash())) {
                    throw ApiException.unprocessable("IDEMPOTENCY_KEY_REUSED",
                            "Idempotency-Key này đã được dùng cho một yêu cầu thanh toán khác.");
                }
                return new CreateResult<>(toDto(previous.get(), true), false);
            }
        }

        PaymentReferenceHandler handler = handler(req.referenceType());
        Instant now = clock.instant();

        // Mỗi đơn chỉ có tối đa một payment PENDING còn hiệu lực: trả lại payment đó thay vì tạo thêm.
        for (Payment pending : payments.findByReferenceTypeAndReferenceIdAndStatus(req.referenceType(),
                req.referenceId(), Payment.Status.PENDING)) {
            if (pending.getExpiresAt().isAfter(now)) {
                return new CreateResult<>(toDto(pending, true), false);
            }
            expire(pending, handler, now);
        }

        PayableReference ref = handler.loadPayable(req.referenceId());
        Instant expiresAt = now.plus(Duration.ofMinutes(props.payment().expiryMinutes()));
        if (ref.payBefore() != null && ref.payBefore().isBefore(expiresAt)) {
            expiresAt = ref.payBefore();
        }

        Payment p = new Payment();
        p.setReferenceType(req.referenceType());
        p.setReferenceId(req.referenceId());
        p.setAmount(ref.amount());
        p.setCurrency(ref.currency());
        p.setPaymentMethod(method);
        p.setStatus(Payment.Status.PENDING);
        p.setCheckoutToken(Support.randomToken());
        p.setIdempotencyKey(idempotencyKey);
        p.setRequestHash(hash);
        p.setExpiresAt(expiresAt);
        p.setCreatedAt(now);
        p.setUpdatedAt(now);
        payments.saveAndFlush(p);

        event(p, "CREATED", "amount=" + p.getAmount() + " " + p.getCurrency(), now);
        handler.onPaymentCreated(p.getReferenceId(), p);
        log.info("operation=payment_created payment_id={} reference_id={} amount={}", p.getId(),
                p.getReferenceId(), p.getAmount());
        return new CreateResult<>(toDto(p, true), true);
    }

    @Transactional(readOnly = true)
    public PaymentDto get(UUID paymentId) {
        return toDto(require(paymentId), false);
    }

    /**
     * Giả lập kết quả từ cổng thanh toán. Cho phép khi có checkout_token đúng (trang thanh toán giả lập)
     * hoặc X-Admin-Key hợp lệ. Gọi lại với cùng kết quả là idempotent.
     */
    public PaymentDto simulate(UUID paymentId, SimulatePaymentRequest req, String adminKey) {
        if (!props.payment().simulationEnabled()) {
            throw ApiException.forbidden("SIMULATION_DISABLED", "Giả lập thanh toán đang bị tắt trên môi trường này.");
        }
        Payment p = require(paymentId);
        boolean admin = adminGuard.matches(adminKey);
        if (!admin && !tokenMatches(p, req.checkoutToken())) {
            throw ApiException.forbidden("INVALID_CHECKOUT_TOKEN", "checkout_token không hợp lệ cho payment này.");
        }

        Payment.Status target = switch (req.result()) {
            case SUCCESS -> Payment.Status.SUCCESS;
            case FAILED -> Payment.Status.FAILED;
            case CANCELLED -> Payment.Status.CANCELLED;
        };
        if (p.getStatus() != Payment.Status.PENDING) {
            if (p.getStatus() == target) {
                return toDto(p, false);
            }
            throw ApiException.conflict("PAYMENT_ALREADY_FINALIZED",
                    "Payment đã ở trạng thái " + p.getStatus() + ", không thể chuyển sang " + target + ".",
                    Map.of("current_status", p.getStatus().name()));
        }
        Instant now = clock.instant();
        if (!p.getExpiresAt().isAfter(now)) {
            throw ApiException.conflict("PAYMENT_EXPIRED", "Payment đã hết hạn, hãy tạo payment mới.");
        }

        PaymentReferenceHandler handler = handler(p.getReferenceType());
        p.setStatus(target);
        p.setUpdatedAt(now);
        p.setCompletedAt(now);
        String actor = admin ? "admin" : "checkout_page";
        switch (target) {
            case SUCCESS -> {
                p.setTransactionReference("SBX" + TX_DATE.format(now) + Support.randomCode(8));
                event(p, "SUCCEEDED", "actor=" + actor + " tx=" + p.getTransactionReference(), now);
                handler.onPaymentSucceeded(p.getReferenceId(), p);
            }
            case FAILED -> {
                p.setFailureReason(req.reason() == null || req.reason().isBlank()
                        ? "Giả lập: giao dịch bị từ chối" : req.reason().trim());
                event(p, "FAILED", "actor=" + actor + " reason=" + p.getFailureReason(), now);
                handler.onPaymentFailed(p.getReferenceId(), p);
            }
            case CANCELLED -> {
                p.setFailureReason("Người dùng hủy thanh toán");
                event(p, "CANCELLED", "actor=" + actor, now);
                handler.onPaymentFailed(p.getReferenceId(), p);
            }
            default -> throw new IllegalStateException();
        }
        payments.saveAndFlush(p);
        log.info("operation=payment_simulated payment_id={} status={} actor={}", p.getId(), p.getStatus(), actor);
        return toDto(p, false);
    }

    /** Job định kỳ: hết hạn một payment PENDING quá hạn. */
    public void expireIfOverdue(UUID paymentId) {
        Payment p = require(paymentId);
        Instant now = clock.instant();
        if (p.getStatus() == Payment.Status.PENDING && !p.getExpiresAt().isAfter(now)) {
            expire(p, handler(p.getReferenceType()), now);
        }
    }

    @Transactional(readOnly = true)
    public List<UUID> findOverduePendingIds() {
        return payments.findIdsByStatusAndExpiresAtBefore(Payment.Status.PENDING, clock.instant());
    }

    /**
     * Dùng khi chủ đơn hủy hoặc đơn hết hạn: đóng các payment PENDING mà không gọi ngược handler
     * (bên gọi đã tự cập nhật trạng thái đơn).
     */
    public void closePendingFor(Payment.ReferenceType type, UUID referenceId, Payment.Status finalStatus,
            String reason) {
        Instant now = clock.instant();
        for (Payment p : payments.findByReferenceTypeAndReferenceIdAndStatus(type, referenceId,
                Payment.Status.PENDING)) {
            p.setStatus(finalStatus);
            p.setFailureReason(reason);
            p.setCompletedAt(now);
            p.setUpdatedAt(now);
            event(p, finalStatus.name(), "reason=" + reason, now);
        }
    }

    @Transactional(readOnly = true)
    public Optional<PaymentSummary> latestFor(Payment.ReferenceType type, UUID referenceId) {
        return payments.findFirstByReferenceTypeAndReferenceIdOrderByCreatedAtDesc(type, referenceId)
                .map(p -> new PaymentSummary(p.getId(), p.getStatus(), p.getAmount(), p.getFailureReason(),
                        p.getExpiresAt()));
    }

    private void expire(Payment p, PaymentReferenceHandler handler, Instant now) {
        p.setStatus(Payment.Status.EXPIRED);
        p.setFailureReason("Hết thời gian thanh toán");
        p.setCompletedAt(now);
        p.setUpdatedAt(now);
        event(p, "EXPIRED", null, now);
        handler.onPaymentExpired(p.getReferenceId(), p);
        log.info("operation=payment_expired payment_id={}", p.getId());
    }

    private Payment require(UUID paymentId) {
        return payments.findById(paymentId)
                .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy payment."));
    }

    private PaymentReferenceHandler handler(Payment.ReferenceType type) {
        PaymentReferenceHandler h = handlers.get(type);
        if (h == null) {
            throw ApiException.unprocessable("UNSUPPORTED_REFERENCE_TYPE", "Chưa hỗ trợ thanh toán cho " + type + ".");
        }
        return h;
    }

    private void event(Payment p, String type, String payload, Instant now) {
        events.save(new PaymentEvent(p.getId(), type, payload, now));
    }

    private static boolean tokenMatches(Payment p, String token) {
        return token != null && MessageDigest.isEqual(token.getBytes(StandardCharsets.UTF_8),
                p.getCheckoutToken().getBytes(StandardCharsets.UTF_8));
    }

    private PaymentDto toDto(Payment p, boolean includeSecret) {
        boolean showCheckout = includeSecret && p.getStatus() == Payment.Status.PENDING;
        String checkoutUrl = showCheckout
                ? props.frontendBaseUrl() + "/thanh-toan/" + p.getId() + "?token=" + p.getCheckoutToken()
                : null;
        return new PaymentDto(p.getId(), p.getReferenceType(), p.getReferenceId(), p.getAmount(), p.getCurrency(),
                p.getPaymentMethod(), p.getStatus(), checkoutUrl, showCheckout ? p.getCheckoutToken() : null,
                p.getTransactionReference(), p.getFailureReason(), p.getExpiresAt(), p.getCreatedAt(),
                p.getCompletedAt());
    }
}

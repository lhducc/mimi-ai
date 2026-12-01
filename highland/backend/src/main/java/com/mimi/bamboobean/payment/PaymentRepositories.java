package com.mimi.bamboobean.payment;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public final class PaymentRepositories {

    private PaymentRepositories() {
    }

    public interface PaymentRepository extends JpaRepository<Payment, UUID> {

        Optional<Payment> findByIdempotencyKey(String idempotencyKey);

        List<Payment> findByReferenceTypeAndReferenceIdAndStatus(Payment.ReferenceType type, UUID referenceId,
                Payment.Status status);

        Optional<Payment> findFirstByReferenceTypeAndReferenceIdOrderByCreatedAtDesc(Payment.ReferenceType type,
                UUID referenceId);

        @Query("select p.id from Payment p where p.status = :status and p.expiresAt < :now")
        List<UUID> findIdsByStatusAndExpiresAtBefore(@Param("status") Payment.Status status,
                @Param("now") Instant now);
    }

    public interface PaymentEventRepository extends JpaRepository<PaymentEvent, Long> {
        List<PaymentEvent> findByPaymentIdOrderByIdAsc(UUID paymentId);
    }
}

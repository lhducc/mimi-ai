package com.mimi.bamboobean.order;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<BeverageOrder, UUID> {

    Optional<BeverageOrder> findByIdempotencyKey(String idempotencyKey);

    Optional<BeverageOrder> findByCartId(UUID cartId);

    Optional<BeverageOrder> findByCode(String code);

    List<BeverageOrder> findTop50BySessionIdOrderByCreatedAtDesc(String sessionId);

    List<BeverageOrder> findTop50ByUserIdOrderByCreatedAtDesc(UUID userId);

    List<BeverageOrder> findTop100ByOrderByCreatedAtDesc();

    List<BeverageOrder> findTop100ByStatusOrderByCreatedAtDesc(OrderStatus status);

    @Query("select o.id from BeverageOrder o where o.status = :status and o.paymentExpiresAt < :now")
    List<UUID> findIdsPaymentOverdue(@Param("status") OrderStatus status, @Param("now") Instant now);

    @Query("select o.id from BeverageOrder o where o.scheduledAt is not null and o.scheduledReminderSentAt is null"
            + " and o.scheduledAt <= :threshold and o.status in :statuses")
    List<UUID> findIdsScheduledReminderDue(@Param("statuses") Collection<OrderStatus> statuses,
            @Param("threshold") Instant threshold);

    @Query("select o.id from BeverageOrder o where o.status in :statuses and o.statusUpdatedAt <= :before")
    List<UUID> findIdsToAdvance(@Param("statuses") Collection<OrderStatus> statuses,
            @Param("before") Instant before);
}

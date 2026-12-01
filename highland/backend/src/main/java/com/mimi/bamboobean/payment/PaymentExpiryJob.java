package com.mimi.bamboobean.payment;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class PaymentExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(PaymentExpiryJob.class);

    private final PaymentService payments;

    public PaymentExpiryJob(PaymentService payments) {
        this.payments = payments;
    }

    @Scheduled(fixedDelayString = "${sandbox.jobs.interval-ms:5000}", initialDelay = 5000)
    public void run() {
        for (UUID id : payments.findOverduePendingIds()) {
            try {
                payments.expireIfOverdue(id);
            } catch (RuntimeException ex) {
                // Có thể xung đột với một request đang xử lý payment này; lần chạy sau sẽ thử lại.
                log.debug("payment_expiry_skipped payment_id={} reason={}", id, ex.getMessage());
            }
        }
    }
}

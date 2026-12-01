package com.mimi.bamboobean.order;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.mimi.bamboobean.config.SandboxProperties;

/** Job định kỳ: hủy đơn quá hạn thanh toán và (tùy cấu hình) tự chuyển trạng thái đơn đã thanh toán. */
@Component
public class OrderJobs {

    private static final Logger log = LoggerFactory.getLogger(OrderJobs.class);

    private final OrderService orders;
    private final SandboxProperties props;

    public OrderJobs(OrderService orders, SandboxProperties props) {
        this.orders = orders;
        this.props = props;
    }

    @Scheduled(fixedDelayString = "${sandbox.jobs.interval-ms:5000}", initialDelay = 5000)
    public void run() {
        for (UUID id : orders.findPaymentOverdueIds()) {
            runSafely("order_expiry", id, () -> orders.expireIfOverdue(id));
        }
        for (UUID id : orders.findScheduledReminderDueIds()) {
            runSafely("scheduled_reminder", id, () -> orders.sendScheduledReminder(id));
        }
        if (props.progress().autoAdvance()) {
            for (UUID id : orders.findIdsToAdvance()) {
                runSafely("order_auto_advance", id, () -> orders.autoAdvanceIfDue(id));
            }
        }
    }

    private static void runSafely(String job, UUID id, Runnable action) {
        try {
            action.run();
        } catch (RuntimeException ex) {
            log.debug("{}_skipped order_id={} reason={}", job, id, ex.getMessage());
        }
    }
}

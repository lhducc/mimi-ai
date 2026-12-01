package com.mimi.bamboobean.catalog;

import java.time.Clock;
import java.time.LocalTime;

import org.springframework.stereotype.Component;

import com.mimi.bamboobean.config.SandboxProperties;

@Component
public class StoreHours {

    private final SandboxProperties props;
    private final Clock clock;

    public StoreHours(SandboxProperties props, Clock clock) {
        this.props = props;
        this.clock = clock;
    }

    public boolean isOpenNow(Store store) {
        if (store.getStatus() != Store.Status.OPEN) {
            return false;
        }
        if (!props.ordering().enforceOpeningHours()) {
            return true;
        }
        return withinHours(store, LocalTime.now(clock.withZone(props.zoneId())));
    }

    /** Cua hang co mo cua vao thoi diem {@code at} khong (theo gio mo/dong, bat ke co SANDBOX_ENFORCE_OPENING_HOURS). */
    public boolean isOpenAt(Store store, java.time.Instant at) {
        return store.getStatus() == Store.Status.OPEN
                && withinHours(store, at.atZone(props.zoneId()).toLocalTime());
    }

    private static boolean withinHours(Store store, LocalTime now) {
        LocalTime open = store.getOpeningTime();
        LocalTime close = store.getClosingTime();
        if (close.isAfter(open)) {
            return !now.isBefore(open) && now.isBefore(close);
        }
        // Mở qua nửa đêm, ví dụ 07:00 - 01:00
        return !now.isBefore(open) || now.isBefore(close);
    }

    public String closedReason(Store store) {
        if (store.getStatus() == Store.Status.TEMPORARILY_CLOSED) {
            return "Cửa hàng " + store.getName() + " đang tạm đóng cửa.";
        }
        return "Cửa hàng " + store.getName() + " chỉ nhận đơn từ " + store.getOpeningTime() + " đến "
                + store.getClosingTime() + ".";
    }
}

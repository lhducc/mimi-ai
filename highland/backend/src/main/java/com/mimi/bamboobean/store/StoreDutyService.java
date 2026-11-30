package com.mimi.bamboobean.store;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.common.Jx;

/**
 * Trang thai truc (on_duty) theo cua hang. Hieu luc = co bat va lan goi API /store/* gan nhat khong qua 5 phut.
 * Dang nhap STORE thi bat, dang xuat thi tat. Job tu dong doi chieu {@link #isOnDuty} de bo qua hai buoc cua quan.
 */
@Service
@Transactional
public class StoreDutyService {

    /** Khong goi API qua khoang nay thi coi nhu tat. */
    public static final Duration TIMEOUT = Duration.ofMinutes(5);

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public StoreDutyService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public record Duty(boolean onDuty, Instant lastSeenAt) {
    }

    @Transactional(readOnly = true)
    public Duty get(String storeId) {
        List<Duty> rows = jdbc.query("SELECT on_duty, last_seen_at FROM store_duty WHERE store_id = ?",
                (rs, i) -> {
                    Instant seen = Jx.inst(rs, "last_seen_at");
                    boolean flag = rs.getBoolean("on_duty");
                    return new Duty(flag && seen != null && seen.isAfter(clock.instant().minus(TIMEOUT)), seen);
                }, storeId);
        return rows.isEmpty() ? new Duty(false, null) : rows.getFirst();
    }

    @Transactional(readOnly = true)
    public boolean isOnDuty(String storeId) {
        return get(storeId).onDuty();
    }

    /** Bat/tat truc (dong thoi coi nhu vua co hoat dong). */
    public void setOnDuty(String storeId, boolean onDuty) {
        write(storeId, onDuty);
    }

    /** Ghi nhan cua hang vua goi API; giu nguyen co on_duty. */
    public void touch(String storeId) {
        write(storeId, null);
    }

    private void write(String storeId, Boolean onDuty) {
        Object now = Jx.ts(clock.instant());
        if (update(storeId, onDuty, now) == 0) {
            try {
                jdbc.update("INSERT INTO store_duty (store_id, on_duty, last_seen_at, updated_at) VALUES (?,?,?,?)",
                        storeId, onDuty != null && onDuty, now, now);
            } catch (DuplicateKeyException race) {
                update(storeId, onDuty, now);
            }
        }
    }

    private int update(String storeId, Boolean onDuty, Object now) {
        return onDuty == null
                ? jdbc.update("UPDATE store_duty SET last_seen_at = ? WHERE store_id = ?", now, storeId)
                : jdbc.update("UPDATE store_duty SET on_duty = ?, last_seen_at = ?, updated_at = ? WHERE store_id = ?",
                        onDuty, now, now, storeId);
    }
}

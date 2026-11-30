package com.mimi.bamboobean.auth;

import java.time.Instant;
import java.util.UUID;

public record AppUser(UUID id, String name, String phone, String email, Role role, String avatarUrl, boolean active,
        Instant createdAt, String storeId) {

    public enum Role { CUSTOMER, ADMIN, SHIPPER, STORE }

    /** Dang JSON cong khai cua User (khong bao gio co password). */
    public record View(UUID id, String name, String phone, String email, Role role, String avatarUrl,
            Instant createdAt, String storeId) {
    }

    public View view() {
        return new View(id, name, phone, email, role, avatarUrl, createdAt, storeId);
    }
}

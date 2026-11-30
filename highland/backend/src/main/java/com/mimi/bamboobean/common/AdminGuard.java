package com.mimi.bamboobean.common;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.stereotype.Component;

import com.mimi.bamboobean.config.SandboxProperties;

/** Kiểm tra header X-Admin-Key cho các endpoint quản trị / giả lập. */
@Component
public class AdminGuard {

    public static final String HEADER = "X-Admin-Key";

    private final SandboxProperties props;

    public AdminGuard(SandboxProperties props) {
        this.props = props;
    }

    public void require(String providedKey) {
        if (!isConfigured()) {
            throw ApiException.forbidden("ADMIN_DISABLED",
                    "Endpoint quản trị đang tắt vì chưa cấu hình SANDBOX_ADMIN_KEY.");
        }
        if (!matches(providedKey)) {
            throw ApiException.unauthorized("INVALID_ADMIN_KEY", "Thiếu hoặc sai X-Admin-Key.");
        }
    }

    public boolean matches(String providedKey) {
        if (!isConfigured() || providedKey == null) {
            return false;
        }
        return MessageDigest.isEqual(providedKey.getBytes(StandardCharsets.UTF_8),
                props.adminKey().getBytes(StandardCharsets.UTF_8));
    }

    private boolean isConfigured() {
        return props.adminKey() != null && !props.adminKey().isBlank();
    }
}

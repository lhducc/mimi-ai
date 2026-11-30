package com.mimi.bamboobean.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.auth.AppUser.Role;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.store.StoreDutyService;

/** Dang ky, dang nhap, phien Bearer (bang auth_session, het han 7 ngay). Mat khau bam BCrypt. */
@Service
public class AuthService {

    public static final Duration SESSION_TTL = Duration.ofDays(7);
    private static final Pattern PHONE = Pattern.compile("^(0|\\+84)[0-9]{9,10}$");

    private static final RowMapper<AppUser> MAPPER = (rs, i) -> new AppUser(Jx.uuid(rs, "id"), rs.getString("name"),
            rs.getString("phone"), rs.getString("email"), Role.valueOf(rs.getString("role")),
            rs.getString("avatar_url"), rs.getBoolean("active"), Jx.inst(rs, "created_at"), rs.getString("store_id"));

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final StoreDutyService duty;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public AuthService(JdbcTemplate jdbc, Clock clock, StoreDutyService duty) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.duty = duty;
    }

    public record AuthResponse(String token, Instant expiresAt, AppUser.View user) {
    }

    public String hash(String rawPassword) {
        return encoder.encode(rawPassword);
    }

    @Transactional
    public AuthResponse register(String name, String phone, String password, String email) {
        String p = normalizePhone(phone);
        if (name == null || name.isBlank() || name.length() > 100) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Ten khong hop le.");
        }
        if (password == null || password.length() < 6 || password.length() > 72) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Mat khau phai tu 6 den 72 ky tu.");
        }
        AppUser user = createUser(name.trim(), p, email == null || email.isBlank() ? null : email.trim(), password,
                Role.CUSTOMER, null);
        return issue(user);
    }

    /** Tao nguoi dung; 409 PHONE_TAKEN neu so dien thoai da dung. */
    @Transactional
    public AppUser createUser(String name, String phone, String email, String password, Role role, String avatarUrl) {
        return createUser(name, phone, email, password, role, avatarUrl, null);
    }

    /** Nhu tren; storeId chi dung cho vai tro STORE (cua hang ma tai khoan phu trach). */
    @Transactional
    public AppUser createUser(String name, String phone, String email, String password, Role role, String avatarUrl,
            String storeId) {
        UUID id = UUID.randomUUID();
        try {
            jdbc.update("INSERT INTO app_user (id, name, phone, email, password_hash, role, avatar_url, active, created_at, store_id)"
                    + " VALUES (?,?,?,?,?,?,?,TRUE,?,?)", id, name, phone, email, hash(password), role.name(),
                    avatarUrl, Jx.ts(clock.instant()), storeId);
        } catch (DuplicateKeyException e) {
            throw ApiException.conflict("PHONE_TAKEN", "So dien thoai da duoc dang ky.");
        }
        return findById(id).orElseThrow();
    }

    @Transactional
    public AuthResponse login(String phone, String password) {
        String p = normalizePhone(phone);
        List<String> hashes = jdbc.queryForList("SELECT password_hash FROM app_user WHERE phone = ?", String.class, p);
        AppUser user = findByPhone(p).orElse(null);
        if (user == null || hashes.isEmpty() || password == null || !encoder.matches(password, hashes.getFirst())
                || !user.active()) {
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "So dien thoai hoac mat khau khong dung.");
        }
        if (user.role() == Role.STORE && user.storeId() != null) {
            duty.setOnDuty(user.storeId(), true);
        }
        return issue(user);
    }

    @Transactional
    public void logout(String token) {
        if (token != null) {
            AppUser user = resolve(token);
            if (user != null && user.role() == Role.STORE && user.storeId() != null) {
                duty.setOnDuty(user.storeId(), false);
            }
            jdbc.update("DELETE FROM auth_session WHERE token_hash = ?", Support.sha256(token));
        }
    }

    /** Nguoi dung ung voi token con han, hoac null. */
    @Transactional
    public AppUser resolve(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        List<AppUser> found = jdbc.query("SELECT u.* FROM auth_session s JOIN app_user u ON u.id = s.user_id"
                + " WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = TRUE", MAPPER, Support.sha256(token),
                Jx.ts(clock.instant()));
        return found.isEmpty() ? null : found.getFirst();
    }

    public static String bearer(String header) {
        return header != null && header.regionMatches(true, 0, "Bearer ", 0, 7) ? header.substring(7).trim() : null;
    }

    public java.util.Optional<AppUser> findById(UUID id) {
        return jdbc.query("SELECT * FROM app_user WHERE id = ?", MAPPER, id).stream().findFirst();
    }

    public java.util.Optional<AppUser> findByPhone(String phone) {
        return jdbc.query("SELECT * FROM app_user WHERE phone = ?", MAPPER, phone).stream().findFirst();
    }

    public AppUser requireRole(AppUser user, Role role) {
        if (user == null) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Can dang nhap.");
        }
        if (user.role() != role) {
            throw ApiException.forbidden("FORBIDDEN_ROLE", "Tai khoan khong co quyen thuc hien thao tac nay.");
        }
        return user;
    }

    public void setPassword(UUID userId, String rawPassword) {
        jdbc.update("UPDATE app_user SET password_hash = ? WHERE id = ?", hash(rawPassword), userId);
        jdbc.update("DELETE FROM auth_session WHERE user_id = ?", userId);
    }

    public static String normalizePhone(String phone) {
        String p = phone == null ? "" : phone.trim();
        if (!PHONE.matcher(p).matches()) {
            throw ApiException.badRequest("VALIDATION_ERROR", "So dien thoai khong hop le.");
        }
        return p;
    }

    private AuthResponse issue(AppUser user) {
        String token = Support.randomToken();
        Instant now = clock.instant();
        Instant exp = now.plus(SESSION_TTL);
        jdbc.update("DELETE FROM auth_session WHERE expires_at < ?", Jx.ts(now));
        jdbc.update("INSERT INTO auth_session (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)",
                Support.sha256(token), user.id(), Jx.ts(now), Jx.ts(exp));
        return new AuthResponse(token, exp, user.view());
    }
}

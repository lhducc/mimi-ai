package com.mimi.bamboobean.auth;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import com.mimi.bamboobean.auth.AppUser.Role;
import com.mimi.bamboobean.common.AdminGuard;
import com.mimi.bamboobean.common.ApiException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Giai ma Bearer token cho moi request /api/** (attribute {@link #ATTR}) va kiem tra vai tro theo tien to:
 * /me -> CUSTOMER, /shipper -> SHIPPER, /store -> STORE (hoac ADMIN), /admin -> ADMIN (hoac X-Admin-Key hop le).
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String ATTR = "currentUser";

    private final AuthService auth;
    private final AdminGuard adminGuard;

    public AuthInterceptor(AuthService auth, AdminGuard adminGuard) {
        this.auth = auth;
        this.adminGuard = adminGuard;
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        if ("OPTIONS".equals(req.getMethod())) {
            return true;
        }
        String token = AuthService.bearer(req.getHeader("Authorization"));
        AppUser user = token == null ? null : auth.resolve(token);
        req.setAttribute(ATTR, user);

        String path = req.getRequestURI();
        if (path.startsWith("/api/v1/me/")) {
            auth.requireRole(user, Role.CUSTOMER);
        } else if (path.startsWith("/api/v1/shipper/")) {
            auth.requireRole(user, Role.SHIPPER);
        } else if (path.startsWith("/api/v1/store/")) {
            // STORE, hoac ADMIN (kem ?store_id=) de kiem tra.
            if (user != null && user.role() == Role.ADMIN) {
                return true;
            }
            auth.requireRole(user, Role.STORE);
        } else if (path.startsWith("/api/v1/admin/")) {
            if (token != null) {
                auth.requireRole(user, Role.ADMIN);
            } else {
                adminGuard.require(req.getHeader(AdminGuard.HEADER));
            }
        }
        return true;
    }

    public static ApiException unauthenticated() {
        return ApiException.unauthorized("UNAUTHENTICATED", "Can dang nhap.");
    }
}

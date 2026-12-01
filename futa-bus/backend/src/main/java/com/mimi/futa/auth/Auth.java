package com.mimi.futa.auth;

import com.mimi.futa.common.ApiException;
import java.util.Arrays;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

/** Static access to the caller of the current request (set by AuthFilter). */
public final class Auth {
  public static final String ATTR = "futa.user";

  private Auth() {}

  public static AuthUser optional() {
    RequestAttributes ra = RequestContextHolder.getRequestAttributes();
    return ra == null ? null : (AuthUser) ra.getAttribute(ATTR, RequestAttributes.SCOPE_REQUEST);
  }

  public static AuthUser login() {
    AuthUser u = optional();
    if (u == null) throw ApiException.unauthorized("Cần đăng nhập.");
    return u;
  }

  /** Requires one of the roles. ADMIN always passes a STAFF or DRIVER check. */
  public static AuthUser require(String... roles) {
    AuthUser u = login();
    boolean ok = Arrays.asList(roles).contains(u.role()) || ("ADMIN".equals(u.role()));
    if (!ok) throw ApiException.forbidden("Tài khoản không có quyền truy cập khu vực này.");
    return u;
  }
}

package com.mimi.futa.auth;

import com.mimi.futa.common.U;
import com.mimi.futa.config.SandboxProps;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Resolves Bearer tokens (auth_session) and the legacy X-Admin-Key header into request attribute. */
@Component
public class AuthFilter extends OncePerRequestFilter {
  private final JdbcTemplate jdbc;
  private final SandboxProps props;

  public AuthFilter(JdbcTemplate jdbc, SandboxProps props) {
    this.jdbc = jdbc;
    this.props = props;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return !request.getRequestURI().startsWith("/api/");
  }

  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    String h = req.getHeader("Authorization");
    if (h != null && h.regionMatches(true, 0, "Bearer ", 0, 7)) {
      String token = h.substring(7).trim();
      List<Map<String, Object>> rows = jdbc.queryForList(
          "select u.* from auth_session s join app_user u on u.id = s.user_id "
              + "where s.token = ? and s.expires_at > ? and u.is_active = true", token, U.ts(U.now()));
      if (!rows.isEmpty()) req.setAttribute(Auth.ATTR, AuthUser.fromRow(rows.get(0)));
    } else if (req.getHeader("X-Admin-Key") != null && req.getHeader("X-Admin-Key").equals(props.adminKey())) {
      req.setAttribute(Auth.ATTR, new AuthUser("admin-key", "Admin (key)", null, null, "ADMIN", "MEMBER", 0, null, null));
    }
    chain.doFilter(req, res);
  }
}

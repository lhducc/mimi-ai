package com.mimi.futa.auth;

import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import jakarta.servlet.http.HttpServletRequest;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
  private static final BCryptPasswordEncoder ENC = new BCryptPasswordEncoder(8);
  private final JdbcTemplate jdbc;

  public AuthController(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public static String hash(String pw) {
    return ENC.encode(pw);
  }

  private Map<String, Object> session(Map<String, Object> userRow) {
    String token = U.rand(48);
    jdbc.update("insert into auth_session(token,user_id,expires_at) values(?,?,?)", token, userRow.get("id"),
        U.ts(U.now().plus(7, ChronoUnit.DAYS)));
    return U.m("token", token, "user", AuthUser.fromRow(userRow).json());
  }

  @PostMapping("/login")
  public Map<String, Object> login(@RequestBody(required = false) Map<String, Object> raw) {
    Body b = Body.of(raw);
    String phone = b.req("phone").replaceAll("\\s", "");
    String pw = b.req("password");
    List<Map<String, Object>> rows = jdbc.queryForList("select * from app_user where phone = ? and is_active = true", phone);
    if (rows.isEmpty() || !ENC.matches(pw, U.s(rows.get(0).get("password_hash")))) {
      throw new ApiException(401, "INVALID_CREDENTIALS", "Invalid credentials", "Số điện thoại hoặc mật khẩu không đúng.");
    }
    return session(rows.get(0));
  }

  @PostMapping("/register")
  public Map<String, Object> register(@RequestBody(required = false) Map<String, Object> raw) {
    Body b = Body.of(raw);
    String name = b.req("name");
    String phone = b.req("phone").replaceAll("\\s", "");
    String pw = b.req("password");
    if (!phone.matches("^0\\d{9}$")) throw ApiException.bad("VALIDATION_ERROR", "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0.");
    if (pw.length() < 6) throw ApiException.bad("VALIDATION_ERROR", "Mật khẩu tối thiểu 6 ký tự.");
    if (jdbc.queryForObject("select count(*) from app_user where phone = ?", Integer.class, phone) > 0) {
      throw ApiException.conflict("PHONE_EXISTS", "Số điện thoại đã được đăng ký.");
    }
    String id = U.id("u");
    jdbc.update("insert into app_user(id,name,phone,email,password_hash,role,tier,points,lifetime_points,is_active,created_at) "
        + "values(?,?,?,?,?,'CUSTOMER','MEMBER',0,0,true,?)", id, name, phone, b.str("email"), hash(pw), U.ts(U.now()));
    return session(jdbc.queryForMap("select * from app_user where id = ?", id));
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout(HttpServletRequest req) {
    String h = req.getHeader("Authorization");
    if (h != null && h.regionMatches(true, 0, "Bearer ", 0, 7)) {
      jdbc.update("delete from auth_session where token = ?", h.substring(7).trim());
    }
    return ResponseEntity.noContent().build();
  }
}

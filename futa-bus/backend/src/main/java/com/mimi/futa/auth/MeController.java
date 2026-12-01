package com.mimi.futa.auth;

import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import com.mimi.futa.loyalty.LoyaltyService;
import com.mimi.futa.notification.NotificationService;
import com.mimi.futa.promo.PromoService;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Profile, saved passengers, recent searches, vouchers, loyalty and notifications of the logged-in user. */
@RestController
@RequestMapping("/api/v1/me")
public class MeController {
  private final JdbcTemplate jdbc;
  private final LoyaltyService loyalty;
  private final NotificationService notifications;
  private final PromoService promos;

  public MeController(JdbcTemplate jdbc, LoyaltyService loyalty, NotificationService notifications, PromoService promos) {
    this.jdbc = jdbc;
    this.loyalty = loyalty;
    this.notifications = notifications;
    this.promos = promos;
  }

  private AuthUser realUser() {
    AuthUser u = Auth.login();
    if ("admin-key".equals(u.id())) throw ApiException.forbidden("Khóa admin không có hồ sơ cá nhân.");
    return u;
  }

  @GetMapping
  public Map<String, Object> me() {
    AuthUser u = realUser();
    return AuthUser.fromRow(jdbc.queryForMap("select * from app_user where id = ?", u.id())).json();
  }

  @PutMapping
  public Map<String, Object> update(@RequestBody(required = false) Map<String, Object> raw) {
    AuthUser u = realUser();
    Body b = Body.of(raw);
    if (b.str("name") != null && !b.str("name").isBlank()) jdbc.update("update app_user set name = ? where id = ?", b.str("name"), u.id());
    if (b.has("email")) jdbc.update("update app_user set email = ? where id = ?", b.str("email"), u.id());
    if (b.has("avatar_url")) jdbc.update("update app_user set avatar_url = ? where id = ?", b.str("avatar_url"), u.id());
    return me();
  }

  @GetMapping("/passengers")
  public Map<String, Object> passengers() {
    List<Map<String, Object>> items = jdbc.query("select * from saved_passenger where user_id = ? order by created_at desc",
        (rs, n) -> U.m("id", rs.getString("id"), "name", rs.getString("name"), "phone", rs.getString("phone"), "id_number", rs.getString("id_number")),
        realUser().id());
    return U.m("items", items);
  }

  @PostMapping("/passengers")
  public Map<String, Object> addPassenger(@RequestBody(required = false) Map<String, Object> raw) {
    Body b = Body.of(raw);
    String id = U.id("sp");
    jdbc.update("insert into saved_passenger(id,user_id,name,phone,id_number,created_at) values(?,?,?,?,?,?)",
        id, realUser().id(), b.req("name"), b.str("phone"), b.str("id_number"), U.ts(U.now()));
    return U.m("id", id, "name", b.str("name"), "phone", b.str("phone"), "id_number", b.str("id_number"));
  }

  @GetMapping("/recent-searches")
  public Map<String, Object> recentSearches() {
    List<Map<String, Object>> items = jdbc.query("select * from recent_search where user_id = ? order by searched_at desc limit 5",
        (rs, n) -> U.m("origin", rs.getString("origin"), "dest", rs.getString("dest"), "date", rs.getString("travel_date"),
            "passengers", rs.getInt("passengers"), "searched_at", U.iso(rs.getTimestamp("searched_at"))), realUser().id());
    return U.m("items", items);
  }

  @GetMapping("/recent-addresses")
  public Map<String, Object> recentAddresses() {
    List<Map<String, Object>> items = jdbc.query("select * from recent_address where user_id = ? order by used_at desc limit 5",
        (rs, n) -> U.m("address", rs.getString("address"), "latitude", rs.getBigDecimal("latitude"), "longitude", rs.getBigDecimal("longitude")),
        realUser().id());
    return U.m("items", items);
  }

  @GetMapping("/vouchers")
  public Map<String, Object> vouchers() {
    List<Map<String, Object>> items = new ArrayList<>();
    for (String code : jdbc.queryForList("select promo_code from user_voucher where user_id = ?", String.class, realUser().id())) {
      Map<String, Object> p = promos.row(code);
      if (p != null) items.add(promos.json(p));
    }
    return U.m("items", items);
  }

  @GetMapping("/loyalty")
  public Map<String, Object> loyaltyInfo() {
    return loyalty.summary(realUser().id());
  }

  @GetMapping("/notifications")
  public Map<String, Object> notificationList(@RequestParam(required = false) Boolean unread) {
    return notifications.list(realUser().id(), Boolean.TRUE.equals(unread));
  }

  @PostMapping("/notifications/{id}/read")
  public ResponseEntity<Void> read(@PathVariable String id) {
    notifications.markRead(realUser().id(), id);
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/notifications/read-all")
  public ResponseEntity<Void> readAll() {
    notifications.markAllRead(realUser().id());
    return ResponseEntity.noContent().build();
  }
}

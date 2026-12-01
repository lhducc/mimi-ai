package com.mimi.futa.loyalty;

import com.mimi.futa.common.U;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Points ledger and tier. 1 point per 1.000đ spent; 1 point = 1đ; tier by lifetime points. */
@Service
public class LoyaltyService {
  public static final int SILVER_AT = 2000;
  public static final int GOLD_AT = 5000;
  public static final int DIAMOND_AT = 15000;

  private final JdbcTemplate jdbc;

  public LoyaltyService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public static String tierFor(int lifetime) {
    if (lifetime >= DIAMOND_AT) return "DIAMOND";
    if (lifetime >= GOLD_AT) return "GOLD";
    if (lifetime >= SILVER_AT) return "SILVER";
    return "MEMBER";
  }

  /** Positive amount earns (and counts toward tier), negative spends. Never lowers the tier. */
  public void record(String userId, int amount, String reason, String bookingCode) {
    if (userId == null || amount == 0) return;
    jdbc.update("insert into loyalty_txn(id,user_id,amount,reason,booking_code,created_at) values(?,?,?,?,?,?)",
        U.id("lt"), userId, amount, reason, bookingCode, U.ts(U.now()));
    jdbc.update("update app_user set points = points + ? where id = ?", amount, userId);
    if (amount > 0) {
      jdbc.update("update app_user set lifetime_points = lifetime_points + ? where id = ?", amount, userId);
      Map<String, Object> u = jdbc.queryForMap("select lifetime_points, tier from app_user where id = ?", userId);
      String t = tierFor(U.i(u.get("lifetime_points")));
      if (com.mimi.futa.auth.AuthUser.tierRank(t) > com.mimi.futa.auth.AuthUser.tierRank(U.s(u.get("tier")))) {
        jdbc.update("update app_user set tier = ? where id = ?", t, userId);
      }
    }
  }

  /** Refund spent points without counting them as newly earned lifetime points. */
  public void giveBack(String userId, int points, String reason, String bookingCode) {
    if (userId == null || points <= 0) return;
    jdbc.update("insert into loyalty_txn(id,user_id,amount,reason,booking_code,created_at) values(?,?,?,?,?,?)",
        U.id("lt"), userId, points, reason, bookingCode, U.ts(U.now()));
    jdbc.update("update app_user set points = points + ? where id = ?", points, userId);
  }

  public Map<String, Object> summary(String userId) {
    Map<String, Object> u = jdbc.queryForMap("select tier, points, lifetime_points from app_user where id = ?", userId);
    int life = U.i(u.get("lifetime_points"));
    String tier = U.s(u.get("tier"));
    String next = switch (tier) {
      case "MEMBER" -> "SILVER";
      case "SILVER" -> "GOLD";
      case "GOLD" -> "DIAMOND";
      default -> null;
    };
    int nextAt = switch (tier) {
      case "MEMBER" -> SILVER_AT;
      case "SILVER" -> GOLD_AT;
      case "GOLD" -> DIAMOND_AT;
      default -> 0;
    };
    List<Map<String, Object>> items = jdbc.query(
        "select * from loyalty_txn where user_id = ? order by created_at desc", (rs, n) -> U.m(
            "id", rs.getString("id"), "amount", rs.getInt("amount"), "reason", rs.getString("reason"),
            "booking_code", rs.getString("booking_code"), "created_at", U.iso(rs.getTimestamp("created_at"))), userId);
    return U.m("tier", tier, "points", U.i(u.get("points")), "lifetime_points", life, "next_tier", next,
        "points_to_next_tier", next == null ? 0 : Math.max(0, nextAt - life), "items", items);
  }
}

package com.mimi.futa.auth;

import com.mimi.futa.common.U;
import java.util.Map;

/** The caller resolved from a Bearer token (or the legacy admin key). */
public record AuthUser(String id, String name, String phone, String email, String role, String tier,
                       int points, String avatarUrl, String stationId) {

  public static AuthUser fromRow(Map<String, Object> r) {
    return new AuthUser(U.s(r.get("id")), U.s(r.get("name")), U.s(r.get("phone")), U.s(r.get("email")),
        U.s(r.get("role")), U.s(r.get("tier")), U.i(r.get("points")), U.s(r.get("avatar_url")), U.s(r.get("station_id")));
  }

  public Map<String, Object> json() {
    return U.m("id", id, "name", name, "phone", phone, "email", email, "role", role, "tier", tier,
        "points", points, "avatar_url", avatarUrl, "station_id", stationId);
  }

  public int tierRank() {
    return tierRank(tier);
  }

  public static int tierRank(String tier) {
    return switch (tier == null ? "" : tier) {
      case "SILVER" -> 1;
      case "GOLD" -> 2;
      case "DIAMOND" -> 3;
      default -> 0;
    };
  }
}

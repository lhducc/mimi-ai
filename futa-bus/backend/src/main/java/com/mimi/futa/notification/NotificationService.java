package com.mimi.futa.notification;

import com.mimi.futa.common.U;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
  private final JdbcTemplate jdbc;

  public NotificationService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  /** Inserts a notification; a repeated dedupeKey is ignored. */
  public void notify(String userId, String kind, String title, String body, String bookingCode, String dedupeKey) {
    if (userId == null || userId.isBlank()) return;
    if (dedupeKey != null && jdbc.queryForObject("select count(*) from notification where dedupe_key = ?", Integer.class, dedupeKey) > 0) return;
    jdbc.update("insert into notification(id,user_id,kind,title,body,booking_code,dedupe_key,created_at) values(?,?,?,?,?,?,?,?)",
        U.id("nt"), userId, kind, title, body, bookingCode, dedupeKey, U.ts(U.now()));
  }

  public Map<String, Object> list(String userId, boolean unreadOnly) {
    List<Map<String, Object>> items = jdbc.query(
        "select * from notification where user_id = ? " + (unreadOnly ? "and read_at is null " : "") + "order by created_at desc limit 100",
        (rs, n) -> U.m("id", rs.getString("id"), "kind", rs.getString("kind"), "title", rs.getString("title"),
            "body", rs.getString("body"), "booking_code", rs.getString("booking_code"),
            "created_at", U.iso(rs.getTimestamp("created_at")), "read_at", U.iso(rs.getTimestamp("read_at"))), userId);
    Integer unread = jdbc.queryForObject("select count(*) from notification where user_id = ? and read_at is null", Integer.class, userId);
    return U.m("items", items, "unread", unread == null ? 0 : unread);
  }

  public void markRead(String userId, String id) {
    jdbc.update("update notification set read_at = ? where id = ? and user_id = ? and read_at is null", U.ts(U.now()), id, userId);
  }

  public void markAllRead(String userId) {
    jdbc.update("update notification set read_at = ? where user_id = ? and read_at is null", U.ts(U.now()), userId);
  }

  /** Reminders 2 hours and 30 minutes before departure, once per booking. */
  @Scheduled(fixedDelay = 60_000, initialDelay = 30_000)
  public void tripReminders() {
    Instant now = U.now();
    List<Map<String, Object>> rows = jdbc.queryForList(
        "select b.code, b.user_id, b.pickup_station_id, t.depart_at, t.is_reverse, r.origin_city, r.dest_city "
            + "from booking b join trip t on t.id = b.trip_id join route r on r.id = t.route_id "
            + "where b.status = 'CONFIRMED' and t.status in ('SCHEDULED','BOARDING') and t.depart_at > ? and t.depart_at <= ?",
        U.ts(now), U.ts(now.plusSeconds(2 * 3600)));
    for (Map<String, Object> r : rows) {
      Instant dep = U.inst(r.get("depart_at"));
      long mins = (dep.getEpochSecond() - now.getEpochSecond()) / 60;
      String dest = U.s(r.get(U.b(r.get("is_reverse")) ? "origin_city" : "dest_city"));
      String code = U.s(r.get("code"));
      String station = r.get("pickup_station_id") == null ? "điểm đón"
          : U.s(jdbc.queryForList("select name from station where id = ?", r.get("pickup_station_id")).stream().findFirst().map(x -> x.get("name")).orElse("điểm đón"));
      String body = "Có mặt tại " + station + " trước " + U.local(dep.minusSeconds(15 * 60)) + ".";
      if (mins <= 30) {
        notify(U.s(r.get("user_id")), "TRIP_SOON", "Chuyến đi " + dest + " khởi hành sau 30 phút", body, code, "soon30:" + code);
      } else {
        notify(U.s(r.get("user_id")), "TRIP_SOON", "Chuyến đi " + dest + " khởi hành sau 2 giờ", body, code, "soon2h:" + code);
      }
    }
  }
}

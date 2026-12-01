package com.mimi.futa.admin;

import com.mimi.futa.auth.Auth;
import com.mimi.futa.booking.BookingService;
import com.mimi.futa.catalog.Lookup;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import com.mimi.futa.config.SandboxProps;
import com.mimi.futa.config.SeedService;
import com.mimi.futa.trip.TripGenerator;
import com.mimi.futa.trip.TripOps;
import com.mimi.futa.trip.TripService;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Admin area (/admin/). Every endpoint requires role ADMIN (or the legacy X-Admin-Key header). */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
  private static final List<String> PAID = List.of("CONFIRMED", "CHECKED_IN", "BOARDED", "COMPLETED");

  private final JdbcTemplate jdbc;
  private final AdminCrud crud;
  private final BookingService bookings;
  private final TripService trips;
  private final TripOps ops;
  private final TripGenerator generator;
  private final SeedService seed;
  private final Lookup lookup;
  private final SandboxProps props;

  public AdminController(JdbcTemplate jdbc, AdminCrud crud, BookingService bookings, TripService trips, TripOps ops,
                         TripGenerator generator, SeedService seed, Lookup lookup, SandboxProps props) {
    this.jdbc = jdbc;
    this.crud = crud;
    this.bookings = bookings;
    this.trips = trips;
    this.ops = ops;
    this.generator = generator;
    this.seed = seed;
    this.lookup = lookup;
    this.props = props;
  }

  private void admin() {
    Auth.require("ADMIN");
  }

  // ------------------------------------------------------------------ dashboard

  @GetMapping("/dashboard")
  public Map<String, Object> dashboard(@RequestParam(defaultValue = "30") int days) {
    admin();
    int span = U.clamp(days, 1, 120);
    Instant now = U.now();
    List<Map<String, Object>> all = jdbc.queryForList(
        "select b.id, b.status, b.total, b.paid_at, b.created_at, b.trip_id, t.depart_at, t.route_id, t.is_reverse, "
            + "(select count(*) from ticket k where k.booking_id = b.id) as tickets from booking b join trip t on t.id = b.trip_id");
    long revenue = 0;
    int tickets = 0;
    int cancelled = 0;
    int expired = 0;
    Map<String, Integer> byStatus = new TreeMap<>();
    Map<String, long[]> byDay = new TreeMap<>();
    Map<String, long[]> byRoute = new HashMap<>();
    Map<Integer, Integer> byHour = new TreeMap<>();
    LocalDate today = LocalDate.now(U.VN);
    for (int i = span - 1; i >= 0; i--) byDay.put(today.minusDays(i).toString(), new long[2]);
    long todayRevenue = 0;
    int todayBookings = 0;
    for (Map<String, Object> b : all) {
      String st = U.s(b.get("status"));
      byStatus.merge(st, 1, Integer::sum);
      if ("CANCELLED".equals(st)) cancelled++;
      if ("EXPIRED".equals(st)) expired++;
      if (U.inst(b.get("created_at")).atZone(U.VN).toLocalDate().equals(today)) todayBookings++;
      if (!PAID.contains(st)) continue;
      int total = U.i(b.get("total"));
      int tk = U.i(b.get("tickets"));
      revenue += total;
      tickets += tk;
      Instant paidAt = b.get("paid_at") != null ? U.inst(b.get("paid_at")) : U.inst(b.get("created_at"));
      String day = paidAt.atZone(U.VN).toLocalDate().toString();
      long[] d = byDay.get(day);
      if (d != null) {
        d[0] += total;
        d[1] += tk;
      }
      if (day.equals(today.toString())) todayRevenue += total;
      byRoute.computeIfAbsent(U.s(b.get("route_id")), k -> new long[2]);
      byRoute.get(U.s(b.get("route_id")))[0] += total;
      byRoute.get(U.s(b.get("route_id")))[1] += tk;
      byHour.merge(U.inst(b.get("depart_at")).atZone(U.VN).getHour(), tk, Integer::sum);
    }
    Map<String, Map<String, Object>> routes = lookup.routes();
    List<Map<String, Object>> topRoutes = byRoute.entrySet().stream()
        .sorted((a, b) -> Long.compare(b.getValue()[0], a.getValue()[0])).limit(8)
        .map(e -> {
          Map<String, Object> r = routes.get(e.getKey());
          return U.m("route_id", e.getKey(), "origin_city", r == null ? null : U.s(r.get("origin_city")), "dest_city", r == null ? null : U.s(r.get("dest_city")),
              "revenue", e.getValue()[0], "tickets", e.getValue()[1]);
        }).toList();
    List<Map<String, Object>> topHours = byHour.entrySet().stream()
        .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue())).limit(8)
        .map(e -> U.m("hour", e.getKey(), "label", String.format("%02d:00", e.getKey()), "tickets", e.getValue())).toList();
    List<Map<String, Object>> revenueByDay = new ArrayList<>();
    byDay.forEach((d, v) -> revenueByDay.add(U.m("date", d, "revenue", v[0], "tickets", v[1])));

    // Seat fill rate over trips within one week either side of today.
    Map<String, Object> fill = jdbc.queryForMap(
        "select coalesce(sum(case when s.status = 'SOLD' then 1 else 0 end), 0) as sold, count(*) as total from seat s join trip t on t.id = s.trip_id "
            + "where t.status <> 'CANCELLED' and t.depart_at >= ? and t.depart_at < ?", U.ts(now.minusSeconds(7 * 86400)), U.ts(now.plusSeconds(7 * 86400)));
    double occupancy = U.d(fill.get("total")) == 0 ? 0 : Math.round(U.d(fill.get("sold")) / U.d(fill.get("total")) * 1000) / 1000.0;
    int totalBookings = all.size();
    Integer customers = jdbc.queryForObject("select count(*) from app_user where role = 'CUSTOMER'", Integer.class);
    Integer tripsUpcoming = jdbc.queryForObject("select count(*) from trip where depart_at > ? and status = 'SCHEDULED'", Integer.class, U.ts(now));
    return U.m(
        "total_revenue", revenue, "total_tickets", tickets, "total_passengers", tickets, "total_bookings", totalBookings,
        "total_customers", customers == null ? 0 : customers, "upcoming_trips", tripsUpcoming == null ? 0 : tripsUpcoming,
        "occupancy_rate", occupancy,
        "cancel_rate", totalBookings == 0 ? 0 : Math.round((double) cancelled / totalBookings * 1000) / 1000.0,
        "cancelled_bookings", cancelled, "expired_bookings", expired,
        "today", U.m("revenue", todayRevenue, "bookings", todayBookings),
        "bookings_by_status", byStatus, "revenue_by_day", revenueByDay, "top_routes", topRoutes, "top_hours", topHours);
  }

  // ------------------------------------------------------------------ bookings

  @GetMapping("/bookings")
  public Map<String, Object> bookingList(@RequestParam(required = false) String status, @RequestParam(required = false) String q,
                                         @RequestParam(required = false) String from, @RequestParam(required = false) String to,
                                         @RequestParam(name = "trip_id", required = false) String tripId,
                                         @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
    admin();
    List<Object> args = new ArrayList<>();
    StringBuilder where = new StringBuilder("where 1=1");
    if (status != null && !status.isBlank()) {
      where.append(" and b.status = ?");
      args.add(status.toUpperCase());
    }
    if (tripId != null && !tripId.isBlank()) {
      where.append(" and b.trip_id = ?");
      args.add(tripId);
    }
    if (q != null && !q.isBlank()) {
      where.append(" and (upper(b.code) like ? or b.contact_phone like ? or lower(b.contact_name) like ?)");
      args.add("%" + q.trim().toUpperCase() + "%");
      args.add("%" + q.trim() + "%");
      args.add("%" + q.trim().toLowerCase() + "%");
    }
    if (from != null && !from.isBlank()) {
      where.append(" and b.created_at >= ?");
      args.add(U.ts(LocalDate.parse(from).atStartOfDay(U.VN).toInstant()));
    }
    if (to != null && !to.isBlank()) {
      where.append(" and b.created_at < ?");
      args.add(U.ts(LocalDate.parse(to).plusDays(1).atStartOfDay(U.VN).toInstant()));
    }
    return bookings.page(where.toString(), args, page, size, "b.created_at desc");
  }

  @GetMapping("/bookings/{code}")
  public Map<String, Object> bookingOne(@PathVariable String code) {
    admin();
    return bookings.json(bookings.row(code));
  }

  @PostMapping("/bookings/{code}/refund")
  public Map<String, Object> refund(@PathVariable String code) {
    admin();
    return bookings.adminRefund(code);
  }

  // ------------------------------------------------------------------ trips

  @PostMapping("/trips")
  public Map<String, Object> createTrip(@RequestBody(required = false) Map<String, Object> raw) {
    admin();
    Body b = Body.of(raw);
    Map<String, Object> route = jdbc.queryForList("select * from route where id = ?", b.req("route_id")).stream().findFirst()
        .orElseThrow(() -> ApiException.notFound("ROUTE_NOT_FOUND", "Không tìm thấy tuyến."));
    Map<String, Object> bus = jdbc.queryForList("select * from bus where id = ?", b.req("bus_id")).stream().findFirst()
        .orElseThrow(() -> ApiException.notFound("BUS_NOT_FOUND", "Không tìm thấy xe."));
    Instant depart = Instant.parse(b.req("depart_at"));
    String id = generator.createTrip(route, b.bool("is_reverse"), depart, bus,
        b.integer("price", U.i(route.get("base_price"))), b.str("driver_user_id"), false, b.str("id"));
    generator.flush();
    if (id == null) throw ApiException.conflict("ALREADY_EXISTS", "Chuyến này đã tồn tại.");
    return crud.get("trips", id);
  }

  @PutMapping("/trips/{id}")
  public Map<String, Object> updateTrip(@PathVariable String id, @RequestBody(required = false) Map<String, Object> raw) {
    admin();
    Body b = Body.of(raw);
    Map<String, Object> out = crud.update("trips", id, b);
    if (b.integer("price") != null) jdbc.update("update seat set price = ? where trip_id = ? and status = 'AVAILABLE'", b.integer("price"), id);
    return out;
  }

  @PostMapping("/trips/bulk")
  public Map<String, Object> bulk(@RequestBody(required = false) Map<String, Object> raw) {
    admin();
    Body b = Body.of(raw);
    List<String> times = b.strings("times");
    if (times.isEmpty()) throw ApiException.bad("VALIDATION_ERROR", "Cần ít nhất một giờ chạy (times).");
    int n = generator.bulk(b.req("route_id"), times, LocalDate.parse(b.req("from")), LocalDate.parse(b.req("to")), b.str("bus_type_id"),
        b.integer("price"), b.bool("both_directions"));
    return U.m("created", n);
  }

  @GetMapping("/trips/{id}/seats")
  public Map<String, Object> tripSeats(@PathVariable String id) {
    admin();
    trips.tripRow(id);
    List<Map<String, Object>> items = jdbc.query(
        "select s.*, b.code as booking_code, k.passenger_name from seat s left join booking b on b.id = s.booking_id "
            + "left join ticket k on k.booking_id = s.booking_id and k.seat_code = s.code and k.trip_id = s.trip_id where s.trip_id = ? order by s.deck, s.seat_row, s.seat_col",
        (rs, n) -> U.m("code", rs.getString("code"), "deck", rs.getInt("deck"), "row", rs.getInt("seat_row"), "col", rs.getInt("seat_col"),
            "status", rs.getString("status"), "price", rs.getInt("price"), "booking_code", rs.getString("booking_code"),
            "passenger_name", rs.getString("passenger_name"), "block_reason", rs.getString("block_reason"),
            "hold_expires_at", U.iso(rs.getTimestamp("hold_expires_at"))), id);
    return U.m("trip_id", id, "items", items);
  }

  @PostMapping("/trips/{id}/cancel")
  public Map<String, Object> cancelTrip(@PathVariable String id) {
    admin();
    return ops.cancelTrip(id);
  }

  // ------------------------------------------------------------------ users, reviews

  @GetMapping("/users")
  public Map<String, Object> users(@RequestParam(required = false) String q, @RequestParam(required = false) String role,
                                   @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
    admin();
    List<Object> args = new ArrayList<>();
    StringBuilder where = new StringBuilder(" where 1=1");
    if (role != null && !role.isBlank()) {
      where.append(" and role = ?");
      args.add(role.toUpperCase());
    }
    if (q != null && !q.isBlank()) {
      where.append(" and (lower(name) like ? or phone like ?)");
      args.add("%" + q.trim().toLowerCase() + "%");
      args.add("%" + q.trim() + "%");
    }
    int p = Math.max(0, page);
    int s = U.clamp(size, 1, 200);
    Integer total = jdbc.queryForObject("select count(*) from app_user" + where, Integer.class, args.toArray());
    args.add(s);
    args.add(p * s);
    List<Map<String, Object>> items = new ArrayList<>();
    for (Map<String, Object> u : jdbc.queryForList("select * from app_user" + where + " order by created_at, id limit ? offset ?", args.toArray())) items.add(userJson(u));
    return U.m("items", items, "page", p, "size", s, "total", total == null ? 0 : total);
  }

  private Map<String, Object> userJson(Map<String, Object> u) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", U.s(u.get("id")));
    m.put("name", U.s(u.get("name")));
    m.put("phone", U.s(u.get("phone")));
    m.put("email", U.s(u.get("email")));
    m.put("role", U.s(u.get("role")));
    m.put("tier", U.s(u.get("tier")));
    m.put("points", U.i(u.get("points")));
    m.put("station_id", U.s(u.get("station_id")));
    m.put("is_active", U.b(u.get("is_active")));
    m.put("created_at", U.iso(u.get("created_at")));
    return m;
  }

  @GetMapping("/users/{id}")
  public Map<String, Object> user(@PathVariable String id) {
    admin();
    List<Map<String, Object>> rows = jdbc.queryForList("select * from app_user where id = ?", id);
    if (rows.isEmpty()) throw ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy người dùng.");
    Map<String, Object> m = userJson(rows.get(0));
    Map<String, Object> agg = jdbc.queryForMap("select count(*) c, coalesce(sum(total), 0) s from booking where user_id = ? and status in ('CONFIRMED','CHECKED_IN','BOARDED','COMPLETED')", id);
    m.put("paid_bookings", U.i(agg.get("c")));
    m.put("total_spent", U.i(agg.get("s")));
    m.put("recent_bookings", bookings.page("where b.user_id = ?", List.of(id), 0, 10, "b.created_at desc").get("items"));
    return m;
  }

  @GetMapping("/reviews")
  public Map<String, Object> reviews(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
    admin();
    int p = Math.max(0, page);
    int s = U.clamp(size, 1, 200);
    Integer total = jdbc.queryForObject("select count(*) from review", Integer.class);
    List<Map<String, Object>> items = jdbc.query(
        "select r.*, b.code as booking_code from review r left join booking b on b.id = r.booking_id order by r.created_at desc limit ? offset ?",
        (rs, n) -> U.m("id", rs.getString("id"), "booking_code", rs.getString("booking_code"), "route_id", rs.getString("route_id"),
            "rating", rs.getInt("rating"), "comment", rs.getString("review_text"), "tags", U.csv(rs.getString("tags")),
            "author_name", rs.getString("author_name"), "created_at", U.iso(rs.getTimestamp("created_at"))), s, p * s);
    return U.m("items", items, "page", p, "size", s, "total", total == null ? 0 : total);
  }

  // ------------------------------------------------------------------ settings, uploads, reset

  @GetMapping("/settings")
  public Map<String, Object> settings() {
    admin();
    Map<String, Object> m = new LinkedHashMap<>();
    for (Map<String, Object> r : jdbc.queryForList("select * from setting order by setting_key")) m.put(U.s(r.get("setting_key")), U.s(r.get("setting_value")));
    m.put("seat_hold_seconds", props.seatHoldSeconds());
    m.put("booking_expire_seconds", props.bookingExpireSeconds());
    return m;
  }

  @PutMapping("/settings")
  public Map<String, Object> putSettings(@RequestBody(required = false) Map<String, Object> raw) {
    admin();
    for (Map.Entry<String, Object> e : Body.of(raw).raw.entrySet()) {
      if (e.getValue() == null || e.getKey().length() > 60 || e.getKey().startsWith("seat_hold") || e.getKey().startsWith("booking_expire")) continue;
      String v = e.getValue().toString();
      if (v.length() > 500) throw ApiException.bad("VALIDATION_ERROR", "Giá trị quá dài: " + e.getKey());
      if (jdbc.update("update setting set setting_value = ? where setting_key = ?", v, e.getKey()) == 0) {
        jdbc.update("insert into setting(setting_key, setting_value) values(?, ?)", e.getKey(), v);
      }
    }
    return settings();
  }

  /** Accepts JPEG, PNG, GIF or WebP up to 5 MB; the type is decided by the file's magic bytes, not its name. */
  @PostMapping("/uploads/image")
  public Map<String, Object> upload(@RequestParam("file") MultipartFile file) throws IOException {
    admin();
    if (file.isEmpty()) throw ApiException.bad("EMPTY_FILE", "Tệp rỗng.");
    if (file.getSize() > 5L * 1024 * 1024) throw new ApiException(413, "FILE_TOO_LARGE", "Payload too large", "Tệp quá lớn (tối đa 5 MB).");
    byte[] head = new byte[12];
    int n;
    try (var in = file.getInputStream()) {
      n = in.readNBytes(head, 0, 12);
    }
    String ext = null;
    String type = null;
    if (n >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
      ext = "jpg";
      type = "image/jpeg";
    } else if (n >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
      ext = "png";
      type = "image/png";
    } else if (n >= 6 && head[0] == 'G' && head[1] == 'I' && head[2] == 'F' && head[3] == '8') {
      ext = "gif";
      type = "image/gif";
    } else if (n >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F' && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
      ext = "webp";
      type = "image/webp";
    }
    if (ext == null) throw ApiException.bad("UNSUPPORTED_IMAGE", "Chỉ nhận ảnh JPEG, PNG, GIF hoặc WebP.");
    Path dir = Path.of(props.uploadsDir()).toAbsolutePath();
    Files.createDirectories(dir);
    String name = U.rand(16) + "." + ext;
    file.transferTo(dir.resolve(name));
    return U.m("url", "/uploads/" + name, "size", file.getSize(), "content_type", type);
  }

  @PostMapping("/reset")
  public Map<String, Object> reset() {
    admin();
    seed.reset();
    return U.m("ok", true, "reset_at", U.iso(U.now()));
  }

  // ------------------------------------------------------------------ webhooks

  @GetMapping("/webhooks")
  public Map<String, Object> webhooks(@RequestParam(defaultValue = "50") int deliveries) {
    admin();
    List<Map<String, Object>> eps = jdbc.query("select * from webhook_endpoint order by created_at desc",
        (rs, n) -> U.m("id", rs.getString("id"), "url", rs.getString("url"), "events", U.csv(rs.getString("events")),
            "is_active", rs.getBoolean("is_active"), "created_at", U.iso(rs.getTimestamp("created_at"))));
    List<Map<String, Object>> dl = jdbc.query("select * from webhook_delivery order by created_at desc limit ?",
        (rs, n) -> U.m("id", rs.getString("id"), "endpoint_id", rs.getString("endpoint_id"), "url", rs.getString("url"), "event", rs.getString("event"),
            "payload", rs.getString("payload"), "status", rs.getString("status"), "http_status", rs.getObject("http_status"),
            "attempts", rs.getInt("attempts"), "last_error", rs.getString("last_error"), "created_at", U.iso(rs.getTimestamp("created_at")),
            "delivered_at", U.iso(rs.getTimestamp("delivered_at"))), U.clamp(deliveries, 1, 200));
    return U.m("items", eps, "deliveries", dl);
  }

  @PostMapping("/webhooks")
  public Map<String, Object> addWebhook(@RequestBody(required = false) Map<String, Object> raw) {
    admin();
    Body b = Body.of(raw);
    String url = b.req("url");
    try {
      URI u = URI.create(url);
      if (u.getScheme() == null || !(u.getScheme().equals("http") || u.getScheme().equals("https")) || u.getHost() == null) throw new IllegalArgumentException();
    } catch (IllegalArgumentException e) {
      throw ApiException.bad("VALIDATION_ERROR", "URL phải bắt đầu bằng http:// hoặc https://.");
    }
    String id = U.id("wh");
    jdbc.update("insert into webhook_endpoint(id,url,events,is_active,created_at) values(?,?,?,true,?)", id, url, String.join(",", b.strings("events")), U.ts(U.now()));
    return U.m("id", id, "url", url, "events", b.strings("events"), "is_active", true);
  }

  @DeleteMapping("/webhooks/{id}")
  public ResponseEntity<Void> deleteWebhook(@PathVariable String id) {
    admin();
    jdbc.update("delete from webhook_endpoint where id = ?", id);
    return ResponseEntity.noContent().build();
  }

  // ------------------------------------------------------------------ generic master data

  @GetMapping("/{res}")
  public Map<String, Object> list(@PathVariable String res, @RequestParam Map<String, String> params) {
    admin();
    return crud.list(res, params);
  }

  @GetMapping("/{res}/{id}")
  public Map<String, Object> get(@PathVariable String res, @PathVariable String id) {
    admin();
    return crud.get(res, id);
  }

  @PostMapping("/{res}")
  public Map<String, Object> create(@PathVariable String res, @RequestBody(required = false) Map<String, Object> raw) {
    admin();
    return crud.create(res, Body.of(raw));
  }

  @PutMapping("/{res}/{id}")
  public Map<String, Object> update(@PathVariable String res, @PathVariable String id, @RequestBody(required = false) Map<String, Object> raw) {
    admin();
    return crud.update(res, id, Body.of(raw));
  }

  @DeleteMapping("/{res}/{id}")
  public ResponseEntity<Void> delete(@PathVariable String res, @PathVariable String id) {
    admin();
    crud.delete(res, id);
    return ResponseEntity.noContent().build();
  }
}

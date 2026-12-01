package com.mimi.futa.catalog;

import com.mimi.futa.common.U;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Read helpers for the small reference tables (routes, bus types, buses, stations) and their JSON shapes. */
@Component
public class Lookup {
  private static final Map<String, String> ALIASES = Map.ofEntries(
      Map.entry("hcm", "ho chi minh"), Map.entry("tphcm", "ho chi minh"), Map.entry("sai gon", "ho chi minh"),
      Map.entry("saigon", "ho chi minh"), Map.entry("sg", "ho chi minh"), Map.entry("hcmc", "ho chi minh"),
      Map.entry("sapa", "sa pa"), Map.entry("hn", "ha noi"), Map.entry("dn", "da nang"), Map.entry("dalat", "da lat"),
      Map.entry("buon ma thuot", "buon ma thuot"), Map.entry("bmt", "buon ma thuot"));

  private final JdbcTemplate jdbc;

  public Lookup(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  private Map<String, Map<String, Object>> byId(String sql) {
    Map<String, Map<String, Object>> out = new LinkedHashMap<>();
    for (Map<String, Object> r : jdbc.queryForList(sql)) out.put(U.s(r.get("id")), r);
    return out;
  }

  public Map<String, Map<String, Object>> routes() {
    return byId("select * from route order by id");
  }

  public Map<String, Map<String, Object>> busTypes() {
    return byId("select * from bus_type order by id");
  }

  public Map<String, Map<String, Object>> buses() {
    return byId("select * from bus order by id");
  }

  public Map<String, Map<String, Object>> stations() {
    return byId("select * from station order by id");
  }

  /** route id -> [average rating, review count], blending seeded history with real reviews. */
  public Map<String, double[]> ratings(Map<String, Map<String, Object>> routes) {
    Map<String, double[]> real = new HashMap<>();
    for (Map<String, Object> r : jdbc.queryForList("select route_id, count(*) c, sum(rating) s from review group by route_id")) {
      real.put(U.s(r.get("route_id")), new double[] {U.d(r.get("s")), U.d(r.get("c"))});
    }
    Map<String, double[]> out = new HashMap<>();
    for (Map<String, Object> route : routes.values()) {
      String id = U.s(route.get("id"));
      double seedN = U.d(route.get("review_count_seed"));
      double seedSum = U.d(route.get("rating_seed")) * seedN;
      double[] r = real.getOrDefault(id, new double[] {0, 0});
      double n = seedN + r[1];
      out.put(id, new double[] {n == 0 ? 0 : Math.round((seedSum + r[0]) / n * 10) / 10.0, n});
    }
    return out;
  }

  /** route id -> lowest price among upcoming scheduled trips. */
  public Map<String, Integer> priceFrom() {
    Map<String, Integer> out = new HashMap<>();
    for (Map<String, Object> r : jdbc.queryForList(
        "select route_id, min(price) p from trip where status = 'SCHEDULED' and depart_at > ? group by route_id", U.ts(U.now()))) {
      out.put(U.s(r.get("route_id")), U.i(r.get("p")));
    }
    return out;
  }

  public Map<String, Object> routeJson(Map<String, Object> r, boolean reverse, Map<String, double[]> ratings, Map<String, Integer> priceFrom) {
    String id = U.s(r.get("id"));
    double[] rt = ratings == null ? null : ratings.get(id);
    Map<String, Object> m = U.m(
        "id", id,
        "origin_city", U.s(r.get(reverse ? "dest_city" : "origin_city")),
        "dest_city", U.s(r.get(reverse ? "origin_city" : "dest_city")),
        "distance_km", U.d(r.get("distance_km")),
        "duration_minutes", U.i(r.get("duration_minutes")),
        "base_price", U.i(r.get("base_price")),
        "supports_transfer", U.b(r.get("supports_transfer")),
        "image_url", r.get("image_url") != null ? U.s(r.get("image_url")) : "/images/routes/" + id + ".jpg",
        "is_active", U.b(r.get("is_active")));
    if (priceFrom != null) m.put("price_from", priceFrom.getOrDefault(id, U.i(r.get("base_price"))));
    if (rt != null && rt[1] > 0) {
      m.put("rating", rt[0]);
      m.put("review_count", (int) rt[1]);
    }
    return m;
  }

  public Map<String, Object> busTypeJson(Map<String, Object> bt, List<String> amenities) {
    return U.m("id", U.s(bt.get("id")), "name", U.s(bt.get("name")), "seat_count", U.i(bt.get("seat_count")),
        "deck_count", U.i(bt.get("deck_count")), "amenities", amenities != null ? amenities : U.csv(bt.get("amenities")),
        "image_url", bt.get("image_url") != null ? U.s(bt.get("image_url")) : "/images/buses/" + bt.get("id") + ".jpg");
  }

  public Map<String, Object> stationJson(Map<String, Object> s) {
    String id = U.s(s.get("id"));
    return U.m("id", id, "name", U.s(s.get("name")), "kind", U.s(s.get("kind")), "address", U.s(s.get("address")),
        "ward", U.s(s.get("ward")), "district", U.s(s.get("district")), "city", U.s(s.get("city")),
        "latitude", U.d(s.get("latitude")), "longitude", U.d(s.get("longitude")), "phone", U.s(s.get("phone")),
        "is_active", U.b(s.get("is_active")),
        "image_url", s.get("image_url") != null ? U.s(s.get("image_url")) : "/images/stations/" + id + ".jpg");
  }

  /** Stops of a route on the given city side, with times relative to departure. */
  public List<Map<String, Object>> stopPoints(String routeId, String city, String kind, Instant departAt, int durationMinutes) {
    List<Map<String, Object>> rows = jdbc.queryForList(
        "select rs.station_id, rs.sort_order, rs.offset_minutes, s.* from route_stop rs join station s on s.id = rs.station_id "
            + "where rs.route_id = ? and rs.kind = ? and s.city = ? and s.is_active = true order by rs.sort_order", routeId, kind, city);
    List<Map<String, Object>> out = new ArrayList<>();
    int transferFee = rows.stream().anyMatch(r -> "TRANSFER".equals(U.s(r.get("kind")))) ? transferFee() : 0;
    for (Map<String, Object> r : rows) {
      int off = U.i(r.get("offset_minutes"));
      // The stored offset is relative to the origin end; dropoffs are measured from arrival.
      Instant at = "PICKUP".equals(kind) ? departAt.plusSeconds(off * 60L) : departAt.plusSeconds((durationMinutes + off) * 60L);
      Map<String, Object> p = U.m("station_id", U.s(r.get("station_id")), "name", U.s(r.get("name")),
          "address", U.s(r.get("address")), "time_local", U.local(at), "latitude", U.d(r.get("latitude")),
          "longitude", U.d(r.get("longitude")), "kind", U.s(r.get("kind")));
      String sk = U.s(r.get("kind"));
      int fee = "TRANSFER".equals(sk) ? transferFee : 0;
      boolean pick = "PICKUP".equals(kind);
      p.put("full_address", fullAddress(r));
      p.put("note", noteFor(sk, pick));
      p.put("fee", fee);
      p.put("fee_label", fee > 0 ? String.format(java.util.Locale.GERMANY, "%,d", fee) + "đ" : "Miễn phí");
      p.put("min_passengers", 1);
      p.put("min_passengers_label", (pick ? "Đón" : "Trả") + " từ 1 hành khách trở lên");
      out.add(p);
    }
    return out;
  }

  private int transferFee() {
    List<String> v = jdbc.queryForList("select setting_value from setting where setting_key = 'transfer_fee'", String.class);
    return v.isEmpty() ? 60000 : Integer.parseInt(v.get(0).trim());
  }

  private static String withPrefix(String v, String... prefixes) {
    if (v == null || v.isBlank()) return null;
    for (String x : prefixes) if (v.startsWith(x)) return v;
    return null;
  }

  /** "395 Kinh Dương Vương, P. An Lạc, Q. Bình Tân, TP. Hồ Chí Minh". */
  static String fullAddress(Map<String, Object> s) {
    List<String> parts = new ArrayList<>();
    parts.add(U.s(s.get("address")));
    String ward = U.s(s.get("ward"));
    if (ward != null && !ward.isBlank()) parts.add(withPrefix(ward, "Phường", "Xã", "Thị trấn", "P.") != null ? ward : "P. " + ward);
    String d = U.s(s.get("district"));
    if (d != null && !d.isBlank()) {
      parts.add(withPrefix(d, "TP.", "TX.", "Quận", "Huyện", "Q.", "H.") != null ? d : ("Hóc Môn".equals(d) ? "H. " : "Q. ") + d);
    }
    if (d == null || !d.contains(U.s(s.get("city")))) parts.add(U.s(s.get("city")));
    return String.join(", ", parts);
  }

  static String noteFor(String stationKind, boolean pickup) {
    return switch (stationKind == null ? "" : stationKind) {
      case "OFFICE" -> pickup
          ? "Văn phòng FUTA mở cửa từ 5:00 đến 22:00. Có mặt trước giờ xuất bến 20 phút, mang theo mã đặt vé hoặc CCCD để đối chiếu."
          : "Xe dừng trước cửa văn phòng. Hành khách xuống xe và nhận hành lý từ khoang dưới thân xe.";
      case "TRANSFER" -> pickup
          ? "Xe trung chuyển đón tại điểm hẹn, có mặt trước giờ xuất bến 45 phút. Phí trung chuyển đã được tính vào đơn. Liên hệ 1900 6067 nếu cần đổi điểm đón."
          : "Xe trung chuyển đưa hành khách từ bến đến điểm trả. Liên hệ 1900 6067 nếu cần đổi điểm trả.";
      default -> pickup
          ? "Có mặt trước giờ xuất bến 30 phút. Mang theo mã đặt vé. Xe đỗ tại khu vực nhà xe Phương Trang trong bến."
          : "Xe dừng tại bến, hành khách nhận hành lý ở khoang dưới thân xe. Giữ vé điện tử đến khi xuống xe.";
    };
  }

  /** "routeId|city|kind" -> name of the first stop (lowest sort order), shown on trip cards. */
  public Map<String, String> firstStopNames() {
    Map<String, String> out = new HashMap<>();
    for (Map<String, Object> r : jdbc.queryForList(
        "select rs.route_id, rs.kind, s.city, s.name from route_stop rs join station s on s.id = rs.station_id "
            + "where s.is_active = true order by rs.sort_order desc")) {
      out.put(r.get("route_id") + "|" + r.get("city") + "|" + r.get("kind"), U.s(r.get("name")));
    }
    return out;
  }

  /** Counts of pickup/dropoff stops per "routeId|city|kind". */
  public Map<String, Integer> stopCounts() {
    Map<String, Integer> out = new HashMap<>();
    for (Map<String, Object> r : jdbc.queryForList(
        "select rs.route_id, rs.kind, s.city, count(*) c from route_stop rs join station s on s.id = rs.station_id "
            + "where s.is_active = true group by rs.route_id, rs.kind, s.city")) {
      out.put(r.get("route_id") + "|" + r.get("city") + "|" + r.get("kind"), U.i(r.get("c")));
    }
    return out;
  }

  /** Canonical city name for free text ("can tho", "TPHCM", "Sài Gòn"), or null. */
  public String resolveCity(String text) {
    if (text == null || text.isBlank()) return null;
    String q = U.norm(text);
    q = ALIASES.getOrDefault(q, q);
    List<String> cities = jdbc.queryForList("select distinct city from station where is_active = true", String.class);
    for (String c : cities) if (U.norm(c).equals(q)) return c;
    if (q.length() >= 3) {
      for (String c : cities) if (U.norm(c).startsWith(q)) return c;
      for (String c : cities) if (U.norm(c).contains(q)) return c;
    }
    return null;
  }

  public static final Set<String> POPULAR_CITIES = Set.of("TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Đà Lạt", "Nha Trang", "Cần Thơ", "Vũng Tàu");
}

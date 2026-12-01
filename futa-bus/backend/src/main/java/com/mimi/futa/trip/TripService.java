package com.mimi.futa.trip;

import com.mimi.futa.auth.Auth;
import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.catalog.Lookup;
import com.mimi.futa.catalog.OperatorController;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import com.mimi.futa.promo.PromoService;
import com.mimi.futa.routing.RouteGeometryService;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class TripService {
  public static final Map<String, String> BUCKET_LABELS = Map.of(
      "early", "Sáng sớm 00:00–04:59", "morning", "Sáng 05:00–11:59",
      "afternoon", "Chiều 12:00–17:59", "evening", "Tối 18:00–23:59");

  private final JdbcTemplate jdbc;
  private final NamedParameterJdbcTemplate named;
  private final Lookup lookup;
  private final RouteGeometryService geometry;
  private final PromoService promos;

  public TripService(JdbcTemplate jdbc, NamedParameterJdbcTemplate named, Lookup lookup, RouteGeometryService geometry, PromoService promos) {
    this.promos = promos;
    this.jdbc = jdbc;
    this.named = named;
    this.lookup = lookup;
    this.geometry = geometry;
  }

  public Map<String, Object> tripRow(String id) {
    List<Map<String, Object>> rows = jdbc.queryForList("select * from trip where id = ?", id);
    if (rows.isEmpty()) throw ApiException.notFound("TRIP_NOT_FOUND", "Không tìm thấy chuyến " + id + ".");
    return rows.get(0);
  }

  public static String bucketOf(int minuteOfDay) {
    if (minuteOfDay < 300) return "early";
    if (minuteOfDay < 720) return "morning";
    if (minuteOfDay < 1080) return "afternoon";
    return "evening";
  }

  public static int minuteOfDay(Instant i) {
    var z = i.atZone(U.VN);
    return z.getHour() * 60 + z.getMinute();
  }

  /** Seats a customer could still take: AVAILABLE, or HELD with an expired hold. */
  public Map<String, Integer> availability(List<String> tripIds) {
    Map<String, Integer> out = new HashMap<>();
    if (tripIds.isEmpty()) return out;
    for (Map<String, Object> r : named.queryForList(
        "select trip_id, count(*) c from seat where trip_id in (:ids) and (status = 'AVAILABLE' or (status = 'HELD' and hold_expires_at < :now)) group by trip_id",
        new MapSqlParameterSource("ids", tripIds).addValue("now", U.ts(U.now())))) {
      out.put(U.s(r.get("trip_id")), U.i(r.get("c")));
    }
    return out;
  }

  /** Public JSON summaries for a batch of trip rows (loads reference data once). */
  public List<Map<String, Object>> summaries(List<Map<String, Object>> trips) {
    var routes = lookup.routes();
    var busTypes = lookup.busTypes();
    var buses = lookup.buses();
    var ratings = lookup.ratings(routes);
    var counts = lookup.stopCounts();
    var avail = availability(trips.stream().map(t -> U.s(t.get("id"))).toList());
    var stopNames = lookup.firstStopNames();
    Map<String, Map<String, Object>> operators = new HashMap<>();
    for (Map<String, Object> o : jdbc.queryForList("select * from operator")) operators.put(U.s(o.get("id")), o);
    var promoRows = promos.activeRows();
    AuthUser caller = Auth.optional();
    boolean realUser = caller != null && !"admin-key".equals(caller.id());
    Instant now = U.now();
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> t : trips) {
      Map<String, Object> route = routes.get(U.s(t.get("route_id")));
      Map<String, Object> bus = buses.get(U.s(t.get("bus_id")));
      Map<String, Object> bt = busTypes.get(U.s(bus.get("bus_type_id")));
      boolean rev = U.b(t.get("is_reverse"));
      String oc = U.s(route.get(rev ? "dest_city" : "origin_city"));
      String dc = U.s(route.get(rev ? "origin_city" : "dest_city"));
      Instant dep = U.inst(t.get("depart_at"));
      Instant arr = U.inst(t.get("arrive_at"));
      Map<String, Object> rj = lookup.routeJson(route, rev, ratings, null);
      Map<String, Object> m = U.m(
          "id", U.s(t.get("id")),
          "depart_at", U.iso(dep), "arrive_at", U.iso(arr),
          "depart_local", U.local(dep), "arrive_local", U.local(arr),
          "duration_minutes", (int) ((arr.getEpochSecond() - dep.getEpochSecond()) / 60),
          "route", rj,
          "bus_type", lookup.busTypeJson(bt, U.csv(bus.get("amenities"))),
          "price", U.i(t.get("price")), "price_from", U.i(t.get("price")),
          "seats_available", avail.getOrDefault(U.s(t.get("id")), 0),
          "seats_total", U.i(t.get("seats_total")),
          "pickup_count", counts.getOrDefault(route.get("id") + "|" + oc + "|PICKUP", 0),
          "dropoff_count", counts.getOrDefault(route.get("id") + "|" + dc + "|DROPOFF", 0),
          "status", U.s(t.get("status")));
      if (rj.get("rating") != null) {
        m.put("rating", rj.get("rating"));
        m.put("review_count", rj.get("review_count"));
      }
      // MoMo-style card fields (contract 15.2).
      String opId = t.get("operator_id") != null ? U.s(t.get("operator_id")) : "op-futa";
      Map<String, Object> op = operators.get(opId);
      if (op != null) m.put("operator", OperatorController.brief(op));
      String pn = stopNames.get(route.get("id") + "|" + oc + "|PICKUP");
      String dn = stopNames.get(route.get("id") + "|" + dc + "|DROPOFF");
      if (pn != null) m.put("pickup_name", pn);
      if (dn != null) m.put("dropoff_name", dn);
      int price = U.i(t.get("price"));
      m.put("points_earn", price / 1000);
      // Nhãn phải khớp bảng hoàn tiền thật (90/70/0%), không được nói quá.
      // App MoMo ghi "Hoàn 100%" vì nhà xe đó có chính sách đó; của ta là 90%.
      if (dep.isAfter(now.plusSeconds(24 * 3600L))) m.put("refund_badge", "Hoàn 90% nếu hủy trước 24 giờ");
      else if (dep.isAfter(now.plusSeconds(12 * 3600L))) m.put("refund_badge", "Hoàn 70% nếu hủy trước 12 giờ");
      var badge = promos.bestBadge(promoRows, new PromoService.Ctx(dc, U.s(bus.get("bus_type_id")), dep, price, false,
          realUser ? caller.id() : null, realUser ? caller.tier() : null, realUser ? caller.phone() : null));
      if (badge != null) m.put("promo_badge", badge);
      List<String> tags = new ArrayList<>();
      if (op != null && U.b(op.get("is_featured"))) tags.add("FEATURED");
      if (dep.isBefore(now.plusSeconds(3 * 3600L))) tags.add("LAST_MINUTE");
      m.put("tags", tags);
      m.put("is_top_pick", false);
      out.add(m);
    }
    return out;
  }

  public Map<String, Object> summary(String tripId) {
    return summaries(List.of(tripRow(tripId))).get(0);
  }

  // ---------------------------------------------------------------- search

  public Map<String, Object> search(String origin, String dest, String date, String returnDate, Integer passengers,
                                    String busType, String departFrom, String departTo, String sort) {
    String o = lookup.resolveCity(origin);
    String d = lookup.resolveCity(dest);
    if (o == null) throw ApiException.bad("CITY_NOT_FOUND", "Không tìm thấy điểm đi \"" + origin + "\".");
    if (d == null) throw ApiException.bad("CITY_NOT_FOUND", "Không tìm thấy điểm đến \"" + dest + "\".");
    if (o.equals(d)) throw ApiException.bad("SAME_CITY", "Điểm đi và điểm đến phải khác nhau.");
    int pax = passengers == null || passengers < 1 ? 1 : passengers;
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("outbound", leg(o, d, parseDate(date, "date"), pax, busType, departFrom, departTo, sort));
    if (returnDate != null && !returnDate.isBlank()) {
      out.put("inbound", leg(d, o, parseDate(returnDate, "return_date"), pax, busType, departFrom, departTo, sort));
    }
    AuthUser u = Auth.optional();
    if (u != null && !"admin-key".equals(u.id())) remember(u.id(), o, d, date, pax);
    return out;
  }

  private void remember(String userId, String o, String d, String date, int pax) {
    jdbc.update("delete from recent_search where user_id = ? and origin = ? and dest = ? and travel_date = ?", userId, o, d, date);
    jdbc.update("insert into recent_search(id,user_id,origin,dest,travel_date,passengers,searched_at) values(?,?,?,?,?,?,?)",
        U.id("rs"), userId, o, d, date, pax, U.ts(U.now()));
    jdbc.update("delete from recent_search where user_id = ? and id not in (select id from (select id from recent_search "
        + "where user_id = ? order by searched_at desc limit 5) x)", userId, userId);
  }

  private LocalDate parseDate(String s, String field) {
    try {
      return LocalDate.parse(s);
    } catch (DateTimeParseException | NullPointerException e) {
      throw ApiException.bad("VALIDATION_ERROR", "Trường " + field + " phải có dạng yyyy-MM-dd.");
    }
  }

  private int parseHhmm(String s, int def) {
    if (s == null || s.isBlank()) return def;
    try {
      String[] p = s.split(":");
      return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
    } catch (Exception e) {
      throw ApiException.bad("VALIDATION_ERROR", "Giờ phải có dạng HH:mm.");
    }
  }

  private Map<String, Object> leg(String o, String d, LocalDate date, int pax, String busType, String from, String to, String sort) {
    Instant start = date.atStartOfDay(U.VN).toInstant();
    Instant end = date.plusDays(1).atStartOfDay(U.VN).toInstant();
    List<Map<String, Object>> rows = named.queryForList(
        "select t.* from trip t join route r on r.id = t.route_id where r.is_active = true "
            + "and t.depart_at >= :start and t.depart_at < :end and t.depart_at > :now and t.status in ('SCHEDULED','BOARDING') "
            + "and ((r.origin_city = :o and r.dest_city = :d and t.is_reverse = false) "
            + "  or (r.origin_city = :d and r.dest_city = :o and t.is_reverse = true))",
        new MapSqlParameterSource("start", U.ts(start)).addValue("end", U.ts(end)).addValue("now", U.ts(U.now()))
            .addValue("o", o).addValue("d", d));
    List<Map<String, Object>> all = new ArrayList<>(summaries(rows));
    all.removeIf(t -> U.i(t.get("seats_available")) < pax);

    // Filter facets are counted over the whole day, before the user's own filters.
    Map<String, Integer> btCount = new TreeMap<>();
    Map<String, String> btName = new HashMap<>();
    Map<String, Integer> bucketCount = new HashMap<>();
    int pmin = Integer.MAX_VALUE;
    int pmax = 0;
    for (Map<String, Object> t : all) {
      @SuppressWarnings("unchecked") Map<String, Object> bt = (Map<String, Object>) t.get("bus_type");
      btCount.merge(U.s(bt.get("id")), 1, Integer::sum);
      btName.put(U.s(bt.get("id")), U.s(bt.get("name")));
      bucketCount.merge(bucketOf(minuteOfDay(U.inst(t.get("depart_at")))), 1, Integer::sum);
      pmin = Math.min(pmin, U.i(t.get("price")));
      pmax = Math.max(pmax, U.i(t.get("price")));
    }
    List<Map<String, Object>> btFacet = new ArrayList<>();
    btCount.forEach((id, c) -> btFacet.add(U.m("id", id, "name", btName.get(id), "count", c)));
    List<Map<String, Object>> bucketFacet = new ArrayList<>();
    for (String id : List.of("early", "morning", "afternoon", "evening")) {
      bucketFacet.add(U.m("id", id, "label", BUCKET_LABELS.get(id), "count", bucketCount.getOrDefault(id, 0)));
    }

    int fromMin = parseHhmm(from, 0);
    int toMin = parseHhmm(to, 24 * 60 - 1);
    List<Map<String, Object>> items = new ArrayList<>();
    for (Map<String, Object> t : all) {
      @SuppressWarnings("unchecked") Map<String, Object> bt = (Map<String, Object>) t.get("bus_type");
      if (busType != null && !busType.isBlank() && !busType.equals(bt.get("id"))) continue;
      int mod = minuteOfDay(U.inst(t.get("depart_at")));
      if (mod < fromMin || mod > toMin) continue;
      items.add(t);
    }
    // Tags that compare trips with each other are computed over the whole day, before the user's filters.
    all.stream().min(Comparator.comparingInt((Map<String, Object> t) -> U.i(t.get("price")))).ifPresent(t -> tagsOf(t).add("CHEAPEST"));
    all.stream().min(Comparator.comparingInt((Map<String, Object> t) -> U.i(t.get("duration_minutes")))).ifPresent(t -> tagsOf(t).add("FASTEST"));
    Comparator<Map<String, Object>> cmp = switch (sort == null || sort.isBlank() ? "best" : sort) {
      case "best" -> bestOrder();
      case "price_asc" -> Comparator.comparingInt(t -> U.i(t.get("price")));
      case "price_desc" -> Comparator.comparingInt((Map<String, Object> t) -> U.i(t.get("price"))).reversed();
      case "duration" -> Comparator.comparingInt(t -> U.i(t.get("duration_minutes")));
      default -> Comparator.comparing(t -> U.s(t.get("depart_at")));
    };
    items.sort(cmp);
    List<String> topPicks = topPicks(items);
    for (Map<String, Object> t : items) t.put("is_top_pick", topPicks.contains(U.s(t.get("id"))));
    return U.m("date", date.toString(), "origin", o, "dest", d, "items", items, "top_picks", topPicks,
        "filters", U.m("bus_types", btFacet, "time_buckets", bucketFacet,
            "price_min", all.isEmpty() ? 0 : pmin, "price_max", pmax));
  }

  @SuppressWarnings("unchecked")
  private static List<String> tagsOf(Map<String, Object> trip) {
    return (List<String>) trip.get("tags");
  }

  private static double operatorRating(Map<String, Object> t) {
    @SuppressWarnings("unchecked") Map<String, Object> op = (Map<String, Object>) t.get("operator");
    return op == null ? 0 : U.d(op.get("rating"));
  }

  private static boolean featured(Map<String, Object> t) {
    return tagsOf(t).contains("FEATURED");
  }

  /** "Theo gợi ý tốt nhất": featured operator, then rating, low price, more seats left, a sensible hour. */
  private static Comparator<Map<String, Object>> bestOrder() {
    return Comparator.comparing((Map<String, Object> t) -> !featured(t))
        .thenComparing((Map<String, Object> t) -> -operatorRating(t))
        .thenComparingInt(t -> U.i(t.get("price")))
        .thenComparingInt(t -> -U.i(t.get("seats_available")))
        .thenComparingInt(t -> minuteOfDay(U.inst(t.get("depart_at"))) < 300 ? 1 : 0)
        .thenComparing(t -> U.s(t.get("depart_at")));
  }

  /** Up to two ids: the cheapest trip of a featured operator, and the fastest trip. */
  private static List<String> topPicks(List<Map<String, Object>> items) {
    List<String> out = new ArrayList<>();
    items.stream().filter(TripService::featured).min(Comparator.comparingInt((Map<String, Object> t) -> U.i(t.get("price")))
        .thenComparing(t -> U.s(t.get("depart_at")))).ifPresent(t -> out.add(U.s(t.get("id"))));
    items.stream().min(Comparator.comparingInt((Map<String, Object> t) -> U.i(t.get("duration_minutes")))
        .thenComparing(t -> U.s(t.get("depart_at")))).ifPresent(t -> {
          if (!out.contains(U.s(t.get("id")))) out.add(U.s(t.get("id")));
        });
    return out;
  }

  // ---------------------------------------------------------------- detail

  public Map<String, Object> detail(String tripId) {
    Map<String, Object> t = tripRow(tripId);
    Map<String, Object> m = new LinkedHashMap<>(summaries(List.of(t)).get(0));
    Map<String, Object> bus = lookup.buses().get(U.s(t.get("bus_id")));
    m.put("bus", U.m("id", U.s(bus.get("id")), "plate", U.s(bus.get("plate")), "bus_type_id", U.s(bus.get("bus_type_id")),
        "amenities", U.csv(bus.get("amenities"))));
    Map<String, Object> dr = driver(U.s(t.get("driver_user_id")));
    if (dr != null) {
      m.put("driver_name", dr.get("name"));
      m.put("driver_phone", dr.get("phone"));
    }
    Instant now = U.now();
    List<Map<String, Object>> seats = jdbc.queryForList(
        "select code, deck, seat_row, seat_col, status, price, hold_expires_at from seat where trip_id = ? order by deck, seat_row, seat_col", tripId);
    Map<Integer, List<Map<String, Object>>> byDeck = new TreeMap<>();
    Map<Integer, int[]> dims = new HashMap<>();
    for (Map<String, Object> s : seats) {
      int deck = U.i(s.get("deck"));
      String st = U.s(s.get("status"));
      if ("HELD".equals(st) && s.get("hold_expires_at") != null && U.inst(s.get("hold_expires_at")).isBefore(now)) st = "AVAILABLE";
      byDeck.computeIfAbsent(deck, k -> new ArrayList<>()).add(
          U.m("code", U.s(s.get("code")), "row", U.i(s.get("seat_row")), "col", U.i(s.get("seat_col")), "status", st, "price", U.i(s.get("price"))));
      int[] dm = dims.computeIfAbsent(deck, k -> new int[2]);
      dm[0] = Math.max(dm[0], U.i(s.get("seat_row")));
      dm[1] = Math.max(dm[1], U.i(s.get("seat_col")));
    }
    int deckCount = byDeck.size();
    List<Map<String, Object>> decks = new ArrayList<>();
    byDeck.forEach((deck, list) -> decks.add(U.m("deck", deck,
        "label", deckCount == 1 ? "Tầng 1" : deck == 1 ? "Tầng dưới" : "Tầng trên",
        "rows", dims.get(deck)[0], "cols", dims.get(deck)[1], "seats", list)));
    m.put("decks", decks);

    Map<String, Object> route = lookup.routes().get(U.s(t.get("route_id")));
    boolean rev = U.b(t.get("is_reverse"));
    String oc = U.s(route.get(rev ? "dest_city" : "origin_city"));
    String dc = U.s(route.get(rev ? "origin_city" : "dest_city"));
    Instant dep = U.inst(t.get("depart_at"));
    int dur = U.i(m.get("duration_minutes"));
    m.put("pickup_points", lookup.stopPoints(U.s(t.get("route_id")), oc, "PICKUP", dep, dur));
    m.put("dropoff_points", lookup.stopPoints(U.s(t.get("route_id")), dc, "DROPOFF", dep, dur));
    m.put("policy", U.m(
        "cancel", "Hủy trước 24 giờ hoàn 90%. Từ 12 đến 24 giờ hoàn 70%. Dưới 12 giờ không hoàn.",
        "baggage", "Mỗi khách 1 kiện tối đa 20 kg.",
        "child", "Trẻ dưới 5 tuổi và dưới 1,2 m đi cùng người lớn không cần vé."));
    m.put("progress_percent", U.i(t.get("progress_percent")));
    return m;
  }

  public Map<String, Object> driver(String userId) {
    if (userId == null) return null;
    List<Map<String, Object>> r = jdbc.queryForList("select id, name, phone from app_user where id = ?", userId);
    return r.isEmpty() ? null : r.get(0);
  }

  // ---------------------------------------------------------------- track

  /** Route polyline in the trip's direction. */
  public List<double[]> polyline(Map<String, Object> trip) {
    List<double[]> pts = new ArrayList<>(geometry.get(U.s(trip.get("route_id"))).points());
    if (U.b(trip.get("is_reverse"))) java.util.Collections.reverse(pts);
    return pts;
  }

  public Map<String, Object> track(String tripId) {
    Map<String, Object> t = tripRow(tripId);
    String status = U.s(t.get("status"));
    List<double[]> pts = polyline(t);
    int progress = "ARRIVED".equals(status) ? 100 : U.i(t.get("progress_percent"));
    Instant now = U.now();
    Instant dep = U.inst(t.get("depart_at"));
    Instant arr = U.inst(t.get("arrive_at"));
    int totalMin = (int) ((arr.getEpochSecond() - dep.getEpochSecond()) / 60);
    int eta;
    if ("DEPARTED".equals(status)) eta = (int) Math.ceil(totalMin * (100 - progress) / 100.0);
    else if ("ARRIVED".equals(status) || "CANCELLED".equals(status)) eta = 0;
    else eta = (int) Math.max(0, (arr.getEpochSecond() - now.getEpochSecond()) / 60);

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("status", status);
    if (("DEPARTED".equals(status) || "ARRIVED".equals(status)) && t.get("pos_lat") != null) {
      double[] pos = "ARRIVED".equals(status) ? pts.get(pts.size() - 1) : new double[] {U.d(t.get("pos_lat")), U.d(t.get("pos_lng"))};
      out.put("bus_position", U.m("latitude", pos[0], "longitude", pos[1], "updated_at", U.iso(t.get("pos_at"))));
    }
    out.put("route_polyline", pts.stream().map(p -> new double[] {p[0], p[1]}).toList());
    out.put("progress_percent", progress);
    out.put("eta_minutes", eta);

    Map<String, Object> detail = summaryStops(t);
    @SuppressWarnings("unchecked") List<Map<String, Object>> pick = (List<Map<String, Object>>) detail.get("pickup");
    @SuppressWarnings("unchecked") List<Map<String, Object>> drop = (List<Map<String, Object>>) detail.get("dropoff");
    if ("DEPARTED".equals(status) && !drop.isEmpty()) {
      out.put("next_stop", U.m("name", drop.get(0).get("name"), "eta_minutes", Math.max(0, eta)));
    } else if (("SCHEDULED".equals(status) || "BOARDING".equals(status)) && !pick.isEmpty()) {
      out.put("next_stop", U.m("name", pick.get(0).get("name"),
          "eta_minutes", (int) Math.max(0, (dep.getEpochSecond() - now.getEpochSecond()) / 60 - 30)));
    }
    boolean departed = "DEPARTED".equals(status) || "ARRIVED".equals(status);
    List<Map<String, Object>> steps = new ArrayList<>();
    steps.add(U.m("label", "Mở cửa đón khách", "at", U.iso(dep.minusSeconds(1800)), "done", !"SCHEDULED".equals(status)));
    steps.add(U.m("label", "Đã xuất bến", "at", U.iso(t.get("departed_at") != null ? t.get("departed_at") : dep), "done", departed));
    steps.add(U.m("label", "Sắp đến điểm trả", "done", progress >= 90));
    steps.add(U.m("label", "Đã đến nơi", "at", U.iso(t.get("arrived_at") != null ? t.get("arrived_at") : arr), "done", "ARRIVED".equals(status)));
    out.put("steps", steps);
    return out;
  }

  private Map<String, Object> summaryStops(Map<String, Object> t) {
    Map<String, Object> route = lookup.routes().get(U.s(t.get("route_id")));
    boolean rev = U.b(t.get("is_reverse"));
    Instant dep = U.inst(t.get("depart_at"));
    int dur = (int) ((U.inst(t.get("arrive_at")).getEpochSecond() - dep.getEpochSecond()) / 60);
    return U.m(
        "pickup", lookup.stopPoints(U.s(t.get("route_id")), U.s(route.get(rev ? "dest_city" : "origin_city")), "PICKUP", dep, dur),
        "dropoff", lookup.stopPoints(U.s(t.get("route_id")), U.s(route.get(rev ? "origin_city" : "dest_city")), "DROPOFF", dep, dur));
  }
}

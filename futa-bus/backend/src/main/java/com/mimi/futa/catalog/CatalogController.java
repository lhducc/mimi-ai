package com.mimi.futa.catalog;

import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bus")
public class CatalogController {
  private final JdbcTemplate jdbc;
  private final Lookup lookup;
  private static final String ACTIVE_ROUTE_STATIONS = """
      EXISTS (SELECT 1 FROM route_stop rs JOIN route r ON r.id = rs.route_id
              WHERE rs.station_id = station.id AND r.is_active = true)
      """;

  public CatalogController(JdbcTemplate jdbc, Lookup lookup) {
    this.jdbc = jdbc;
    this.lookup = lookup;
  }

  @GetMapping("/cities")
  public Map<String, Object> cities() {
    Map<String, Integer> counts = new LinkedHashMap<>();
    for (Map<String, Object> r : jdbc.queryForList(
        "select city, count(*) c from station where is_active = true and "
            + ACTIVE_ROUTE_STATIONS + " group by city order by city")) {
      counts.put(U.s(r.get("city")), U.i(r.get("c")));
    }
    List<Map<String, Object>> items = new ArrayList<>();
    counts.forEach((c, n) -> items.add(U.m("city", c, "station_count", n, "is_popular", Lookup.POPULAR_CITIES.contains(c))));
    items.sort(Comparator.comparing((Map<String, Object> m) -> !(Boolean) m.get("is_popular"))
        .thenComparing(m -> U.fold((String) m.get("city"))));
    return U.m("items", items);
  }

  @GetMapping("/stations")
  public Map<String, Object> stations(@RequestParam(required = false) String city, @RequestParam(required = false) String kind,
                                      @RequestParam(required = false) String q) {
    String cityNorm = city == null || city.isBlank() ? null : U.norm(lookup.resolveCity(city) != null ? lookup.resolveCity(city) : city);
    String qf = q == null || q.isBlank() ? null : U.fold(q);
    var activeStopIds = new java.util.HashSet<>(jdbc.queryForList(
        "select id from station where " + ACTIVE_ROUTE_STATIONS, String.class));
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> s : lookup.stations().values()) {
      if (!U.b(s.get("is_active")) || !activeStopIds.contains(U.s(s.get("id")))) continue;
      if (cityNorm != null && !U.norm(U.s(s.get("city"))).equals(cityNorm)) continue;
      if (kind != null && !kind.isBlank() && !kind.equalsIgnoreCase(U.s(s.get("kind")))) continue;
      if (qf != null && !U.fold(s.get("name") + " " + s.get("address") + " " + s.get("district") + " " + s.get("city")).contains(qf)) continue;
      out.add(lookup.stationJson(s));
    }
    return U.m("items", out);
  }

  @GetMapping("/stations/{id}")
  public Map<String, Object> station(@PathVariable String id) {
    Map<String, Object> s = lookup.stations().get(id);
    if (s == null) throw ApiException.notFound("STATION_NOT_FOUND", "Không tìm thấy bến " + id + ".");
    return lookup.stationJson(s);
  }

  @GetMapping("/routes/popular")
  public Map<String, Object> popular() {
    Map<String, Map<String, Object>> routes = lookup.routes();
    var ratings = lookup.ratings(routes);
    var prices = lookup.priceFrom();
    List<Map<String, Object>> items = new ArrayList<>();
    routes.values().stream().filter(r -> r.get("popular_rank") != null && U.b(r.get("is_active")))
        .sorted(Comparator.comparingInt(r -> U.i(r.get("popular_rank"))))
        .forEach(r -> items.add(lookup.routeJson(r, false, ratings, prices)));
    return U.m("items", items);
  }

  @GetMapping("/routes")
  public Map<String, Object> routes(@RequestParam(required = false) String origin, @RequestParam(required = false) String dest,
                                    @RequestParam(required = false) String q) {
    String o = origin == null || origin.isBlank() ? null : lookup.resolveCity(origin);
    String d = dest == null || dest.isBlank() ? null : lookup.resolveCity(dest);
    if ((origin != null && !origin.isBlank() && o == null) || (dest != null && !dest.isBlank() && d == null)) return U.m("items", List.of());
    String qf = q == null || q.isBlank() ? null : U.fold(q);
    Map<String, Map<String, Object>> routes = lookup.routes();
    var ratings = lookup.ratings(routes);
    var prices = lookup.priceFrom();
    List<Map<String, Object>> items = new ArrayList<>();
    for (Map<String, Object> r : routes.values()) {
      if (!U.b(r.get("is_active"))) continue;
      String oc = U.s(r.get("origin_city"));
      String dc = U.s(r.get("dest_city"));
      boolean fwd = (o == null || o.equals(oc)) && (d == null || d.equals(dc));
      boolean rev = (o == null || o.equals(dc)) && (d == null || d.equals(oc));
      if (!fwd && !rev) continue;
      if (qf != null && !U.fold(oc + " " + dc).contains(qf)) continue;
      items.add(lookup.routeJson(r, !fwd && rev, ratings, prices));
    }
    return U.m("items", items);
  }
}

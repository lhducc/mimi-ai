package com.mimi.futa.routing;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.futa.common.U;
import com.mimi.futa.config.SandboxProps;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Real road geometry from the public OSRM server (no API key). The result is cached in
 * route_geometry so OSRM is called once per route. On any failure it falls back to
 * haversine x 1.3 along a straight line and logs it.
 */
@Service
public class RouteGeometryService {
  private static final Logger log = LoggerFactory.getLogger(RouteGeometryService.class);
  private static final int MAX_POINTS = 700;

  public record Geo(double distanceKm, int durationSeconds, List<double[]> points, String source) {}

  private final JdbcTemplate jdbc;
  private final SandboxProps props;
  private final ObjectMapper mapper;
  private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
  private int osrmFailures = 0;
  private long lastFailureAt = 0;

  public RouteGeometryService(JdbcTemplate jdbc, SandboxProps props, ObjectMapper mapper) {
    this.jdbc = jdbc;
    this.props = props;
    this.mapper = mapper;
  }

  /** Cached geometry of a route, or null when it has not been computed yet. */
  public Geo cached(String routeId) {
    List<Map<String, Object>> rows = jdbc.queryForList("select * from route_geometry where route_id = ?", routeId);
    if (rows.isEmpty()) return null;
    Map<String, Object> r = rows.get(0);
    return new Geo(U.d(r.get("distance_km")), U.i(r.get("duration_seconds")), parse(U.s(r.get("points"))), U.s(r.get("source")));
  }

  /** Cached geometry, computing and storing it from the route's two end stations when missing. */
  public Geo get(String routeId) {
    Geo g = cached(routeId);
    if (g != null) return g;
    List<Map<String, Object>> ends = jdbc.queryForList(
        "select s.latitude, s.longitude, s.city from route_stop rs join station s on s.id = rs.station_id "
            + "where rs.route_id = ? and rs.kind = 'PICKUP' order by rs.sort_order", routeId);
    Map<String, Object> r = jdbc.queryForMap("select origin_city, dest_city from route where id = ?", routeId);
    double[] from = null;
    double[] to = null;
    for (Map<String, Object> e : ends) {
      double[] p = {U.d(e.get("latitude")), U.d(e.get("longitude"))};
      if (from == null && U.s(e.get("city")).equals(U.s(r.get("origin_city")))) from = p;
      if (to == null && U.s(e.get("city")).equals(U.s(r.get("dest_city")))) to = p;
    }
    if (from == null || to == null) throw new IllegalStateException("Route " + routeId + " has no end stations");
    return compute(routeId, from, to);
  }

  /** Fetch from OSRM (or fall back), store in the cache table, return it. */
  public Geo compute(String routeId, double[] from, double[] to) {
    Geo g = null;
    boolean breakerOpen = osrmFailures >= 2 && System.currentTimeMillis() - lastFailureAt < 300_000;
    if (!breakerOpen) {
      try {
        g = fetchOsrm(from, to);
        osrmFailures = 0;
        log.info("OSRM route {}: {} km, {} min, {} points", routeId, Math.round(g.distanceKm()), g.durationSeconds() / 60, g.points().size());
      } catch (Exception e) {
        osrmFailures++;
        lastFailureAt = System.currentTimeMillis();
        log.warn("OSRM failed for route {} ({}). Falling back to haversine x 1.3.", routeId, e.toString());
      }
    } else {
      log.warn("OSRM skipped for route {} (recent failures). Falling back to haversine x 1.3.", routeId);
    }
    if (g == null) g = fallback(from, to);
    store(routeId, g);
    return g;
  }

  /** Re-fetch routes that were stored with the fallback. Called in the background, not per request. */
  public void refreshFallbacks() {
    List<Map<String, Object>> rows = jdbc.queryForList("select route_id from route_geometry where source = 'HAVERSINE'");
    for (Map<String, Object> r : rows) {
      String id = U.s(r.get("route_id"));
      try {
        jdbc.update("delete from route_geometry where route_id = ?", id);
        Geo g = get(id);
        if ("HAVERSINE".equals(g.source())) return; // OSRM still down, stop hammering
        Thread.sleep(1100);
      } catch (Exception e) {
        log.warn("refreshFallbacks {}: {}", id, e.toString());
        return;
      }
    }
  }

  private Geo fetchOsrm(double[] from, double[] to) throws Exception {
    String url = String.format(Locale.ROOT, "%s/route/v1/driving/%.6f,%.6f;%.6f,%.6f?overview=full&geometries=geojson",
        props.osrmBaseUrl().replaceAll("/+$", ""), from[1], from[0], to[1], to[0]);
    HttpResponse<String> res = http.send(HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(25))
        .header("User-Agent", "futa-sandbox/0.1").GET().build(), HttpResponse.BodyHandlers.ofString());
    if (res.statusCode() != 200) throw new IllegalStateException("HTTP " + res.statusCode());
    JsonNode root = mapper.readTree(res.body());
    JsonNode route = root.path("routes").path(0);
    if (!"Ok".equals(root.path("code").asText()) || route.isMissingNode()) throw new IllegalStateException("OSRM code " + root.path("code").asText());
    List<double[]> pts = new ArrayList<>();
    for (JsonNode c : route.path("geometry").path("coordinates")) pts.add(new double[] {c.get(1).asDouble(), c.get(0).asDouble()});
    if (pts.size() < 2) throw new IllegalStateException("empty geometry");
    return new Geo(route.path("distance").asDouble() / 1000.0, (int) route.path("duration").asDouble(), decimate(pts), "OSRM");
  }

  private Geo fallback(double[] from, double[] to) {
    double km = U.haversineKm(from[0], from[1], to[0], to[1]) * 1.3;
    List<double[]> pts = new ArrayList<>();
    for (int i = 0; i <= 40; i++) {
      double f = i / 40.0;
      pts.add(new double[] {from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f});
    }
    return new Geo(km, (int) (km / 60.0 * 3600), pts, "HAVERSINE");
  }

  private static List<double[]> decimate(List<double[]> pts) {
    if (pts.size() <= MAX_POINTS) return pts;
    List<double[]> out = new ArrayList<>();
    double step = (pts.size() - 1) / (double) (MAX_POINTS - 1);
    for (int i = 0; i < MAX_POINTS - 1; i++) out.add(pts.get((int) Math.round(i * step)));
    out.add(pts.get(pts.size() - 1));
    return out;
  }

  private void store(String routeId, Geo g) {
    StringBuilder sb = new StringBuilder();
    for (double[] p : g.points()) sb.append(String.format(Locale.ROOT, "%.5f,%.5f;", p[0], p[1]));
    jdbc.update("delete from route_geometry where route_id = ?", routeId);
    jdbc.update("insert into route_geometry(route_id,distance_km,duration_seconds,points,source,fetched_at) values(?,?,?,?,?,?)",
        routeId, Math.round(g.distanceKm() * 10) / 10.0, g.durationSeconds(), sb.toString(), g.source(), U.ts(U.now()));
  }

  private static List<double[]> parse(String s) {
    List<double[]> out = new ArrayList<>();
    for (String part : s.split(";")) {
      if (part.isBlank()) continue;
      String[] ll = part.split(",");
      out.add(new double[] {Double.parseDouble(ll[0]), Double.parseDouble(ll[1])});
    }
    return out;
  }

  /** Point at a fraction (0..1) of the polyline length. */
  public static double[] pointAt(List<double[]> pts, double frac) {
    if (pts.isEmpty()) return new double[] {0, 0};
    if (frac <= 0) return pts.get(0);
    if (frac >= 1) return pts.get(pts.size() - 1);
    double total = 0;
    double[] seg = new double[pts.size() - 1];
    for (int i = 0; i < seg.length; i++) {
      seg[i] = U.haversineKm(pts.get(i)[0], pts.get(i)[1], pts.get(i + 1)[0], pts.get(i + 1)[1]);
      total += seg[i];
    }
    double target = total * frac;
    double acc = 0;
    for (int i = 0; i < seg.length; i++) {
      if (acc + seg[i] >= target && seg[i] > 0) {
        double f = (target - acc) / seg[i];
        double[] a = pts.get(i);
        double[] b = pts.get(i + 1);
        return new double[] {a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f};
      }
      acc += seg[i];
    }
    return pts.get(pts.size() - 1);
  }
}

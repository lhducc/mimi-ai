package com.mimi.bamboobean.routing;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.config.SandboxProperties;

/**
 * Duong di that qua OSRM cong khai (ben backend goi, frontend khong goi). Cache theo toa do lam tron 4 chu so,
 * TTL 24 gio. Loi/qua cham/tat: du phong haversine x 1.3.
 */
@Service
public class RoutingService {

    public static final String OSRM = "OSRM";
    public static final String FALLBACK = "FALLBACK";
    public static final int MAX_POINTS = 200;

    private static final Logger log = LoggerFactory.getLogger(RoutingService.class);
    private static final double DETOUR_FACTOR = 1.3;
    private static final double FALLBACK_SPEED_KMH = 25.0;
    private static final long CACHE_TTL_MS = Duration.ofHours(24).toMillis();
    private static final long CIRCUIT_OPEN_MS = Duration.ofSeconds(30).toMillis();
    private static final int MAX_CACHE_ENTRIES = 5000;

    /** distanceKm chua lam tron; points la [[lat,lng],...] (toi da 200 diem). */
    public record RouteResult(double distanceKm, int durationMinutes, String source, List<double[]> points) {
    }

    private record Entry(RouteResult result, long expiresAt) {
    }

    private final SandboxProperties.Routing cfg;
    private final ObjectMapper json;
    private final Clock clock;
    private final HttpClient http;
    private final ConcurrentHashMap<String, Entry> cache = new ConcurrentHashMap<>();
    /** Sau mot loi OSRM, bo qua OSRM trong CIRCUIT_OPEN_MS de khong lam cham moi request. */
    private volatile long circuitOpenUntil;

    public RoutingService(SandboxProperties props, ObjectMapper json, Clock clock) {
        this.cfg = props.routing();
        this.json = json;
        this.clock = clock;
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofMillis(Math.max(100, cfg.timeoutMs()))).build();
    }

    public boolean enabled() {
        return cfg.enabled();
    }

    public RouteResult route(double fromLat, double fromLng, double toLat, double toLng) {
        if (!cfg.enabled() || clock.millis() < circuitOpenUntil) {
            return fallback(fromLat, fromLng, toLat, toLng);
        }
        String key = key(fromLat, fromLng, toLat, toLng);
        long now = clock.millis();
        Entry hit = cache.get(key);
        if (hit != null && hit.expiresAt() > now) {
            return hit.result();
        }
        try {
            RouteResult r = callOsrm(fromLat, fromLng, toLat, toLng);
            if (cache.size() >= MAX_CACHE_ENTRIES) {
                cache.clear();
            }
            cache.put(key, new Entry(r, now + CACHE_TTL_MS));
            return r;
        } catch (Exception e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            circuitOpenUntil = clock.millis() + CIRCUIT_OPEN_MS;
            log.warn("OSRM loi ({}), dung du phong haversine x {}", e.toString(), DETOUR_FACTOR);
            return fallback(fromLat, fromLng, toLat, toLng);
        }
    }

    private static String key(double a, double b, double c, double d) {
        return String.format(Locale.ROOT, "%.4f,%.4f;%.4f,%.4f", a, b, c, d);
    }

    private RouteResult callOsrm(double fromLat, double fromLng, double toLat, double toLng) throws Exception {
        String coords = String.format(Locale.ROOT, "%.6f,%.6f;%.6f,%.6f", fromLng, fromLat, toLng, toLat);
        String base = cfg.url();
        String url = base.contains("{")
                ? base.replace("{lng1},{lat1};{lng2},{lat2}", coords).replace("{coords}", coords)
                : base.replaceAll("/+$", "") + "/" + coords;
        if (!url.contains("?")) {
            url += "?overview=full&geometries=geojson";
        }
        HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofMillis(cfg.timeoutMs()))
                .header("Accept", "application/json").header("User-Agent", "bamboobean-sandbox/1.0").GET().build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() != 200) {
            throw new IllegalStateException("HTTP " + res.statusCode());
        }
        JsonNode root = json.readTree(res.body());
        JsonNode route = root.path("routes").path(0);
        if (!"Ok".equals(root.path("code").asText()) || route.isMissingNode() || !route.has("distance")) {
            throw new IllegalStateException("OSRM code=" + root.path("code").asText());
        }
        List<double[]> pts = new ArrayList<>();
        for (JsonNode c : route.path("geometry").path("coordinates")) {
            pts.add(new double[] { c.get(1).asDouble(), c.get(0).asDouble() });
        }
        if (pts.size() < 2) {
            throw new IllegalStateException("OSRM geometry rong");
        }
        int minutes = (int) Math.max(1, Math.ceil(route.path("duration").asDouble() / 60.0));
        return new RouteResult(route.path("distance").asDouble() / 1000.0, minutes, OSRM,
                RouteGeometry.simplify(pts, MAX_POINTS));
    }

    /** Du phong: haversine x 1.3, toc do 25 km/h, polyline cong nhe 12 diem (de tracking van chay doc theo route). */
    public static RouteResult fallback(double fromLat, double fromLng, double toLat, double toLng) {
        double km = Support.distanceKm(fromLat, fromLng, toLat, toLng) * DETOUR_FACTOR;
        int minutes = (int) Math.max(1, Math.ceil(km / FALLBACK_SPEED_KMH * 60.0));
        int steps = 12;
        List<double[]> pts = new ArrayList<>(steps + 1);
        for (int i = 0; i <= steps; i++) {
            double f = i / (double) steps;
            double bend = Math.sin(Math.PI * f) * 0.08;
            pts.add(new double[] { fromLat + (toLat - fromLat) * f - (toLng - fromLng) * bend,
                    fromLng + (toLng - fromLng) * f + (toLat - fromLat) * bend });
        }
        return new RouteResult(km, minutes, FALLBACK, pts);
    }
}

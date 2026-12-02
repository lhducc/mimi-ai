package com.sandbox.cinema.geo;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sandbox.cinema.cinema.Geo;
import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.geo.GeoProviders.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Duration;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

/**
 * Server-side proxy for geocoding and routing:
 * - the user's IP and browser never talk to the third-party provider directly;
 * - coordinates travel in POST bodies (never query strings, so access logs cannot capture them) and are never
 *   logged, stored or cached; only free-text search results are cached briefly;
 * - inputs are validated and bounded before anything is sent to a provider.
 */
@RestController
public class GeoController {
    private static final Logger log = LoggerFactory.getLogger(GeoController.class);

    public record PointBody(@NotNull @DecimalMin("-90") @DecimalMax("90") Double lat, @NotNull @DecimalMin("-180") @DecimalMax("180") Double lng) {
        Point point() { Geo.validate(lat, lng); return new Point(lat, lng); }
    }
    public record SearchBody(@NotBlank @Size(min = 2, max = 120) String q, @Min(1) @Max(8) Integer limit, @Valid PointBody near) {}
    /** Destination is a cinema id (resolved server-side) or an explicit point. */
    public record RouteBody(@NotNull @Valid PointBody from, Long cinemaId, @Valid PointBody to,
                            @NotBlank @Pattern(regexp = "car|motorbike|bike|foot") String profile, Boolean alternatives) {}
    public record ConfigResponse(boolean geocodingEnabled, String geocodingProvider, boolean routingEnabled, String routingProvider,
                                 List<Profile> profiles, String routingNotice) {}
    public record RouteResponse(String provider, String profile, List<Route> routes, double straightLineKm) {}

    private final GeocodingProvider geocoder;
    private final RoutingProvider router;
    private final JdbcTemplate jdbc;
    private final Map<String, CachedSearch> searchCache = Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, CachedSearch> e) { return size() > 500; }
    });
    private record CachedSearch(List<Place> places, long at) {}

    public GeoController(ObjectMapper json, JdbcTemplate jdbc,
                         @Value("${app.geo.timeout-ms:6000}") long timeoutMs,
                         @Value("${app.geo.user-agent:CINESTAR-cinema-sandbox/0.1}") String userAgent,
                         @Value("${app.geo.geocoding.provider:photon}") String geocodingProvider,
                         @Value("${app.geo.geocoding.url:https://photon.komoot.io}") String geocodingUrl,
                         @Value("${app.geo.geocoding.country:VN}") String country,
                         @Value("${app.geo.routing.provider:osrm}") String routingProvider,
                         @Value("${app.geo.routing.osrm.car:https://router.project-osrm.org}") String car,
                         @Value("${app.geo.routing.osrm.motorbike:}") String motorbike,
                         @Value("${app.geo.routing.osrm.bike:https://routing.openstreetmap.de/routed-bike}") String bike,
                         @Value("${app.geo.routing.osrm.foot:https://routing.openstreetmap.de/routed-foot}") String foot) {
        this.jdbc = jdbc;
        HttpJson http = new HttpJson(json, Duration.ofMillis(timeoutMs), userAgent);
        this.geocoder = "photon".equals(geocodingProvider) && !geocodingUrl.isBlank() ? new PhotonGeocoder(geocodingUrl, http, country) : null;
        Map<String, String> urls = new LinkedHashMap<>();
        urls.put("car", car); urls.put("motorbike", motorbike); urls.put("bike", bike); urls.put("foot", foot);
        this.router = "osrm".equals(routingProvider) ? new OsrmRouter(urls, http) : null;
    }

    @GetMapping("/api/geo/config")
    public ConfigResponse config() {
        return new ConfigResponse(geocoder != null, geocoder == null ? null : geocoder.name(), router != null,
                router == null ? null : router.name(), router == null ? List.of() : router.profiles(),
                "Thời gian ước tính theo bản đồ, không có dữ liệu giao thông thời gian thực.");
    }

    @PostMapping("/api/geo/search")
    public List<Place> search(@Valid @RequestBody SearchBody b) {
        if (geocoder == null) throw unavailable("Tìm địa chỉ đang tắt");
        int limit = b.limit() == null ? 5 : b.limit();
        Point near = b.near() == null ? null : b.near().point();
        String key = Geo.fold(b.q()) + "|" + limit + (near == null ? "" : String.format(Locale.ROOT, "|%.1f,%.1f", near.lat(), near.lng()));
        CachedSearch hit = searchCache.get(key);
        if (hit != null && System.currentTimeMillis() - hit.at() < 600_000) return hit.places();
        List<Place> r = call(() -> geocoder.search(b.q().trim(), limit, near));
        searchCache.put(key, new CachedSearch(r, System.currentTimeMillis()));
        return r;
    }

    @PostMapping("/api/geo/reverse")
    public Map<String, Object> reverse(@Valid @RequestBody PointBody b) {
        if (geocoder == null) throw unavailable("Tìm địa chỉ đang tắt");
        Place p = call(() -> geocoder.reverse(b.point()));   // not cached: personal location
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("place", p);
        m.put("approximate", true);
        return m;
    }

    @PostMapping("/api/geo/route")
    public RouteResponse route(@Valid @RequestBody RouteBody b) {
        if (router == null) throw unavailable("Chỉ đường đang tắt");
        Point from = b.from().point();
        Point to;
        if (b.cinemaId() != null) {
            List<double[]> c = jdbc.query("SELECT latitude, longitude FROM cinemas WHERE id = ? AND active AND latitude IS NOT NULL",
                    (rs, i) -> new double[]{rs.getDouble(1), rs.getDouble(2)}, b.cinemaId());
            if (c.isEmpty()) throw ApiException.notFound("Vị trí rạp");
            to = new Point(c.get(0)[0], c.get(0)[1]);
        } else if (b.to() != null) to = b.to().point();
        else throw ApiException.badRequest("NO_DESTINATION", "Thiếu điểm đến");
        double straight = Geo.haversineKm(from.lat(), from.lng(), to.lat(), to.lng());
        if (straight > 1500) throw ApiException.badRequest("ROUTE_TOO_LONG", "Khoảng cách quá xa để chỉ đường");
        Profile profile = router.profiles().stream().filter(p -> p.id().equals(b.profile())).findFirst().orElseThrow();
        if (!profile.supported()) throw ApiException.badRequest("PROFILE_UNSUPPORTED", profile.reason());
        List<Route> routes = call(() -> router.route(profile.id(), from, to, Boolean.TRUE.equals(b.alternatives())));
        return new RouteResponse(router.name(), profile.id(), routes, Math.round(straight * 100) / 100.0);
    }

    private interface Call<T> { T run() throws ProviderException; }

    private <T> T call(Call<T> c) {
        try {
            return c.run();
        } catch (ProviderException e) {
            log.warn("Geo provider failure: {}", e.getMessage()); // message never contains coordinates or queries
            throw e.timeout
                    ? new ApiException(HttpStatus.GATEWAY_TIMEOUT, "GEO_PROVIDER_TIMEOUT", "Dịch vụ bản đồ phản hồi quá chậm, vui lòng thử lại.")
                    : new ApiException(HttpStatus.BAD_GATEWAY, "GEO_PROVIDER_ERROR", "Dịch vụ bản đồ tạm thời không khả dụng.");
        }
    }

    private static ApiException unavailable(String msg) { return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "GEO_DISABLED", msg); }
}

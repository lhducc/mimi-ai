package com.sandbox.cinema.geo;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * Same-origin map tile proxy: GET /api/geo/tiles/{z}/{x}/{y}.png.
 * Browsers that cannot reach the tile host directly (DNS/firewall), or a strict CSP, still get a map.
 * Tiles are cached in memory and requested upstream with an identifying User-Agent, as the OSM tile usage policy
 * asks. Only z/x/y in valid ranges are forwarded; the upstream host is fixed by configuration.
 */
@RestController
public class TileProxyController {
    private static final Logger log = LoggerFactory.getLogger(TileProxyController.class);
    private static final int MAX_ZOOM = 19;

    private final String template;
    private final String userAgent;
    private final HttpClient http;
    private final Duration timeout;
    private final Map<String, byte[]> cache;

    public TileProxyController(@Value("${app.geo.tiles.url:${MAP_TILES_URL:https://tile.openstreetmap.de/{z}/{x}/{y}.png}}") String template,
                               @Value("${app.geo.user-agent:Cinema-sandbox/0.1}") String userAgent,
                               @Value("${app.geo.tiles.cache-size:3000}") int cacheSize,
                               @Value("${app.geo.timeout-ms:6000}") long timeoutMs) {
        this.template = template;
        this.userAgent = userAgent;
        this.timeout = Duration.ofMillis(timeoutMs);
        this.http = HttpClient.newBuilder().connectTimeout(timeout).followRedirects(HttpClient.Redirect.NORMAL).build();
        this.cache = Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, byte[]> e) { return size() > cacheSize; }
        });
    }

    @GetMapping("/api/geo/tiles/{z}/{x}/{y}.png")
    public ResponseEntity<byte[]> tile(@PathVariable int z, @PathVariable long x, @PathVariable long y) {
        long n = 1L << Math.max(0, Math.min(z, MAX_ZOOM));
        if (z < 0 || z > MAX_ZOOM || x < 0 || y < 0 || x >= n || y >= n) return ResponseEntity.badRequest().build();
        String key = z + "/" + x + "/" + y;
        byte[] body = cache.get(key);
        if (body == null) {
            String url = template.replace("{z}", String.valueOf(z)).replace("{x}", String.valueOf(x)).replace("{y}", String.valueOf(y))
                    .replace("{s}", "abc".substring((int) ((x + y) % 3), (int) ((x + y) % 3) + 1)).replace("{r}", "");
            try {
                HttpResponse<byte[]> res = http.send(HttpRequest.newBuilder(URI.create(url)).timeout(timeout)
                        .header("User-Agent", userAgent).header("Accept", "image/png,image/*").GET().build(), HttpResponse.BodyHandlers.ofByteArray());
                if (res.statusCode() != 200 || res.body().length == 0 || res.body().length > 2_000_000) {
                    log.warn("Tile upstream status {}", res.statusCode());
                    return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
                }
                body = res.body();
                cache.put(key, body);
            } catch (HttpTimeoutException e) {
                return ResponseEntity.status(HttpStatus.GATEWAY_TIMEOUT).build();
            } catch (IOException e) {
                log.warn("Tile upstream unreachable: {}", e.getClass().getSimpleName());
                return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
            }
        }
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic()).body(body);
    }
}

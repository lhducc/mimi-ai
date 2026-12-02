package com.sandbox.lotte.seed;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Re-runnable import of researched public data (classpath seed/movies.json, seed/cinemas.json).
 * Upserts by slug; an unchanged record (same checksum in import_records) is skipped. Every row keeps its
 * source URL and data status (VERIFIED / UNVERIFIED / SIMULATED). Halls and seats are SIMULATED: seat maps
 * of real auditoriums are not public, so each imported cinema gets 3 sandbox auditoriums.
 */
@Component
@Order(1)
public class PublicDataImporter implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(PublicDataImporter.class);
    private final JdbcTemplate jdbc;
    private final ObjectMapper json = new ObjectMapper();
    private final boolean enabled;

    public PublicDataImporter(JdbcTemplate jdbc, @Value("${app.seed-demo:true}") boolean enabled) {
        this.jdbc = jdbc; this.enabled = enabled;
    }

    public record Result(int movies, int cinemas, int skipped) {}

    @Override
    public void run(ApplicationArguments args) { if (enabled) importAll(); }

    @Transactional
    public Result importAll() {
        int[] counts = new int[3];
        for (JsonNode m : read("seed/movies.json")) {
            if (upsertMovie(m)) counts[0]++; else counts[2]++;
        }
        for (JsonNode c : read("seed/cinemas.json")) {
            if (upsertCinema(c)) counts[1]++; else counts[2]++;
        }
        jdbc.update("""
            INSERT INTO halls (cinema_id, name, hall_type)
            SELECT c.id, h.name, h.t FROM cinemas c
            CROSS JOIN (VALUES ('Cinema 1','2D'), ('Cinema 2','3D'), ('Cinema 3','PREMIUM')) AS h(name, t)
            WHERE NOT EXISTS (SELECT 1 FROM halls x WHERE x.cinema_id = c.id)""");
        jdbc.update("""
            INSERT INTO seats (hall_id, row_label, seat_number, seat_type)
            SELECT h.id, r.lbl, n, CASE WHEN r.lbl IN ('E','F','G') AND n BETWEEN 3 AND 10 THEN 'VIP' ELSE 'STANDARD' END
            FROM halls h CROSS JOIN (VALUES ('A'),('B'),('C'),('D'),('E'),('F'),('G')) AS r(lbl) CROSS JOIN generate_series(1, 12) AS n
            WHERE NOT EXISTS (SELECT 1 FROM seats s WHERE s.hall_id = h.id)""");
        jdbc.update("""
            INSERT INTO seats (hall_id, row_label, seat_number, seat_type)
            SELECT h.id, 'H', n, 'COUPLE' FROM halls h CROSS JOIN generate_series(1, 5) AS n
            WHERE NOT EXISTS (SELECT 1 FROM seats s WHERE s.hall_id = h.id AND s.row_label = 'H')""");
        log.info("Public data import: {} movies, {} cinemas changed, {} unchanged", counts[0], counts[1], counts[2]);
        return new Result(counts[0], counts[1], counts[2]);
    }

    private JsonNode read(String path) {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return json.readTree(in);
        } catch (Exception e) {
            log.warn("Seed file {} not readable: {}", path, e.getMessage());
            return json.createArrayNode();
        }
    }

    private boolean changed(String entity, String key, JsonNode node, String status) {
        String sum = sha(node.toString());
        Integer same = jdbc.queryForObject("SELECT count(*) FROM import_records WHERE entity = ? AND entity_key = ? AND checksum = ?",
                Integer.class, entity, key, sum);
        if (same != null && same > 0) return false;
        Long src = jdbc.queryForObject("SELECT id FROM data_sources WHERE code = ?", Long.class,
                "SIMULATED".equals(status) ? "SANDBOX" : "LOTTE_VN_SITE");
        jdbc.update("""
            INSERT INTO import_records(source_id, entity, entity_key, data_status, checksum) VALUES (?,?,?,?,?)
            ON CONFLICT (entity, entity_key) DO UPDATE SET checksum = EXCLUDED.checksum, data_status = EXCLUDED.data_status, imported_at = now()""",
                src, entity, key, status, sum);
        return true;
    }

    private boolean upsertMovie(JsonNode m) {
        String slug = text(m, "slug");
        if (slug == null) return false;
        String status = or(text(m, "dataStatus"), "UNVERIFIED");
        if (!changed("MOVIE", slug, m, status)) return false;
        String release = text(m, "releaseDate");
        String verified = text(m, "lastVerifiedAt");
        Object[] v = {
                text(m, "title"), text(m, "originalTitle"), text(m, "synopsis"), m.path("durationMinutes").asInt(100),
                release == null ? null : java.sql.Date.valueOf(LocalDate.parse(release)), or(text(m, "ageRating"), "T13"),
                text(m, "language"), text(m, "country"), text(m, "genres"), or(text(m, "format"), "2D"),
                Math.floorMod(slug.hashCode(), 360), text(m, "trailerUrl"), or(text(m, "status"), "NOW_SHOWING"),
                text(m, "director"), text(m, "cast"), text(m, "posterUrl"), text(m, "subtitle"), text(m, "sourceUrl"),
                text(m, "sourceProvider"), verified == null ? null : Timestamp.from(Instant.parse(verified)), status, slug};
        int updated = jdbc.update("""
            UPDATE movies SET title=?, original_title=?, synopsis=?, duration_minutes=?, release_date=?, age_rating=?, language=?,
              country=?, genres=?, format=?, poster_hue=?, trailer_url=?, status=?, director=?, cast_list=?, poster_url=?, subtitle=?,
              source_url=?, source_provider=?, last_verified_at=?, data_status=?, version = version + 1 WHERE slug=?""", v);
        if (updated == 0) {
            jdbc.update("""
                INSERT INTO movies(title, original_title, synopsis, duration_minutes, release_date, age_rating, language, country, genres,
                  format, poster_hue, trailer_url, status, director, cast_list, poster_url, subtitle, source_url, source_provider,
                  last_verified_at, data_status, slug) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""", v);
        }
        return true;
    }

    private boolean upsertCinema(JsonNode c) {
        String slug = text(c, "slug");
        if (slug == null) return false;
        String status = or(text(c, "dataStatus"), "UNVERIFIED");
        if (!changed("CINEMA", slug, c, status)) return false;
        Double lat = c.hasNonNull("lat") ? c.get("lat").asDouble() : null;
        Double lng = c.hasNonNull("lng") ? c.get("lng").asDouble() : null;
        boolean located = lat != null && lng != null;
        Object[] v = {
                text(c, "name"), or(text(c, "address"), "(chưa xác minh)"), or(text(c, "province"), "Khác"), text(c, "hotline"),
                text(c, "description"), text(c, "ward"), located ? lat : null, located ? lng : null, located,
                text(c, "coordSource"), located ? Timestamp.from(Instant.now()) : null, text(c, "province"), text(c, "district"),
                text(c, "facilities"), text(c, "addressSource"), status, slug};
        int updated = jdbc.update("""
            UPDATE cinemas SET name=?, address=?, city=?, hotline=?, description=?, ward=?, latitude=?, longitude=?, location_verified=?,
              location_source=?, location_updated_at=?, province=?, district=?, facilities=?, source_url=?, data_status=? WHERE slug=?""", v);
        if (updated == 0) {
            jdbc.update("""
                INSERT INTO cinemas(name, address, city, hotline, description, ward, latitude, longitude, location_verified, location_source,
                  location_updated_at, province, district, facilities, source_url, data_status, slug) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""", v);
        }
        return true;
    }

    private static String text(JsonNode n, String f) {
        JsonNode v = n.get(f);
        if (v == null || v.isNull()) return null;
        String s = v.isArray() ? String.join(", ", json(v)) : v.asText().trim();
        return s.isEmpty() ? null : s;
    }

    private static Iterable<String> json(JsonNode arr) {
        java.util.List<String> out = new java.util.ArrayList<>();
        arr.forEach(x -> out.add(x.asText()));
        return out;
    }

    private static String or(String a, String b) { return a != null ? a : b; }

    private static String sha(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    /** Unused helper kept small: exposes counts for the admin data-source screen. */
    public Map<String, Object> summary() {
        return jdbc.queryForMap("""
            SELECT (SELECT count(*) FROM import_records WHERE entity='MOVIE') AS movies,
                   (SELECT count(*) FROM import_records WHERE entity='CINEMA') AS cinemas,
                   (SELECT max(imported_at) FROM import_records) AS last_import""");
    }
}

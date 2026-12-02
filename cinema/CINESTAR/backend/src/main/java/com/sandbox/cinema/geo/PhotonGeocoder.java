package com.sandbox.cinema.geo;

import com.fasterxml.jackson.databind.JsonNode;
import com.sandbox.cinema.geo.GeoProviders.*;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

/** Photon (OSM data, komoot or self-hosted). API: /api?q=…&limit=…&lat=&lon=  and /reverse?lat=&lon= */
final class PhotonGeocoder implements GeocodingProvider {
    private final String base;
    private final HttpJson http;
    private final String countryCode; // e.g. "VN": results outside are dropped

    PhotonGeocoder(String base, HttpJson http, String countryCode) {
        this.base = base.replaceAll("/+$", ""); this.http = http; this.countryCode = countryCode;
    }

    @Override public String name() { return "photon"; }

    @Override
    public List<Place> search(String query, int limit, Point bias) throws ProviderException {
        StringBuilder u = new StringBuilder(base).append("/api?q=").append(URLEncoder.encode(query, StandardCharsets.UTF_8))
                .append("&limit=").append(Math.min(limit * 2, 20));
        if (bias != null) u.append(String.format(Locale.ROOT, "&lat=%.3f&lon=%.3f", bias.lat(), bias.lng())); // coarse bias only
        return parse(http.get(URI.create(u.toString())), limit);
    }

    @Override
    public Place reverse(Point p) throws ProviderException {
        List<Place> r = parse(http.get(URI.create(String.format(Locale.ROOT, "%s/reverse?lat=%.6f&lon=%.6f&limit=1", base, p.lat(), p.lng()))), 1);
        return r.isEmpty() ? null : r.get(0);
    }

    List<Place> parse(JsonNode root, int limit) throws ProviderException {
        JsonNode features = root.path("features");
        if (!features.isArray()) throw new ProviderException("invalid geocoder response", false);
        List<Place> out = new ArrayList<>();
        for (JsonNode f : features) {
            JsonNode props = f.path("properties"), c = f.path("geometry").path("coordinates");
            if (!c.isArray() || c.size() < 2 || !c.get(0).isNumber() || !c.get(1).isNumber()) continue;
            double lng = c.get(0).asDouble(), lat = c.get(1).asDouble();
            if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
            if (countryCode != null && !countryCode.isBlank() && props.hasNonNull("countrycode")
                    && !countryCode.equalsIgnoreCase(props.path("countrycode").asText())) continue;
            String name = text(props, "name");
            String street = join(" ", text(props, "housenumber"), text(props, "street"));
            LinkedHashSet<String> parts = new LinkedHashSet<>();
            for (String s : new String[]{name, street, text(props, "locality"), text(props, "district"), text(props, "city"), text(props, "county"), text(props, "state")})
                if (s != null && !s.isBlank()) parts.add(s);
            if (parts.isEmpty()) continue;
            String label = String.join(", ", parts);
            String first = parts.iterator().next();
            String detail = label.length() > first.length() ? label.substring(first.length() + 2) : "";
            String kind = join(" · ", text(props, "osm_value"), text(props, "type"));
            String ref = props.hasNonNull("osm_type") ? props.path("osm_type").asText() + props.path("osm_id").asText() : null;
            out.add(new Place(label, first, detail, kind, lat, lng, ref));
            if (out.size() >= limit) break;
        }
        return out;
    }

    private static String text(JsonNode n, String k) { return n.hasNonNull(k) ? n.get(k).asText().trim() : null; }

    private static String join(String sep, String... s) {
        StringBuilder b = new StringBuilder();
        for (String x : s) if (x != null && !x.isBlank()) { if (!b.isEmpty()) b.append(sep); b.append(x); }
        return b.isEmpty() ? null : b.toString();
    }
}

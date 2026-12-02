package com.sandbox.cinema.geo;

import com.fasterxml.jackson.databind.JsonNode;
import com.sandbox.cinema.geo.GeoProviders.*;
import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * OSRM HTTP API (v5). Each travel mode is a separate OSRM instance built with that profile
 * (e.g. FOSSGIS routed-car / routed-bike / routed-foot). A mode without a configured instance is reported
 * as unsupported — it is never served by another profile.
 */
final class OsrmRouter implements RoutingProvider {
    static final Map<String, String> LABELS = Map.of("car", "Ô tô", "motorbike", "Xe máy", "bike", "Xe đạp", "foot", "Đi bộ");
    static final List<String> ORDER = List.of("car", "motorbike", "bike", "foot");

    private final Map<String, String> profileUrls; // mode -> base URL ending before /route
    private final HttpJson http;

    OsrmRouter(Map<String, String> profileUrls, HttpJson http) {
        this.profileUrls = new LinkedHashMap<>();
        profileUrls.forEach((k, v) -> { if (v != null && !v.isBlank()) this.profileUrls.put(k, v.replaceAll("/+$", "")); });
        this.http = http;
    }

    @Override public String name() { return "osrm"; }

    @Override
    public List<Profile> profiles() {
        List<Profile> out = new ArrayList<>();
        for (String id : ORDER) {
            boolean ok = profileUrls.containsKey(id);
            String reason = ok ? null : "motorbike".equals(id)
                    ? "Chưa có dịch vụ chỉ đường miễn phí hỗ trợ xe máy; không dùng tuyến ô tô thay thế."
                    : "Chưa cấu hình máy chủ chỉ đường cho phương tiện này.";
            out.add(new Profile(id, LABELS.get(id), ok, reason));
        }
        return out;
    }

    @Override
    public List<Route> route(String profile, Point from, Point to, boolean alternatives) throws ProviderException {
        String base = profileUrls.get(profile);
        if (base == null) throw new IllegalArgumentException("unsupported profile");
        String url = String.format(Locale.ROOT, "%s/route/v1/driving/%.6f,%.6f;%.6f,%.6f?overview=full&geometries=geojson&steps=true&alternatives=%s",
                base, from.lng(), from.lat(), to.lng(), to.lat(), alternatives);
        return parse(http.get(URI.create(url)));
    }

    List<Route> parse(JsonNode root) throws ProviderException {
        String code = root.path("code").asText("");
        if ("NoRoute".equals(code) || "NoSegment".equals(code)) return List.of();
        JsonNode routes = root.path("routes");
        if (!"Ok".equals(code) || !routes.isArray()) throw new ProviderException("invalid routing response", false);
        List<Route> out = new ArrayList<>();
        for (JsonNode r : routes) {
            JsonNode coords = r.path("geometry").path("coordinates");
            if (!coords.isArray() || coords.size() < 2 || !r.path("distance").isNumber() || !r.path("duration").isNumber())
                throw new ProviderException("invalid routing response", false);
            List<double[]> line = new ArrayList<>(coords.size());
            for (JsonNode c : coords) line.add(new double[]{c.get(1).asDouble(), c.get(0).asDouble()}); // [lat, lng]
            List<Step> steps = new ArrayList<>();
            for (JsonNode leg : r.path("legs")) for (JsonNode s : leg.path("steps")) {
                String text = instruction(s);
                if (text != null) steps.add(new Step(text, s.path("distance").asDouble(), s.path("duration").asDouble()));
            }
            out.add(new Route(r.get("distance").asDouble() / 1000, r.get("duration").asDouble() / 60, line, steps));
        }
        return out;
    }

    /** Vietnamese text from an OSRM maneuver (OSRM itself returns no localized text). */
    static String instruction(JsonNode s) {
        JsonNode m = s.path("maneuver");
        String type = m.path("type").asText(""), mod = m.path("modifier").asText("");
        String road = s.path("name").asText("");
        String onto = road.isBlank() ? "" : " vào " + road;
        String dir = switch (mod) {
            case "left" -> "Rẽ trái"; case "right" -> "Rẽ phải";
            case "slight left" -> "Chếch trái"; case "slight right" -> "Chếch phải";
            case "sharp left" -> "Quẹo gắt trái"; case "sharp right" -> "Quẹo gắt phải";
            case "uturn" -> "Quay đầu"; default -> "Đi thẳng";
        };
        return switch (type) {
            case "depart" -> "Xuất phát" + (road.isBlank() ? "" : " trên " + road);
            case "arrive" -> "Đến nơi";
            case "roundabout", "rotary" -> "Vào vòng xuyến, ra ở lối " + m.path("exit").asInt(1) + onto;
            case "new name", "continue" -> "Tiếp tục" + (road.isBlank() ? "" : " trên " + road);
            case "merge" -> "Nhập làn" + onto;
            case "fork" -> (mod.contains("left") ? "Giữ bên trái" : "Giữ bên phải") + onto;
            case "end of road", "turn", "on ramp", "off ramp" -> dir + onto;
            default -> dir + onto;
        };
    }
}

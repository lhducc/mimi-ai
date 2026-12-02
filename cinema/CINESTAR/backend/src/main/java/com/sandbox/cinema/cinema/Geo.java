package com.sandbox.cinema.cinema;

import com.sandbox.cinema.common.ApiException;
import java.text.Normalizer;
import java.util.Locale;

/** Great-circle (straight-line) distance and input validation. Never used for travel distance/time. */
public final class Geo {
    public static final double EARTH_RADIUS_KM = 6371.0088; // IUGG mean radius
    public static final double MAX_RADIUS_KM = 2000;

    private Geo() {}

    /** Haversine distance in km. */
    public static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1), dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
    }

    /** Same formula in SQL; columns latitude/longitude of alias c, parameters (lat, lat, lng) in that order. */
    public static final String HAVERSINE_SQL = """
        (2 * %s * asin(least(1, sqrt(
            power(sin(radians(c.latitude::float8 - ?) / 2), 2)
          + cos(radians(?)) * cos(radians(c.latitude::float8)) * power(sin(radians(c.longitude::float8 - ?) / 2), 2)))))"""
            .formatted(EARTH_RADIUS_KM);

    public static void validate(Double lat, Double lng) {
        if (lat == null || lng == null || lat.isNaN() || lng.isNaN() || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw ApiException.badRequest("INVALID_COORDINATES", "Toạ độ không hợp lệ (vĩ độ -90..90, kinh độ -180..180)");
        }
    }

    /** Lower-case, accent-free (Vietnamese đ → d) form for search. */
    public static String fold(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "")
                .replace('đ', 'd').replace('Đ', 'D').toLowerCase(Locale.ROOT).trim();
    }
}

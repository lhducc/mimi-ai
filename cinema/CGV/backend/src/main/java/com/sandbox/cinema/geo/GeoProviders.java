package com.sandbox.cinema.geo;

import java.util.List;

/** Provider abstractions. Implementations talk to external services; callers never see provider formats. */
public final class GeoProviders {
    private GeoProviders() {}

    public record Point(double lat, double lng) {}

    /** label = full display address; kind = OSM type/category, to tell same-name results apart. */
    public record Place(String label, String name, String detail, String kind, double lat, double lng, String osmRef) {}

    public record Step(String instruction, double distanceM, double durationS) {}

    public record Route(double distanceKm, double durationMin, List<double[]> coords, List<Step> steps) {}

    /** supported=false comes with a user-facing reason; no profile is ever emulated with another one. */
    public record Profile(String id, String label, boolean supported, String reason) {}

    public interface GeocodingProvider {
        String name();
        List<Place> search(String query, int limit, Point bias) throws ProviderException;
        Place reverse(Point p) throws ProviderException;
    }

    public interface RoutingProvider {
        String name();
        List<Profile> profiles();
        /** Returns the main route first, then alternatives when the provider offers them. */
        List<Route> route(String profile, Point from, Point to, boolean alternatives) throws ProviderException;
    }

    public static class ProviderException extends Exception {
        public final boolean timeout;
        public ProviderException(String msg, boolean timeout) { super(msg); this.timeout = timeout; }
    }
}

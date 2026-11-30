package com.mimi.bamboobean.catalog;

import java.util.List;

import org.springframework.stereotype.Service;

import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.routing.RoutingService;
import com.mimi.bamboobean.routing.RoutingService.RouteResult;
import com.mimi.bamboobean.settings.SettingsService;

/** Phi giao hang theo khoang cach duong di that (OSRM, du phong haversine x 1.3) tu cua hang (cau hinh trong app_setting). */
@Service
public class DeliveryService {

    private final SettingsService settings;
    private final RoutingService routing;

    public DeliveryService(SettingsService settings, RoutingService routing) {
        this.settings = settings;
        this.routing = routing;
    }

    public record DeliveryQuote(boolean deliverable, double distanceKm, long fee, int durationMinutes,
            String routeSource, List<double[]> route) {
    }

    public DeliveryQuote quote(Store store, double lat, double lng) {
        // Duong that luon >= duong chim bay: xa hon ban kinh giao thi khoi hoi OSRM.
        double crow = Support.distanceKm(store.getLatitude(), store.getLongitude(), lat, lng);
        RouteResult r = crow > maxDistanceKm()
                ? RoutingService.fallback(store.getLatitude(), store.getLongitude(), lat, lng)
                : routing.route(store.getLatitude(), store.getLongitude(), lat, lng);
        return toQuote(r);
    }

    /** Nhu quote nhung khong goi mang (dung khi seed du lieu). */
    public DeliveryQuote quoteOffline(Store store, double lat, double lng) {
        return toQuote(RoutingService.fallback(store.getLatitude(), store.getLongitude(), lat, lng));
    }

    private DeliveryQuote toQuote(RouteResult r) {
        var s = settings.all();
        double distance = Support.round1(r.distanceKm());
        if (distance > s.get("delivery_max_km").doubleValue()) {
            return new DeliveryQuote(false, distance, 0, r.durationMinutes(), r.source(), r.points());
        }
        long fee = s.get("delivery_base_fee").longValue();
        double baseKm = s.get("delivery_base_km").doubleValue();
        if (distance > baseKm) {
            fee += (long) Math.ceil(distance - baseKm) * s.get("delivery_extra_fee_per_km").longValue();
        }
        return new DeliveryQuote(true, distance, fee, r.durationMinutes(), r.source(), r.points());
    }

    public double maxDistanceKm() {
        return settings.num("delivery_max_km");
    }
}
package com.mimi.futa.trip;

import com.mimi.futa.booking.BookingService;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import com.mimi.futa.config.SandboxProps;
import com.mimi.futa.routing.RouteGeometryService;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Trip status changes (staff, driver, admin, or the clock) and the movement simulation. */
@Service
public class TripOps {
  private static final Logger log = LoggerFactory.getLogger(TripOps.class);
  /** Percent of the route covered per simulation step. */
  private static final int STEP_PERCENT = 2;

  private final JdbcTemplate jdbc;
  private final TripService trips;
  private final BookingService bookings;
  private final RouteGeometryService geometry;
  private final SandboxProps props;
  private final Map<String, List<double[]>> polyCache = new ConcurrentHashMap<>();

  public TripOps(JdbcTemplate jdbc, TripService trips, BookingService bookings, RouteGeometryService geometry, SandboxProps props) {
    this.jdbc = jdbc;
    this.trips = trips;
    this.bookings = bookings;
    this.geometry = geometry;
    this.props = props;
  }

  private List<double[]> poly(Map<String, Object> trip) {
    String key = trip.get("route_id") + "|" + U.b(trip.get("is_reverse"));
    return polyCache.computeIfAbsent(key, k -> trips.polyline(trip));
  }

  @Transactional
  public Map<String, Object> setStatus(String tripId, String target) {
    Map<String, Object> t = trips.tripRow(tripId);
    String cur = U.s(t.get("status"));
    Instant now = U.now();
    if (cur.equals(target)) return trips.summary(tripId);
    boolean ok = switch (target) {
      case "BOARDING" -> "SCHEDULED".equals(cur);
      case "DEPARTED" -> "SCHEDULED".equals(cur) || "BOARDING".equals(cur);
      case "ARRIVED" -> "DEPARTED".equals(cur);
      default -> false;
    };
    if (!ok) {
      if ("CANCELLED".equals(cur)) throw ApiException.conflict("TRIP_CANCELLED", "Chuyến này đã bị hủy.");
      throw ApiException.conflict("INVALID_TRANSITION", "Không thể chuyển chuyến từ " + cur + " sang " + target + ".");
    }
    switch (target) {
      case "BOARDING" -> jdbc.update("update trip set status='BOARDING' where id=?", tripId);
      case "DEPARTED" -> {
        double[] start = poly(t).get(0);
        jdbc.update("update trip set status='DEPARTED', departed_at=?, progress_percent=0, pos_lat=?, pos_lng=?, pos_at=?, pos_source='SIM' where id=?",
            U.ts(now), start[0], start[1], U.ts(now), tripId);
        bookings.expirePendingForTrip(tripId);
        bookings.notifyDeparted(tripId);
      }
      case "ARRIVED" -> {
        double[] end = poly(t).get(poly(t).size() - 1);
        jdbc.update("update trip set status='ARRIVED', arrived_at=?, progress_percent=100, pos_lat=?, pos_lng=?, pos_at=? where id=?",
            U.ts(now), end[0], end[1], U.ts(now), tripId);
        bookings.completeTrip(tripId);
      }
      default -> { }
    }
    return trips.summary(tripId);
  }

  @Transactional
  public Map<String, Object> cancelTrip(String tripId) {
    Map<String, Object> t = trips.tripRow(tripId);
    String cur = U.s(t.get("status"));
    if ("CANCELLED".equals(cur)) return trips.summary(tripId);
    if ("DEPARTED".equals(cur) || "ARRIVED".equals(cur)) throw ApiException.conflict("TRIP_DEPARTED", "Chuyến đã xuất bến, không thể hủy.");
    jdbc.update("update trip set status='CANCELLED' where id=?", tripId);
    bookings.cancelTripBookings(tripId);
    jdbc.update("update seat set status='BLOCKED', block_reason='Chuyến bị hủy' where trip_id=? and status='AVAILABLE'", tripId);
    return trips.summary(tripId);
  }

  /** GPS from the driver's phone overrides the simulation for this trip. */
  @Transactional
  public Map<String, Object> driverLocation(String tripId, double lat, double lng) {
    Map<String, Object> t = trips.tripRow(tripId);
    if (!"DEPARTED".equals(U.s(t.get("status")))) throw ApiException.conflict("TRIP_NOT_DEPARTED", "Chuyến chưa xuất bến.");
    List<double[]> pts = poly(t);
    int best = 0;
    double bestD = Double.MAX_VALUE;
    for (int i = 0; i < pts.size(); i++) {
      double d = U.haversineKm(lat, lng, pts.get(i)[0], pts.get(i)[1]);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    int progress = pts.size() <= 1 ? 0 : best * 100 / (pts.size() - 1);
    jdbc.update("update trip set pos_lat=?, pos_lng=?, pos_at=?, pos_source='DRIVER', progress_percent=greatest(progress_percent, ?) where id=?",
        lat, lng, U.ts(U.now()), progress, tripId);
    return U.m("ok", true, "progress_percent", progress);
  }

  /** Clock-driven transitions and movement. Runs every sandbox.progress-step-seconds. */
  @Scheduled(fixedDelayString = "#{${sandbox.progress-step-seconds:5} * 1000}", initialDelay = 20_000)
  public void advance() {
    if (!props.autoAdvance()) return;
    Instant now = U.now();
    try {
      for (Map<String, Object> t : jdbc.queryForList("select * from trip where status in ('SCHEDULED','BOARDING') and depart_at <= ?",
          U.ts(now.plusSeconds(1800)))) {
        String id = U.s(t.get("id"));
        if (!U.inst(t.get("depart_at")).isAfter(now)) setStatus(id, "DEPARTED");
        else if ("SCHEDULED".equals(U.s(t.get("status")))) setStatus(id, "BOARDING");
      }
      for (Map<String, Object> t : jdbc.queryForList("select * from trip where status = 'DEPARTED'")) {
        String id = U.s(t.get("id"));
        if ("PIN".equals(U.s(t.get("pos_source")))) continue; // seeded demo trip that stays on the road
        Instant posAt = U.inst(t.get("pos_at"));
        if ("DRIVER".equals(U.s(t.get("pos_source"))) && posAt != null && posAt.isAfter(now.minusSeconds(30))) continue;
        int p = Math.min(100, U.i(t.get("progress_percent")) + STEP_PERCENT);
        if (p >= 100) {
          setStatus(id, "ARRIVED");
          continue;
        }
        double[] pos = RouteGeometryService.pointAt(poly(t), p / 100.0);
        jdbc.update("update trip set progress_percent=?, pos_lat=?, pos_lng=?, pos_at=?, pos_source='SIM' where id=?", p, pos[0], pos[1], U.ts(now), id);
        if (p >= 90 && U.i(t.get("progress_percent")) < 90) bookings.notifyNearlyThere(id);
      }
    } catch (Exception e) {
      log.warn("Trip advance failed: {}", e.toString());
    }
  }
}

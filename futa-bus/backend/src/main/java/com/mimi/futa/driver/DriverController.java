package com.mimi.futa.driver;

import com.mimi.futa.auth.Auth;
import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.booking.BookingService;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import com.mimi.futa.trip.TripOps;
import com.mimi.futa.trip.TripService;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Driver app (/tai-xe/): own trips, manifest, boarding roll-call, status, GPS. */
@RestController
@RequestMapping("/api/v1/driver")
public class DriverController {
  private final JdbcTemplate jdbc;
  private final TripService trips;
  private final TripOps ops;
  private final BookingService bookings;

  public DriverController(JdbcTemplate jdbc, TripService trips, TripOps ops, BookingService bookings) {
    this.jdbc = jdbc;
    this.trips = trips;
    this.ops = ops;
    this.bookings = bookings;
  }

  private AuthUser driver() {
    return Auth.require("DRIVER");
  }

  /** The trip must belong to this driver (admins may act on any trip). */
  private void ownTrip(AuthUser u, String tripId) {
    Map<String, Object> t = trips.tripRow(tripId);
    if (!"ADMIN".equals(u.role()) && !u.id().equals(U.s(t.get("driver_user_id")))) {
      throw ApiException.forbidden("Chuyến này không được phân cho bạn.");
    }
  }

  @GetMapping("/me")
  public Map<String, Object> me() {
    AuthUser u = driver();
    Map<String, Object> m = new java.util.LinkedHashMap<>(u.json());
    LocalDate d = LocalDate.now(U.VN);
    Integer n = jdbc.queryForObject("select count(*) from trip where driver_user_id = ? and depart_at >= ? and depart_at < ?", Integer.class,
        u.id(), U.ts(d.atStartOfDay(U.VN).toInstant()), U.ts(d.plusDays(1).atStartOfDay(U.VN).toInstant()));
    m.put("trips_today", n == null ? 0 : n);
    return m;
  }

  @GetMapping("/trips/today")
  public Map<String, Object> today() {
    AuthUser u = driver();
    LocalDate d = LocalDate.now(U.VN);
    List<Map<String, Object>> rows = jdbc.queryForList(
        "select * from trip where driver_user_id = ? and ((depart_at >= ? and depart_at < ?) or status in ('BOARDING','DEPARTED')) order by depart_at",
        u.id(), U.ts(d.atStartOfDay(U.VN).toInstant()), U.ts(d.plusDays(1).atStartOfDay(U.VN).toInstant()));
    return U.m("date", d.toString(), "items", trips.summaries(rows));
  }

  @GetMapping("/trips/{tripId}/manifest")
  public Map<String, Object> manifest(@PathVariable String tripId) {
    ownTrip(driver(), tripId);
    return bookings.manifest(tripId);
  }

  @PostMapping("/trips/{tripId}/status")
  public Map<String, Object> status(@PathVariable String tripId, @RequestBody(required = false) Map<String, Object> raw) {
    ownTrip(driver(), tripId);
    return ops.setStatus(tripId, Body.of(raw).req("status").toUpperCase());
  }

  @PostMapping("/trips/{tripId}/board")
  public Map<String, Object> board(@PathVariable String tripId, @RequestBody(required = false) Map<String, Object> raw) {
    ownTrip(driver(), tripId);
    return bookings.board(Body.of(raw), tripId);
  }

  @PostMapping("/trips/{tripId}/location")
  public Map<String, Object> location(@PathVariable String tripId, @RequestBody(required = false) Map<String, Object> raw) {
    ownTrip(driver(), tripId);
    Body b = Body.of(raw);
    Double lat = b.dbl("latitude");
    Double lng = b.dbl("longitude");
    if (lat == null || lng == null) throw ApiException.bad("VALIDATION_ERROR", "Cần latitude và longitude.");
    return ops.driverLocation(tripId, lat, lng);
  }
}

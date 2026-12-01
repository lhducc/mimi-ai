package com.mimi.futa.staff;

import com.mimi.futa.auth.Auth;
import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.booking.BookingService;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import com.mimi.futa.seat.SeatService;
import com.mimi.futa.trip.TripOps;
import com.mimi.futa.trip.TripService;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Ticket-office (phòng vé) screen: today's departures, check-in, counter sales, seat blocking. */
@RestController
@RequestMapping("/api/v1/staff")
public class StaffController {
  private final JdbcTemplate jdbc;
  private final TripService trips;
  private final TripOps ops;
  private final BookingService bookings;
  private final SeatService seats;

  public StaffController(JdbcTemplate jdbc, TripService trips, TripOps ops, BookingService bookings, SeatService seats) {
    this.jdbc = jdbc;
    this.trips = trips;
    this.ops = ops;
    this.bookings = bookings;
    this.seats = seats;
  }

  private AuthUser staff() {
    return Auth.require("STAFF");
  }

  private Map<String, Object> station(AuthUser u) {
    if (u.stationId() == null) return null;
    List<Map<String, Object>> r = jdbc.queryForList("select * from station where id = ?", u.stationId());
    return r.isEmpty() ? null : r.get(0);
  }

  @GetMapping("/me")
  public Map<String, Object> me() {
    AuthUser u = staff();
    Map<String, Object> m = U.m("user", u.json());
    Map<String, Object> st = station(u);
    if (st != null) m.put("station", U.m("id", U.s(st.get("id")), "name", U.s(st.get("name")), "city", U.s(st.get("city"))));
    m.putAll(u.json());
    return m;
  }

  @GetMapping("/trips")
  public Map<String, Object> todayTrips(@RequestParam(required = false) String date) {
    AuthUser u = staff();
    LocalDate d = date == null || date.isBlank() ? LocalDate.now(U.VN) : LocalDate.parse(date);
    List<Object> args = new ArrayList<>();
    args.add(U.ts(d.atStartOfDay(U.VN).toInstant()));
    args.add(U.ts(d.plusDays(1).atStartOfDay(U.VN).toInstant()));
    String sql = "select t.* from trip t join route r on r.id = t.route_id where t.depart_at >= ? and t.depart_at < ?";
    Map<String, Object> st = station(u);
    if (st != null) {
      sql += " and ((t.is_reverse = false and r.origin_city = ?) or (t.is_reverse = true and r.dest_city = ?))";
      args.add(st.get("city"));
      args.add(st.get("city"));
    }
    List<Map<String, Object>> rows = jdbc.queryForList(sql + " order by t.depart_at", args.toArray());
    return U.m("date", d.toString(), "items", trips.summaries(rows));
  }

  @GetMapping("/trips/{tripId}/manifest")
  public Map<String, Object> manifest(@PathVariable String tripId) {
    staff();
    return bookings.manifest(tripId);
  }

  @PostMapping("/checkin")
  public Map<String, Object> checkin(@RequestBody(required = false) Map<String, Object> raw) {
    staff();
    return bookings.checkin(Body.of(raw), null);
  }

  /** Counter sale: paid in cash, ticket issued immediately. */
  @PostMapping("/bookings")
  public Map<String, Object> counterSale(@RequestBody(required = false) Map<String, Object> raw) {
    AuthUser u = staff();
    return bookings.create(Body.of(raw), u, true);
  }

  @PostMapping("/trips/{tripId}/status")
  public Map<String, Object> status(@PathVariable String tripId, @RequestBody(required = false) Map<String, Object> raw) {
    staff();
    return ops.setStatus(tripId, Body.of(raw).req("status").toUpperCase());
  }

  /** Blocks seats (reason required); {"action":"UNBLOCK"} frees seats that staff blocked. */
  @PostMapping("/seats/block")
  @Transactional
  public Map<String, Object> block(@RequestBody(required = false) Map<String, Object> raw) {
    staff();
    Body b = Body.of(raw);
    String tripId = b.req("trip_id");
    trips.tripRow(tripId);
    List<String> codes = b.strings("seats").stream().map(String::toUpperCase).toList();
    if (codes.isEmpty()) throw ApiException.bad("VALIDATION_ERROR", "Chưa chọn chỗ.");
    boolean unblock = "UNBLOCK".equalsIgnoreCase(b.str("action"));
    List<String> changed = new ArrayList<>();
    seats.requireSeatsExist(tripId, codes);
    for (String c : codes) {
      int n = unblock
          ? jdbc.update("update seat set status='AVAILABLE', block_reason=null where trip_id=? and code=? and status='BLOCKED'", tripId, c)
          : jdbc.update("update seat set status='BLOCKED', block_reason=?, hold_token=null, hold_expires_at=null where trip_id=? and code=? "
              + "and (status='AVAILABLE' or (status='HELD' and booking_id is null))", b.str("reason") == null ? "Phòng vé giữ chỗ" : b.str("reason"), tripId, c);
      if (n == 0) {
        if (!unblock) throw ApiException.conflict("SEAT_TAKEN", "Chỗ " + c + " đã có khách, không chặn được.");
      } else {
        changed.add(c);
      }
    }
    return U.m("ok", true, "seats", changed, "action", unblock ? "UNBLOCK" : "BLOCK");
  }
}

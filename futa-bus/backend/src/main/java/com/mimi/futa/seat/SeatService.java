package com.mimi.futa.seat;

import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import com.mimi.futa.config.SandboxProps;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seat holds. The guarantee is a single conditional UPDATE per seat row: it only succeeds while the
 * row is AVAILABLE (or its hold has expired, or it is already held by the same token). The database
 * serialises concurrent writers on the row, so exactly one of two simultaneous holds wins.
 */
@Service
public class SeatService {
  public static final int MAX_SEATS = 5;
  private static final Logger log = LoggerFactory.getLogger(SeatService.class);

  private final JdbcTemplate jdbc;
  private final SandboxProps props;

  public SeatService(JdbcTemplate jdbc, SandboxProps props) {
    this.jdbc = jdbc;
    this.props = props;
  }

  /** Validates the trip can still be sold. Returns the trip row. */
  public Map<String, Object> sellableTrip(String tripId) {
    List<Map<String, Object>> rows = jdbc.queryForList("select * from trip where id = ?", tripId);
    if (rows.isEmpty()) throw ApiException.notFound("TRIP_NOT_FOUND", "Không tìm thấy chuyến " + tripId + ".");
    Map<String, Object> t = rows.get(0);
    String st = U.s(t.get("status"));
    if ("CANCELLED".equals(st)) throw ApiException.conflict("TRIP_CANCELLED", "Chuyến này đã bị hủy.");
    if ("DEPARTED".equals(st) || "ARRIVED".equals(st) || !U.inst(t.get("depart_at")).isAfter(U.now())) {
      throw ApiException.conflict("TRIP_DEPARTED", "Chuyến này đã xuất bến.");
    }
    return t;
  }

  public List<String> cleanSeats(List<String> seats) {
    if (seats == null || seats.isEmpty()) throw ApiException.bad("VALIDATION_ERROR", "Chưa chọn chỗ nào.");
    TreeSet<String> set = new TreeSet<>();
    for (String s : seats) set.add(s.trim().toUpperCase());
    if (set.size() > MAX_SEATS) throw ApiException.unprocessable("TOO_MANY_SEATS", "Mỗi lần đặt tối đa " + MAX_SEATS + " chỗ.");
    return new ArrayList<>(set); // sorted: every writer locks rows in the same order, so no deadlocks
  }

  public void requireSeatsExist(String tripId, List<String> seats) {
    for (String code : seats) {
      Integer n = jdbc.queryForObject("select count(*) from seat where trip_id = ? and code = ?", Integer.class, tripId, code);
      if (n == null || n == 0) throw ApiException.notFound("SEAT_NOT_FOUND", "Chuyến này không có chỗ " + code + ".");
    }
  }

  /** Atomically takes seats for a token. Throws SEAT_TAKEN (and the caller's transaction rolls back). */
  public void acquire(String tripId, List<String> seats, String token, Instant expiresAt) {
    Instant now = U.now();
    for (String code : seats) {
      int n = jdbc.update(
          "update seat set status = 'HELD', hold_token = ?, hold_expires_at = ?, booking_id = null "
              + "where trip_id = ? and code = ? and (status = 'AVAILABLE' "
              + "or (status = 'HELD' and booking_id is null and (hold_expires_at < ? or hold_token = ?)))",
          token, U.ts(expiresAt), tripId, code, U.ts(now), token);
      if (n == 0) throw ApiException.conflict("SEAT_TAKEN", "Chỗ " + code + " vừa có người khác giữ.");
    }
  }

  @Transactional
  public Map<String, Object> hold(String tripId, List<String> rawSeats, String holdToken) {
    sellableTrip(tripId);
    List<String> seats = cleanSeats(rawSeats);
    requireSeatsExist(tripId, seats);
    String token = holdToken == null || holdToken.isBlank() ? "hold-" + U.rand(10) : holdToken;
    // Release this token's previous seats that are not in the new list.
    List<Map<String, Object>> mine = jdbc.queryForList(
        "select code from seat where trip_id = ? and hold_token = ? and status = 'HELD' and booking_id is null", tripId, token);
    for (Map<String, Object> r : mine) {
      String c = U.s(r.get("code"));
      if (!seats.contains(c)) {
        jdbc.update("update seat set status = 'AVAILABLE', hold_token = null, hold_expires_at = null "
            + "where trip_id = ? and code = ? and hold_token = ?", tripId, c, token);
      }
    }
    Instant exp = U.now().plusSeconds(props.seatHoldSeconds());
    acquire(tripId, seats, token, exp);
    return U.m("hold_token", token, "seats", seats, "expires_at", U.iso(exp), "ttl_seconds", props.seatHoldSeconds());
  }

  @Transactional
  public void release(String tripId, String token) {
    jdbc.update("update seat set status = 'AVAILABLE', hold_token = null, hold_expires_at = null "
        + "where trip_id = ? and hold_token = ? and status = 'HELD' and booking_id is null", tripId, token);
  }

  /** Checks all seats are still held by the token (HOLD_EXPIRED otherwise). */
  public void requireHeld(String tripId, List<String> seats, String token) {
    Instant now = U.now();
    for (String code : seats) {
      List<Map<String, Object>> r = jdbc.queryForList(
          "select status, hold_token, hold_expires_at, booking_id from seat where trip_id = ? and code = ?", tripId, code);
      if (r.isEmpty()) throw ApiException.notFound("SEAT_NOT_FOUND", "Chuyến này không có chỗ " + code + ".");
      Map<String, Object> s = r.get(0);
      boolean mine = "HELD".equals(U.s(s.get("status"))) && token.equals(U.s(s.get("hold_token"))) && s.get("booking_id") == null;
      if (mine && U.inst(s.get("hold_expires_at")).isBefore(now)) mine = false;
      if (!mine) {
        String st = U.s(s.get("status"));
        boolean free = "AVAILABLE".equals(st) || ("HELD".equals(st) && U.inst(s.get("hold_expires_at")) != null && U.inst(s.get("hold_expires_at")).isBefore(now));
        if (free) throw ApiException.conflict("HOLD_EXPIRED", "Thời gian giữ chỗ đã hết, chỗ " + code + " đã được nhả.");
        throw ApiException.conflict("SEAT_TAKEN", "Chỗ " + code + " vừa có người khác giữ.");
      }
    }
  }

  /** Releases expired holds that never became a booking. */
  @Scheduled(fixedDelay = 15_000, initialDelay = 20_000)
  public void expireHolds() {
    int n = jdbc.update("update seat set status = 'AVAILABLE', hold_token = null, hold_expires_at = null "
        + "where status = 'HELD' and booking_id is null and hold_expires_at < ?", U.ts(U.now()));
    if (n > 0) log.debug("Released {} expired seat holds", n);
  }
}

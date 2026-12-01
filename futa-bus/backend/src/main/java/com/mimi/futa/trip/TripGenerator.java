package com.mimi.futa.trip;

import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Random;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/** Creates trips and their seats from the route schedules, and keeps 14 days of future trips available. */
@Service
public class TripGenerator {
  private static final Logger log = LoggerFactory.getLogger(TripGenerator.class);
  public static final int HORIZON_DAYS = 14;
  private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyyMMdd");
  private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("HHmm");

  public record Cell(int deck, int row, int col, String code) {}

  private final JdbcTemplate jdbc;
  private final List<Object[]> seatBatch = new ArrayList<>();

  public TripGenerator(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  /** Seat map per bus type. Sleeper decks hold 20 beds in 3 columns; seat45 has a 5-wide grid with an aisle in column 3. */
  public static List<Cell> layout(String busTypeId) {
    List<Cell> out = new ArrayList<>();
    switch (busTypeId) {
      case "bt-sleeper-40" -> {
        for (int deck = 1; deck <= 2; deck++) {
          int n = 0;
          for (int row = 1; row <= 7; row++) {
            for (int col = 1; col <= 3; col++) {
              if (row == 7 && col == 2) continue;
              n++;
              out.add(new Cell(deck, row, col, (deck == 1 ? "A" : "B") + String.format("%02d", n)));
            }
          }
        }
      }
      case "bt-limousine-34" -> {
        for (int deck = 1; deck <= 2; deck++) {
          int n = 0;
          for (int row = 1; row <= 9; row++) {
            for (int col = 1; col <= 2; col++) {
              if (row == 9 && col == 2) continue;
              n++;
              out.add(new Cell(deck, row, col, (deck == 1 ? "A" : "B") + String.format("%02d", n)));
            }
          }
        }
      }
      case "bt-seat-45" -> {
        int n = 0;
        for (int row = 1; row <= 11; row++) {
          for (int col = 1; col <= 5; col++) {
            if (row <= 10 && col == 3) continue; // aisle
            n++;
            out.add(new Cell(1, row, col, String.format("%02d", n)));
          }
        }
      }
      default -> {
        int n = 0;
        for (int row = 1; row <= 3; row++) {
          for (int col = 1; col <= 3; col++) {
            n++;
            out.add(new Cell(1, row, col, String.format("%02d", n)));
          }
        }
      }
    }
    return out;
  }

  public static String tripId(String routeId, Instant depart, boolean reverse) {
    var z = depart.atZone(U.VN);
    return "tr-" + routeId + "-" + z.format(DAY) + "-" + z.format(HM) + (reverse ? "-r" : "");
  }

  private static double factor(String busTypeId) {
    return switch (busTypeId) {
      case "bt-limousine-34" -> 1.3;
      case "bt-seat-45" -> 0.8;
      default -> 1.0;
    };
  }

  /** The sandbox has a single operator (op-futa); a route may still name another one. */
  public static String operatorFor(String routeOperator, String tripId) {
    return routeOperator != null ? routeOperator : "op-futa";
  }

  /** Gives every trip that has no operator one (trips from before V2, or inserted by hand). Returns rows updated. */
  public int backfillOperators() {
    List<Map<String, Object>> rows = jdbc.queryForList("select t.id, r.operator_id from trip t join route r on r.id = t.route_id where t.operator_id is null");
    if (rows.isEmpty()) return 0;
    List<Object[]> args = new ArrayList<>();
    for (Map<String, Object> r : rows) args.add(new Object[] {operatorFor(U.s(r.get("operator_id")), U.s(r.get("id"))), r.get("id")});
    jdbc.batchUpdate("update trip set operator_id = ? where id = ?", args);
    log.info("Assigned an operator to {} trips", rows.size());
    return rows.size();
  }

  public static int priceFor(int basePrice, String busTypeId, int hour, int idx) {
    int p = (int) (Math.round(basePrice * factor(busTypeId) / 1000.0) * 1000);
    p += ((hour * 7 + idx) % 3) * 10000 - 10000;
    return Math.max(20000, p);
  }

  /**
   * Inserts one trip and all its seats. When {@code sales} is true a random share of seats is marked SOLD
   * (and a few BLOCKED) so seat maps look lived-in. Returns the trip id, or null when it already exists.
   */
  public synchronized String createTrip(Map<String, Object> route, boolean reverse, Instant depart, Map<String, Object> bus, int price,
                           String driverId, boolean sales, String idOverride) {
    String routeId = U.s(route.get("id"));
    String id = idOverride != null ? idOverride : tripId(routeId, depart, reverse);
    if (jdbc.queryForObject("select count(*) from trip where id = ?", Integer.class, id) > 0) return null;
    String busTypeId = U.s(bus.get("bus_type_id"));
    List<Cell> cells = layout(busTypeId);
    Instant arrive = depart.plusSeconds(U.i(route.get("duration_minutes")) * 60L);
    jdbc.update("insert into trip(id,route_id,bus_id,is_reverse,depart_at,arrive_at,price,status,driver_user_id,seats_total,progress_percent,created_at,operator_id) "
            + "values(?,?,?,?,?,?,?,'SCHEDULED',?,?,0,?,?)", id, routeId, bus.get("id"), reverse, U.ts(depart), U.ts(arrive), price, driverId,
        cells.size(), U.ts(U.now()), operatorFor(U.s(route.get("operator_id")), id));
    Random rnd = new Random(id.hashCode());
    double soldShare = sales ? 0.12 + rnd.nextDouble() * 0.55 : 0;
    int maxSold = Math.max(0, cells.size() - 4);
    int sold = 0;
    for (Cell c : cells) {
      String status = "AVAILABLE";
      if (sales && sold < maxSold) {
        double r = rnd.nextDouble();
        if (r < soldShare) {
          status = "SOLD";
          sold++;
        } else if (r > 0.985) {
          status = "BLOCKED";
        }
      }
      seatBatch.add(new Object[] {id, c.code(), c.deck(), c.row(), c.col(), status, price});
    }
    if (seatBatch.size() >= 6000) flush();
    return id;
  }

  public synchronized void flush() {
    if (seatBatch.isEmpty()) return;
    jdbc.batchUpdate("insert into seat(trip_id,code,deck,seat_row,seat_col,status,price) values(?,?,?,?,?,?,?)", new ArrayList<>(seatBatch));
    seatBatch.clear();
  }

  /** Generates every scheduled departure of every active route for one local date. Returns trips created. */
  public synchronized int generateDay(LocalDate date) {
    List<Map<String, Object>> routes = jdbc.queryForList("select * from route where is_active = true order by id");
    List<Map<String, Object>> buses = jdbc.queryForList("select * from bus where is_active = true order by id");
    List<String> drivers = jdbc.queryForList("select id from app_user where role = 'DRIVER' and is_active = true order by id", String.class);
    Instant earliest = U.now().plusSeconds(600);
    int created = 0;
    for (int ri = 0; ri < routes.size(); ri++) {
      Map<String, Object> route = routes.get(ri);
      List<String> times = U.csv(route.get("schedule"));
      List<String> types = U.csv(route.get("bus_types"));
      if (types.isEmpty()) continue;
      String driver = drivers.isEmpty() ? null : drivers.get(ri % drivers.size());
      for (int i = 0; i < times.size(); i++) {
        boolean reverse = i % 2 == 1;
        Instant depart = date.atTime(LocalTime.parse(times.get(i))).atZone(U.VN).toInstant();
        if (depart.isBefore(earliest)) continue;
        String bt = types.get(i % types.size());
        List<Map<String, Object>> pool = buses.stream().filter(b -> bt.equals(U.s(b.get("bus_type_id")))).toList();
        if (pool.isEmpty()) continue;
        Map<String, Object> bus = pool.get(Math.floorMod((ri * 7 + i * 3 + date.getDayOfYear()), pool.size()));
        int hour = depart.atZone(U.VN).getHour();
        String id = createTrip(route, reverse, depart, bus, priceFor(U.i(route.get("base_price")), bt, hour, i), driver, true, null);
        if (id != null) created++;
      }
    }
    flush();
    return created;
  }

  /** Makes sure today and the next 13 days have trips. Idempotent: existing trip ids are skipped. */
  public int ensureHorizon() {
    int total = 0;
    LocalDate today = LocalDate.now(U.VN);
    for (int d = 0; d < HORIZON_DAYS; d++) total += generateDay(today.plusDays(d));
    if (total > 0) log.info("Generated {} trips for the next {} days", total, HORIZON_DAYS);
    return total;
  }

  @Scheduled(cron = "0 15 0 * * *", zone = "Asia/Ho_Chi_Minh")
  public void nightlyTopUp() {
    ensureHorizon();
  }

  /** Admin bulk: given route, local times and a date range. Returns number of trips created. */
  public synchronized int bulk(String routeId, List<String> times, LocalDate from, LocalDate to, String busTypeId, Integer price, boolean bothDirections) {
    List<Map<String, Object>> rs = jdbc.queryForList("select * from route where id = ?", routeId);
    if (rs.isEmpty()) throw ApiException.notFound("ROUTE_NOT_FOUND", "Không tìm thấy tuyến " + routeId + ".");
    if (to.isBefore(from) || from.plusDays(120).isBefore(to)) throw ApiException.bad("VALIDATION_ERROR", "Khoảng ngày không hợp lệ (tối đa 120 ngày).");
    Map<String, Object> route = rs.get(0);
    List<String> types = busTypeId != null ? List.of(busTypeId) : U.csv(route.get("bus_types"));
    List<Map<String, Object>> buses = jdbc.queryForList("select * from bus where is_active = true order by id");
    List<String> drivers = jdbc.queryForList("select id from app_user where role = 'DRIVER' and is_active = true order by id", String.class);
    int created = 0;
    int k = 0;
    for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
      for (String t : times) {
        for (int dir = 0; dir < (bothDirections ? 2 : 1); dir++) {
          String bt = types.get(k % types.size());
          List<Map<String, Object>> pool = buses.stream().filter(b -> bt.equals(U.s(b.get("bus_type_id")))).toList();
          if (pool.isEmpty()) throw ApiException.bad("BUS_TYPE_NOT_FOUND", "Không có xe thuộc loại " + bt + ".");
          Instant depart = d.atTime(LocalTime.parse(t)).atZone(U.VN).toInstant();
          int p = price != null ? price : priceFor(U.i(route.get("base_price")), bt, depart.atZone(U.VN).getHour(), k);
          String id = createTrip(route, dir == 1, depart, pool.get(k % pool.size()), p, drivers.isEmpty() ? null : drivers.get(k % drivers.size()), false, null);
          if (id != null) created++;
          k++;
        }
      }
    }
    flush();
    return created;
  }
}

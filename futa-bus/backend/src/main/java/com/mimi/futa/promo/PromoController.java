package com.mimi.futa.promo;

import com.mimi.futa.auth.Auth;
import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import com.mimi.futa.trip.TripService;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bus")
public class PromoController {
  private final PromoService promos;
  private final TripService trips;
  private final JdbcTemplate jdbc;

  public PromoController(PromoService promos, TripService trips, JdbcTemplate jdbc) {
    this.promos = promos;
    this.trips = trips;
    this.jdbc = jdbc;
  }

  @GetMapping("/promotions")
  public Map<String, Object> list() {
    return U.m("items", promos.list());
  }

  @GetMapping("/promotions/{code}")
  public Map<String, Object> one(@PathVariable String code) {
    Map<String, Object> p = promos.row(code);
    if (p == null) throw ApiException.notFound("PROMO_NOT_FOUND", "Không tìm thấy mã " + code + ".");
    return promos.json(p);
  }

  @GetMapping("/promo-suggestions")
  public Map<String, Object> suggestions(@RequestParam("trip_id") String tripId, @RequestParam(required = false) String seats,
                                         @RequestParam(required = false) Integer total) {
    Map<String, Object> t = trips.tripRow(tripId);
    int subtotal;
    if (total != null) {
      subtotal = total;
    } else {
      List<String> codes = seats == null ? List.of() : Arrays.stream(seats.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
      subtotal = codes.isEmpty() ? U.i(t.get("price")) : codes.size() * U.i(t.get("price"));
      for (String c : codes) {
        List<Map<String, Object>> r = jdbc.queryForList("select price from seat where trip_id = ? and code = ?", tripId, c.toUpperCase());
        if (r.isEmpty()) throw ApiException.notFound("SEAT_NOT_FOUND", "Chuyến này không có chỗ " + c + ".");
      }
      if (!codes.isEmpty()) {
        subtotal = 0;
        for (String c : codes) subtotal += U.i(jdbc.queryForObject("select price from seat where trip_id = ? and code = ?", Integer.class, tripId, c.toUpperCase()));
      }
    }
    Map<String, Object> route = jdbc.queryForMap("select * from route where id = ?", t.get("route_id"));
    boolean rev = U.b(t.get("is_reverse"));
    String busType = U.s(jdbc.queryForObject("select bus_type_id from bus where id = ?", String.class, t.get("bus_id")));
    AuthUser u = Auth.optional();
    PromoService.Ctx ctx = new PromoService.Ctx(U.s(route.get(rev ? "origin_city" : "dest_city")), busType, U.inst(t.get("depart_at")),
        subtotal, false, u == null || "admin-key".equals(u.id()) ? null : u.id(), u == null ? null : u.tier(), u == null ? null : u.phone());
    return U.m("items", promos.suggestions(ctx), "subtotal", subtotal);
  }
}

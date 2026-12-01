package com.mimi.futa.booking;

import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import com.mimi.futa.promo.PromoService;
import com.mimi.futa.seat.SeatService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Every price in the system is computed here, on the server. Used by /quote and by booking creation. */
@Service
public class PricingService {
  public static final int DEFAULT_TRANSFER_FEE = 60000;

  /** One trip with its chosen seats. */
  public static class Leg {
    public String tripId;
    public Map<String, Object> trip;
    public Map<String, Object> route;
    public List<String> seats = new ArrayList<>();
    public List<Integer> prices = new ArrayList<>();
    public int subtotal;
    public String busTypeId;
    public String busTypeName;
    public String destCity;
    public Instant departAt;
    public String holdToken;
  }

  public static class Priced {
    public Leg out;
    public Leg in;
    public int subtotal;
    public int transferFee;
    public int discount;
    public int pointsDiscount;
    public int insurance;
    public int total;
    public int pointsEarn;
    public String promoCode;
    public Map<String, Object> promotion;
    public PromoService.Result promoResult;
    public List<Map<String, Object>> issues = new ArrayList<>();
    public boolean transferRequested;
    public List<Map<String, Object>> lines = new ArrayList<>();
    public Integer pointsAvailable;

    public boolean hasError() {
      return issues.stream().anyMatch(i -> "ERROR".equals(i.get("severity")));
    }

    public Map<String, Object> json() {
      Map<String, Object> m = U.m("lines", lines, "subtotal", subtotal, "transfer_fee", transferFee, "discount", discount,
          "points_discount", pointsDiscount, "insurance", insurance, "total", total, "currency", "VND", "points_earn", pointsEarn);
      if (pointsAvailable != null) m.put("points_available", pointsAvailable);
      if (promotion != null) m.put("promotion", promotion);
      m.put("issues", issues);
      m.put("ready_to_checkout", !hasError() && !out.seats.isEmpty());
      return m;
    }

    /** Share of an order-level amount that belongs to the outbound leg (the rest goes to the inbound leg). */
    public int share(int amount, boolean outbound) {
      if (in == null) return outbound ? amount : 0;
      int outShare = subtotal == 0 ? 0 : (int) ((long) amount * out.subtotal / subtotal);
      return outbound ? outShare : amount - outShare;
    }
  }

  private final JdbcTemplate jdbc;
  private final PromoService promos;

  public PricingService(JdbcTemplate jdbc, PromoService promos) {
    this.jdbc = jdbc;
    this.promos = promos;
  }

  public int setting(String key, int def) {
    List<String> v = jdbc.queryForList("select setting_value from setting where setting_key = ?", String.class, key);
    try {
      return v.isEmpty() ? def : Integer.parseInt(v.get(0).trim());
    } catch (NumberFormatException e) {
      return def;
    }
  }

  private Map<String, Object> issue(String code, String msg, String severity) {
    return U.m("code", code, "message", msg, "severity", severity);
  }

  private Leg leg(Priced p, String tripId, List<String> rawSeats, String holdToken) {
    List<Map<String, Object>> rows = jdbc.queryForList("select * from trip where id = ?", tripId);
    if (rows.isEmpty()) throw ApiException.notFound("TRIP_NOT_FOUND", "Không tìm thấy chuyến " + tripId + ".");
    Leg l = new Leg();
    l.tripId = tripId;
    l.trip = rows.get(0);
    l.holdToken = holdToken;
    l.route = jdbc.queryForMap("select * from route where id = ?", l.trip.get("route_id"));
    boolean rev = U.b(l.trip.get("is_reverse"));
    l.destCity = U.s(l.route.get(rev ? "origin_city" : "dest_city"));
    l.departAt = U.inst(l.trip.get("depart_at"));
    Map<String, Object> bt = jdbc.queryForMap("select bt.id, bt.name from bus b join bus_type bt on bt.id = b.bus_type_id where b.id = ?", l.trip.get("bus_id"));
    l.busTypeId = U.s(bt.get("id"));
    l.busTypeName = U.s(bt.get("name"));

    String st = U.s(l.trip.get("status"));
    if ("CANCELLED".equals(st)) p.issues.add(issue("TRIP_CANCELLED", "Chuyến này đã bị hủy.", "ERROR"));
    else if (!"SCHEDULED".equals(st) && !"BOARDING".equals(st) || !l.departAt.isAfter(U.now())) {
      p.issues.add(issue("TRIP_DEPARTED", "Chuyến này đã xuất bến.", "ERROR"));
    }
    TreeSet<String> set = new TreeSet<>();
    for (String s : rawSeats) set.add(s.trim().toUpperCase());
    if (set.size() > SeatService.MAX_SEATS) {
      p.issues.add(issue("TOO_MANY_SEATS", "Mỗi lần đặt tối đa " + SeatService.MAX_SEATS + " chỗ.", "ERROR"));
    }
    String noun = "bt-seat-45".equals(l.busTypeId) ? "Ghế" : "bt-limousine-34".equals(l.busTypeId) ? "Phòng" : "Giường";
    Instant now = U.now();
    for (String code : set) {
      List<Map<String, Object>> sr = jdbc.queryForList(
          "select status, price, hold_token, hold_expires_at, booking_id from seat where trip_id = ? and code = ?", tripId, code);
      if (sr.isEmpty()) {
        p.issues.add(issue("SEAT_NOT_FOUND", "Chuyến này không có chỗ " + code + ".", "ERROR"));
        continue;
      }
      Map<String, Object> s = sr.get(0);
      String ss = U.s(s.get("status"));
      boolean heldLive = "HELD".equals(ss) && s.get("hold_expires_at") != null && !U.inst(s.get("hold_expires_at")).isBefore(now);
      boolean taken = "SOLD".equals(ss) || "BLOCKED".equals(ss)
          || (heldLive && (s.get("booking_id") != null || (holdToken != null && !holdToken.equals(U.s(s.get("hold_token"))))));
      if (taken) p.issues.add(issue("SEAT_TAKEN", "Chỗ " + code + " vừa có người khác giữ.", "ERROR"));
      l.seats.add(code);
      l.prices.add(U.i(s.get("price")));
      l.subtotal += U.i(s.get("price"));
    }
    return l;
  }

  /** Builds the full price. Never throws for business problems: they come back as issues[]. */
  public Priced price(Body b, AuthUser user) {
    Priced p = new Priced();
    String tripId = b.req("trip_id");
    p.out = leg(p, tripId, b.strings("seats"), b.str("hold_token"));
    if (p.out.seats.isEmpty()) p.issues.add(issue("NO_SEATS", "Chưa chọn chỗ nào.", "ERROR"));
    for (int i = 0; i < p.out.seats.size(); i++) {
      p.lines.add(U.m("label", noun(p.out) + " " + p.out.seats.get(i), "amount", p.out.prices.get(i)));
    }
    Body rt = b.obj("round_trip");
    if (rt != null && rt.str("trip_id") != null) {
      p.in = leg(p, rt.str("trip_id"), rt.strings("seats"), rt.str("hold_token"));
      if (p.in.seats.isEmpty()) p.issues.add(issue("NO_SEATS", "Chưa chọn chỗ cho chuyến về.", "ERROR"));
      for (int i = 0; i < p.in.seats.size(); i++) {
        p.lines.add(U.m("label", "Chuyến về - " + noun(p.in) + " " + p.in.seats.get(i), "amount", p.in.prices.get(i)));
      }
    }
    p.subtotal = p.out.subtotal + (p.in == null ? 0 : p.in.subtotal);

    // Shuttle transfer ("trung chuyển"): pick-up at an address, or a transfer station chosen as pickup/dropoff.
    Body tr = b.obj("transfer_request");
    boolean byAddress = tr != null && tr.str("address") != null;
    if (byAddress || transferStationChosen(b.str("pickup_station_id"), b.str("dropoff_station_id"))) {
      p.transferRequested = true;
      if (!U.b(p.out.route.get("supports_transfer"))) {
        p.issues.add(issue("TRANSFER_NOT_SUPPORTED", "Tuyến này không có xe trung chuyển.", "ERROR"));
      } else {
        int fee = setting("transfer_fee", DEFAULT_TRANSFER_FEE);
        String tier = user == null ? "MEMBER" : user.tier();
        if ("DIAMOND".equals(tier)) fee = 0;
        else if ("GOLD".equals(tier)) fee = fee * 95 / 100;
        p.transferFee = fee;
        p.lines.add(U.m("label", "Xe trung chuyển", "amount", fee));
      }
    }
    p.insurance = 0;

    // Promotion.
    String code = b.str("promo_code");
    if (code != null && !code.isBlank()) {
      PromoService.Ctx ctx = new PromoService.Ctx(p.out.destCity, p.out.busTypeId, p.out.departAt, p.subtotal, p.in != null,
          user == null ? null : user.id(), user == null ? null : user.tier(),
          user != null ? user.phone() : (b.obj("contact") == null ? null : b.obj("contact").str("phone")));
      p.promoResult = promos.evaluate(code, ctx);
      p.promoCode = code.trim().toUpperCase();
      if (p.promoResult.ok()) {
        p.discount = p.promoResult.discount();
        p.promotion = U.m("code", p.promoResult.promo().get("code"), "label", p.promoResult.promo().get("label"));
      } else {
        p.issues.add(issue(p.promoResult.code(), p.promoResult.message(), "WARN"));
      }
    }

    // Loyalty points: 1 point = 1đ, at most 50% of the order value after the promotion.
    int requested = Math.max(0, b.integer("points_to_use", 0));
    if (user != null && !"admin-key".equals(user.id())) p.pointsAvailable = user.points();
    if (requested > 0) {
      if (p.pointsAvailable == null) {
        p.issues.add(issue("POINTS_REQUIRE_LOGIN", "Cần đăng nhập để dùng điểm.", "WARN"));
      } else {
        int cap = (p.subtotal - p.discount) / 2;
        int allowed = Math.min(requested, Math.min(p.pointsAvailable, cap));
        if (allowed < requested) {
          p.issues.add(issue("POINTS_ADJUSTED", "Chỉ dùng được tối đa " + allowed + " điểm cho đơn này.", "WARN"));
        }
        p.pointsDiscount = allowed;
      }
    }
    p.total = Math.max(0, p.subtotal - p.discount - p.pointsDiscount + p.transferFee + p.insurance);
    p.pointsEarn = p.total / 1000;
    return p;
  }

  private boolean transferStationChosen(String... stationIds) {
    for (String id : stationIds) {
      if (id != null && !jdbc.queryForList("select 1 from station where id = ? and kind = 'TRANSFER'", id).isEmpty()) return true;
    }
    return false;
  }

  private static String noun(Leg l) {
    return "bt-seat-45".equals(l.busTypeId) ? "Ghế" : "bt-limousine-34".equals(l.busTypeId) ? "Phòng" : "Giường";
  }

  /** Maps a blocking issue to the HTTP error booking creation returns. */
  public static ApiException toException(Map<String, Object> issue) {
    String code = U.s(issue.get("code"));
    String msg = U.s(issue.get("message"));
    return switch (code) {
      case "SEAT_NOT_FOUND" -> ApiException.notFound(code, msg);
      case "SEAT_TAKEN", "TRIP_DEPARTED", "TRIP_CANCELLED", "HOLD_EXPIRED" -> ApiException.conflict(code, msg);
      default -> ApiException.unprocessable(code, msg);
    };
  }
}

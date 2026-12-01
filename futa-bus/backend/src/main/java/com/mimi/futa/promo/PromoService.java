package com.mimi.futa.promo;

import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import com.mimi.futa.trip.TripService;
import java.text.NumberFormat;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class PromoService {
  /** What a promotion is checked against. */
  public record Ctx(String destCity, String busTypeId, Instant departAt, int subtotal, boolean roundTrip,
                    String userId, String userTier, String phone) {}

  public record Result(boolean ok, String code, String message, int discount, Map<String, Object> promo) {}

  private final JdbcTemplate jdbc;

  public PromoService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public static String vnd(int n) {
    return NumberFormat.getIntegerInstance(Locale.GERMANY).format(n) + "đ"; // 290.000đ
  }

  public Map<String, Object> row(String code) {
    if (code == null) return null;
    List<Map<String, Object>> r = jdbc.queryForList("select * from promotion where upper(code) = ?", code.trim().toUpperCase());
    return r.isEmpty() ? null : r.get(0);
  }

  public static String state(Map<String, Object> p, Instant now) {
    if (p.get("starts_at") != null && U.inst(p.get("starts_at")).isAfter(now)) return "UPCOMING";
    if (p.get("ends_at") != null && U.inst(p.get("ends_at")).isBefore(now)) return "EXPIRED";
    if (p.get("max_uses") != null && U.i(p.get("used_count")) >= U.i(p.get("max_uses"))) return "EXHAUSTED";
    return "ACTIVE";
  }

  public Map<String, Object> json(Map<String, Object> p) {
    String code = U.s(p.get("code"));
    Map<String, Object> m = U.m("code", code, "label", U.s(p.get("label")), "description", U.s(p.get("description")),
        "kind", U.s(p.get("kind")), "value", U.i(p.get("discount_value")), "state", state(p, U.now()));
    if (p.get("max_discount") != null) m.put("max_discount", U.i(p.get("max_discount")));
    if (p.get("min_total") != null) m.put("min_total", U.i(p.get("min_total")));
    if (p.get("starts_at") != null) m.put("starts_at", U.iso(p.get("starts_at")));
    if (p.get("ends_at") != null) m.put("ends_at", U.iso(p.get("ends_at")));
    m.put("image_url", p.get("image_url") != null ? U.s(p.get("image_url")) : "/images/promos/" + code + ".jpg");
    return m;
  }

  public int priorOrders(String userId, String phone) {
    if (userId == null && phone == null) return 0;
    Integer n = jdbc.queryForObject("select count(*) from booking where status not in ('CANCELLED','EXPIRED') "
        + "and ((? is not null and user_id = ?) or (? is not null and contact_phone = ?))", Integer.class, userId, userId, phone, phone);
    return n == null ? 0 : n;
  }

  public static int computeDiscount(Map<String, Object> p, int base) {
    int v = U.i(p.get("discount_value"));
    int d = "PERCENT".equals(U.s(p.get("kind"))) ? base * v / 100 : v;
    if (p.get("max_discount") != null) d = Math.min(d, U.i(p.get("max_discount")));
    return Math.max(0, Math.min(d, base));
  }

  public Result evaluate(String code, Ctx c) {
    Map<String, Object> p = row(code);
    if (p == null || !U.b(p.get("is_active"))) return fail("PROMO_NOT_FOUND", "Không tìm thấy mã " + code + ".", null);
    return evaluate(p, c);
  }

  /** Checks an already loaded promotion row against a cart. */
  public Result evaluate(Map<String, Object> p, Ctx c) {
    Map<String, Object> pj = json(p);
    String c0 = U.s(p.get("code"));
    Instant now = U.now();
    String st = state(p, now);
    if ("UPCOMING".equals(st)) return fail("PROMO_NOT_STARTED", "Mã " + c0 + " chưa đến thời gian áp dụng.", pj);
    if ("EXPIRED".equals(st)) return fail("PROMO_EXPIRED", "Mã " + c0 + " đã hết hạn.", pj);
    if ("EXHAUSTED".equals(st)) return fail("PROMO_EXHAUSTED", "Mã " + c0 + " đã hết lượt dùng.", pj);
    if (p.get("min_total") != null && c.subtotal() < U.i(p.get("min_total"))) {
      return fail("PROMO_MIN_TOTAL", "Mã " + c0 + " cần đơn từ " + vnd(U.i(p.get("min_total"))) + ", đơn của bạn mới " + vnd(c.subtotal()) + ".", pj);
    }
    if (U.b(p.get("first_order_only")) && priorOrders(c.userId(), c.phone()) > 0) {
      return fail("PROMO_FIRST_ORDER_ONLY", "Mã " + c0 + " chỉ dành cho đơn đầu tiên.", pj);
    }
    if (p.get("dest_city") != null && !U.s(p.get("dest_city")).equals(c.destCity())) {
      return fail("PROMO_ROUTE_ONLY", "Mã " + c0 + " chỉ áp cho tuyến đi " + p.get("dest_city") + ".", pj);
    }
    if (p.get("bus_types") != null && !U.csv(p.get("bus_types")).contains(c.busTypeId())) {
      return fail("PROMO_BUS_TYPE_ONLY", "Mã " + c0 + " chỉ áp cho xe giường nằm.", pj);
    }
    if (U.b(p.get("round_trip_only")) && !c.roundTrip()) {
      return fail("PROMO_ROUND_TRIP_ONLY", "Mã " + c0 + " chỉ áp cho vé khứ hồi.", pj);
    }
    if (p.get("min_tier") != null && AuthUser.tierRank(c.userTier()) < AuthUser.tierRank(U.s(p.get("min_tier")))) {
      return fail("PROMO_TIER_ONLY", "Mã " + c0 + " dành cho hạng Vàng trở lên.", pj);
    }
    if (p.get("time_from") != null && p.get("time_to") != null) {
      int mod = TripService.minuteOfDay(c.departAt());
      int from = toMin(U.s(p.get("time_from")));
      int to = toMin(U.s(p.get("time_to")));
      if (mod < from || mod > to) return fail("PROMO_TIME_WINDOW", "Mã " + c0 + " chỉ áp cho chuyến khởi hành " + p.get("time_from") + "–" + p.get("time_to") + ".", pj);
    }
    return new Result(true, null, null, computeDiscount(p, c.subtotal()), pj);
  }

  private static int toMin(String hhmm) {
    String[] p = hhmm.split(":");
    return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
  }

  private static Result fail(String code, String msg, Map<String, Object> pj) {
    return new Result(false, code, msg, 0, pj);
  }

  /** Throws the matching 422 for booking creation. */
  public void requireOk(Result r) {
    if (!r.ok()) throw ApiException.unprocessable(r.code(), r.message());
  }

  public List<Map<String, Object>> activeRows() {
    return jdbc.queryForList("select * from promotion where is_active = true order by code");
  }

  /** The promotion among {@code rows} that saves the most for this cart, as {code, label}; null when none applies. */
  public Map<String, Object> bestBadge(List<Map<String, Object>> rows, Ctx c) {
    Map<String, Object> best = null;
    int bestDiscount = 0;
    for (Map<String, Object> p : rows) {
      Result r = evaluate(p, c);
      if (r.ok() && r.discount() > bestDiscount) {
        bestDiscount = r.discount();
        best = U.m("code", U.s(p.get("code")), "label", U.s(p.get("label")));
      }
    }
    return best;
  }

  public List<Map<String, Object>> list() {
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> p : jdbc.queryForList("select * from promotion where is_active = true order by code")) out.add(json(p));
    out.sort(Comparator.comparingInt((Map<String, Object> m) -> switch (U.s(m.get("state"))) {
      case "ACTIVE" -> 0;
      case "UPCOMING" -> 1;
      case "EXHAUSTED" -> 2;
      default -> 3;
    }).thenComparing(m -> U.s(m.get("code"))));
    return out;
  }

  /** Active promotions checked against a cart: usable now, and nearly usable with "add X more". */
  public List<Map<String, Object>> suggestions(Ctx c) {
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> p : jdbc.queryForList("select * from promotion where is_active = true order by code")) {
      if (!"ACTIVE".equals(state(p, U.now()))) continue;
      Result r = evaluate(U.s(p.get("code")), c);
      Map<String, Object> m = U.m("promotion", json(p), "usable", r.ok(), "discount", r.discount());
      if (!r.ok()) {
        m.put("reason_code", r.code());
        m.put("reason", r.message());
        if ("PROMO_MIN_TOTAL".equals(r.code())) {
          int missing = U.i(p.get("min_total")) - c.subtotal();
          int atMin = computeDiscount(p, U.i(p.get("min_total")));
          m.put("missing_amount", missing);
          m.put("upsell", "Thêm " + vnd(missing) + " nữa để giảm " + vnd(atMin));
        }
      }
      out.add(m);
    }
    out.sort(Comparator.comparing((Map<String, Object> m) -> !(Boolean) m.get("usable"))
        .thenComparing(m -> -U.i(m.get("discount")))
        .thenComparing(m -> m.get("missing_amount") == null ? Integer.MAX_VALUE : U.i(m.get("missing_amount"))));
    return out;
  }
}

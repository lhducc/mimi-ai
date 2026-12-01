package com.mimi.futa.booking;

import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.catalog.Lookup;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import com.mimi.futa.config.SandboxProps;
import com.mimi.futa.loyalty.LoyaltyService;
import com.mimi.futa.notification.NotificationService;
import com.mimi.futa.notification.WebhookService;
import com.mimi.futa.promo.PromoService;
import com.mimi.futa.seat.SeatService;
import com.mimi.futa.trip.TripService;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Booking lifecycle: create, pay, cancel, change, expire, check-in, board, complete. */
@Service
public class BookingService {
  private static final Logger log = LoggerFactory.getLogger(BookingService.class);
  private static final SecureRandom RND = new SecureRandom();
  private static final DateTimeFormatter CODE_DATE = DateTimeFormatter.ofPattern("ddMMyy");
  private static final List<String> PAID = List.of("CONFIRMED", "CHECKED_IN", "BOARDED", "COMPLETED");

  private final JdbcTemplate jdbc;
  private final PricingService pricing;
  private final SeatService seats;
  private final TripService trips;
  private final Lookup lookup;
  private final LoyaltyService loyalty;
  private final NotificationService notifier;
  private final WebhookService webhooks;
  private final SandboxProps props;

  public BookingService(JdbcTemplate jdbc, PricingService pricing, SeatService seats, TripService trips, Lookup lookup,
                        LoyaltyService loyalty, NotificationService notifier, WebhookService webhooks, SandboxProps props) {
    this.jdbc = jdbc;
    this.pricing = pricing;
    this.seats = seats;
    this.trips = trips;
    this.lookup = lookup;
    this.loyalty = loyalty;
    this.notifier = notifier;
    this.webhooks = webhooks;
    this.props = props;
  }

  // ------------------------------------------------------------------ reads

  public Map<String, Object> row(String code) {
    List<Map<String, Object>> r = jdbc.queryForList("select * from booking where upper(code) = ?", code == null ? "" : code.trim().toUpperCase());
    if (r.isEmpty()) throw ApiException.notFound("BOOKING_NOT_FOUND", "Không tìm thấy đơn " + code + ".");
    return r.get(0);
  }

  private Map<String, Object> ownRow(String code, AuthUser u) {
    Map<String, Object> b = row(code);
    if (!u.id().equals(U.s(b.get("user_id"))) && !"ADMIN".equals(u.role())) {
      throw ApiException.notFound("BOOKING_NOT_FOUND", "Không tìm thấy đơn " + code + ".");
    }
    return b;
  }

  /** Booking lookup for guests: the phone must match the contact, a passenger, or the owner. */
  public Map<String, Object> lookupByPhone(String code, String phone) {
    Map<String, Object> b;
    try {
      b = row(code);
    } catch (ApiException e) {
      throw ApiException.notFound("BOOKING_NOT_FOUND", "Không tìm thấy đơn với mã và số điện thoại này.");
    }
    String want = digits(phone);
    boolean ok = !want.isEmpty() && (want.equals(digits(U.s(b.get("contact_phone")))));
    if (!ok && !want.isEmpty()) {
      Integer n = jdbc.queryForObject("select count(*) from ticket where booking_id = ? and passenger_phone = ?", Integer.class, b.get("id"), phone.trim());
      ok = n != null && n > 0;
    }
    if (!ok && !want.isEmpty() && b.get("user_id") != null) {
      List<String> up = jdbc.queryForList("select phone from app_user where id = ?", String.class, b.get("user_id"));
      ok = !up.isEmpty() && want.equals(digits(up.get(0)));
    }
    if (!ok) throw ApiException.notFound("BOOKING_NOT_FOUND", "Không tìm thấy đơn với mã và số điện thoại này.");
    return json(b);
  }

  private static String digits(String s) {
    return s == null ? "" : s.replaceAll("\\D", "");
  }

  public static int refundRatePercent(Instant departAt, Instant now) {
    long minutes = (departAt.getEpochSecond() - now.getEpochSecond()) / 60;
    if (minutes > 24 * 60) return 90;
    if (minutes >= 12 * 60) return 70;
    return 0;
  }

  private Map<String, Object> stopPoint(String stationId, Map<String, Object> trip, String kind) {
    if (stationId == null) return null;
    Map<String, Object> route = lookup.routes().get(U.s(trip.get("route_id")));
    boolean rev = U.b(trip.get("is_reverse"));
    boolean pick = "PICKUP".equals(kind);
    String city = U.s(route.get((pick ^ rev) ? "origin_city" : "dest_city"));
    Instant dep = U.inst(trip.get("depart_at"));
    int dur = (int) ((U.inst(trip.get("arrive_at")).getEpochSecond() - dep.getEpochSecond()) / 60);
    for (Map<String, Object> p : lookup.stopPoints(U.s(trip.get("route_id")), city, kind, dep, dur)) {
      if (stationId.equals(p.get("station_id"))) return p;
    }
    Map<String, Object> s = lookup.stations().get(stationId);
    return s == null ? null : U.m("station_id", stationId, "name", U.s(s.get("name")), "address", U.s(s.get("address")),
        "latitude", U.d(s.get("latitude")), "longitude", U.d(s.get("longitude")));
  }

  private List<String> allowedActions(Map<String, Object> b, Map<String, Object> trip, boolean reviewed) {
    List<String> a = new ArrayList<>();
    String st = U.s(b.get("status"));
    Instant dep = U.inst(trip.get("depart_at"));
    Instant now = U.now();
    switch (st) {
      case "PENDING_PAYMENT" -> {
        a.add("PAY");
        a.add("CANCEL");
      }
      case "CONFIRMED" -> {
        if (dep.isAfter(now)) a.add("CANCEL");
        if (dep.isAfter(now.plusSeconds(24 * 3600))) a.add("CHANGE");
        a.add("TRACK");
      }
      case "CHECKED_IN", "BOARDED" -> a.add("TRACK");
      case "COMPLETED" -> {
        if (!reviewed) a.add("REVIEW");
      }
      default -> { }
    }
    return a;
  }

  /** Full booking JSON. */
  public Map<String, Object> json(Map<String, Object> b) {
    String id = U.s(b.get("id"));
    Map<String, Object> trip = trips.tripRow(U.s(b.get("trip_id")));
    List<Map<String, Object>> tix = jdbc.queryForList("select * from ticket where booking_id = ? order by seat_code", id);
    List<String> seatCodes = new ArrayList<>();
    List<Map<String, Object>> passengers = new ArrayList<>();
    List<Map<String, Object>> tickets = new ArrayList<>();
    for (Map<String, Object> t : tix) {
      seatCodes.add(U.s(t.get("seat_code")));
      passengers.add(U.m("seat", U.s(t.get("seat_code")), "name", U.s(t.get("passenger_name")),
          "phone", U.s(t.get("passenger_phone")), "id_number", U.s(t.get("id_number"))));
      tickets.add(U.m("seat", U.s(t.get("seat_code")), "passenger_name", U.s(t.get("passenger_name")),
          "qr_token", U.s(t.get("qr_token")), "qr_payload", "FUTA|" + b.get("code") + "|" + t.get("seat_code") + "|" + t.get("qr_token"),
          "checked_in", t.get("checked_in_at") != null, "boarded", t.get("boarded_at") != null));
    }
    List<Map<String, Object>> rv = jdbc.queryForList("select * from review where booking_id = ?", id);
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", id);
    m.put("code", U.s(b.get("code")));
    m.put("status", U.s(b.get("status")));
    m.put("payment_status", U.s(b.get("payment_status")));
    m.put("trip", trips.summaries(List.of(trip)).get(0));
    m.put("seats", seatCodes);
    m.put("passengers", passengers);
    m.put("tickets", tickets);
    m.put("pickup", stopPoint(U.s(b.get("pickup_station_id")), trip, "PICKUP"));
    m.put("dropoff", stopPoint(U.s(b.get("dropoff_station_id")), trip, "DROPOFF"));
    m.put("contact", U.m("name", U.s(b.get("contact_name")), "phone", U.s(b.get("contact_phone")), "email", U.s(b.get("contact_email"))));
    m.put("subtotal", U.i(b.get("subtotal")));
    m.put("transfer_fee", U.i(b.get("transfer_fee")));
    m.put("discount", U.i(b.get("discount")));
    m.put("points_discount", U.i(b.get("points_discount")));
    m.put("insurance", U.i(b.get("insurance")));
    m.put("total", U.i(b.get("total")));
    if (U.i(b.get("change_fee")) > 0) m.put("change_fee", U.i(b.get("change_fee")));
    if (b.get("promo_code") != null) m.put("promo_code", U.s(b.get("promo_code")));
    if (b.get("refund_amount") != null) {
      m.put("refund_amount", U.i(b.get("refund_amount")));
      m.put("refund_rate", U.d(b.get("refund_rate")));
    }
    m.put("created_at", U.iso(b.get("created_at")));
    String st = U.s(b.get("status"));
    if ("PENDING_PAYMENT".equals(st)) {
      m.put("expires_at", U.iso(b.get("expires_at")));
      if (b.get("payment_id") != null) m.put("checkout_url", "/thanh-toan/" + b.get("payment_id"));
    }
    if (b.get("payment_id") != null) m.put("payment_id", U.s(b.get("payment_id")));
    m.put("allowed_actions", allowedActions(b, trip, !rv.isEmpty()));
    if (b.get("round_trip_code") != null) m.put("round_trip_code", U.s(b.get("round_trip_code")));
    if (b.get("transfer_address") != null) {
      m.put("transfer_request", U.m("address", U.s(b.get("transfer_address")),
          "latitude", b.get("transfer_lat") == null ? null : U.d(b.get("transfer_lat")),
          "longitude", b.get("transfer_lng") == null ? null : U.d(b.get("transfer_lng"))));
    }
    if (!rv.isEmpty()) m.put("review", reviewJson(rv.get(0), b));
    if ("CONFIRMED".equals(st) && U.inst(trip.get("depart_at")).isAfter(U.now())) {
      int pct = refundRatePercent(U.inst(trip.get("depart_at")), U.now());
      m.put("refund_preview", U.m("refund_rate", pct / 100.0, "refund_amount", U.i(b.get("total")) * pct / 100));
    }
    m.put("channel", U.s(b.get("channel")));
    return m;
  }

  public Map<String, Object> reviewJson(Map<String, Object> r, Map<String, Object> b) {
    return U.m("id", U.s(r.get("id")), "booking_code", b == null ? null : U.s(b.get("code")), "route_id", U.s(r.get("route_id")),
        "rating", U.i(r.get("rating")), "comment", U.s(r.get("review_text")), "tags", U.csv(r.get("tags")),
        "author_name", U.s(r.get("author_name")), "created_at", U.iso(r.get("created_at")));
  }

  public Map<String, Object> page(String where, List<Object> args, int page, int size, String order) {
    int p = Math.max(0, page);
    int s = U.clamp(size, 1, 100);
    Integer total = jdbc.queryForObject("select count(*) from booking b " + where, Integer.class, args.toArray());
    List<Object> a2 = new ArrayList<>(args);
    a2.add(s);
    a2.add(p * s);
    List<Map<String, Object>> rows = jdbc.queryForList("select b.* from booking b " + where + " order by " + order + " limit ? offset ?", a2.toArray());
    List<Map<String, Object>> items = new ArrayList<>();
    for (Map<String, Object> r : rows) items.add(json(r));
    return U.m("items", items, "page", p, "size", s, "total", total == null ? 0 : total);
  }

  public Map<String, Object> myBookings(AuthUser u, String status, int page, int size) {
    List<Object> args = new ArrayList<>();
    args.add(u.id());
    String where = "where b.user_id = ?";
    if (status != null && !status.isBlank()) {
      where += " and b.status = ?";
      args.add(status.toUpperCase());
    }
    return page(where, args, page, size, "b.created_at desc");
  }

  public Map<String, Object> myBooking(AuthUser u, String code) {
    return json(ownRow(code, u));
  }

  // ------------------------------------------------------------------ create

  private String newCode() {
    String date = ZonedDateTime.now(U.VN).format(CODE_DATE);
    for (int i = 0; i < 20; i++) {
      StringBuilder sb = new StringBuilder(date).append('-');
      for (int k = 0; k < 3; k++) sb.append((char) ('A' + RND.nextInt(26)));
      sb.append(String.format("%04d", RND.nextInt(10000)));
      if (jdbc.queryForObject("select count(*) from booking where code = ?", Integer.class, sb.toString()) == 0) return sb.toString();
    }
    throw new IllegalStateException("Cannot allocate booking code");
  }

  private String pickStop(Map<String, Object> trip, String requested, String kind) {
    Map<String, Object> route = lookup.routes().get(U.s(trip.get("route_id")));
    boolean rev = U.b(trip.get("is_reverse"));
    boolean pick = "PICKUP".equals(kind);
    String city = U.s(route.get((pick ^ rev) ? "origin_city" : "dest_city"));
    Instant dep = U.inst(trip.get("depart_at"));
    int dur = (int) ((U.inst(trip.get("arrive_at")).getEpochSecond() - dep.getEpochSecond()) / 60);
    List<Map<String, Object>> stops = lookup.stopPoints(U.s(trip.get("route_id")), city, kind, dep, dur);
    if (requested == null || requested.isBlank()) return stops.isEmpty() ? null : U.s(stops.get(0).get("station_id"));
    for (Map<String, Object> s : stops) if (requested.equals(s.get("station_id"))) return requested;
    throw ApiException.bad(pick ? "INVALID_PICKUP" : "INVALID_DROPOFF", (pick ? "Điểm đón" : "Điểm trả") + " không thuộc chuyến này.");
  }

  @Transactional
  public Map<String, Object> create(Body b, AuthUser caller, boolean counter) {
    AuthUser buyer = counter || caller == null || "admin-key".equals(caller.id()) ? null : caller;
    PricingService.Priced p = pricing.price(b, buyer);
    for (Map<String, Object> issue : p.issues) {
      if ("ERROR".equals(issue.get("severity"))) throw PricingService.toException(issue);
    }
    if (p.promoResult != null && !p.promoResult.ok()) throw ApiException.unprocessable(p.promoResult.code(), p.promoResult.message());
    Integer expected = b.integer("expected_total");
    if (expected != null && expected != p.total) {
      throw ApiException.conflict("PRICE_CHANGED", "Giá đã thay đổi: tổng mới là " + PromoService.vnd(p.total) + ".")
          .with("new_total", p.total).with("expected_total", expected).with("quote", p.json());
    }

    Body contactBody = b.obj("contact");
    String cName = contactBody != null && contactBody.str("name") != null ? contactBody.str("name") : buyer != null ? buyer.name() : null;
    String cPhone = contactBody != null && contactBody.str("phone") != null ? contactBody.str("phone") : buyer != null ? buyer.phone() : null;
    String cEmail = contactBody != null && contactBody.str("email") != null ? contactBody.str("email") : buyer != null ? buyer.email() : null;
    if (cName == null || cName.isBlank() || cPhone == null || !digits(cPhone).matches("\\d{9,11}")) {
      throw ApiException.bad("CONTACT_REQUIRED", "Cần họ tên và số điện thoại liên hệ hợp lệ.");
    }
    String userId = buyer != null ? buyer.id() : null;
    if (userId == null) {
      List<String> byPhone = jdbc.queryForList("select id from app_user where phone = ? and role = 'CUSTOMER'", String.class, cPhone.trim());
      if (!byPhone.isEmpty() && (counter)) userId = byPhone.get(0);
    }

    Instant now = U.now();
    Instant expires = counter ? null : now.plusSeconds(props.bookingExpireSeconds());
    String paymentId = "pay-" + U.rand(8);
    String outId = "bk-" + U.rand(8);
    String inId = p.in == null ? null : "bk-" + U.rand(8);
    String outCode = newCode();
    String inCode = p.in == null ? null : newCode();

    Body tr = b.obj("transfer_request");
    int discOut = p.share(p.discount, true);
    int ptsOut = p.share(p.pointsDiscount, true);
    int outTotal = p.out.subtotal - discOut - ptsOut + p.transferFee + p.insurance;

    insertLeg(outId, outCode, userId, p.out, paymentId, p, discOut, ptsOut, p.transferFee, p.insurance, outTotal, b.str("pickup_station_id"), b.str("dropoff_station_id"),
        cName, cPhone, cEmail, tr, inCode, "OUT", counter, expires, now, b.strings("seats"), b);
    if (p.in != null) {
      int discIn = p.share(p.discount, false);
      int ptsIn = p.share(p.pointsDiscount, false);
      int inTotal = p.in.subtotal - discIn - ptsIn;
      Body rt = b.obj("round_trip");
      insertLeg(inId, inCode, userId, p.in, paymentId, p, discIn, ptsIn, 0, 0, inTotal, rt.str("pickup_station_id"), rt.str("dropoff_station_id"),
          cName, cPhone, cEmail, null, outCode, "IN", counter, expires, now, rt.strings("seats"), b);
    }
    jdbc.update("insert into payment(id,booking_id,amount,status,method,created_at,expires_at,updated_at) values(?,?,?,'PENDING','MOMO_SIM',?,?,?)",
        paymentId, outId, p.total, U.ts(now), U.ts(expires), U.ts(now));

    if (p.pointsDiscount > 0 && userId != null) {
      loyalty.record(userId, -p.pointsDiscount, "Dùng điểm cho đơn " + outCode, outCode);
    }
    if (tr != null && tr.str("address") != null && userId != null) {
      jdbc.update("delete from recent_address where user_id = ? and address = ?", userId, tr.str("address"));
      jdbc.update("insert into recent_address(id,user_id,address,latitude,longitude,used_at) values(?,?,?,?,?,?)",
          U.id("ra"), userId, tr.str("address"), tr.dbl("latitude"), tr.dbl("longitude"), U.ts(now));
    }
    notifier.notify(userId, "BOOKING_CREATED", "Đã tạo đơn " + outCode,
        counter ? "Đơn bán tại quầy." : "Vui lòng thanh toán trước " + U.local(expires) + " để giữ chỗ.", outCode, "created:" + outCode);
    webhooks.publishAll(outCode, "booking.created");
    if (inCode != null) webhooks.publishAll(inCode, "booking.created");

    if (counter) settle(paymentId, "SUCCESS", "CASH");

    Map<String, Object> res = new LinkedHashMap<>(json(row(outCode)));
    if (inCode != null) {
      res.put("grand_total", p.total);
      res.put("inbound", json(row(inCode)));
    }
    return res;
  }

  @SuppressWarnings("checkstyle:ParameterNumber")
  private void insertLeg(String id, String code, String userId, PricingService.Leg leg, String paymentId, PricingService.Priced p,
                         int discount, int pointsDiscount, int transferFee, int insurance, int total, String pickup, String dropoff,
                         String cName, String cPhone, String cEmail, Body transfer, String otherCode, String legName, boolean counter,
                         Instant expires, Instant now, List<String> seatList, Body root) {
    Map<String, Object> trip = leg.trip;
    String pickId = pickStop(trip, pickup, "PICKUP");
    String dropId = pickStop(trip, dropoff, "DROPOFF");
    String token = leg.holdToken;
    if (token == null || token.isBlank()) {
      token = "hold-" + U.rand(10);
      seats.acquire(leg.tripId, leg.seats, token, expires == null ? now.plusSeconds(60) : expires);
    } else {
      seats.requireHeld(leg.tripId, leg.seats, token);
    }
    for (String s : leg.seats) {
      jdbc.update("update seat set booking_id = ?, hold_token = null, hold_expires_at = ? where trip_id = ? and code = ?",
          id, U.ts(expires == null ? now.plusSeconds(60) : expires), leg.tripId, s);
    }
    jdbc.update("insert into booking(id,code,user_id,trip_id,status,payment_status,payment_id,subtotal,transfer_fee,discount,points_discount,"
            + "insurance,total,points_used,promo_code,pickup_station_id,dropoff_station_id,contact_name,contact_phone,contact_email,"
            + "transfer_address,transfer_lat,transfer_lng,round_trip_code,leg,channel,created_at,expires_at) "
            + "values(?,?,?,?,'PENDING_PAYMENT','PENDING',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        id, code, userId, leg.tripId, paymentId, leg.subtotal, transferFee, discount, pointsDiscount, insurance, total, pointsDiscount,
        "OUT".equals(legName) && p.promotion != null ? p.promoCode : null, pickId, dropId, cName, cPhone, cEmail,
        transfer == null ? null : transfer.str("address"), transfer == null ? null : transfer.dbl("latitude"),
        transfer == null ? null : transfer.dbl("longitude"), otherCode, legName, counter ? "COUNTER" : "ONLINE", U.ts(now), U.ts(expires));

    // Passengers: one ticket per seat; a seat without a named passenger uses the contact.
    List<Body> pax = root.objs("passengers");
    if ("IN".equals(legName)) pax = root.obj("round_trip") == null ? pax : root.obj("round_trip").objs("passengers").isEmpty() ? pax : root.obj("round_trip").objs("passengers");
    for (int i = 0; i < leg.seats.size(); i++) {
      String seat = leg.seats.get(i);
      Body who = null;
      for (Body x : pax) if (seat.equalsIgnoreCase(x.str("seat"))) who = x;
      String name = who != null && who.str("name") != null ? who.str("name") : cName;
      jdbc.update("insert into ticket(id,booking_id,trip_id,seat_code,passenger_name,passenger_phone,id_number,qr_token,price) values(?,?,?,?,?,?,?,?,?)",
          U.id("tk"), id, leg.tripId, seat, name, who != null && who.str("phone") != null ? who.str("phone") : cPhone,
          who == null ? null : who.str("id_number"), "qr-" + U.rand(24), leg.prices.get(i));
    }
  }

  // ------------------------------------------------------------------ payment results

  /** Applies a payment result (SUCCESS, FAILED, CANCELLED) to the payment and its bookings. */
  @Transactional
  public Map<String, Object> settle(String paymentId, String result, String method) {
    List<Map<String, Object>> pr = jdbc.queryForList("select * from payment where id = ?", paymentId);
    if (pr.isEmpty()) throw ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch " + paymentId + ".");
    Map<String, Object> pay = pr.get(0);
    String ps = U.s(pay.get("status"));
    List<Map<String, Object>> bookings = jdbc.queryForList("select * from booking where payment_id = ? order by leg desc", paymentId);
    Instant now = U.now();
    if ("EXPIRED".equals(ps)) throw ApiException.conflict("PAYMENT_EXPIRED", "Giao dịch đã hết hạn, đơn đã bị hủy.");
    if (pay.get("expires_at") != null && U.inst(pay.get("expires_at")).isBefore(now) && ("PENDING".equals(ps) || "FAILED".equals(ps))) {
      expirePayment(paymentId);
      throw ApiException.conflict("PAYMENT_EXPIRED", "Giao dịch đã hết hạn, đơn đã bị hủy.");
    }
    if (!"PENDING".equals(ps) && !"FAILED".equals(ps)) {
      throw ApiException.conflict("PAYMENT_NOT_PENDING", "Giao dịch đang ở trạng thái " + ps + ", không thể thay đổi.");
    }
    switch (result) {
      case "SUCCESS" -> {
        jdbc.update("update payment set status='SUCCESS', method=?, updated_at=? where id=?", method == null ? U.s(pay.get("method")) : method, U.ts(now), paymentId);
        for (Map<String, Object> bk : bookings) {
          String bid = U.s(bk.get("id"));
          jdbc.update("update booking set status='CONFIRMED', payment_status='SUCCESS', paid_at=? where id=?", U.ts(now), bid);
          jdbc.update("update seat set status='SOLD', hold_token=null, hold_expires_at=null where booking_id=?", bid);
          if (bk.get("promo_code") != null) jdbc.update("update promotion set used_count = used_count + 1 where code = ?", bk.get("promo_code"));
          String code = U.s(bk.get("code"));
          notifier.notify(U.s(bk.get("user_id")), "BOOKING_PAID", "Thanh toán thành công",
              "Vé " + code + " đã được xác nhận. Tổng " + PromoService.vnd(U.i(bk.get("total"))) + ".", code, "paid:" + code);
          webhooks.publishAll(code, "booking.paid", "booking.status_changed");
        }
      }
      case "FAILED" -> {
        jdbc.update("update payment set status='FAILED', updated_at=? where id=?", U.ts(now), paymentId);
        for (Map<String, Object> bk : bookings) {
          jdbc.update("update booking set payment_status='FAILED' where id=?", bk.get("id"));
          webhooks.publishAll(U.s(bk.get("code")), "booking.status_changed");
        }
      }
      case "CANCELLED" -> {
        jdbc.update("update payment set status='CANCELLED', updated_at=? where id=?", U.ts(now), paymentId);
        for (Map<String, Object> bk : bookings) {
          release(bk, "CANCELLED", "CANCELLED", "Đã hủy thanh toán", "Đơn " + bk.get("code") + " đã được hủy.");
          webhooks.publishAll(U.s(bk.get("code")), "booking.cancelled", "booking.status_changed");
        }
      }
      default -> throw ApiException.bad("VALIDATION_ERROR", "result phải là SUCCESS, FAILED hoặc CANCELLED.");
    }
    return paymentJson(jdbc.queryForMap("select * from payment where id = ?", paymentId));
  }

  public Map<String, Object> paymentJson(Map<String, Object> pay) {
    String bookingCode = jdbc.queryForList("select code from booking where id = ?", String.class, pay.get("booking_id")).stream().findFirst().orElse(null);
    List<Map<String, Object>> rows = jdbc.queryForList("select status, payment_status from booking where payment_id = ? order by leg desc", pay.get("id"));
    Map<String, Object> m = U.m("id", U.s(pay.get("id")), "booking_code", bookingCode, "amount", U.i(pay.get("amount")),
        "status", U.s(pay.get("status")), "method", U.s(pay.get("method")), "expires_at", U.iso(pay.get("expires_at")),
        "created_at", U.iso(pay.get("created_at")));
    if (!rows.isEmpty()) m.put("booking_status", U.s(rows.get(0).get("status")));
    return m;
  }

  /** Frees seats and refunds spent points; marks the booking with the given terminal status. */
  private void release(Map<String, Object> bk, String status, String payStatus, String title, String body) {
    String id = U.s(bk.get("id"));
    jdbc.update("update seat set status='AVAILABLE', hold_token=null, hold_expires_at=null, booking_id=null where booking_id=? and status in ('HELD','SOLD')", id);
    jdbc.update("update booking set status=?, payment_status=?, cancelled_at=? where id=?", status, payStatus, U.ts(U.now()), id);
    int pts = U.i(bk.get("points_used"));
    if (pts > 0) loyalty.giveBack(U.s(bk.get("user_id")), pts, "Hoàn điểm đơn " + bk.get("code"), U.s(bk.get("code")));
    String code = U.s(bk.get("code"));
    notifier.notify(U.s(bk.get("user_id")), "BOOKING_CANCELLED", title, body, code, status.toLowerCase() + ":" + code);
  }

  private void expirePayment(String paymentId) {
    jdbc.update("update payment set status='EXPIRED', updated_at=? where id=?", U.ts(U.now()), paymentId);
    for (Map<String, Object> bk : jdbc.queryForList("select * from booking where payment_id = ? and status = 'PENDING_PAYMENT'", paymentId)) {
      release(bk, "EXPIRED", "EXPIRED", "Đơn " + bk.get("code") + " đã hết hạn", "Đơn chưa thanh toán trong thời hạn nên đã tự hủy, chỗ được nhả.");
      webhooks.publishAll(U.s(bk.get("code")), "booking.cancelled", "booking.status_changed");
    }
  }

  /** Unpaid bookings past expires_at become EXPIRED and their seats are released. */
  @Scheduled(fixedDelay = 15_000, initialDelay = 25_000)
  @Transactional
  public void expireUnpaid() {
    List<String> due = jdbc.queryForList("select distinct payment_id from booking where status = 'PENDING_PAYMENT' and expires_at < ? and payment_id is not null",
        String.class, U.ts(U.now()));
    for (String payId : due) {
      expirePayment(payId);
      log.debug("Expired unpaid payment {}", payId);
    }
  }

  // ------------------------------------------------------------------ cancel / refund

  @Transactional
  public Map<String, Object> cancel(String code, AuthUser u) {
    Map<String, Object> b = ownRow(code, u);
    String st = U.s(b.get("status"));
    if ("PENDING_PAYMENT".equals(st)) {
      String payId = U.s(b.get("payment_id"));
      jdbc.update("update payment set status='CANCELLED', updated_at=? where id=?", U.ts(U.now()), payId);
      for (Map<String, Object> bk : jdbc.queryForList("select * from booking where payment_id = ? and status = 'PENDING_PAYMENT'", payId)) {
        release(bk, "CANCELLED", "CANCELLED", "Đã hủy đơn " + bk.get("code"), "Đơn chưa thanh toán đã được hủy, không phát sinh hoàn tiền.");
        jdbc.update("update booking set refund_amount = 0, refund_rate = 0 where id = ?", bk.get("id"));
        webhooks.publishAll(U.s(bk.get("code")), "booking.cancelled", "booking.status_changed");
      }
    } else if ("CONFIRMED".equals(st)) {
      Instant dep = U.inst(trips.tripRow(U.s(b.get("trip_id"))).get("depart_at"));
      if (!dep.isAfter(U.now())) throw ApiException.conflict("CANCEL_NOT_ALLOWED", "Chuyến đã xuất bến, không thể hủy vé.");
      cancelPaid(b, refundRatePercent(dep, U.now()), "Đã hủy đơn " + b.get("code"));
    } else if ("CHECKED_IN".equals(st)) {
      throw ApiException.conflict("ALREADY_CHECKED_IN", "Vé đã được soát, không thể hủy.");
    } else {
      throw ApiException.conflict("CANCEL_NOT_ALLOWED", "Đơn ở trạng thái " + st + " không thể hủy.");
    }
    return json(row(code));
  }

  /** Cancels a paid booking and records the refund (REFUND_PENDING when something is owed). */
  public void cancelPaid(Map<String, Object> b, int ratePercent, String title) {
    int refund = U.i(b.get("total")) * ratePercent / 100;
    String pay = refund > 0 ? "REFUND_PENDING" : "SUCCESS";
    release(b, "CANCELLED", pay, title,
        refund > 0 ? "Khoản hoàn " + PromoService.vnd(refund) + " (" + ratePercent + "%) đang chờ xử lý." : "Đơn được hủy, không có khoản hoàn theo chính sách.");
    jdbc.update("update booking set refund_amount = ?, refund_rate = ? where id = ?", refund, ratePercent / 100.0, b.get("id"));
    int pts = U.i(b.get("points_used")) * ratePercent / 100;
    // release() already gave back all spent points; take back the share that is not refundable.
    int lost = U.i(b.get("points_used")) - pts;
    if (lost > 0 && b.get("user_id") != null) loyalty.record(U.s(b.get("user_id")), -lost, "Điều chỉnh điểm đơn " + b.get("code"), U.s(b.get("code")));
    webhooks.publishAll(U.s(b.get("code")), "booking.cancelled", "booking.status_changed");
  }

  public void completeRefund(Map<String, Object> b) {
    jdbc.update("update booking set payment_status = 'REFUNDED' where id = ?", b.get("id"));
    jdbc.update("update payment set status = 'REFUNDED', updated_at = ? where id = ? and not exists "
        + "(select 1 from booking x where x.payment_id = payment.id and x.payment_status <> 'REFUNDED' and x.status <> 'CANCELLED')", U.ts(U.now()), b.get("payment_id"));
    String code = U.s(b.get("code"));
    notifier.notify(U.s(b.get("user_id")), "REFUND_DONE", "Đã hoàn tiền đơn " + code,
        "Khoản hoàn " + PromoService.vnd(U.i(b.get("refund_amount"))) + " đã về ví.", code, "refund:" + code);
    webhooks.publishAll(code, "refund.completed", "booking.status_changed");
  }

  /** Sandbox refunds finish a short while after the cancel. */
  @Scheduled(fixedDelay = 10_000, initialDelay = 30_000)
  @Transactional
  public void completePendingRefunds() {
    for (Map<String, Object> b : jdbc.queryForList("select * from booking where payment_status = 'REFUND_PENDING' and cancelled_at < ?",
        U.ts(U.now().minusSeconds(30)))) {
      completeRefund(b);
    }
  }

  @Transactional
  public Map<String, Object> adminRefund(String code) {
    Map<String, Object> b = row(code);
    String ps = U.s(b.get("payment_status"));
    if ("REFUND_PENDING".equals(ps)) {
      completeRefund(b);
    } else if (PAID.contains(U.s(b.get("status"))) && !"COMPLETED".equals(U.s(b.get("status")))) {
      cancelPaid(b, 100, "Hoàn tiền đơn " + b.get("code"));
      completeRefund(row(code));
    } else {
      throw ApiException.conflict("REFUND_NOT_ALLOWED", "Đơn ở trạng thái " + b.get("status") + "/" + ps + " không hoàn tiền được.");
    }
    return json(row(code));
  }

  // ------------------------------------------------------------------ change trip

  @Transactional
  public Map<String, Object> change(String code, AuthUser u, String newTripId, List<String> rawSeats) {
    Map<String, Object> b = ownRow(code, u);
    if (!"CONFIRMED".equals(U.s(b.get("status")))) throw ApiException.conflict("CHANGE_NOT_ALLOWED", "Chỉ đổi được đơn đã thanh toán và chưa soát vé.");
    Map<String, Object> oldTrip = trips.tripRow(U.s(b.get("trip_id")));
    if (!U.inst(oldTrip.get("depart_at")).isAfter(U.now().plusSeconds(24 * 3600))) {
      throw ApiException.conflict("CHANGE_TOO_LATE", "Vé còn dưới 24 giờ nên không đổi chuyến được nữa.");
    }
    Map<String, Object> nt = seats.sellableTrip(newTripId);
    if (!U.s(nt.get("route_id")).equals(U.s(oldTrip.get("route_id"))) || U.b(nt.get("is_reverse")) != U.b(oldTrip.get("is_reverse"))) {
      throw ApiException.unprocessable("CHANGE_DIFFERENT_ROUTE", "Chỉ đổi được sang chuyến cùng tuyến.");
    }
    List<String> newSeats = seats.cleanSeats(rawSeats);
    List<Map<String, Object>> tix = jdbc.queryForList("select * from ticket where booking_id = ? order by seat_code", b.get("id"));
    if (newSeats.size() != tix.size()) throw ApiException.unprocessable("SEAT_COUNT_MISMATCH", "Cần chọn đúng " + tix.size() + " chỗ.");
    seats.requireSeatsExist(newTripId, newSeats);
    seats.acquire(newTripId, newSeats, "chg-" + U.rand(8), U.now().plusSeconds(60));
    int newSub = 0;
    for (int i = 0; i < newSeats.size(); i++) {
      int price = U.i(jdbc.queryForObject("select price from seat where trip_id = ? and code = ?", Integer.class, newTripId, newSeats.get(i)));
      newSub += price;
      jdbc.update("update seat set status='SOLD', hold_token=null, hold_expires_at=null, booking_id=? where trip_id=? and code=?", b.get("id"), newTripId, newSeats.get(i));
      jdbc.update("update ticket set trip_id=?, seat_code=?, price=? where id=?", newTripId, newSeats.get(i), price, tix.get(i).get("id"));
    }
    jdbc.update("update seat set status='AVAILABLE', hold_token=null, hold_expires_at=null, booking_id=null where trip_id=? and booking_id=?", b.get("trip_id"), b.get("id"));
    int fee = U.i(b.get("subtotal")) * 20 / 100;
    int newTotal = Math.max(0, newSub - U.i(b.get("discount")) - U.i(b.get("points_discount")) + U.i(b.get("transfer_fee")) + U.i(b.get("insurance")) + fee);
    jdbc.update("update booking set trip_id=?, subtotal=?, total=?, change_fee=?, pickup_station_id=?, dropoff_station_id=? where id=?",
        newTripId, newSub, newTotal, fee, pickStop(nt, null, "PICKUP"), pickStop(nt, null, "DROPOFF"), b.get("id"));
    notifier.notify(U.s(b.get("user_id")), "BOOKING_CHANGED", "Đã đổi chuyến đơn " + code,
        "Phí đổi 20% (" + PromoService.vnd(fee) + ") đã được tính vào đơn.", U.s(b.get("code")), null);
    webhooks.publishAll(U.s(b.get("code")), "booking.status_changed");
    Map<String, Object> res = new LinkedHashMap<>(json(row(code)));
    res.put("amount_due", Math.max(0, newTotal - U.i(b.get("total"))));
    return res;
  }

  // ------------------------------------------------------------------ review

  @Transactional
  public Map<String, Object> review(String code, AuthUser u, Body b) {
    Map<String, Object> bk = ownRow(code, u);
    if (!"COMPLETED".equals(U.s(bk.get("status")))) throw ApiException.conflict("REVIEW_NOT_ALLOWED", "Chỉ đánh giá được chuyến đã hoàn thành.");
    if (jdbc.queryForObject("select count(*) from review where booking_id = ?", Integer.class, bk.get("id")) > 0) {
      throw ApiException.conflict("ALREADY_REVIEWED", "Đơn này đã được đánh giá.");
    }
    int rating = b.integer("rating", 0);
    if (rating < 1 || rating > 5) throw ApiException.bad("VALIDATION_ERROR", "Điểm đánh giá từ 1 đến 5.");
    Map<String, Object> trip = trips.tripRow(U.s(bk.get("trip_id")));
    String id = U.id("rv");
    jdbc.update("insert into review(id,booking_id,route_id,user_id,author_name,rating,review_text,tags,created_at) values(?,?,?,?,?,?,?,?,?)",
        id, bk.get("id"), trip.get("route_id"), u.id(), u.name(), rating, b.str("comment"), String.join(",", b.strings("tags")), U.ts(U.now()));
    return reviewJson(jdbc.queryForMap("select * from review where id = ?", id), bk);
  }

  // ------------------------------------------------------------------ staff / driver actions

  private Map<String, Object> findForScan(Body b) {
    if (b.str("code") != null) return row(b.str("code"));
    if (b.str("qr_token") != null) {
      List<String> ids = jdbc.queryForList("select booking_id from ticket where qr_token = ?", String.class, b.str("qr_token"));
      if (ids.isEmpty()) throw ApiException.notFound("BOOKING_NOT_FOUND", "Không tìm thấy vé với mã QR này.");
      return jdbc.queryForMap("select * from booking where id = ?", ids.get(0));
    }
    throw ApiException.bad("VALIDATION_ERROR", "Cần code hoặc qr_token.");
  }

  private Map<String, Object> scanResult(Map<String, Object> b) {
    Map<String, Object> bj = json(row(U.s(b.get("code"))));
    @SuppressWarnings("unchecked") List<String> s = (List<String>) bj.get("seats");
    @SuppressWarnings("unchecked") List<Map<String, Object>> pax = (List<Map<String, Object>>) bj.get("passengers");
    return U.m("ok", true, "booking", bj, "seats", s, "passenger_names", pax.stream().map(x -> x.get("name")).toList());
  }

  @Transactional
  public Map<String, Object> checkin(Body body, String tripIdExpected) {
    Map<String, Object> b = findForScan(body);
    String expected = tripIdExpected != null ? tripIdExpected : body.str("trip_id");
    if (expected != null && !expected.equals(U.s(b.get("trip_id")))) {
      throw ApiException.unprocessable("WRONG_TRIP", "Vé này thuộc chuyến khác.").with("booking_trip_id", U.s(b.get("trip_id")));
    }
    switch (U.s(b.get("status"))) {
      case "CONFIRMED" -> { }
      case "PENDING_PAYMENT" -> throw ApiException.conflict("NOT_PAID", "Đơn chưa thanh toán.");
      case "CANCELLED", "EXPIRED" -> throw ApiException.conflict("BOOKING_CANCELLED", "Đơn đã bị hủy.");
      default -> throw ApiException.conflict("ALREADY_CHECKED_IN", "Vé này đã được soát rồi.");
    }
    jdbc.update("update booking set status='CHECKED_IN' where id=?", b.get("id"));
    jdbc.update("update ticket set checked_in_at=? where booking_id=?", U.ts(U.now()), b.get("id"));
    webhooks.publishAll(U.s(b.get("code")), "booking.status_changed");
    return scanResult(b);
  }

  @Transactional
  public Map<String, Object> board(Body body, String tripId) {
    Map<String, Object> b = findForScan(body);
    if (!tripId.equals(U.s(b.get("trip_id")))) throw ApiException.unprocessable("WRONG_TRIP", "Vé này thuộc chuyến khác.");
    switch (U.s(b.get("status"))) {
      case "CONFIRMED", "CHECKED_IN" -> { }
      case "PENDING_PAYMENT" -> throw ApiException.conflict("NOT_PAID", "Đơn chưa thanh toán.");
      case "CANCELLED", "EXPIRED" -> throw ApiException.conflict("BOOKING_CANCELLED", "Đơn đã bị hủy.");
      default -> throw ApiException.conflict("ALREADY_BOARDED", "Khách đã lên xe rồi.");
    }
    jdbc.update("update booking set status='BOARDED' where id=?", b.get("id"));
    jdbc.update("update ticket set boarded_at=?, checked_in_at=coalesce(checked_in_at, ?) where booking_id=?", U.ts(U.now()), U.ts(U.now()), b.get("id"));
    webhooks.publishAll(U.s(b.get("code")), "booking.status_changed");
    return scanResult(b);
  }

  public Map<String, Object> manifest(String tripId) {
    Map<String, Object> trip = trips.tripRow(tripId);
    List<Map<String, Object>> rows = jdbc.queryForList(
        "select tk.seat_code, tk.passenger_name, tk.passenger_phone, tk.checked_in_at, tk.boarded_at, b.code, b.status, b.pickup_station_id, b.dropoff_station_id, "
            + "b.contact_phone, b.transfer_address, s.name as pickup_name, d.name as dropoff_name "
            + "from ticket tk join booking b on b.id = tk.booking_id left join station s on s.id = b.pickup_station_id "
            + "left join station d on d.id = b.dropoff_station_id "
            + "where tk.trip_id = ? and b.status in ('CONFIRMED','CHECKED_IN','BOARDED','COMPLETED') order by tk.seat_code", tripId);
    List<Map<String, Object>> items = new ArrayList<>();
    int checked = 0;
    int boarded = 0;
    for (Map<String, Object> r : rows) {
      boolean ci = r.get("checked_in_at") != null;
      boolean bo = r.get("boarded_at") != null;
      if (ci) checked++;
      if (bo) boarded++;
      items.add(U.m("seat", U.s(r.get("seat_code")), "passenger_name", U.s(r.get("passenger_name")),
          "passenger_phone", r.get("passenger_phone") != null ? U.s(r.get("passenger_phone")) : U.s(r.get("contact_phone")),
          "booking_code", U.s(r.get("code")), "status", U.s(r.get("status")), "checked_in", ci, "boarded", bo,
          "pickup", U.s(r.get("pickup_name")), "dropoff", U.s(r.get("dropoff_name")), "transfer_address", U.s(r.get("transfer_address"))));
    }
    return U.m("trip", trips.summaries(List.of(trip)).get(0), "items", items, "total", items.size(),
        "checked_in", checked, "boarded", boarded);
  }

  // ------------------------------------------------------------------ trip-driven changes

  /** Marks paid bookings of an arrived trip COMPLETED and awards loyalty points. */
  public void completeTrip(String tripId) {
    for (Map<String, Object> b : jdbc.queryForList("select * from booking where trip_id = ? and status in ('CONFIRMED','CHECKED_IN','BOARDED')", tripId)) {
      jdbc.update("update booking set status='COMPLETED', completed_at=? where id=?", U.ts(U.now()), b.get("id"));
      String code = U.s(b.get("code"));
      int earn = U.i(b.get("total")) / 1000;
      if (b.get("user_id") != null && earn > 0) loyalty.record(U.s(b.get("user_id")), earn, "Tích điểm đơn " + code, code);
      notifier.notify(U.s(b.get("user_id")), "TRIP_ARRIVED", "Xe đã đến nơi", "Chuyến đi của đơn " + code + " đã hoàn thành. Bạn có thể đánh giá chuyến đi.", code, "arrived:" + code);
      webhooks.publishAll(code, "trip.arrived", "booking.status_changed");
    }
  }

  /** Unpaid bookings on a trip that has left are expired. */
  public void expirePendingForTrip(String tripId) {
    for (String payId : jdbc.queryForList("select distinct payment_id from booking where trip_id = ? and status = 'PENDING_PAYMENT' and payment_id is not null", String.class, tripId)) {
      expirePayment(payId);
    }
  }

  /** Trip cancelled by the operator: every booking is cancelled and fully refunded. */
  public void cancelTripBookings(String tripId) {
    expirePendingForTripAsCancelled(tripId);
    for (Map<String, Object> b : jdbc.queryForList("select * from booking where trip_id = ? and status in ('CONFIRMED','CHECKED_IN','BOARDED')", tripId)) {
      cancelPaid(b, 100, "Chuyến bị hủy: hoàn 100% đơn " + b.get("code"));
      String code = U.s(b.get("code"));
      notifier.notify(U.s(b.get("user_id")), "TRIP_CANCELLED", "Chuyến của bạn đã bị hủy", "Đơn " + code + " được hoàn 100%. Xin lỗi bạn về sự bất tiện.", code, "tripcancel:" + code);
      webhooks.publishAll(code, "trip.cancelled");
    }
  }

  private void expirePendingForTripAsCancelled(String tripId) {
    for (Map<String, Object> bk : jdbc.queryForList("select * from booking where trip_id = ? and status = 'PENDING_PAYMENT'", tripId)) {
      release(bk, "CANCELLED", "CANCELLED", "Chuyến bị hủy", "Đơn " + bk.get("code") + " đã được hủy vì chuyến bị hủy.");
      if (bk.get("payment_id") != null) jdbc.update("update payment set status='CANCELLED', updated_at=? where id=?", U.ts(U.now()), bk.get("payment_id"));
      webhooks.publishAll(U.s(bk.get("code")), "trip.cancelled");
    }
  }

  public void notifyDeparted(String tripId) {
    for (Map<String, Object> b : jdbc.queryForList("select * from booking where trip_id = ? and status in ('CONFIRMED','CHECKED_IN','BOARDED')", tripId)) {
      String code = U.s(b.get("code"));
      notifier.notify(U.s(b.get("user_id")), "TRIP_DEPARTED", "Xe đã xuất bến", "Chuyến của đơn " + code + " đã xuất bến. Bạn có thể theo dõi xe trên bản đồ.", code, "departed:" + code);
      webhooks.publishAll(code, "trip.departed");
    }
  }

  public void notifyNearlyThere(String tripId) {
    for (Map<String, Object> b : jdbc.queryForList("select * from booking where trip_id = ? and status in ('CONFIRMED','CHECKED_IN','BOARDED')", tripId)) {
      String code = U.s(b.get("code"));
      notifier.notify(U.s(b.get("user_id")), "TRIP_NEAR", "Xe sắp đến điểm trả", "Chuyến của đơn " + code + " sắp đến nơi, chuẩn bị hành lý.", code, "near:" + code);
    }
  }
}

package com.sandbox.lotte;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import com.fasterxml.jackson.databind.*;
import com.sandbox.lotte.payment.MomoService;
import com.sandbox.lotte.security.AppPrincipal;
import com.sandbox.lotte.user.*;
import java.sql.Connection;
import java.sql.Timestamp;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.*;

/** Shared fixtures of the business-rule suites: every test gets its own cinema, hall, seats, showtime and users. */
abstract class BusinessRulesSupport {
  static final String BRAND = "LOTTE";
  static boolean cgv() { return BRAND.equals("CGV"); }
  static boolean lotte() { return BRAND.equals("LOTTE"); }
  static boolean cinestar() { return BRAND.equals("CINESTAR"); }
  static boolean loyalty() { return !cinestar(); }
  @Autowired MockMvc mvc; @Autowired ObjectMapper json; @Autowired JdbcTemplate jdbc;
  @Autowired MomoService momo; @Autowired UserRepository users;
  AppPrincipal a, b, staff, admin; long cinema, hall, movie, show; List<Long> seats;
  record R(int s, JsonNode j) { String code() { return j.path("code").asText(); } long id() { return j.path("id").asLong(); } long total() { return j.path("total").asLong(); } String st() { return j.path("status").asText(); } String res() { return j.path("result").asText(); } }

  AppPrincipal mk(User.Role r) { return AppPrincipal.of(users.save(new User("q" + UUID.randomUUID() + "@test.local", "x", "QA", null, r))); }
  long one(String q, Object... p) { return jdbc.queryForObject(q, Long.class, p); }
  String str(String q, Object... p) { return jdbc.queryForObject(q, String.class, p); }
  R call(MockHttpServletRequestBuilder m, Object body, AppPrincipal p) throws Exception {
    if (body != null) m.contentType("application/json").content(json.writeValueAsString(body));
    if (p != null) m.with(user(p));
    MockHttpServletResponse r = mvc.perform(m).andReturn().getResponse();
    String c = r.getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    return new R(r.getStatus(), c.startsWith("{") || c.startsWith("[") ? json.readTree(c) : json.createObjectNode());
  }
  long showAt(Instant t) {
    long id = one("INSERT INTO showtimes(movie_id,hall_id,starts_at,ends_at) VALUES (?,?,?,?) RETURNING id", movie, hall, Timestamp.from(t), Timestamp.from(t.plus(2, ChronoUnit.HOURS)));
    for (String x : List.of("STANDARD","VIP","COUPLE")) jdbc.update("INSERT INTO ticket_prices(showtime_id,seat_type,price) VALUES (?,?,100000)", id, x);
    return id;
  }
  long far() { return showAt(Instant.now().plus(300 + ThreadLocalRandom.current().nextInt(90000), ChronoUnit.DAYS)); }
  long inMin(int m) { return showAt(Instant.now().plus(m, ChronoUnit.MINUTES)); }
  R hold(AppPrincipal p, long s, Long... ids) throws Exception { return call(post("/api/bookings/hold"), Map.of("showtimeId", s, "seatIds", List.of(ids)), p); }
  long held(AppPrincipal p) throws Exception { R r = hold(p, show, seats.get(0), seats.get(1)); assertThat(r.s()).isEqualTo(201); return r.id(); }
  long other(AppPrincipal p) throws Exception { R r = hold(p, far(), seats.get(0)); assertThat(r.s()).isEqualTo(201); return r.id(); }
  R pay(AppPrincipal p, long id, String o, String k) throws Exception { return call(post("/api/demo-payments/" + id + "/simulate").header("Idempotency-Key", k), Map.of("outcome", o), p); }
  R pay(AppPrincipal p, long id) throws Exception { return pay(p, id, "SUCCESS", UUID.randomUUID().toString()); }
  long paid(AppPrincipal p) throws Exception { long id = held(p); assertThat(pay(p, id).st()).isEqualTo("CONFIRMED"); return id; }
  R adminCancel(long id) throws Exception { return call(post("/api/admin/bookings/" + id + "/cancel"), null, admin); }
  R cancel(AppPrincipal p, long id) throws Exception { return call(post("/api/bookings/" + id + "/cancel"), null, p); }
  R refund(AppPrincipal p, long id) throws Exception { return cinestar() ? adminCancel(id) : call(post("/api/bookings/" + id + "/refund"), null, p); }
  R redeem(String code) throws Exception { return call(post("/api/staff/tickets/redeem"), Map.of("code", code), staff); }
  String ticket(long id) { return jdbc.queryForList("SELECT code FROM tickets WHERE booking_id=? ORDER BY id", String.class, id).get(0); }
  String bst(long id) { return str("SELECT status FROM bookings WHERE id=?", id); }
  void ended() { jdbc.update("UPDATE showtimes SET starts_at=now()-interval '3 hours', ends_at=now()-interval '1 hour' WHERE id=?", show); }
  void lapse(long x) { jdbc.update("UPDATE bookings SET hold_expires_at=now()-interval '1 minute' WHERE id=?", x); }
  R combo(long id, int q) throws Exception { return call(put("/api/bookings/" + id + "/concessions"), Map.of("items", List.of(Map.of("concessionId", one("SELECT min(id) FROM concessions WHERE available"), "quantity", q))), a); }
  String voucher(int val, int limit) {
    String c = "Q" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    if (cgv()) jdbc.update("INSERT INTO vouchers(code,title,kind,value,usage_limit,per_user_limit,starts_at,ends_at) VALUES (?,'t','FIXED',?,?,1,now()-interval '1 day',now()+interval '9 day')", c, val, limit);
    else jdbc.update("INSERT INTO vouchers(code,description,discount_type,discount_value,max_redemptions,valid_until) VALUES (?,'t','AMOUNT',?,?,current_date+9)", c, val, limit);
    return c;
  }
  R apply(AppPrincipal p, long id, String c) throws Exception { return call(lotte() ? post("/api/bookings/" + id + "/voucher") : put("/api/bookings/" + id + "/voucher"), Map.of("code", c), p); }
  R points(long id, int n) throws Exception { return call(put("/api/bookings/" + id + "/points"), Map.of("points", n), a); }
  R types(long id, long seat, String t) throws Exception { return call(put("/api/bookings/" + id + "/ticket-types"), Map.of("seats", Map.of("" + seat, t)), a); }
  long pts(AppPrincipal p) { return cgv() ? one("SELECT points FROM users WHERE id=?", p.id()) : one("SELECT coalesce(max(points),0) FROM memberships WHERE user_id=?", p.id()); }
  void setPts(int n) { jdbc.update("UPDATE users SET points=? WHERE id=?", n, a.id()); }
  String order(long id, long amt) { String o = "Q" + UUID.randomUUID(); jdbc.update("INSERT INTO momo_orders(order_id,booking_id,amount,status) VALUES (?,?,?,'CREATED')", o, id, amt); return o; }
  Map<String,String> sig(String o, long amt, String rc) throws Exception {
    Map<String,String> p = new LinkedHashMap<>(Map.of("partnerCode","MOMO","orderId",o,"requestId",o,"amount",""+amt,"orderInfo","x","orderType","w","transId","1","resultCode",rc,"message","ok","payType","qr"));
    p.put("responseTime","1"); p.put("extraData","");
    String raw = "accessKey=F8BBA842ECF85&amount="+amt+"&extraData=&message=ok&orderId="+o+"&orderInfo=x&orderType=w&partnerCode=MOMO&payType=qr&requestId="+o+"&responseTime=1&resultCode="+rc+"&transId=1";
    var m = javax.crypto.Mac.getInstance("HmacSHA256"); m.init(new javax.crypto.spec.SecretKeySpec("K951B6PE1waDMi640xX08PD3vg6EkVlz".getBytes(),"HmacSHA256"));
    p.put("signature", HexFormat.of().formatHex(m.doFinal(raw.getBytes()))); return p;
  }
  Long result(String o, String rc) throws Exception { return momo.handleResult(sig(o, 200000, rc)); }
  String ost(String o) { return str("SELECT status FROM momo_orders WHERE order_id=?", o); }
  <T> List<T> race(List<Callable<T>> cs) throws Exception {
    var ex = Executors.newFixedThreadPool(cs.size()); var gate = new CountDownLatch(1);
    try { List<Future<T>> fs = new ArrayList<>(); for (Callable<T> c : cs) fs.add(ex.submit(() -> { gate.await(); return c.call(); })); gate.countDown();
      List<T> out = new ArrayList<>(); for (var f : fs) out.add(f.get(60, TimeUnit.SECONDS)); return out; } finally { ex.shutdownNow(); }
  }
  List<Callable<Integer>> ints(List<Callable<R>> l) { List<Callable<Integer>> o = new ArrayList<>(); for (Callable<R> c : l) o.add(() -> c.call().s()); return o; }
  R editShow(Instant t, boolean pub) throws Exception { return call(put("/api/admin/showtimes/" + show), Map.of("movieId", movie, "hallId", hall, "startsAt", t.toString(), "published", pub), admin); }
  Instant start() { return jdbc.queryForObject("SELECT starts_at FROM showtimes WHERE id=?", Timestamp.class, show).toInstant(); }

  void openCheckin() { jdbc.update("UPDATE showtimes SET starts_at=now()+interval '30 minutes', ends_at=now()+interval '150 minutes' WHERE id=?", show); }

  @BeforeEach void up() {
    a = mk(User.Role.CUSTOMER); b = mk(User.Role.CUSTOMER); staff = mk(User.Role.STAFF); admin = mk(User.Role.ADMIN);
    cinema = one("INSERT INTO cinemas(slug,name,address,city) VALUES (?,'QA','x','HCM') RETURNING id", "qa-" + UUID.randomUUID());
    jdbc.update("INSERT INTO staff_cinemas(staff_id,cinema_id,assigned_by,status) VALUES (?,?,?,'ACTIVE') ON CONFLICT DO NOTHING", staff.id(), cinema, admin.id());
    hall = one("INSERT INTO halls(cinema_id,name,hall_type) VALUES (?,'H','2D') RETURNING id", cinema);
    movie = one("SELECT min(id) FROM movies WHERE status='NOW_SHOWING' AND duration_minutes IS NOT NULL");
    seats = new ArrayList<>();
    for (int i = 1; i <= 10; i++) seats.add(one("INSERT INTO seats(hall_id,row_label,seat_number,seat_type) VALUES (?,'A',?,'STANDARD') RETURNING id", hall, i));
    show = far();
  }
}

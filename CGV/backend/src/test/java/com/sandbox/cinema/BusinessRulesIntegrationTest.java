package com.sandbox.cinema;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import com.fasterxml.jackson.databind.*;
import com.sandbox.cinema.payment.MomoService;
import com.sandbox.cinema.security.AppPrincipal;
import com.sandbox.cinema.user.*;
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

/** Business rules (audit scenarios A-H plus repair regressions I) on real PostgreSQL. @Disabled(POLICY) = waiting for a stakeholder decision. */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=100000"})
@ActiveProfiles("embedded") @AutoConfigureMockMvc
class BusinessRulesIntegrationTest extends BusinessRulesSupport {
  // A. giu ghe
  @Test void a01_giu_ghe_dung_gia_co_han() throws Exception { R r = hold(a, show, seats.get(0), seats.get(1)); assertThat(r.total()).isEqualTo(200000); assertThat(one("SELECT extract(epoch from hold_expires_at-now())::bigint FROM bookings WHERE id=?", r.id())).isBetween(200L, 700L); }
  @Test void a02_toi_da_8_ghe() throws Exception { assertThat(hold(a, show, seats.subList(0, 8).toArray(Long[]::new)).s()).isEqualTo(201); assertThat(hold(b, far(), seats.subList(0, 9).toArray(Long[]::new)).s()).isEqualTo(400); }
  @Test void a03_0_ghe() throws Exception { assertThat(hold(a, show).s()).isEqualTo(400); }
  @Test void a04_ghe_trung() throws Exception { assertThat(hold(a, show, seats.get(0), seats.get(0)).s()).isEqualTo(400); }
  @Test void a05_ghe_phong_khac() throws Exception { assertThat(hold(a, show, one("SELECT id FROM seats WHERE hall_id<>? LIMIT 1", hall)).s()).isEqualTo(400); }
  @Test void a06_ghe_khoa() throws Exception { jdbc.update("UPDATE seats SET active=false WHERE id=?", seats.get(0)); assertThat(hold(a, show, seats.get(0)).s()).isEqualTo(400); }
  @Test void a07_suat_an() throws Exception { jdbc.update("UPDATE showtimes SET published=false WHERE id=?", show); assertThat(hold(a, show, seats.get(0)).s()).isEqualTo(404); }
  @Test void a08_suat_da_bat_dau() throws Exception { assertThat(hold(a, inMin(-1), seats.get(0)).s()).isEqualTo(400); }
  @Test void a09_phong_tat() throws Exception { jdbc.update("UPDATE halls SET active=false WHERE id=?", hall); assertThat(hold(a, show, seats.get(0)).s()).isEqualTo(400); }
  @Test void a10_rap_tat() throws Exception { jdbc.update("UPDATE cinemas SET active=false WHERE id=?", cinema); assertThat(hold(a, show, seats.get(0)).s()).isEqualTo(400); }
  @Test void a11_thieu_gia() throws Exception { jdbc.update("DELETE FROM ticket_prices WHERE showtime_id=?", show); assertThat(hold(a, show, seats.get(0)).s()).isEqualTo(409); }
  @Test void a12_sai_rap() throws Exception { assertThat(call(post("/api/bookings/hold"), Map.of("showtimeId", show, "seatIds", List.of(seats.get(0)), "cinemaId", cinema + 999), a).s()).isEqualTo(400); }
  @Test void a13_giu_moi_thay_giu_cu() throws Exception { long x = held(a); assertThat(hold(a, show, seats.get(1), seats.get(2)).s()).isEqualTo(201); assertThat(bst(x)).isEqualTo("CANCELLED"); assertThat(hold(b, show, seats.get(0)).s()).isEqualTo(201); }
  @Test void a14_giu_moi_that_bai_khong_mat_ghe_cu() throws Exception { long x = held(a); hold(b, show, seats.get(5)); assertThat(hold(a, show, seats.get(5)).s()).isEqualTo(409); assertThat(bst(x)).isEqualTo("PENDING_PAYMENT"); }
  @Test void a15_ghe_da_giu_va_da_ban() throws Exception { long x = held(a); assertThat(hold(b, show, seats.get(0)).s()).isEqualTo(409); pay(a, x); assertThat(hold(b, show, seats.get(0)).s()).isEqualTo(409); }
  @Test void a16_het_han_nha_ghe_khong_tra_duoc() throws Exception { long x = held(a); lapse(x); assertThat(hold(b, show, seats.get(0)).s()).isEqualTo(201); assertThat(pay(a, x).s()).isEqualTo(409); }
  @Test void a17_race_8_khach_1_ghe() throws Exception { List<Callable<Integer>> c = new ArrayList<>(); for (int i = 0; i < 8; i++) { var p = mk(User.Role.CUSTOMER); c.add(() -> hold(p, show, seats.get(0)).s()); } var r = race(c); assertThat(r).containsOnly(201, 409); assertThat(Collections.frequency(r, 201)).isEqualTo(1); }
  @RepeatedTest(10) void a18_race_ghe_cheo_thu_tu() throws Exception { assertThat(race(ints(List.of(() -> hold(a, show, seats.get(0), seats.get(1)), () -> hold(b, show, seats.get(1), seats.get(0)))))).containsExactlyInAnyOrder(201, 409); }
  @RepeatedTest(10) void a19_race_1_khach_2_tab_chi_1_don_pending() throws Exception { race(ints(List.of(() -> hold(a, show, seats.get(0)), () -> hold(a, show, seats.get(3))))); assertThat(one("SELECT count(*) FROM bookings WHERE user_id=? AND showtime_id=? AND status='PENDING_PAYMENT'", a.id(), show)).isEqualTo(1); }
  // B. combo, huy, quyen
  @Test void b01_combo_tong_tien() throws Exception { assertThat(combo(held(a), 2).total()).isEqualTo(200000 + 2 * one("SELECT price FROM concessions WHERE id=(SELECT min(id) FROM concessions WHERE available)")); }
  @Test void b02_combo_so_luong_sai() throws Exception { long x = held(a); assertThat(combo(x, -1).s()).isEqualTo(400); assertThat(combo(x, 21).s()).isEqualTo(400); }
  @Test void b03_combo_don_da_tra() throws Exception { assertThat(combo(paid(a), 1).s()).isEqualTo(409); }
  @Test void b04_huy_pending_nha_ghe() throws Exception { assertThat(cancel(a, held(a)).s()).isEqualTo(200); assertThat(hold(b, show, seats.get(0)).s()).isEqualTo(201); }
  @Test void b05_khach_khong_tu_huy_don_da_tra() throws Exception { assertThat(cancel(a, paid(a)).s()).isEqualTo(409); }
  @Test void b06_khach_khac_khong_xem_tra_huy() throws Exception { long x = held(a); assertThat(call(get("/api/bookings/" + x), null, b).s()).isEqualTo(404); assertThat(pay(b, x).s()).isEqualTo(404); assertThat(cancel(b, x).s()).isEqualTo(404); }
  @Test void b07_khach_khac_khong_xem_ve() throws Exception { long x = paid(a); assertThat(call(get("/api/tickets/" + one("SELECT min(id) FROM tickets WHERE booking_id=?", x)), null, b).s()).isEqualTo(404); }
  @Test void b08_phan_quyen() throws Exception { assertThat(call(get("/api/admin/stats"), null, null).s()).isEqualTo(401); for (String u : List.of("/api/admin/stats","/api/admin/bookings","/api/admin/showtimes","/api/admin/halls")) { assertThat(call(get(u), null, a).s()).isEqualTo(403); assertThat(call(get(u), null, staff).s()).isEqualTo(403); assertThat(call(get(u), null, admin).s()).isEqualTo(200); } assertThat(call(post("/api/staff/tickets/redeem"), Map.of("code","x"), a).s()).isEqualTo(403); }
  @Test void b09_chua_dang_nhap() throws Exception { assertThat(hold(null, show, seats.get(0)).s()).isEqualTo(401); }
  @Test @EnabledIf("loyalty") void b10_khach_khac_khong_hoan_duoc() throws Exception { long x = paid(a); assertThat(refund(b, x).s()).isEqualTo(404); assertThat(bst(x)).isEqualTo("CONFIRMED"); }
  // C. thanh toan
  @Test void c01_ve_dung_so_ghe() throws Exception { assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=? AND status='VALID'", paid(a))).isEqualTo(2); }
  @Test void c02_that_bai_giu_ghe() throws Exception { long x = held(a); assertThat(pay(a, x, "FAILED", "f" + UUID.randomUUID()).st()).isEqualTo("PENDING_PAYMENT"); assertThat(pay(a, x).st()).isEqualTo("CONFIRMED"); }
  @Test void c03_cancelled_nha_ghe() throws Exception { long x = held(a); pay(a, x, "CANCELLED", "c" + UUID.randomUUID()); assertThat(hold(b, show, seats.get(0)).s()).isEqualTo(201); }
  @Test void c04_lap_cung_khoa() throws Exception { long x = held(a); String k = "k" + UUID.randomUUID(); pay(a, x, "SUCCESS", k); assertThat(pay(a, x, "SUCCESS", k).s()).isEqualTo(200); assertThat(one("SELECT count(*) FROM payments WHERE booking_id=? AND outcome='SUCCESS'", x)).isEqualTo(1); }
  @Test void c05_race_tra_3_lan() throws Exception { long x = held(a); race(ints(List.of(() -> pay(a, x), () -> pay(a, x), () -> pay(a, x)))); assertThat(one("SELECT count(*) FROM payments WHERE booking_id=? AND outcome='SUCCESS'", x)).isEqualTo(1); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=?", x)).isEqualTo(2); }
  @RepeatedTest(5) void c06_race_tra_va_huy() throws Exception { long x = held(a); race(ints(List.of(() -> pay(a, x), () -> cancel(a, x)))); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=? AND status='VALID'", x)).isEqualTo(bst(x).equals("CONFIRMED") ? 2 : 0); }
  @Test void c07_khoa_idem_cua_nguoi_khac_khong_lo_don() throws Exception { String k = UUID.randomUUID().toString(); long x = held(a); pay(a, x, "SUCCESS", k); R r = pay(b, other(b), "SUCCESS", k); assertThat(r.j().toString()).doesNotContain(str("SELECT reference FROM bookings WHERE id=?", x)); }
  @Test void c09_khong_tra_sau_khi_suat_ket_thuc() throws Exception { long x = held(a); ended(); assertThat(pay(a, x).st()).isNotEqualTo("CONFIRMED"); }
  // D. MoMo: ky HMAC cuc bo, khong goi mang
  @Test void d01_momo_ok() throws Exception { long x = held(a); String o = order(x, 200000); result(o, "0"); assertThat(bst(x)).isEqualTo("CONFIRMED"); assertThat(ost(o)).isEqualTo("PAID"); }
  @Test void d02_sai_chu_ky() throws Exception { long x = held(a); var p = sig(order(x, 200000), 200000, "0"); p.put("signature", "00"); momo.handleResult(p); assertThat(bst(x)).isEqualTo("PENDING_PAYMENT"); }
  @Test void d03_sai_tien() throws Exception { long x = held(a); momo.handleResult(sig(order(x, 200000), 1000, "0")); assertThat(bst(x)).isEqualTo("PENDING_PAYMENT"); }
  @Test void d04_that_bai() throws Exception { long x = held(a); String o = order(x, 200000); result(o, "1006"); assertThat(ost(o)).isEqualTo("FAILED"); assertThat(bst(x)).isEqualTo("PENDING_PAYMENT"); }
  @Test void d05_race_return_va_ipn() throws Exception { long x = held(a); String o = order(x, 200000); race(List.<Callable<Long>>of(() -> result(o, "0"), () -> result(o, "0"))); assertThat(one("SELECT count(*) FROM payments WHERE booking_id=? AND outcome='SUCCESS'", x)).isEqualTo(1); assertThat(ost(o)).isEqualTo("PAID"); }
  @Test void d06_tra_sau_het_han() throws Exception { long x = held(a); String o = order(x, 200000); lapse(x); result(o, "0"); assertThat(ost(o)).isEqualTo("NOT_APPLIED"); }
  @Test void d07_tra_trung_2_don() throws Exception { long x = held(a); String o = order(x, 200000), q = order(x, 200000); result(o, "0"); result(q, "0"); assertThat(ost(q)).isEqualTo("NOT_APPLIED"); }
  @Test void d08_F009_khoa_gio_khi_dang_tra_momo() throws Exception { long x = held(a); order(x, 200000); assertThat(combo(x, 1).s()).isEqualTo(409); }
  @Test void d09_moi_that_bai_roi_thanh_cong_cung_don() throws Exception { long x = held(a); String o = order(x, 200000); result(o, "1006"); result(o, "0"); assertThat(bst(x).equals("CONFIRMED") || ost(o).equals("NOT_APPLIED")).as("tien da tra phai co ve hoac duoc danh dau hoan; order=" + ost(o)).isTrue(); }
  @Test void d10_F010_admin_thay_don_momo_can_hoan() throws Exception { long x = held(a); String o = order(x, 200000); lapse(x); result(o, "0"); boolean seen = false; for (String u : List.of("/api/admin/payments/reconciliation?size=100&cinemaId=" + cinema)) seen |= call(get(u), null, admin).j().toString().contains("NOT_APPLIED"); assertThat(seen).isTrue(); }
  // E. soat ve, hoan ve
  @Test void e01_soat_2_lan() throws Exception { long x = paid(a); openCheckin(); String c = ticket(x); assertThat(redeem(c).res()).isEqualTo("REDEEMED"); assertThat(redeem(c).res()).isEqualTo("ALREADY_USED"); }
  @Test void e02_race_soat() throws Exception { long x = paid(a); openCheckin(); String c = ticket(x); assertThat(race(List.<Callable<String>>of(() -> redeem(c).res(), () -> redeem(c).res()))).containsExactlyInAnyOrder("REDEEMED", "ALREADY_USED"); }
  @Test void e03_ma_sai() throws Exception { assertThat(redeem("khong-co").res()).isEqualTo("NOT_FOUND"); }
  @Test void e04_suat_ket_thuc() throws Exception { long x = paid(a); ended(); assertThat(redeem(ticket(x)).res()).isEqualTo("EXPIRED"); }
  @Test void e05_hoan_xong_khong_soat_va_nha_ghe() throws Exception { long x = paid(a); refund(a, x); assertThat(bst(x)).isEqualTo("REFUNDED"); assertThat(redeem(ticket(x)).res()).isEqualTo("CANCELLED"); assertThat(hold(b, show, seats.get(0)).s()).isEqualTo(201); }
  @Test void e06_da_soat_khong_hoan() throws Exception { long x = paid(a); openCheckin(); redeem(ticket(x)); assertThat(refund(a, x).s()).isEqualTo(409); }
  @Test void e07_hoan_2_lan_1_ban_ghi() throws Exception { long x = paid(a); refund(a, x); refund(a, x); assertThat(one("SELECT count(*) FROM payments WHERE booking_id=? AND outcome LIKE 'REFUND%'", x)).isEqualTo(1); }
  @Test @EnabledIf("loyalty") void e08_bien_gio_hoan() throws Exception { int c = cgv() ? 60 : 120; for (int d : new int[]{-2, 2}) { long x = hold(a, inMin(c + d), seats.get(0)).id(); pay(a, x); refund(a, x); assertThat(bst(x)).isEqualTo(d < 0 ? "CONFIRMED" : "REFUNDED"); } }
  @Test void e09_F002_race_hoan_va_soat() throws Exception {
    long x = paid(a); openCheckin(); String c = ticket(x); var ex = Executors.newFixedThreadPool(2);
    try (Connection k = jdbc.getDataSource().getConnection()) {
      k.setAutoCommit(false); k.createStatement().execute("SELECT 1 FROM booking_seats WHERE booking_id=" + x + " FOR UPDATE");
      Future<R> f = ex.submit(() -> adminCancel(x)); Thread.sleep(1500);
      Future<R> g = ex.submit(() -> redeem(c)); Thread.sleep(1500); k.rollback(); k.setAutoCommit(true);
      f.get(20, TimeUnit.SECONDS); String rr = g.get(20, TimeUnit.SECONDS).res();
      assertThat("REFUNDED".equals(bst(x)) && "REDEEMED".equals(rr)).as("vua hoan vua soat; ticket=" + str("SELECT status FROM tickets WHERE code=?", c)).isFalse();
    } finally { ex.shutdownNow(); } }
  @Test void e10_F013_khong_soat_truoc_gio_chieu_hang_tram_ngay() throws Exception { assertThat(redeem(ticket(paid(a))).res()).isEqualTo("TOO_EARLY"); }
  @Test void e11_admin_khong_hoan_sau_khi_suat_ket_thuc() throws Exception { long x = paid(a); ended(); assertThat(adminCancel(x).s()).isEqualTo(409); }
  @Test void e12_admin_hoan_khi_dang_chieu() throws Exception { long x = paid(a); jdbc.update("UPDATE showtimes SET starts_at=now()-interval '10 minutes', ends_at=now()+interval '1 hour' WHERE id=?", show); adminCancel(x); assertThat(bst(x)).isEqualTo("REFUNDED"); }
  // F. admin lich chieu / rap
  R mkShow(Instant t, Map<String,Integer> prices) throws Exception { Map<String,Object> m = new HashMap<>(Map.of("movieId", movie, "hallId", hall, "startsAt", t.toString())); if (prices != null) m.put("prices", prices); return call(post("/api/admin/showtimes"), m, admin); }
  Instant d250() { return Instant.now().plus(250, ChronoUnit.DAYS).truncatedTo(ChronoUnit.HOURS); }
  @Test void f01_chong_lich_va_bien_15_phut() throws Exception { long d = one("SELECT duration_minutes FROM movies WHERE id=?", movie); Instant t = d250(); assertThat(mkShow(t, null).s()).isEqualTo(201); assertThat(mkShow(t.plus(d + 14, ChronoUnit.MINUTES), null).code()).isEqualTo("HALL_OVERLAP"); assertThat(mkShow(t.minus(d + 14, ChronoUnit.MINUTES), null).code()).isEqualTo("HALL_OVERLAP"); assertThat(mkShow(t.plus(d + 15, ChronoUnit.MINUTES), null).s()).isEqualTo(201); }
  @Test void f02_race_2_admin_cung_gio() throws Exception { assertThat(race(ints(List.of(() -> mkShow(d250(), null), () -> mkShow(d250(), null))))).containsExactlyInAnyOrder(201, 409); }
  @Test void f03_suat_qua_khu() throws Exception { assertThat(mkShow(Instant.now().minusSeconds(60), null).s()).isEqualTo(400); }
  @Test void f04_gia_am_va_qua_tran() throws Exception { assertThat(mkShow(d250(), Map.of("STANDARD", -1)).s()).isEqualTo(400); assertThat(mkShow(d250(), Map.of("STANDARD", 5000001)).s()).isEqualTo(400); }
  @Test void f05_khong_doi_gio_suat_da_ban() throws Exception { paid(a); assertThat(editShow(d250(), true).code()).isEqualTo("HAS_BOOKINGS"); }
  @Test void f06_khong_xoa_suat_co_don() throws Exception { held(a); assertThat(call(delete("/api/admin/showtimes/" + show), null, admin).s()).isEqualTo(409); }
  @Test void f07_doi_gia_khong_doi_don_da_giu() throws Exception { long x = held(a); assertThat(call(put("/api/admin/showtimes/" + show + "/prices"), Map.of("prices", Map.of("STANDARD", 150000)), admin).s()).isBetween(200, 204); assertThat(one("SELECT total FROM bookings WHERE id=?", x)).isEqualTo(200000); assertThat(hold(b, show, seats.get(5)).total()).isEqualTo(150000); }
  @Test void f08_F012_tat_phong_da_ban_ve() throws Exception { paid(a); assertThat(call(put("/api/admin/halls/" + hall), Map.of("name", "H", "hallType", "2D", "active", false), admin).s()).isEqualTo(409); }
  @Test void f09_F012_an_suat_da_ban_ve() throws Exception { paid(a); assertThat(editShow(start(), false).s()).isEqualTo(409); }
  @Test void f10_F012_khoa_ghe_da_ban() throws Exception { paid(a); assertThat(call(put("/api/admin/seats/" + seats.get(0)), Map.of("type", "STANDARD", "active", false), admin).s()).isEqualTo(409); }
  @Test void f11_F021_phim_ARCHIVED_khong_ban() throws Exception { String s0 = str("SELECT status FROM movies WHERE id=?", movie); try { jdbc.update("UPDATE movies SET status='ARCHIVED' WHERE id=?", movie); assertThat(hold(a, show, seats.get(0)).s()).isNotEqualTo(201); } finally { jdbc.update("UPDATE movies SET status=? WHERE id=?", s0, movie); } }
  // Doi gio suat trong luc co giao dich giu ghe chua commit: khach khong duoc giu ve o gio khac gio da chon.
  @Test void f12_moi_race_doi_gio_va_giu_ghe() throws Exception {
    Instant old = start(); var ex = Executors.newFixedThreadPool(2);
    try (Connection k = jdbc.getDataSource().getConnection()) {
      k.setAutoCommit(false); long u = b.id(); // giao dich giu ghe cua b: da INSERT booking+seat, chua commit
      k.createStatement().execute("INSERT INTO bookings(reference,user_id,showtime_id,status,seats_total,total,hold_expires_at) VALUES ('Q" + (System.nanoTime() % 100000000L) + "'," + u + "," + show + ",'PENDING_PAYMENT',1,1,now()+interval '5 min')");
      Future<R> f = ex.submit(() -> editShow(old.plus(1, ChronoUnit.DAYS), true)); Thread.sleep(2000);
      k.createStatement().execute("INSERT INTO booking_seats(booking_id,showtime_id,seat_id,seat_type,price) SELECT id," + show + "," + seats.get(0) + ",'STANDARD',1 FROM bookings WHERE user_id=" + u);
      k.commit(); k.setAutoCommit(true); R r = f.get(20, TimeUnit.SECONDS);
      assertThat(r.s()).as("admin doi gio thanh cong du co khach dang giu ghe").isNotEqualTo(200);
    } finally { ex.shutdownNow(); } }
  // G. voucher / diem
  @Test @EnabledIf("loyalty") void g01_voucher_giam_dung() throws Exception { assertThat(apply(a, held(a), voucher(50000, 10)).total()).isEqualTo(150000); }
  @Test @EnabledIf("loyalty") void g02_voucher_khong_am_tong() throws Exception { long x = held(a); apply(a, x, voucher(900000, 10)); assertThat(one("SELECT total FROM bookings WHERE id=?", x)).isZero(); assertThat(pay(a, x).st()).isEqualTo("CONFIRMED"); }
  @Test @EnabledIf("loyalty") void g03_voucher_sai_hoac_tat() throws Exception { long x = held(a); assertThat(apply(a, x, "NOPE").s()).isBetween(400, 499); String c = voucher(1000, 9); jdbc.update("UPDATE vouchers SET active=false WHERE code=?", c); assertThat(apply(a, x, c).s()).isBetween(400, 499); }
  @Test @EnabledIf("loyalty") void g04_het_luot() throws Exception { String c = voucher(1000, 1); long x = held(a); apply(a, x, c); pay(a, x); assertThat(apply(b, other(b), c).s()).isBetween(400, 499); }
  @Test @EnabledIf("loyalty") void g05_race_luot_cuoi() throws Exception { String c = voucher(1000, 1); long x = held(a), y = other(b); race(List.<Callable<Integer>>of(() -> { apply(a, x, c); return pay(a, x).s(); }, () -> { apply(b, y, c); return pay(b, y).s(); })); assertThat(one("SELECT count(*) FROM bookings WHERE id IN (?,?) AND status='CONFIRMED' AND voucher_id IS NOT NULL", x, y)).isEqualTo(1); }
  @Test @EnabledIf("loyalty") void g06_F003_don_het_han_khong_chiem_luot() throws Exception { String c = voucher(1000, 1); long x = held(a); apply(a, x, c); lapse(x); hold(b, show, seats.get(0)); assertThat(apply(b, other(b), c).s()).isEqualTo(200); }
  @Test @EnabledIf("loyalty") void g07_F003_hoan_ve_tra_luot() throws Exception { String c = voucher(1000, 1); long x = held(a); apply(a, x, c); pay(a, x); refund(a, x); assertThat(apply(b, other(b), c).s()).isEqualTo(200); }
  @Test @EnabledIf("loyalty") void g08_F003_giu_ghe_moi_tra_luot() throws Exception { String c = voucher(1000, 1); apply(a, held(a), c); assertThat(apply(a, hold(a, show, seats.get(5)).id(), c).s()).isEqualTo(200); }
  @Test @EnabledIf("cgv") void g09_F006_2_don_gan_cung_voucher_1_luot_moi_nguoi() throws Exception { String c = voucher(1000, 100); long x = held(a), y = other(a); apply(a, x, c); apply(a, y, c); pay(a, x); pay(a, y); assertThat(one("SELECT count(*) FROM voucher_redemptions WHERE user_id=? AND status='USED'", a.id())).isEqualTo(1); }
  @Test @EnabledIf("loyalty") void g10_F007_voucher_bi_tat_truoc_khi_tra() throws Exception { String c = voucher(50000, 100); long x = held(a); apply(a, x, c); jdbc.update("UPDATE vouchers SET active=false WHERE code=?", c); pay(a, x); assertThat(one("SELECT count(*) FROM bookings WHERE id=? AND status='CONFIRMED' AND voucher_id IS NOT NULL", x)).isEqualTo(1); assertThat(apply(b, other(b), c).s()).isBetween(400, 499); }
  @Test @EnabledIf("loyalty") void g11_diem_cong_roi_thu_hoi_khi_hoan() throws Exception { long p0 = pts(a); long x = paid(a); assertThat(pts(a)).isGreaterThan(p0); refund(a, x); assertThat(pts(a)).isEqualTo(p0); }
  @Test @EnabledIf("loyalty") void g12_moi_hoan_ve_phai_ha_hang() throws Exception { String q = cgv() ? "SELECT tier_code FROM users WHERE id=?" : "SELECT tier FROM memberships WHERE user_id=?"; String t0 = cgv() ? str(q, a.id()) : "MEMBER"; jdbc.update("UPDATE ticket_prices SET price=5000000 WHERE showtime_id=?", show); long x = hold(a, show, seats.subList(0, 8).toArray(Long[]::new)).id(); pay(a, x); Assumptions.assumeFalse(str(q, a.id()).equals(t0)); refund(a, x); assertThat(str(q, a.id())).isEqualTo(t0); }
  @Test @EnabledIf("cgv") void g13_diem_vuot_so_du_hoac_am() throws Exception { long x = held(a); setPts(0); assertThat(points(x, 10).s()).isEqualTo(400); assertThat(points(x, -1).s()).isEqualTo(400); }
  @Test @EnabledIf("cgv") void g14_diem_vuot_tong_bi_rollback() throws Exception { setPts(500); long x = held(a); assertThat(points(x, 300).s()).isEqualTo(400); assertThat(one("SELECT points_used FROM bookings WHERE id=?", x)).isZero(); }
  @Test @EnabledIf("cgv") void g15_dung_diem_roi_hoan() throws Exception { setPts(100); long x = held(a); assertThat(points(x, 50).total()).isEqualTo(150000); pay(a, x); refund(a, x); assertThat(pts(a)).isEqualTo(100); }
  @Test @EnabledIf("cgv") void g16_race_2_don_tieu_cung_diem() throws Exception { setPts(100); long x = held(a), y = other(a); points(x, 100); points(y, 100); race(ints(List.of(() -> pay(a, x), () -> pay(a, y)))); assertThat(one("SELECT count(*) FROM bookings WHERE id IN (?,?) AND status='CONFIRMED'", x, y)).isEqualTo(1); assertThat(pts(a)).isGreaterThanOrEqualTo(0); }
  @Test @EnabledIf("cgv") void g17_F005_diem_khong_vuot_so_phai_tra() throws Exception { setPts(200); long x = held(a); points(x, 200); apply(a, x, voucher(50000, 10)); assertThat(one("SELECT points_used*1000 - (seats_total+concessions_total-discount_total) FROM bookings WHERE id=?", x)).isLessThanOrEqualTo(0); }
  @Test @EnabledIf("loyalty") void g18_F016_tieu_het_diem_roi_hoan_thi_so_cai_van_khop() throws Exception { long x = paid(a); long e = pts(a); assertThat(e).isPositive(); if (cgv()) setPts(0); else jdbc.update("UPDATE memberships SET points=0 WHERE user_id=?", a.id()); refund(a, x); assertThat(pts(a)).as("diem da tieu phai bi thu hoi/ghi no").isEqualTo(-e); }
  @Test @EnabledIf("cgv") void g19_loai_ve() throws Exception { long x = held(a); assertThat(types(x, seats.get(0), "STUDENT").total()).isEqualTo(180000); assertThat(types(x, seats.get(0), "ADULT").total()).isEqualTo(200000); assertThat(types(x, seats.get(0), "X").s()).isEqualTo(400); assertThat(types(x, seats.get(5), "CHILD").s()).isEqualTo(400); }
  @Test @EnabledIf("cgv") void g20_F008_ve_tre_em_phim_T18() throws Exception { String r0 = str("SELECT age_rating FROM movies WHERE id=?", movie); try { jdbc.update("UPDATE movies SET age_rating='T18' WHERE id=?", movie); long x = held(a); assertThat(types(x, seats.get(0), "CHILD").s()).isBetween(400, 499); } finally { jdbc.update("UPDATE movies SET age_rating=? WHERE id=?", r0, movie); } }
  @Test @EnabledIf("cgv") void g21_F008_ve_hien_dung_loai() throws Exception { long x = held(a); types(x, seats.get(0), "STUDENT"); pay(a, x); assertThat(call(get("/api/my/tickets"), null, a).j().toString()).contains("STUDENT"); }
  @Test @EnabledIf("cgv") void g22_moi_toan_ve_tre_em_khong_nguoi_lon() throws Exception {
    String r0 = str("SELECT age_rating FROM movies WHERE id=?", movie);
    try {
      // K-rated movie: child-only without adult guardian is blocked
      jdbc.update("UPDATE movies SET age_rating='K' WHERE id=?", movie);
      long x = held(a); types(x, seats.get(0), "CHILD"); types(x, seats.get(1), "CHILD");
      assertThat(pay(a, x).code()).isEqualTo("GUARDIAN_REQUIRED_FOR_K");
      // P-rated movie: child-only is allowed with warning + counter verification flag
      jdbc.update("UPDATE movies SET age_rating='P' WHERE id=?", movie);
      assertThat(pay(a, x).st()).isEqualTo("CONFIRMED");
      assertThat(jdbc.queryForObject("SELECT requires_counter_verification FROM bookings WHERE id=?", Boolean.class, x)).isTrue();
    } finally { jdbc.update("UPDATE movies SET age_rating=? WHERE id=?", r0, movie); }
  }
  @Test @EnabledIf("cgv") void g23_momo_ve_khi_voucher_vua_het_luot() throws Exception { String c = voucher(1000, 1); long x = held(a), y = other(b); apply(a, x, c); apply(b, y, c); String o = order(y, 99000); pay(a, x); momo.handleResult(sig(o, 99000, "0")); assertThat(ost(o)).isEqualTo("NOT_APPLIED"); assertThat(bst(y)).isEqualTo("PENDING_PAYMENT"); }
  @Test @EnabledIf("lotte") void g24_F004_1_khach_dung_voucher_nhieu_lan() throws Exception { String c = voucher(1000, 100); long x = held(a); apply(a, x, c); pay(a, x); assertThat(apply(a, other(a), c).s()).isBetween(400, 499); }
  @Test @EnabledIf("lotte") void g25_doi_combo_go_voucher_va_tra_luot() throws Exception { String c = voucher(1000, 1); long x = held(a); apply(a, x, c); combo(x, 1); assertThat(apply(a, x, c).s()).isEqualTo(200); }
  @Test @EnabledIf("loyalty") void g26_ma_sai_khong_go_ma_dang_dung() throws Exception { long x = held(a); apply(a, x, voucher(50000, 9)); apply(a, x, "NOPE"); assertThat(one("SELECT total FROM bookings WHERE id=?", x)).isEqualTo(150000); }
  // H. bat bien DB
  @Test void h01_bat_bien_toan_db() throws Exception { paid(a); assertThat(one("SELECT count(*) FROM (SELECT 1 FROM booking_seats WHERE active GROUP BY showtime_id,seat_id HAVING count(*)>1) x")).isZero(); assertThat(one("SELECT count(*) FROM bookings b WHERE b.status='CONFIRMED' AND (SELECT count(*) FROM tickets t WHERE t.booking_id=b.id)<>(SELECT count(*) FROM booking_seats s WHERE s.booking_id=b.id AND s.active)")).isZero(); assertThat(one("SELECT count(*) FROM bookings b WHERE status IN ('CANCELLED','EXPIRED','REFUNDED') AND EXISTS (SELECT 1 FROM booking_seats s WHERE s.booking_id=b.id AND s.active)")).isZero(); }

  // I. ca bo sung khi sua loi
  R recon(String q) throws Exception { return call(get("/api/admin/payments/reconciliation" + q), null, admin); }
  String flagged() throws Exception { long x = held(a); String o = order(x, 200000); lapse(x); result(o, "0"); assertThat(ost(o)).isEqualTo("NOT_APPLIED"); return o; }
  @Test void i01_thanh_cong_roi_that_bai() throws Exception { long x = held(a); String o = order(x, 200000); result(o, "0"); result(o, "1006"); assertThat(bst(x)).isEqualTo("CONFIRMED"); assertThat(ost(o)).isEqualTo("PAID"); }
  @Test void i02_that_bai_lap_lai() throws Exception { long x = held(a); String o = order(x, 200000); result(o, "1006"); result(o, "1006"); assertThat(one("SELECT count(*) FROM payments WHERE booking_id=?", x)).isEqualTo(1); }
  @Test void i03_tra_tre_ghe_da_ban_cho_nguoi_khac() throws Exception { long x = held(a); String o = order(x, 200000); lapse(x); long y = held(b); pay(b, y); result(o, "0"); assertThat(ost(o)).isEqualTo("NOT_APPLIED"); assertThat(bst(y)).isEqualTo("CONFIRMED"); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=?", x)).isZero(); }
  @Test void i04_don_khong_ton_tai() throws Exception { assertThat(result("KHONG-CO", "0")).isNull(); }
  @Test void i05_sai_tien_co_chu_ky_duoc_giu_de_doi_soat() throws Exception { long x = held(a); String o = order(x, 200000); momo.handleResult(sig(o, 1000, "0")); assertThat(ost(o)).isEqualTo("NOT_APPLIED"); assertThat(one("SELECT paid_amount FROM momo_orders WHERE order_id=?", o)).isEqualTo(1000); assertThat(bst(x)).isEqualTo("PENDING_PAYMENT"); }
  @Test void i06_tra_tre_sau_khi_khach_huy() throws Exception { long x = held(a); String o = order(x, 200000); cancel(a, x); result(o, "0"); assertThat(ost(o)).isEqualTo("NOT_APPLIED"); }
  @RepeatedTest(5) void i07_race_that_bai_va_thanh_cong() throws Exception { long x = held(a); String o = order(x, 200000); race(List.<Callable<Long>>of(() -> result(o, "1006"), () -> result(o, "0"), () -> result(o, "0"))); assertThat(bst(x)).isEqualTo("CONFIRMED"); assertThat(ost(o)).isEqualTo("PAID"); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=?", x)).isEqualTo(2); }
  @Test void i08_momo_suat_ket_thuc_giu_lai_giao_dich() throws Exception { long x = held(a); String o = order(x, 200000); ended(); result(o, "0"); assertThat(ost(o)).isEqualTo("NOT_APPLIED"); }
  @Test void i09_return_va_ipn_qua_http() throws Exception { long x = held(a); String o = order(x, 200000); var p = sig(o, 200000, "0"); assertThat(call(post("/api/payments/momo/ipn"), p, null).s()).isEqualTo(204); var g = get("/api/payments/momo/return"); p.forEach(g::param); assertThat(call(g, null, null).s()).isEqualTo(303); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=?", x)).isEqualTo(2); }
  @Test void i10_redirect_gia_khong_phai_bang_chung() throws Exception { long x = held(a); String o = order(x, 200000); call(get("/api/payments/momo/return").param("orderId", o).param("resultCode", "0").param("amount", "200000"), null, a); assertThat(bst(x)).isEqualTo("PENDING_PAYMENT"); assertThat(ost(o)).isEqualTo("CREATED"); }
  @Test void i11_doi_soat_hien_day_du_va_phan_quyen() throws Exception { String o = flagged(); R r = recon("?size=100&cinemaId=" + cinema); assertThat(r.j().path("total").asLong()).isEqualTo(1); JsonNode n = r.j().path("items").get(0); assertThat(n.path("orderId").asText()).isEqualTo(o); assertThat(n.path("reason").asText()).isNotBlank(); assertThat(n.path("refundable").asBoolean()).isTrue(); for (AppPrincipal p : List.of(a, staff)) { assertThat(call(get("/api/admin/payments/reconciliation"), null, p).s()).isEqualTo(403); assertThat(call(post("/api/admin/payments/reconciliation/" + o + "/refunded"), null, p).s()).isEqualTo(403); } assertThat(recon("?status=CREATED").s()).isEqualTo(400); assertThat(recon("?size=1&page=0&cinemaId=" + cinema).j().path("items").size()).isEqualTo(1); assertThat(recon("?page=1&cinemaId=" + cinema).j().path("items").size()).isZero(); }
  @Test void i12_doi_soat_chi_hoan_1_lan() throws Exception { String o = flagged(); assertThat(race(ints(List.of(() -> call(post("/api/admin/payments/reconciliation/" + o + "/refunded"), null, admin), () -> call(post("/api/admin/payments/reconciliation/" + o + "/refunded"), null, admin))))).containsExactlyInAnyOrder(204, 409); result(o, "0"); assertThat(ost(o)).isEqualTo("REFUNDED"); }
  @Test void i13_khoa_gio_khi_dang_tra_mo_lai_khi_that_bai() throws Exception { long x = held(a); String o = order(x, 200000); assertThat(combo(x, 1).code()).isEqualTo("PAYMENT_IN_PROGRESS"); assertThat(hold(a, show, seats.get(6)).code()).isEqualTo("PAYMENT_IN_PROGRESS"); if (loyalty()) assertThat(apply(a, x, voucher(1000, 5)).code()).isEqualTo("PAYMENT_IN_PROGRESS"); if (cgv()) { assertThat(points(x, 0).code()).isEqualTo("PAYMENT_IN_PROGRESS"); assertThat(types(x, seats.get(0), "STUDENT").code()).isEqualTo("PAYMENT_IN_PROGRESS"); assertThat(call(delete("/api/bookings/" + x + "/voucher"), null, a).code()).isEqualTo("PAYMENT_IN_PROGRESS"); } result(o, "1006"); assertThat(combo(x, 1).s()).isEqualTo(200); }
  @Test void i14_huy_de_dat_lai_khi_dang_tra() throws Exception { long x = held(a); order(x, 200000); assertThat(cancel(a, x).s()).isEqualTo(200); assertThat(hold(a, show, seats.get(6)).s()).isEqualTo(201); }
  @RepeatedTest(5) void i15_race_sua_gio_va_ipn() throws Exception { long x = held(a); String o = order(x, 200000); race(List.<Callable<Object>>of(() -> combo(x, 1).s(), () -> result(o, "0"))); assertThat(bst(x)).isEqualTo("CONFIRMED"); assertThat(one("SELECT total FROM bookings WHERE id=?", x)).isEqualTo(200000); }
  @Test void i16_BR04_rang_buoc_db() throws Exception { held(a); assertThatThrownBy(() -> jdbc.update("INSERT INTO bookings(reference,user_id,showtime_id,status,hold_expires_at) VALUES ('QDUP',?,?,'PENDING_PAYMENT',now()+interval '5 min')", a.id(), show)).isInstanceOf(org.springframework.dao.DuplicateKeyException.class); }
  @Test void i17_BR04_duoc_dat_tiep_sau_khi_da_tra_het_han_huy() throws Exception { paid(a); long x = hold(a, show, seats.get(4)).id(); assertThat(x).isPositive(); cancel(a, x); long y = hold(a, show, seats.get(4)).id(); lapse(y); assertThat(hold(a, show, seats.get(4)).s()).isEqualTo(201); assertThat(hold(a, far(), seats.get(4)).s()).isEqualTo(201); }
  @Test void i18_BR04_6_request_dong_thoi() throws Exception { List<Callable<R>> c = new ArrayList<>(); for (int i = 0; i < 6; i++) { long s = seats.get(i); c.add(() -> hold(a, show, s)); } race(ints(c)); assertThat(one("SELECT count(*) FROM bookings WHERE user_id=? AND status='PENDING_PAYMENT'", a.id())).isEqualTo(1); assertThat(one("SELECT count(*) FROM booking_seats WHERE showtime_id=? AND active", show)).isEqualTo(1); }
  @RepeatedTest(5) void i19_race_tra_tien_va_giu_lai() throws Exception { long x = held(a); race(ints(List.of(() -> pay(a, x), () -> hold(a, show, seats.get(5))))); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=? AND status='VALID'", x)).isEqualTo(bst(x).equals("CONFIRMED") ? 2 : 0); assertThat(one("SELECT count(*) FROM booking_seats WHERE booking_id=? AND active", x)).isEqualTo(bst(x).equals("CONFIRMED") ? 2 : 0); }
  @Test void i20_doi_gio_suat_chua_co_don() throws Exception { assertThat(editShow(d250(), true).s()).isEqualTo(200); }
  @RepeatedTest(5) void i21_race_that_doi_gio_va_giu_ghe() throws Exception { Instant old = start(); var r = race(ints(List.of(() -> hold(a, show, seats.get(0)), () -> editShow(old.plus(1, ChronoUnit.DAYS), true)))); if (r.get(1) == 200) assertThat(one("SELECT count(*) FROM bookings b JOIN showtimes s ON s.id=b.showtime_id WHERE s.id=? AND s.starts_at<=now()", show)).isZero(); else assertThat(start()).isEqualTo(old); }
  @Test void i22_bien_ket_thuc_suat() throws Exception { long x = held(a); jdbc.update("UPDATE showtimes SET starts_at=now()-interval '1 minute', ends_at=now()+interval '1 hour' WHERE id=?", show); assertThat(pay(a, x).code()).isEqualTo("SHOWTIME_STARTED"); }
  @Test void i23_khong_mo_thanh_toan_momo_khi_suat_ket_thuc() throws Exception { long x = held(a); ended(); assertThat(call(post("/api/payments/momo/" + x), null, a).code()).isEqualTo("SHOWTIME_ENDED"); }
  @Test void i24_confirm_free_chi_cho_don_0d() throws Exception { long x = held(a); assertThat(call(post("/api/bookings/" + x + "/confirm-free"), null, a).code()).isEqualTo("PAYMENT_REQUIRED"); jdbc.update("UPDATE bookings SET total=0 WHERE id=?", x); for (AppPrincipal p : List.of(b, admin)) assertThat(call(post("/api/bookings/" + x + "/confirm-free"), null, p).s()).isEqualTo(404); assertThat(call(post("/api/bookings/" + x + "/confirm-free"), null, a).st()).isEqualTo("CONFIRMED"); call(post("/api/bookings/" + x + "/confirm-free"), null, a); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=?", x)).isEqualTo(2); }
  @Test void i25_admin_khong_hoan_ve_da_soat_mot_phan() throws Exception { long x = paid(a); openCheckin(); redeem(ticket(x)); assertThat(adminCancel(x).s()).isEqualTo(409); assertThat(one("SELECT count(*) FROM tickets WHERE booking_id=? AND status='USED'", x)).isEqualTo(1); }
  @RepeatedTest(5) void i26_race_that_hoan_va_soat() throws Exception { long x = paid(a); openCheckin(); String c = ticket(x); race(List.<Callable<Object>>of(() -> adminCancel(x).s(), () -> redeem(c).res())); assertThat(bst(x).equals("REFUNDED")).isEqualTo(!str("SELECT status FROM tickets WHERE code=?", c).equals("USED")); }
  // P. New business policy tests (F-013 boundaries, F-014 staff_cinemas, F-015 positive refund, Small Amount 1-999, Full Refund Only)
  @Test void p01_F013_checkin_boundary_windows() throws Exception {
    long x = paid(a); String c = ticket(x);
    jdbc.update("UPDATE showtimes SET starts_at=now()+interval '61 minutes', ends_at=now()+interval '181 minutes' WHERE id=?", show);
    assertThat(redeem(c).res()).isEqualTo("TOO_EARLY");
    jdbc.update("UPDATE showtimes SET starts_at=now()+interval '59 minutes', ends_at=now()+interval '179 minutes' WHERE id=?", show);
    assertThat(redeem(c).res()).isEqualTo("REDEEMED");
  }
  @Test void p02_F014_staff_cinema_assignment() throws Exception {
    long x = paid(a); openCheckin(); String c = ticket(x);
    AppPrincipal unassigned = mk(User.Role.STAFF);
    assertThat(call(post("/api/staff/tickets/verify"), Map.of("code", c), unassigned).s()).isEqualTo(403);
    assertThat(call(post("/api/admin/staff-cinemas"), Map.of("staffId", unassigned.id(), "cinemaId", cinema), admin).s()).isEqualTo(201);
    assertThat(call(post("/api/staff/tickets/verify"), Map.of("code", c), unassigned).res()).isEqualTo("VALID");
  }
  @Test void p03_F015_refund_tx_type_positive_amount() throws Exception {
    long x = paid(a); refund(a, x);
    assertThat(str("SELECT tx_type FROM payments WHERE booking_id=? AND tx_type='REFUND'", x)).isEqualTo("REFUND");
    assertThat(one("SELECT amount FROM payments WHERE booking_id=? AND tx_type='REFUND'", x)).isEqualTo(200000L);
  }
  @Test void p04_small_amount_1_to_999_adjusts_to_zero() throws Exception {
    String c = voucher(199500, 10); long x = held(a); apply(a, x, c);
    assertThat(one("SELECT total FROM bookings WHERE id=?", x)).isZero();
    assertThat(one("SELECT original_amount FROM bookings WHERE id=?", x)).isEqualTo(500L);
    assertThat(one("SELECT adjustment_amount FROM bookings WHERE id=?", x)).isEqualTo(500L);
    assertThat(call(post("/api/bookings/" + x + "/confirm-free"), null, a).st()).isEqualTo("CONFIRMED");
  }
  @Test void p05_full_refund_only_rejects_partial() throws Exception {
    long x = paid(a);
    assertThat(call(post("/api/bookings/" + x + "/refund"), Map.of("amount", 100000), a).code()).isEqualTo("PARTIAL_REFUND_NOT_SUPPORTED");
    assertThat(bst(x)).isEqualTo("CONFIRMED");
  }
  @Test @EnabledIf("lotte") void i27_don_dang_giu_van_giu_luot_voucher() throws Exception { String c = voucher(1000, 1); apply(a, held(a), c); assertThat(apply(b, other(b), c).s()).isEqualTo(409); }
  @Test @EnabledIf("lotte") void i28_lotte_hoan_luu_so_tien_va_ha_hang() throws Exception { long x = paid(a); refund(a, x); assertThat(one("SELECT refund_amount FROM bookings WHERE id=?", x)).isEqualTo(200000); }
  @Test @EnabledIf("cgv") void i29_diem_bang_dung_so_phai_tra_roi_xac_nhan_0d() throws Exception { setPts(200); long x = held(a); assertThat(points(x, 200).total()).isZero(); assertThat(call(post("/api/bookings/" + x + "/confirm-free"), null, a).st()).isEqualTo("CONFIRMED"); assertThat(pts(a)).isZero(); }
  @Test @EnabledIf("cgv") void i30_race_voucher_1_luot_moi_nguoi() throws Exception { String c = voucher(1000, 100); long x = held(a), y = other(a); apply(a, x, c); apply(a, y, c); race(ints(List.of(() -> pay(a, x), () -> pay(a, y)))); assertThat(one("SELECT count(*) FROM voucher_redemptions WHERE user_id=? AND status='USED'", a.id())).isEqualTo(1); assertThat(one("SELECT used_count FROM vouchers WHERE code=?", c)).isEqualTo(1); }
  // Migration V20 tren schema cu da co du lieu trung.
  @Test void i31_V20_tren_db_cu_co_don_trung() throws Exception {
    String sc = "mig" + System.nanoTime(); var ds = jdbc.getDataSource();
    var base = org.flywaydb.core.Flyway.configure().dataSource(ds).schemas(sc).locations("classpath:db/migration");
    var versions = Arrays.stream(base.load().info().all()).map(i -> i.getVersion()).filter(Objects::nonNull).sorted().toList();
    base.target(versions.stream().filter(v -> v.compareTo(org.flywaydb.core.api.MigrationVersion.fromVersion("20")) < 0).reduce((x, y) -> y).orElseThrow()).load().migrate();
    try (Connection k = ds.getConnection()) { var st = k.createStatement(); st.execute("SET search_path TO " + sc);
      st.execute("INSERT INTO users(email,password_hash,full_name,role) VALUES ('m@x','x','x','CUSTOMER')");
      st.execute("INSERT INTO movies(title,duration_minutes,age_rating,status) VALUES ('M',90,'P','NOW_SHOWING')");
      st.execute("INSERT INTO cinemas(slug,name,address,city) VALUES ('mig','M','x','x')");
      st.execute("INSERT INTO halls(cinema_id,name,hall_type) SELECT id,'H','2D' FROM cinemas WHERE slug='mig'");
      st.execute("INSERT INTO seats(hall_id,row_label,seat_number,seat_type) SELECT max(id),'A',1,'STANDARD' FROM halls");
      st.execute("INSERT INTO showtimes(movie_id,hall_id,starts_at,ends_at) SELECT (SELECT min(id) FROM movies),(SELECT min(id) FROM halls),now(),now()+interval '1 hour'");
      for (String r : List.of("M1", "M2")) st.execute("INSERT INTO bookings(reference,user_id,showtime_id,status,hold_expires_at) SELECT '" + r + "',(SELECT max(id) FROM users),(SELECT max(id) FROM showtimes),'PENDING_PAYMENT',now()");
      st.execute("INSERT INTO booking_seats(booking_id,showtime_id,seat_id,seat_type,price) SELECT id,showtime_id,(SELECT min(id) FROM seats),'STANDARD',1 FROM bookings WHERE reference='M1'");
      st.execute("SET search_path TO public"); }
    base.target(org.flywaydb.core.api.MigrationVersion.LATEST).load().migrate();
    assertThat(str("SELECT string_agg(status, ',' ORDER BY reference) FROM " + sc + ".bookings WHERE reference IN ('M1','M2')")).isEqualTo("CANCELLED,PENDING_PAYMENT");
    assertThat(one("SELECT count(*) FROM " + sc + ".booking_seats WHERE active AND booking_id=(SELECT id FROM " + sc + ".bookings WHERE reference='M1')")).isZero();
    jdbc.execute("DROP SCHEMA " + sc + " CASCADE"); }
}

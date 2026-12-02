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

/** Admin CRUD and its effect on selling tickets. */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=100000"})
@ActiveProfiles("embedded") @AutoConfigureMockMvc
class AdminCrudIntegrationTest extends BusinessRulesSupport {
  Map<String, Object> m(Object... kv) { Map<String, Object> r = new HashMap<>(); for (int i = 0; i < kv.length; i += 2) r.put((String) kv[i], kv[i + 1]); return r; }
  Map<String, Object> movieReq(String title) { return m("title", title, "durationMinutes", 100, "ageRating", "T13", "format", "2D", "posterHue", 1, "status", "NOW_SHOWING"); }
  Map<String, Object> cinemaReq(boolean on) { return m("slug", "c-" + UUID.randomUUID().toString().substring(0, 8), "name", "C", "address", "x", "city", "HCM", "active", on); }
  @Test void movieWithoutShowtimeIsDeletedWithOneIsArchived() throws Exception {
    long x = call(post("/api/admin/movies"), movieReq("A"), admin).id(), y = call(post("/api/admin/movies"), movieReq("B"), admin).id();
    jdbc.update("INSERT INTO showtimes(movie_id,hall_id,starts_at,ends_at) VALUES (?,?,now()+interval '900 day',now()+interval '901 day')", y, hall);
    call(delete("/api/admin/movies/" + x), null, admin); call(delete("/api/admin/movies/" + y), null, admin);
    assertThat(one("SELECT count(*) FROM movies WHERE id=?", x)).isZero(); assertThat(str("SELECT status FROM movies WHERE id=?", y)).isEqualTo("ARCHIVED");
    assertThat(call(get("/api/movies"), null, null).j().findValuesAsText("id")).doesNotContain("" + y);
  }
  @Test void movieValidation() throws Exception { var r = movieReq("A"); r.put("durationMinutes", 0); assertThat(call(post("/api/admin/movies"), r, admin).s()).isEqualTo(400); r = movieReq(" "); assertThat(call(post("/api/admin/movies"), r, admin).s()).isEqualTo(400); }
  @Test void closedCinemaDisappearsAndStopsSelling() throws Exception {
    var c = cinemaReq(true); long id = call(post("/api/admin/cinemas"), c, admin).id(); assertThat(call(get("/api/cinemas/" + id), null, null).s()).isEqualTo(200);
    c.put("active", false); assertThat(call(put("/api/admin/cinemas/" + id), c, admin).s()).isEqualTo(200); assertThat(call(get("/api/cinemas/" + id), null, null).s()).isEqualTo(404);
    var d = cinemaReq(true); d.put("slug", c.get("slug")); assertThat(call(post("/api/admin/cinemas"), d, admin).s()).isEqualTo(409);
    d = cinemaReq(true); d.put("latitude", 10.5); assertThat(call(post("/api/admin/cinemas"), d, admin).s()).isEqualTo(400);
  }
  @Test void newHallIsSellableWithItsSeatTypes() throws Exception {
    R h = call(post("/api/admin/halls"), m("cinemaId", cinema, "name", "P9", "hallType", "2D", "rows", 2, "seatsPerRow", 3, "vipRows", List.of("B"), "coupleSeats", 2), admin);
    assertThat(h.j().path("capacity").asInt()).isEqualTo(8); hall = h.id(); show = far();
    Long vip = one("SELECT min(id) FROM seats WHERE hall_id=? AND seat_type='VIP'", hall); assertThat(hold(a, show, vip).total()).isEqualTo(100000);
    assertThat(call(post("/api/admin/halls"), m("cinemaId", 999999999L, "name", "P", "hallType", "2D", "rows", 1, "seatsPerRow", 1), admin).s()).isEqualTo(404);
  }
  @Test void changingSeatTypeDoesNotRepriceAnExistingHold() throws Exception { long x = held(a); call(put("/api/admin/seats/" + seats.get(0)), m("type", "VIP", "active", true), admin); assertThat(one("SELECT total FROM bookings WHERE id=?", x)).isEqualTo(200000); }
  @Test void concessionPriceIsSnapshottedAndDisabledItemIsRefused() throws Exception {
    R c = call(post("/api/admin/concessions"), m("name", "QA", "category", str("SELECT category FROM concessions LIMIT 1"), "price", 10000, "available", true), admin); long x = held(a);
    var items = m("items", List.of(m("concessionId", c.id(), "quantity", 2))); assertThat(call(put("/api/bookings/" + x + "/concessions"), items, a).total()).isEqualTo(220000);
    var upd = m("name", "QA", "category", c.j().path("category").asText(), "price", 50000, "available", false); assertThat(call(put("/api/admin/concessions/" + c.id()), upd, admin).s()).isEqualTo(200);
    assertThat(one("SELECT total FROM bookings WHERE id=?", x)).isEqualTo(220000); assertThat(call(put("/api/bookings/" + x + "/concessions"), items, a).s()).isEqualTo(400);
    upd.put("price", -1); assertThat(call(put("/api/admin/concessions/" + c.id()), upd, admin).s()).isEqualTo(400);
  }
  @Test void unusedShowtimeCanBeDeleted() throws Exception { assertThat(call(delete("/api/admin/showtimes/" + show), null, admin).s()).isBetween(200, 204); assertThat(hold(a, show, seats.get(0)).s()).isEqualTo(404); }
  @Test void staffAndCustomersCannotWrite() throws Exception { for (AppPrincipal p : List.of(a, staff)) for (String u : List.of("movies", "cinemas", "halls", "concessions", "showtimes")) assertThat(call(post("/api/admin/" + u), m(), p).s()).as(u).isEqualTo(403); }
  @Test @EnabledIf("cgv") void cgvVoucherCrud() throws Exception {
    var v = m("code", "qa" + System.nanoTime() % 1000000000, "title", "t", "kind", "FIXED", "value", 5000, "minOrder", 0, "perUserLimit", 1, "minTierRank", 1, "startsAt", Instant.now().minusSeconds(60).toString(), "endsAt", Instant.now().plusSeconds(9999).toString(), "isPublic", true, "active", true);
    assertThat(call(post("/api/admin/vouchers"), v, admin).s()).isEqualTo(201); assertThat(apply(a, held(a), (String) v.get("code")).total()).isEqualTo(195000);
    assertThat(call(post("/api/admin/vouchers"), v, admin).s()).isEqualTo(409);
    v.put("code", "qx1"); v.put("kind", "PERCENT"); v.put("value", 101); assertThat(call(post("/api/admin/vouchers"), v, admin).s()).isEqualTo(400);
    v.put("value", 5); v.put("endsAt", Instant.now().minusSeconds(999).toString()); assertThat(call(post("/api/admin/vouchers"), v, admin).s()).isEqualTo(400);
  }
  @Test @EnabledIf("lotte") void lotteVoucherAndPromotionCrud() throws Exception {
    String c = "QA" + System.nanoTime() % 1000000000; var v = m("code", c, "description", "t", "discountType", "AMOUNT", "discountValue", 5000, "minTotal", 0, "maxRedemptions", 5, "validUntil", LocalDate.now().plusDays(3).toString());
    long id = call(post("/api/admin/vouchers"), v, admin).id(); assertThat(call(post("/api/admin/vouchers"), v, admin).s()).isEqualTo(409); long x = held(a); assertThat(apply(a, x, c).total()).isEqualTo(195000);
    call(patch("/api/admin/vouchers/" + id + "/active"), m("active", false), admin); assertThat(apply(b, other(b), c).s()).isEqualTo(400);
    var p = m("slug", "qa-" + c.toLowerCase(), "title", "t", "summary", "s", "body", "b", "hue", 1, "startsOn", LocalDate.now().minusDays(1).toString(), "endsOn", LocalDate.now().plusDays(1).toString());
    long pid = call(post("/api/admin/promotions"), p, admin).id(); assertThat(call(get("/api/promotions/" + p.get("slug")), null, null).s()).isEqualTo(200);
    assertThat(call(delete("/api/admin/promotions/" + pid), null, admin).s()).isBetween(200, 204); assertThat(call(get("/api/promotions/" + p.get("slug")), null, null).s()).isEqualTo(404);
  }
}

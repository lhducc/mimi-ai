package com.sandbox.cinema;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=100000"})
@ActiveProfiles("embedded") @AutoConfigureMockMvc
class AnalyticsIntegrationTest extends BusinessRulesSupport {
  R report(String q) throws Exception { return call(get("/api/admin/analytics" + q), null, admin); }
  long v(R r, String k) { return r.j().path("totals").path(k).asLong(); }
  long row(R r, String list, String label) { long s = 0; for (var n : r.j().path(list)) if (n.path("label").asText().equals(label)) s += n.path("revenue").asLong(); return s; }
  long sum(R r, String list) { long s = 0; for (var n : r.j().path(list)) s += n.path("revenue").asLong(); return s; }

  @Test void onlyPaidBookingsCountAndARefundTakesThemOut() throws Exception {
    R r0 = report(""); long x = held(a);
    long combo = one("SELECT price FROM concessions WHERE id=(SELECT min(id) FROM concessions WHERE available)"); combo(x, 1);
    assertThat(v(report(""), "revenue")).isEqualTo(v(r0, "revenue"));
    pay(a, x); R r1 = report("");
    assertThat(v(r1, "ticketRevenue") - v(r0, "ticketRevenue")).isEqualTo(200000);
    assertThat(v(r1, "concessionRevenue") - v(r0, "concessionRevenue")).isEqualTo(combo);
    assertThat(v(r1, "revenue") - v(r0, "revenue")).isEqualTo(200000 + combo);
    assertThat(v(r1, "tickets") - v(r0, "tickets")).isEqualTo(2);
    assertThat(sum(r1, "byDay")).isEqualTo(v(r1, "revenue"));
    assertThat(sum(r1, "byHour")).isEqualTo(v(r1, "revenue"));
    refund(a, x); R r2 = report("");
    assertThat(v(r2, "revenue")).isEqualTo(v(r0, "revenue"));
    assertThat(r2.j().path("totals").path("refundRatePct").isNumber()).isTrue();
  }
  @Test void paymentMethods() throws Exception {
    R r0 = report(""); long x = held(a); result(order(x, 200000), "0"); pay(b, other(b)); R r1 = report("");
    assertThat(row(r1, "byPayment", "MoMo") - row(r0, "byPayment", "MoMo")).isEqualTo(200000);
    assertThat(sum(r1, "byPayment") - sum(r0, "byPayment")).isEqualTo(300000);
  }
  @Test void rangeAndRoles() throws Exception {
    assertThat(report("?from=2026-12-05&to=2026-12-01").s()).isEqualTo(400);
    assertThat(report("?from=2020-01-01&to=2026-12-01").s()).isEqualTo(400);
    assertThat(v(report("?from=2020-01-01&to=2020-01-02"), "revenue")).isZero();
    for (var p : List.of(a, staff)) assertThat(call(get("/api/admin/analytics"), null, p).s()).isEqualTo(403);
    assertThat(call(get("/api/admin/analytics"), null, null).s()).isEqualTo(401);
  }
  @Test void unfilteredPublicListIsBoundedButFilteredListsAreComplete() throws Exception {
    for (int i = 0; i < 510; i++) far();
    assertThat(call(get("/api/showtimes"), null, null).j().size()).isEqualTo(500);
    assertThat(call(get("/api/showtimes?cinemaId=" + cinema), null, null).j().size()).isEqualTo(511);
  }
}

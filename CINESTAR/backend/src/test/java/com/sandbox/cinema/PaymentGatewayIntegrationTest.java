package com.sandbox.cinema;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.junit.jupiter.api.*;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.*;

/** Simulator switched off (as in production) and MoMo replaced by a local stub: the real gateway is never called. */
@SpringBootTest(properties = {"app.embedded.data-dir=", "app.embedded.port=0", "app.rate-limit-per-minute=100000", "app.demo-payments.enabled=false"})
@ActiveProfiles("embedded") @AutoConfigureMockMvc
class PaymentGatewayIntegrationTest extends BusinessRulesSupport {
  static final Map<String, Integer> CODES = new ConcurrentHashMap<>();
  static final HttpServer MOMO;
  static {
    try { MOMO = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0); } catch (Exception e) { throw new IllegalStateException(e); }
    MOMO.createContext("/", ex -> {
      String in = new String(ex.getRequestBody().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
      String id = in.replaceAll("(?s).*\"orderId\":\"([^\"]+)\".*", "$1");
      String out = ex.getRequestURI().getPath().endsWith("/create") ? "{\"resultCode\":0,\"payUrl\":\"http://stub/pay\"}"
          : "{\"resultCode\":" + CODES.getOrDefault(id, 1000) + ",\"amount\":200000,\"transId\":9}";
      ex.sendResponseHeaders(200, out.length()); ex.getResponseBody().write(out.getBytes()); ex.close();
    });
    MOMO.start();
  }
  @DynamicPropertySource static void props(DynamicPropertyRegistry r) { r.add("app.momo.endpoint", () -> "http://127.0.0.1:" + MOMO.getAddress().getPort() + "/test-payment.momo.vn"); }

  R check(long x) throws Exception { return call(post("/api/payments/momo/" + x + "/check"), null, a); }

  @Test void f001_simulatorOffNeverConfirms() throws Exception {
    long x = held(a);
    for (var p : List.of(a, b, staff, admin)) assertThat(pay(p, x).s()).isEqualTo(404);
    assertThat(bst(x)).isEqualTo("PENDING_PAYMENT");
    assertThat(call(get("/api/demo-payments/config"), null, a).j().path("enabled").asBoolean(true)).isFalse();
  }
  @Test void createThenSignedCallbackConfirms() throws Exception {
    long x = held(a); R r = call(post("/api/payments/momo/" + x), null, a); assertThat(r.s()).isEqualTo(200);
    assertThat(call(post("/api/payments/momo/" + x), null, b).s()).isEqualTo(404);
    result(r.j().path("orderId").asText(), "0"); assertThat(bst(x)).isEqualTo("CONFIRMED");
  }
  @Test void f011_checkFindsAnOlderPaidAttempt() throws Exception {
    long x = held(a); String o = order(x, 200000), n = order(x, 200000);
    jdbc.update("UPDATE momo_orders SET created_at = now() - interval '2 min' WHERE order_id = ?", o);
    CODES.put(o, 0); assertThat(check(x).s()).isEqualTo(200);
    assertThat(bst(x)).isEqualTo("CONFIRMED"); assertThat(ost(o)).isEqualTo("PAID"); assertThat(ost(n)).isEqualTo("CREATED");
  }
  @Test void checkBothAttemptsPaidFlagsTheSecond() throws Exception {
    long x = held(a); String o = order(x, 200000), n = order(x, 200000); CODES.put(o, 0); CODES.put(n, 0); check(x);
    assertThat(List.of(ost(o), ost(n))).containsExactlyInAnyOrder("PAID", "NOT_APPLIED");
  }
  @Test void checkWaitingOrderStaysOpen() throws Exception { long x = held(a); String o = order(x, 200000); check(x); assertThat(ost(o)).isEqualTo("CREATED"); }
  @Test void checkOfSomeoneElsesBookingIsNotFound() throws Exception { assertThat(call(post("/api/payments/momo/" + held(a) + "/check"), null, b).s()).isEqualTo(404); }
}

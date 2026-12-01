package com.mimi.futa.payment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.futa.booking.BookingService;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.config.SandboxProps;
import com.mimi.futa.notification.WebhookService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Simulated MoMo wallet. The web page /thanh-toan/:paymentId calls simulate with the user's choice. */
@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {
  private final JdbcTemplate jdbc;
  private final BookingService bookings;
  private final SandboxProps props;
  private final ObjectMapper mapper;

  public PaymentController(JdbcTemplate jdbc, BookingService bookings, SandboxProps props, ObjectMapper mapper) {
    this.jdbc = jdbc;
    this.bookings = bookings;
    this.props = props;
    this.mapper = mapper;
  }

  @GetMapping("/{paymentId}")
  public Map<String, Object> get(@PathVariable String paymentId) {
    List<Map<String, Object>> r = jdbc.queryForList("select * from payment where id = ?", paymentId);
    if (r.isEmpty()) throw ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch " + paymentId + ".");
    return bookings.paymentJson(r.get(0));
  }

  @PostMapping("/{paymentId}/simulate")
  public Map<String, Object> simulate(@PathVariable String paymentId, @RequestBody(required = false) Map<String, Object> raw) {
    if (!props.paymentSimulation()) throw ApiException.forbidden("Thanh toán giả lập đang tắt.");
    String result = Body.of(raw).req("result").toUpperCase();
    return bookings.settle(paymentId, result, "MOMO_SIM");
  }

  /** Incoming payment result from a gateway. Body {"payment_id","result"} signed with HMAC-SHA256 in X-Futa-Signature. */
  @PostMapping("/webhooks")
  public Map<String, Object> webhook(@RequestBody String rawBody, @RequestHeader(name = "X-Futa-Signature", required = false) String sig) {
    String expected = WebhookService.hmacHex(props.webhookSecret(), rawBody.getBytes(StandardCharsets.UTF_8));
    String got = sig == null ? "" : sig.replaceFirst("^sha256=", "").trim().toLowerCase();
    if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), got.getBytes(StandardCharsets.UTF_8))) {
      throw new ApiException(401, "INVALID_SIGNATURE", "Invalid signature", "Chữ ký webhook không hợp lệ.");
    }
    Body b;
    try {
      @SuppressWarnings("unchecked") Map<String, Object> m = mapper.readValue(rawBody, Map.class);
      b = Body.of(m);
    } catch (Exception e) {
      throw ApiException.bad("BAD_REQUEST", "Body không phải JSON hợp lệ.");
    }
    return bookings.settle(b.req("payment_id"), b.req("result").toUpperCase(), "WEBHOOK");
  }
}

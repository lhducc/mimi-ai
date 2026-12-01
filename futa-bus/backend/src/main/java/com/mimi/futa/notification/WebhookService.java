package com.mimi.futa.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.futa.common.U;
import com.mimi.futa.config.SandboxProps;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Outbound webhooks for MiMi. publish() queues one row per active endpoint; the scheduled job delivers
 * them with an HMAC-SHA256 signature (X-Futa-Signature) and retries failures up to 3 more times.
 */
@Service
public class WebhookService {
  private static final Logger log = LoggerFactory.getLogger(WebhookService.class);
  private static final int MAX_ATTEMPTS = 4; // first try + 3 retries
  private static final long[] BACKOFF_SECONDS = {10, 30, 90};

  private final JdbcTemplate jdbc;
  private final SandboxProps props;
  private final ObjectMapper mapper;
  private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();

  public WebhookService(JdbcTemplate jdbc, SandboxProps props, ObjectMapper mapper) {
    this.jdbc = jdbc;
    this.props = props;
    this.mapper = mapper;
  }

  public static String hmacHex(String secret, byte[] body) {
    try {
      Mac mac = Mac.getInstance("HmacSHA256");
      mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
      return HexFormat.of().formatHex(mac.doFinal(body));
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  /** Queue a booking-related event. */
  public void publishBooking(String event, String bookingCode) {
    List<Map<String, Object>> rows = jdbc.queryForList(
        "select b.status, b.payment_status, b.trip_id, t.depart_at from booking b join trip t on t.id = b.trip_id where b.code = ?", bookingCode);
    if (rows.isEmpty()) return;
    Map<String, Object> r = rows.get(0);
    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("event", event);
    payload.put("booking_code", bookingCode);
    payload.put("status", U.s(r.get("status")));
    payload.put("payment_status", U.s(r.get("payment_status")));
    payload.put("trip", U.m("id", U.s(r.get("trip_id")), "depart_at", U.iso(r.get("depart_at"))));
    payload.put("occurred_at", U.iso(U.now()));
    enqueue(event, payload);
  }

  public void publishAll(String bookingCode, String... events) {
    for (String e : events) publishBooking(e, bookingCode);
  }

  private void enqueue(String event, Map<String, Object> payload) {
    String json;
    try {
      json = mapper.writeValueAsString(payload);
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
    for (Map<String, Object> ep : jdbc.queryForList("select * from webhook_endpoint where is_active = true")) {
      List<String> only = U.csv(ep.get("events"));
      if (!only.isEmpty() && !only.contains(event)) continue;
      jdbc.update("insert into webhook_delivery(id,endpoint_id,url,event,payload,status,attempts,next_attempt_at,created_at) "
          + "values(?,?,?,?,?,'PENDING',0,?,?)", U.id("wd"), ep.get("id"), ep.get("url"), event, json, U.ts(U.now()), U.ts(U.now()));
    }
  }

  @Scheduled(fixedDelay = 3_000, initialDelay = 15_000)
  public void deliverDue() {
    List<Map<String, Object>> due = jdbc.queryForList(
        "select * from webhook_delivery where status in ('PENDING','RETRY') and next_attempt_at <= ? order by created_at limit 20", U.ts(U.now()));
    for (Map<String, Object> d : due) deliver(d);
  }

  private void deliver(Map<String, Object> d) {
    String id = U.s(d.get("id"));
    int attempts = U.i(d.get("attempts")) + 1;
    Integer code = null;
    String error = null;
    try {
      byte[] body = U.s(d.get("payload")).getBytes(StandardCharsets.UTF_8);
      HttpRequest req = HttpRequest.newBuilder(URI.create(U.s(d.get("url")))).timeout(Duration.ofSeconds(6))
          .header("Content-Type", "application/json")
          .header("X-Futa-Signature", hmacHex(props.webhookSecret(), body))
          .header("X-Futa-Event", U.s(d.get("event")))
          .POST(HttpRequest.BodyPublishers.ofByteArray(body)).build();
      HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
      code = res.statusCode();
      if (code < 200 || code >= 300) error = "HTTP " + code;
    } catch (Exception e) {
      error = e.getClass().getSimpleName() + ": " + String.valueOf(e.getMessage());
    }
    if (error == null) {
      jdbc.update("update webhook_delivery set status='DELIVERED', http_status=?, attempts=?, last_error=null, delivered_at=? where id=?",
          code, attempts, U.ts(U.now()), id);
    } else if (attempts >= MAX_ATTEMPTS) {
      log.warn("Webhook {} to {} failed permanently: {}", d.get("event"), d.get("url"), error);
      jdbc.update("update webhook_delivery set status='FAILED', http_status=?, attempts=?, last_error=? where id=?",
          code, attempts, trunc(error), id);
    } else {
      jdbc.update("update webhook_delivery set status='RETRY', http_status=?, attempts=?, last_error=?, next_attempt_at=? where id=?",
          code, attempts, trunc(error), U.ts(U.now().plusSeconds(BACKOFF_SECONDS[attempts - 1])), id);
    }
  }

  private static String trunc(String s) {
    return s.length() > 480 ? s.substring(0, 480) : s;
  }
}

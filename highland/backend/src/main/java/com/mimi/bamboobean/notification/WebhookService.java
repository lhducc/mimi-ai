package com.mimi.bamboobean.notification;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.config.SandboxProperties;

import jakarta.annotation.PreDestroy;

/**
 * Goi webhook ra doi tac (MiMi) de MiMi chu dong nhan cho nguoi dung. Body JSON duoc ky HMAC-SHA256 (hex) trong header
 * X-Signature. Thu lai {@code webhook-retries} lan sau lan dau that bai, cach nhau {@code webhook-retry-delay-ms};
 * moi lan goi ghi mot dong trong {@code webhook_delivery}. Khong cau hinh URL thi bo qua (chi ghi log).
 * Viec gui chay ngoai transaction (sau commit) tren luong rieng, khong lam cham/vo luong dat don.
 */
@Service
public class WebhookService {

    private static final Logger log = LoggerFactory.getLogger(WebhookService.class);
    private static final int PAYLOAD_COLUMN_MAX = 4000;
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(5);

    private final SandboxProperties props;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(REQUEST_TIMEOUT).build();
    private final ExecutorService executor = Executors.newFixedThreadPool(2, r -> {
        Thread t = new Thread(r, "partner-webhook");
        t.setDaemon(true);
        return t;
    });

    public WebhookService(SandboxProperties props, JdbcTemplate jdbc, ObjectMapper mapper) {
        this.props = props;
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @PreDestroy
    void shutdown() {
        executor.shutdown();
    }

    /** Dat lich gui mot su kien don hang. Goi trong transaction thi chi gui sau khi commit. */
    public void publish(String event, UUID orderId, String orderCode, String status, String paymentStatus,
            Instant occurredAt, Map<String, Object> data) {
        SandboxProperties.Partner partner = props.partner();
        String url = partner == null ? null : partner.webhookUrl();
        if (url == null || url.isBlank()) {
            log.info("operation=webhook_skipped reason=not_configured event={} order_code={}", event, orderCode);
            return;
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("event", event);
        body.put("order_id", orderId);
        body.put("order_code", orderCode);
        body.put("status", status);
        body.put("payment_status", paymentStatus);
        body.put("occurred_at", occurredAt.toString());
        body.put("data", data == null ? Map.of() : data);
        String json;
        try {
            json = mapper.writeValueAsString(body);
        } catch (JsonProcessingException e) {
            log.warn("operation=webhook_skipped reason=serialize_failed event={} error={}", event, e.getMessage());
            return;
        }
        Runnable task = () -> {
            try {
                deliver(url, partner.webhookSecret(), event, orderId, orderCode, json, partner.webhookRetries(),
                        partner.webhookRetryDelayMs());
            } catch (RuntimeException e) {
                log.warn("operation=webhook_failed event={} order_code={} error={}", event, orderCode, e.toString());
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    executor.execute(task);
                }
            });
        } else {
            executor.execute(task);
        }
    }

    /**
     * Gui dong bo (co thu lai) va ghi nhat ky. Tra ve id dong webhook_delivery. Cong khai de test goi truc tiep
     * voi mot server gia cuc bo.
     */
    public long deliver(String url, String secret, String event, UUID orderId, String orderCode, String body,
            int retries, long retryDelayMs) {
        long id = insertRow(event, orderId, orderCode, url, body);
        int maxAttempts = Math.max(0, retries) + 1;
        Integer lastStatus = null;
        String lastError = null;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            lastStatus = null;
            lastError = null;
            try {
                HttpRequest.Builder rb = HttpRequest.newBuilder(URI.create(url)).timeout(REQUEST_TIMEOUT)
                        .header("Content-Type", "application/json; charset=UTF-8")
                        .header("X-Webhook-Event", event)
                        .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8));
                if (secret != null && !secret.isBlank()) {
                    rb.header("X-Signature", sign(body, secret));
                }
                HttpResponse<Void> res = client.send(rb.build(), HttpResponse.BodyHandlers.discarding());
                lastStatus = res.statusCode();
                if (lastStatus >= 200 && lastStatus < 300) {
                    finish(id, "SUCCESS", attempt, lastStatus, null);
                    log.info("operation=webhook_delivered event={} order_code={} attempts={}", event, orderCode, attempt);
                    return id;
                }
                lastError = "HTTP " + lastStatus;
            } catch (java.io.IOException | IllegalArgumentException e) {
                lastError = e.getClass().getSimpleName() + ": " + e.getMessage();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                lastError = "interrupted";
                finish(id, "FAILED", attempt, lastStatus, lastError);
                return id;
            }
            boolean last = attempt == maxAttempts;
            finish(id, last ? "FAILED" : "RETRYING", attempt, lastStatus, lastError);
            if (!last) {
                try {
                    Thread.sleep(Math.max(0, retryDelayMs));
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    finish(id, "FAILED", attempt, lastStatus, "interrupted");
                    return id;
                }
            }
        }
        log.warn("operation=webhook_gave_up event={} order_code={} attempts={} error={}", event, orderCode, maxAttempts,
                lastError);
        return id;
    }

    /** HMAC-SHA256(body, secret) dang hex thuong. */
    public static String sign(String body, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return java.util.HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Nhat ky gui webhook moi nhat truoc (cho admin). */
    public List<Map<String, Object>> recent(int limit) {
        int n = Math.min(Math.max(limit, 1), 200);
        return jdbc.query("SELECT id, event, order_id, order_code, url, payload, status, attempts, last_http_status,"
                + " last_error, created_at, completed_at FROM webhook_delivery ORDER BY id DESC LIMIT " + n,
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getLong("id"));
                    m.put("event", rs.getString("event"));
                    m.put("order_id", Jx.uuid(rs, "order_id"));
                    m.put("order_code", rs.getString("order_code"));
                    m.put("url", rs.getString("url"));
                    m.put("payload", rs.getString("payload"));
                    m.put("status", rs.getString("status"));
                    m.put("attempts", rs.getInt("attempts"));
                    m.put("last_http_status", Jx.integer(rs, "last_http_status"));
                    m.put("last_error", rs.getString("last_error"));
                    m.put("created_at", Jx.inst(rs, "created_at"));
                    m.put("completed_at", Jx.inst(rs, "completed_at"));
                    return m;
                });
    }

    private long insertRow(String event, UUID orderId, String orderCode, String url, String body) {
        org.springframework.jdbc.support.GeneratedKeyHolder keys = new org.springframework.jdbc.support.GeneratedKeyHolder();
        String payload = body.length() > PAYLOAD_COLUMN_MAX ? body.substring(0, PAYLOAD_COLUMN_MAX) : body;
        jdbc.update(con -> {
            var ps = con.prepareStatement("INSERT INTO webhook_delivery (event, order_id, order_code, url, payload,"
                    + " status, attempts, created_at) VALUES (?,?,?,?,?,'PENDING',0,?)", new String[] { "id" });
            ps.setString(1, event);
            ps.setObject(2, orderId);
            ps.setString(3, orderCode);
            ps.setString(4, url.length() > 500 ? url.substring(0, 500) : url);
            ps.setString(5, payload);
            ps.setObject(6, Jx.ts(Instant.now()));
            return ps;
        }, keys);
        return keys.getKey().longValue();
    }

    private void finish(long id, String status, int attempts, Integer httpStatus, String error) {
        boolean done = status.equals("SUCCESS") || status.equals("FAILED");
        jdbc.update("UPDATE webhook_delivery SET status = ?, attempts = ?, last_http_status = ?, last_error = ?,"
                + " completed_at = ? WHERE id = ?", status, attempts, httpStatus,
                error == null ? null : (error.length() > 500 ? error.substring(0, 500) : error),
                done ? Jx.ts(Instant.now()) : null, id);
    }
}

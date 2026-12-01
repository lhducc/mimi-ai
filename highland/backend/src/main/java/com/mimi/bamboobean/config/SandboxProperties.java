package com.mimi.bamboobean.config;

import java.time.ZoneId;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "sandbox")
public record SandboxProperties(
        String adminKey,
        List<String> corsAllowedOrigins,
        String frontendBaseUrl,
        String timezone,
        boolean seedOnStartup,
        String uploadsDir,
        Ordering ordering,
        Payment payment,
        Delivery delivery,
        Progress progress,
        Routing routing,
        Partner partner) {

    /**
     * Webhook goi ra doi tac (MiMi). url rong = tat (chi ghi log). retries = so lan thu lai sau lan dau that bai,
     * retryDelayMs = khoang cach giua cac lan.
     */
    public record Partner(String webhookUrl, String webhookSecret, int webhookRetries, long webhookRetryDelayMs) {
    }

    /** Dinh tuyen duong that (OSRM). enabled=false thi luon dung du phong haversine x 1.3. */
    public record Routing(String url, boolean enabled, int timeoutMs) {
    }

    /** scheduledLeadMinutes: don hen gio chi vao man hinh quan / tu day truoc scheduled_at chung nay phut. */
    public record Ordering(boolean enforceOpeningHours, int paymentWindowMinutes, int scheduledLeadMinutes) {
    }

    public record Payment(boolean simulationEnabled, int expiryMinutes) {
    }

    public record Delivery(long baseFee, double baseDistanceKm, long feePerExtraKm, double maxDistanceKm) {
    }

    public record Progress(boolean autoAdvance, int stepSeconds) {
    }

    public ZoneId zoneId() {
        return ZoneId.of(timezone);
    }
}

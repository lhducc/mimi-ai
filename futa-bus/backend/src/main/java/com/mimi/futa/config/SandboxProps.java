package com.mimi.futa.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Binds the `sandbox.*` block of application.yml. */
@ConfigurationProperties(prefix = "sandbox")
public record SandboxProps(
    String adminKey,
    String corsOrigins,
    String frontendUrl,
    int seatHoldSeconds,
    int bookingExpireSeconds,
    int progressStepSeconds,
    boolean paymentSimulation,
    boolean autoAdvance,
    String uploadsDir,
    String osrmBaseUrl,
    String webhookSecret) {}

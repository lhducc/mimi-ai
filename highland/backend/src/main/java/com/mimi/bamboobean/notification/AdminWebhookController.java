package com.mimi.bamboobean.notification;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/admin/webhook-deliveries")
@Tag(name = "Admin - partner webhook", description = "Nhat ky goi webhook ra MiMi (SANDBOX_PARTNER_WEBHOOK_URL).")
@SecurityRequirement(name = "adminKey")
@SecurityRequirement(name = "bearerAuth")
public class AdminWebhookController {

    private final WebhookService webhooks;

    public AdminWebhookController(WebhookService webhooks) {
        this.webhooks = webhooks;
    }

    @GetMapping
    @Operation(summary = "Nhat ky webhook moi nhat truoc",
            description = "status: SUCCESS | RETRYING | FAILED | PENDING; attempts = so lan da goi (toi da 1 + webhook-retries).")
    public List<Map<String, Object>> list(@RequestParam(defaultValue = "50") int limit) {
        return webhooks.recent(limit);
    }
}

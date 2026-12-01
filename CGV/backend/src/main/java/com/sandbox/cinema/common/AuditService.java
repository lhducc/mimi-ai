package com.sandbox.cinema.common;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class AuditService {
    private final JdbcTemplate jdbc;

    public AuditService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public void record(Long actorId, String action, String entity, Long entityId, String details) {
        String d = details == null ? null : details.substring(0, Math.min(details.length(), 500));
        jdbc.update("INSERT INTO audit_logs(actor_id, action, entity, entity_id, details) VALUES (?,?,?,?,?)",
                actorId, action, entity, entityId, d);
    }
}

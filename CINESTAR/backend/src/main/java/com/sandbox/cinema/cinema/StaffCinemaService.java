package com.sandbox.cinema.cinema;

import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.common.AuditService;
import com.sandbox.cinema.security.AppPrincipal;
import com.sandbox.cinema.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** F-014 / MR-05: Staff cinema scope enforcement and admin assignment endpoints. */
@RestController
public class StaffCinemaService {
    private final JdbcTemplate jdbc;
    private final AuditService audit;

    public StaffCinemaService(JdbcTemplate jdbc, AuditService audit) {
        this.jdbc = jdbc;
        this.audit = audit;
    }

    public boolean canAccessCinema(AppPrincipal p, long cinemaId) {
        if (p == null) return false;
        if (p.role() == User.Role.ADMIN) return true;
        if (p.role() != User.Role.STAFF) return false;
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM staff_cinemas WHERE staff_id = ? AND cinema_id = ? AND status = 'ACTIVE'",
                Integer.class, p.id(), cinemaId);
        return n != null && n > 0;
    }

    public void requireAccess(AppPrincipal p, long cinemaId) {
        if (!canAccessCinema(p, cinemaId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "STAFF_CINEMA_FORBIDDEN", "Nhân viên chưa được phân công phụ trách rạp này");
        }
    }

    public List<Long> assignedCinemaIds(AppPrincipal p) {
        if (p == null || p.role() != User.Role.STAFF) return List.of();
        return jdbc.queryForList("SELECT cinema_id FROM staff_cinemas WHERE staff_id = ? AND status = 'ACTIVE' ORDER BY cinema_id", Long.class, p.id());
    }

    public record AssignRequest(@NotNull Long staffId, @NotNull Long cinemaId) {}

    @GetMapping("/api/admin/staff-cinemas")
    public List<Map<String, Object>> list() {
        return jdbc.queryForList("""
            SELECT sc.id, sc.staff_id AS "staffId", u.email AS "staffEmail", u.full_name AS "staffName",
                   sc.cinema_id AS "cinemaId", c.name AS "cinemaName", sc.status, sc.assigned_at AS "assignedAt"
            FROM staff_cinemas sc JOIN users u ON u.id = sc.staff_id JOIN cinemas c ON c.id = sc.cinema_id
            ORDER BY sc.id DESC
            """);
    }

    @PostMapping("/api/admin/staff-cinemas")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> assign(@Valid @RequestBody AssignRequest r, @AuthenticationPrincipal AppPrincipal admin) {
        List<String> role = jdbc.queryForList("SELECT role FROM users WHERE id = ?", String.class, r.staffId());
        if (role.isEmpty()) throw ApiException.notFound("Nhân viên");
        if (!"STAFF".equals(role.get(0))) throw ApiException.badRequest("NOT_STAFF", "Người dùng không có vai trò STAFF");
        Integer c = jdbc.queryForObject("SELECT count(*) FROM cinemas WHERE id = ?", Integer.class, r.cinemaId());
        if (c == null || c == 0) throw ApiException.notFound("Rạp");
        Long id = jdbc.queryForObject("""
            INSERT INTO staff_cinemas(staff_id, cinema_id, assigned_by, status) VALUES (?,?,?,'ACTIVE')
            ON CONFLICT (staff_id, cinema_id) DO UPDATE SET status = 'ACTIVE', assigned_by = EXCLUDED.assigned_by, assigned_at = now()
            RETURNING id
            """, Long.class, r.staffId(), r.cinemaId(), admin.id());
        audit.record(admin.id(), "STAFF_CINEMA_ASSIGN", "staff_cinema", id, "staff=" + r.staffId() + ",cinema=" + r.cinemaId());
        return Map.of("id", id, "staffId", r.staffId(), "cinemaId", r.cinemaId(), "status", "ACTIVE");
    }

    @DeleteMapping("/api/admin/staff-cinemas/{staffId}/{cinemaId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void revoke(@PathVariable Long staffId, @PathVariable Long cinemaId, @AuthenticationPrincipal AppPrincipal admin) {
        int n = jdbc.update("UPDATE staff_cinemas SET status = 'REVOKED' WHERE staff_id = ? AND cinema_id = ? AND status = 'ACTIVE'", staffId, cinemaId);
        if (n == 0) throw ApiException.notFound("Phân công rạp");
        audit.record(admin.id(), "STAFF_CINEMA_REVOKE", "staff_cinema", staffId, "cinema=" + cinemaId);
    }
}

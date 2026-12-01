package com.mimi.bamboobean.admin;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AppUser.Role;
import com.mimi.bamboobean.auth.AuthService;
import com.mimi.bamboobean.catalog.CatalogService;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;
import com.mimi.bamboobean.store.StoreDutyService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Quan ly tai khoan quan (vai tro STORE): danh sach, tao, doi mat khau / cua hang, bat-tat, xoa. */
@RestController
@RequestMapping("/api/v1/admin/store-accounts")
@Tag(name = "Admin - store accounts", description = "Tai khoan quan (STORE) gan voi cua hang. Can Bearer ADMIN hoac X-Admin-Key.")
@SecurityRequirement(name = "adminKey")
@SecurityRequirement(name = "bearerAuth")
@Transactional
public class AdminStoreAccountController {

    private static final String SQL = "SELECT u.id, u.name, u.phone, u.active, u.created_at, u.store_id, s.name AS store_name,"
            + " d.on_duty, d.last_seen_at FROM app_user u JOIN store s ON s.id = u.store_id"
            + " LEFT JOIN store_duty d ON d.store_id = u.store_id WHERE u.role = 'STORE'";

    private final JdbcTemplate jdbc;
    private final AuthService auth;
    private final CatalogService catalog;
    private final StoreDutyService duty;

    public AdminStoreAccountController(JdbcTemplate jdbc, AuthService auth, CatalogService catalog,
            StoreDutyService duty) {
        this.jdbc = jdbc;
        this.auth = auth;
        this.catalog = catalog;
        this.duty = duty;
    }

    @GetMapping
    @Operation(summary = "Danh sach tai khoan quan",
            description = "Moi dong: id, name, phone, active, store {id, name}, on_duty (hieu luc), last_seen_at (lan goi cuoi), created_at.")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> list() {
        return jdbc.query(SQL + " ORDER BY u.phone", (rs, i) -> row(rs));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tao tai khoan quan", description = "Body {name, phone, password (>= 6), store_id}. 409 PHONE_TAKEN neu trung so.")
    public Map<String, Object> create(@RequestBody JsonNode b) {
        String name = text(b, "name");
        String phone = text(b, "phone");
        String password = text(b, "password");
        String storeId = text(b, "store_id");
        if (name == null || phone == null || password == null || password.length() < 6 || storeId == null) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Can name, phone, password (>= 6 ky tu), store_id.");
        }
        catalog.requireStore(storeId);
        AppUser u = auth.createUser(name, AuthService.normalizePhone(phone), null, password, Role.STORE, null, storeId);
        return one(u.id());
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Sua tai khoan quan",
            description = "Body tuy chon: name, phone, password, store_id, active, on_duty (bat/tat truc cua hang cua tai khoan).")
    public Map<String, Object> patch(@PathVariable UUID id, @RequestBody JsonNode b) {
        one(id);
        if (text(b, "name") != null) {
            jdbc.update("UPDATE app_user SET name = ? WHERE id = ?", text(b, "name"), id);
        }
        if (text(b, "phone") != null) {
            try {
                jdbc.update("UPDATE app_user SET phone = ? WHERE id = ?", AuthService.normalizePhone(text(b, "phone")), id);
            } catch (org.springframework.dao.DuplicateKeyException e) {
                throw ApiException.conflict("PHONE_TAKEN", "So dien thoai da duoc dang ky.");
            }
        }
        if (text(b, "password") != null) {
            if (text(b, "password").length() < 6) {
                throw ApiException.badRequest("VALIDATION_ERROR", "Mat khau toi thieu 6 ky tu.");
            }
            auth.setPassword(id, text(b, "password"));
        }
        if (text(b, "store_id") != null) {
            catalog.requireStore(text(b, "store_id"));
            jdbc.update("UPDATE app_user SET store_id = ? WHERE id = ?", text(b, "store_id"), id);
            jdbc.update("DELETE FROM auth_session WHERE user_id = ?", id);
        }
        if (b.has("active") && b.get("active").isBoolean()) {
            jdbc.update("UPDATE app_user SET active = ? WHERE id = ?", b.get("active").asBoolean(), id);
            if (!b.get("active").asBoolean()) {
                jdbc.update("DELETE FROM auth_session WHERE user_id = ?", id);
            }
        }
        if (b.has("on_duty") && b.get("on_duty").isBoolean()) {
            @SuppressWarnings("unchecked")
            String storeId = (String) ((Map<String, Object>) one(id).get("store")).get("id");
            duty.setOnDuty(storeId, b.get("on_duty").asBoolean());
        }
        return one(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        one(id);
        jdbc.update("DELETE FROM auth_session WHERE user_id = ?", id);
        jdbc.update("DELETE FROM app_user WHERE id = ?", id);
    }

    private Map<String, Object> one(UUID id) {
        return jdbc.query(SQL + " AND u.id = ?", (rs, i) -> row(rs), id).stream().findFirst()
                .orElseThrow(() -> ApiException.notFound("STORE_ACCOUNT_NOT_FOUND", "Khong tim thay tai khoan quan."));
    }

    private Map<String, Object> row(java.sql.ResultSet rs) throws java.sql.SQLException {
        String storeId = rs.getString("store_id");
        Map<String, Object> store = new LinkedHashMap<>();
        store.put("id", storeId);
        store.put("name", rs.getString("store_name"));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", Jx.uuid(rs, "id"));
        m.put("name", rs.getString("name"));
        m.put("phone", rs.getString("phone"));
        m.put("active", rs.getBoolean("active"));
        m.put("store", store);
        m.put("on_duty", duty.isOnDuty(storeId));
        m.put("last_seen_at", Jx.inst(rs, "last_seen_at"));
        m.put("created_at", Jx.inst(rs, "created_at"));
        return m;
    }

    private static String text(JsonNode b, String f) {
        JsonNode n = b.get(f);
        return n == null || n.isNull() || n.asText().isBlank() ? null : n.asText().trim();
    }
}

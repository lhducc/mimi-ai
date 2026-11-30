package com.mimi.bamboobean.me;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Jx;

@Service
@Transactional
public class AddressService {

    public record AddressDto(UUID id, String label, String addressLine, double latitude, double longitude,
            String receiverName, String receiverPhone, String note, boolean isDefault) {
    }

    private static final RowMapper<AddressDto> MAPPER = (rs, i) -> new AddressDto(Jx.uuid(rs, "id"),
            rs.getString("label"), rs.getString("address_line"), rs.getDouble("latitude"), rs.getDouble("longitude"),
            rs.getString("receiver_name"), rs.getString("receiver_phone"), rs.getString("note"),
            rs.getBoolean("is_default"));

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public AddressService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<AddressDto> list(UUID userId) {
        return jdbc.query("SELECT * FROM user_address WHERE user_id = ? ORDER BY is_default DESC, created_at", MAPPER,
                userId);
    }

    public AddressDto create(UUID userId, JsonNode b) {
        String label = text(b, "label");
        String line = text(b, "address_line");
        Double lat = num(b, "latitude");
        Double lng = num(b, "longitude");
        if (label == null || line == null || lat == null || lng == null) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Can label, address_line, latitude, longitude.");
        }
        checkCoords(lat, lng);
        boolean first = list(userId).isEmpty();
        boolean def = first || b.path("is_default").asBoolean(false);
        UUID id = UUID.randomUUID();
        if (def) {
            jdbc.update("UPDATE user_address SET is_default = FALSE WHERE user_id = ?", userId);
        }
        jdbc.update("INSERT INTO user_address (id, user_id, label, address_line, latitude, longitude, receiver_name,"
                + " receiver_phone, note, is_default, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)", id, userId,
                label, line, lat, lng, text(b, "receiver_name"), text(b, "receiver_phone"), text(b, "note"), def,
                Jx.ts(clock.instant()));
        return find(userId, id);
    }

    public AddressDto update(UUID userId, UUID id, JsonNode b) {
        AddressDto cur = find(userId, id);
        String label = b.has("label") ? text(b, "label") : cur.label();
        String line = b.has("address_line") ? text(b, "address_line") : cur.addressLine();
        double lat = b.has("latitude") && !b.get("latitude").isNull() ? b.get("latitude").asDouble() : cur.latitude();
        double lng = b.has("longitude") && !b.get("longitude").isNull() ? b.get("longitude").asDouble() : cur.longitude();
        if (label == null || line == null) {
            throw ApiException.badRequest("VALIDATION_ERROR", "label va address_line khong duoc rong.");
        }
        checkCoords(lat, lng);
        if (b.path("is_default").asBoolean(false)) {
            jdbc.update("UPDATE user_address SET is_default = FALSE WHERE user_id = ?", userId);
        }
        boolean def = b.has("is_default") ? b.get("is_default").asBoolean() || false : cur.isDefault();
        if (b.has("is_default") && !b.get("is_default").asBoolean() && cur.isDefault()) {
            def = true; // luon phai co mot dia chi mac dinh
        }
        jdbc.update("UPDATE user_address SET label = ?, address_line = ?, latitude = ?, longitude = ?,"
                + " receiver_name = ?, receiver_phone = ?, note = ?, is_default = ? WHERE id = ? AND user_id = ?",
                label, line, lat, lng, b.has("receiver_name") ? text(b, "receiver_name") : cur.receiverName(),
                b.has("receiver_phone") ? text(b, "receiver_phone") : cur.receiverPhone(),
                b.has("note") ? text(b, "note") : cur.note(), def, id, userId);
        return find(userId, id);
    }

    public void delete(UUID userId, UUID id) {
        AddressDto cur = find(userId, id);
        jdbc.update("DELETE FROM user_address WHERE id = ? AND user_id = ?", id, userId);
        if (cur.isDefault()) {
            jdbc.update("UPDATE user_address SET is_default = TRUE WHERE id = (SELECT id FROM user_address"
                    + " WHERE user_id = ? ORDER BY created_at FETCH FIRST 1 ROWS ONLY)", userId);
        }
    }

    private AddressDto find(UUID userId, UUID id) {
        return jdbc.query("SELECT * FROM user_address WHERE id = ? AND user_id = ?", MAPPER, id, userId).stream()
                .findFirst().orElseThrow(() -> ApiException.notFound("ADDRESS_NOT_FOUND", "Khong tim thay dia chi."));
    }

    private static void checkCoords(double lat, double lng) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Toa do khong hop le.");
        }
    }

    private static String text(JsonNode b, String f) {
        JsonNode n = b.get(f);
        if (n == null || n.isNull() || n.asText().isBlank()) {
            return null;
        }
        String s = n.asText().trim();
        if (s.length() > 500) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Truong '" + f + "' qua dai.");
        }
        return s;
    }

    private static Double num(JsonNode b, String f) {
        JsonNode n = b.get(f);
        return n == null || !n.isNumber() ? null : n.asDouble();
    }
}

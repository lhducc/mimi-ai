package com.mimi.bamboobean.settings;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.config.SandboxProperties;

/** Cau hinh giao hang / thanh toan luu trong bang app_setting (mac dinh lay tu application.yml). */
@Service
public class SettingsService {

    public static final List<String> KEYS = List.of("delivery_base_fee", "delivery_base_km",
            "delivery_extra_fee_per_km", "delivery_max_km", "payment_expiry_minutes", "shipper_base_pay",
            "shipper_pay_per_km");

    private final JdbcTemplate jdbc;
    private final SandboxProperties props;

    public SettingsService(JdbcTemplate jdbc, SandboxProperties props) {
        this.jdbc = jdbc;
        this.props = props;
    }

    public Map<String, Number> defaults() {
        Map<String, Number> m = new LinkedHashMap<>();
        m.put("delivery_base_fee", props.delivery().baseFee());
        m.put("delivery_base_km", props.delivery().baseDistanceKm());
        m.put("delivery_extra_fee_per_km", props.delivery().feePerExtraKm());
        m.put("delivery_max_km", props.delivery().maxDistanceKm());
        m.put("payment_expiry_minutes", props.ordering().paymentWindowMinutes());
        m.put("shipper_base_pay", 15000L);
        m.put("shipper_pay_per_km", 3000L);
        return m;
    }

    public Map<String, Number> all() {
        Map<String, Number> result = defaults();
        jdbc.query("SELECT setting_key, setting_value FROM app_setting", rs -> {
            String k = rs.getString(1);
            if (result.containsKey(k)) {
                result.put(k, parse(rs.getString(2)));
            }
        });
        return result;
    }

    public double num(String key) {
        return all().get(key).doubleValue();
    }

    public long lng(String key) {
        return all().get(key).longValue();
    }

    public Map<String, Number> update(Map<String, Object> changes) {
        for (Map.Entry<String, Object> e : changes.entrySet()) {
            if (!KEYS.contains(e.getKey())) {
                throw ApiException.badRequest("UNKNOWN_SETTING", "Khong co cau hinh '" + e.getKey() + "'.");
            }
            double v;
            try {
                v = Double.parseDouble(String.valueOf(e.getValue()));
            } catch (NumberFormatException ex) {
                throw ApiException.badRequest("INVALID_SETTING", "Gia tri '" + e.getKey() + "' phai la so.");
            }
            if (v < 0 || (v == 0 && (e.getKey().equals("delivery_max_km") || e.getKey().equals("payment_expiry_minutes")))) {
                throw ApiException.badRequest("INVALID_SETTING", "Gia tri '" + e.getKey() + "' khong hop le.");
            }
            String text = v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v);
            int n = jdbc.update("UPDATE app_setting SET setting_value = ? WHERE setting_key = ?", text, e.getKey());
            if (n == 0) {
                jdbc.update("INSERT INTO app_setting (setting_key, setting_value) VALUES (?, ?)", e.getKey(), text);
            }
        }
        return all();
    }

    /** Dat lai mac dinh (dung khi reset demo). */
    public void resetDefaults() {
        jdbc.update("DELETE FROM app_setting");
        defaults().forEach((k, v) -> jdbc.update("INSERT INTO app_setting (setting_key, setting_value) VALUES (?, ?)",
                k, v.doubleValue() == Math.rint(v.doubleValue()) ? String.valueOf(v.longValue()) : v.toString()));
    }

    private static Number parse(String s) {
        double d = Double.parseDouble(s);
        return d == Math.rint(d) ? (Number) (long) d : (Number) d;
    }
}

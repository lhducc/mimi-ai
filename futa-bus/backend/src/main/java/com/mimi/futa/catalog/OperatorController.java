package com.mimi.futa.catalog;

import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Bus operators (nha xe), their reviews, and the amenity dictionary with Vietnamese labels and icons. */
@RestController
@RequestMapping("/api/v1/bus")
public class OperatorController {
  /** code, label, icon: the order and wording of the real app. */
  private static final String[][] AMENITIES = {
      {"curtain", "Rèm kéo", "curtain"},
      {"tv", "Ti vi", "tv"},
      {"charger", "Cáp sạc điện thoại", "plug"},
      {"headphone", "Jack cắm tai nghe nhạc riêng mỗi giường", "headphone"},
      {"wifi", "Wifi miễn phí", "wifi"},
      {"water", "Nước uống miễn phí", "water"},
      {"blanket", "Chăn đắp", "blanket"},
      {"toilet", "Nhà vệ sinh trên xe", "toilet"},
      {"usb", "Cổng sạc USB", "usb"},
      {"pillow", "Gối nằm", "pillow"}};

  private final JdbcTemplate jdbc;

  public OperatorController(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @GetMapping("/amenities")
  public Map<String, Object> amenities() {
    List<Map<String, Object>> items = new ArrayList<>();
    for (String[] a : AMENITIES) items.add(U.m("code", a[0], "label", a[1], "icon", a[2]));
    return U.m("items", items);
  }

  @GetMapping("/operators")
  public Map<String, Object> list() {
    List<Map<String, Object>> items = new ArrayList<>();
    for (Map<String, Object> r : jdbc.queryForList("select * from operator order by is_featured desc, rating desc, id")) items.add(full(r));
    return U.m("items", items);
  }

  @GetMapping("/operators/{id}")
  public Map<String, Object> get(@PathVariable String id) {
    return full(row(id));
  }

  @GetMapping("/operators/{id}/reviews")
  public Map<String, Object> reviews(@PathVariable String id) {
    Map<String, Object> op = row(id);
    List<Map<String, Object>> items = jdbc.query("select * from operator_review where operator_id = ? order by created_at desc",
        (rs, n) -> U.m("id", rs.getString("id"), "operator_id", rs.getString("operator_id"), "rating", rs.getInt("rating"),
            "comment", rs.getString("review_text"), "tags", U.csv(rs.getString("tags")),
            "author_name", rs.getString("author_name"), "created_at", U.iso(rs.getTimestamp("created_at"))), id);
    return U.m("items", items, "average", U.d(op.get("rating")), "count", U.i(op.get("review_count")));
  }

  private Map<String, Object> row(String id) {
    List<Map<String, Object>> r = jdbc.queryForList("select * from operator where id = ?", id);
    if (r.isEmpty()) throw ApiException.notFound("OPERATOR_NOT_FOUND", "Không tìm thấy nhà xe " + id + ".");
    return r.get(0);
  }

  /** The short shape embedded in a trip card. */
  public static Map<String, Object> brief(Map<String, Object> o) {
    return U.m("id", U.s(o.get("id")), "name", U.s(o.get("name")), "short_name", U.s(o.get("short_name")),
        "logo_url", U.s(o.get("logo_url")), "rating", U.d(o.get("rating")), "review_count", U.i(o.get("review_count")),
        "is_featured", U.b(o.get("is_featured")));
  }

  public static Map<String, Object> full(Map<String, Object> o) {
    Map<String, Object> m = brief(o);
    m.put("gallery", U.csv(o.get("gallery")));
    List<String> guide = new ArrayList<>();
    if (o.get("boarding_guide") != null) for (String line : o.get("boarding_guide").toString().split("\\|")) guide.add(line.trim());
    m.put("boarding_guide", guide);
    m.put("cancel_policy", U.s(o.get("cancel_policy")));
    m.put("hotline", U.s(o.get("hotline")));
    return m;
  }
}

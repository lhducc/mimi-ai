package com.mimi.futa.admin;

import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.Body;
import com.mimi.futa.common.U;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Table-driven list/get/create/update/delete used by the admin screens for the simple master-data tables. */
@Component
public class AdminCrud {
  /** type: s string, i int, b boolean, d decimal, t timestamp, l comma-separated list (JSON array). */
  public record Col(String json, String type, String column) {}

  public record Res(String path, String table, String pk, String idPrefix, String order, String[] search, Col[] cols, String inUseSql) {}

  private static Col[] c(String... spec) {
    Col[] out = new Col[spec.length];
    for (int i = 0; i < spec.length; i++) {
      String rest = spec[i].substring(2);
      int eq = rest.indexOf('=');
      out[i] = eq < 0 ? new Col(rest, spec[i].substring(0, 1), rest) : new Col(rest.substring(0, eq), spec[i].substring(0, 1), rest.substring(eq + 1));
    }
    return out;
  }

  public static final Map<String, Res> RESOURCES = new LinkedHashMap<>();

  static {
    add(new Res("stations", "station", "id", "st", "city, name", new String[] {"name", "address", "city"},
        c("s:name", "s:kind", "s:address", "s:ward", "s:district", "s:city", "d:latitude", "d:longitude", "s:phone", "b:is_active", "s:image_url"),
        "select count(*) from route_stop where station_id = ?"));
    add(new Res("routes", "route", "id", "rt", "origin_city, dest_city", new String[] {"origin_city", "dest_city", "id"},
        c("s:origin_city", "s:dest_city", "d:distance_km", "i:duration_minutes", "i:base_price", "b:supports_transfer", "b:is_active",
            "i:popular_rank", "d:rating_seed", "i:review_count_seed", "s:image_url", "l:bus_types", "l:schedule"),
        "select count(*) from trip where route_id = ?"));
    add(new Res("route-stops", "route_stop", "id", "rs", "route_id, sort_order", new String[] {"route_id", "station_id"},
        c("s:route_id", "s:station_id", "s:kind", "i:sort_order", "i:offset_minutes"), null));
    add(new Res("bus-types", "bus_type", "id", "bt", "id", new String[] {"name", "id"},
        c("s:name", "i:seat_count", "i:deck_count", "l:amenities", "s:image_url"),
        "select count(*) from bus where bus_type_id = ?"));
    add(new Res("buses", "bus", "id", "bus", "id", new String[] {"plate", "id"},
        c("s:plate", "s:bus_type_id", "l:amenities", "b:is_active"),
        "select count(*) from trip where bus_id = ?"));
    add(new Res("trips", "trip", "id", "tr", "depart_at desc", new String[] {"id", "route_id"},
        c("s:route_id", "s:bus_id", "b:is_reverse", "t:depart_at", "t:arrive_at", "i:price", "s:status", "s:driver_user_id", "i:seats_total",
            "i:progress_percent"),
        "select count(*) from booking where trip_id = ?"));
    add(new Res("promotions", "promotion", "code", "", "code", new String[] {"code", "label"},
        c("s:label", "s:description", "s:kind", "i:value=discount_value", "i:max_discount", "i:min_total", "t:starts_at", "t:ends_at", "i:max_uses", "i:used_count",
            "b:first_order_only", "s:dest_city", "l:bus_types", "b:round_trip_only", "s:min_tier", "s:time_from", "s:time_to", "s:image_url", "b:is_active"),
        null));
  }

  private static void add(Res r) {
    RESOURCES.put(r.path(), r);
  }

  private final JdbcTemplate jdbc;

  public AdminCrud(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public Res res(String path) {
    Res r = RESOURCES.get(path);
    if (r == null) throw ApiException.notFound("RESOURCE_NOT_FOUND", "Không có tài nguyên admin \"" + path + "\".");
    return r;
  }

  public Map<String, Object> out(Res r, Map<String, Object> row) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put(r.pk(), U.s(row.get(r.pk())));
    for (Col col : r.cols()) {
      Object v = row.get(col.column());
      Object o = switch (col.type()) {
        case "i" -> v == null ? null : U.i(v);
        case "b" -> v == null ? null : U.b(v);
        case "d" -> v == null ? null : (v instanceof BigDecimal bd ? bd.doubleValue() : U.d(v));
        case "t" -> U.iso(v);
        case "l" -> U.csv(v);
        default -> U.s(v);
      };
      m.put(col.json(), o);
    }
    return m;
  }

  private Object in(Col col, Object v) {
    if (v == null) return null;
    try {
      return switch (col.type()) {
        case "i" -> v instanceof Number n ? n.intValue() : Integer.valueOf(v.toString().trim());
        case "b" -> v instanceof Boolean ? v : Boolean.valueOf(v.toString());
        case "d" -> v instanceof Number n ? BigDecimal.valueOf(n.doubleValue()) : new BigDecimal(v.toString().trim());
        case "t" -> v.toString().isBlank() ? null : U.ts(Instant.parse(v.toString().trim()));
        case "l" -> v instanceof List<?> l ? String.join(",", l.stream().map(Object::toString).toList()) : v.toString();
        default -> v.toString();
      };
    } catch (RuntimeException e) {
      throw ApiException.bad("VALIDATION_ERROR", "Giá trị không hợp lệ cho trường " + col.json() + ".");
    }
  }

  public Map<String, Object> list(String path, Map<String, String> params) {
    Res r = res(path);
    int page = Math.max(0, params.containsKey("page") ? Integer.parseInt(params.get("page")) : 0);
    int size = U.clamp(params.containsKey("size") ? Integer.parseInt(params.get("size")) : 20, 1, 200);
    List<Object> args = new ArrayList<>();
    StringBuilder where = new StringBuilder(" where 1=1");
    String q = params.get("q");
    if (q != null && !q.isBlank()) {
      where.append(" and (");
      for (int i = 0; i < r.search().length; i++) {
        if (i > 0) where.append(" or ");
        where.append("lower(").append(r.search()[i]).append(") like ?");
        args.add("%" + q.toLowerCase() + "%");
      }
      where.append(")");
    }
    for (Col col : r.cols()) {
      String v = params.get(col.json());
      if (v != null && !v.isBlank() && !"l".equals(col.type()) && !"t".equals(col.type())) {
        where.append(" and ").append(col.column()).append(" = ?");
        args.add(in(col, v));
      }
    }
    Integer total = jdbc.queryForObject("select count(*) from " + r.table() + where, Integer.class, args.toArray());
    List<Object> a2 = new ArrayList<>(args);
    a2.add(size);
    a2.add(page * size);
    List<Map<String, Object>> items = new ArrayList<>();
    for (Map<String, Object> row : jdbc.queryForList("select * from " + r.table() + where + " order by " + r.order() + " limit ? offset ?", a2.toArray())) {
      items.add(out(r, row));
    }
    return U.m("items", items, "page", page, "size", size, "total", total == null ? 0 : total);
  }

  public Map<String, Object> get(String path, String id) {
    Res r = res(path);
    List<Map<String, Object>> rows = jdbc.queryForList("select * from " + r.table() + " where " + r.pk() + " = ?", id);
    if (rows.isEmpty()) throw ApiException.notFound("NOT_FOUND", "Không tìm thấy " + id + ".");
    return out(r, rows.get(0));
  }

  public Map<String, Object> create(String path, Body b) {
    Res r = res(path);
    String id = b.str(r.pk());
    if (id == null || id.isBlank()) {
      if (r.idPrefix().isEmpty()) throw ApiException.bad("VALIDATION_ERROR", "Thiếu " + r.pk() + ".");
      id = U.id(r.idPrefix());
    }
    if (jdbc.queryForObject("select count(*) from " + r.table() + " where " + r.pk() + " = ?", Integer.class, id) > 0) {
      throw ApiException.conflict("ALREADY_EXISTS", "Đã tồn tại " + id + ".");
    }
    List<String> cols = new ArrayList<>(List.of(r.pk()));
    List<Object> vals = new ArrayList<>(List.of(id));
    for (Col col : r.cols()) {
      if (b.raw.containsKey(col.json())) {
        cols.add(col.column());
        vals.add(in(col, b.raw.get(col.json())));
      }
    }
    jdbc.update("insert into " + r.table() + "(" + String.join(",", cols) + ") values(" + "?,".repeat(cols.size() - 1) + "?)", vals.toArray());
    return get(path, id);
  }

  public Map<String, Object> update(String path, String id, Body b) {
    Res r = res(path);
    get(path, id);
    List<String> sets = new ArrayList<>();
    List<Object> vals = new ArrayList<>();
    for (Col col : r.cols()) {
      if (b.raw.containsKey(col.json())) {
        sets.add(col.column() + " = ?");
        vals.add(in(col, b.raw.get(col.json())));
      }
    }
    if (!sets.isEmpty()) {
      vals.add(id);
      jdbc.update("update " + r.table() + " set " + String.join(", ", sets) + " where " + r.pk() + " = ?", vals.toArray());
    }
    return get(path, id);
  }

  public void delete(String path, String id) {
    Res r = res(path);
    get(path, id);
    if (r.inUseSql() != null && jdbc.queryForObject(r.inUseSql(), Integer.class, id) > 0) {
      throw ApiException.conflict("IN_USE", "Đang được sử dụng, hãy ngừng kích hoạt thay vì xóa.");
    }
    jdbc.update("delete from " + r.table() + " where " + r.pk() + " = ?", id);
  }
}

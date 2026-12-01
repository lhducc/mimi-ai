package com.mimi.futa.common;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Null-safe reader over a JSON request body parsed as a Map. */
public class Body {
  public final Map<String, Object> raw;

  public Body(Map<String, Object> raw) {
    this.raw = raw == null ? new LinkedHashMap<>() : raw;
  }

  public static Body of(Map<String, Object> raw) {
    return new Body(raw);
  }

  public boolean has(String k) {
    return raw.get(k) != null;
  }

  public String str(String k) {
    Object o = raw.get(k);
    return o == null ? null : o.toString().trim();
  }

  public String req(String k) {
    String s = str(k);
    if (s == null || s.isEmpty()) throw ApiException.bad("VALIDATION_ERROR", "Thiếu trường bắt buộc: " + k);
    return s;
  }

  public Integer integer(String k) {
    Object o = raw.get(k);
    if (o == null || o.toString().isBlank()) return null;
    try {
      return o instanceof Number n ? n.intValue() : Integer.parseInt(o.toString().trim());
    } catch (NumberFormatException e) {
      throw ApiException.bad("VALIDATION_ERROR", "Trường " + k + " phải là số nguyên.");
    }
  }

  public int integer(String k, int def) {
    Integer v = integer(k);
    return v == null ? def : v;
  }

  public Double dbl(String k) {
    Object o = raw.get(k);
    return o == null || o.toString().isBlank() ? null : ((Number) (o instanceof Number ? o : Double.valueOf(o.toString()))).doubleValue();
  }

  public boolean bool(String k) {
    return U.b(raw.get(k));
  }

  public List<String> strings(String k) {
    Object o = raw.get(k);
    List<String> out = new ArrayList<>();
    if (o instanceof List<?> l) for (Object x : l) if (x != null && !x.toString().isBlank()) out.add(x.toString().trim());
    return out;
  }

  @SuppressWarnings("unchecked")
  public Body obj(String k) {
    Object o = raw.get(k);
    return o instanceof Map<?, ?> m ? new Body((Map<String, Object>) m) : null;
  }

  @SuppressWarnings("unchecked")
  public List<Body> objs(String k) {
    Object o = raw.get(k);
    List<Body> out = new ArrayList<>();
    if (o instanceof List<?> l) for (Object x : l) if (x instanceof Map<?, ?> m) out.add(new Body((Map<String, Object>) m));
    return out;
  }
}

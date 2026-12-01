package com.mimi.futa.common;

import java.security.SecureRandom;
import java.sql.Timestamp;
import java.text.Normalizer;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Small static helpers shared by every area: JSON maps, DB value coercion, ids, text folding. */
public final class U {
  private U() {}

  public static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
  private static final SecureRandom RND = new SecureRandom();
  private static final String ALNUM = "abcdefghijklmnopqrstuvwxyz0123456789";
  public static final DateTimeFormatter HHMM = DateTimeFormatter.ofPattern("HH:mm");

  /** Ordered JSON object from key/value pairs. */
  public static Map<String, Object> m(Object... kv) {
    Map<String, Object> out = new LinkedHashMap<>();
    for (int i = 0; i + 1 < kv.length; i += 2) out.put((String) kv[i], kv[i + 1]);
    return out;
  }

  public static String rand(int n) {
    StringBuilder sb = new StringBuilder();
    for (int i = 0; i < n; i++) sb.append(ALNUM.charAt(RND.nextInt(ALNUM.length())));
    return sb.toString();
  }

  public static String id(String prefix) {
    return prefix + "-" + rand(10);
  }

  public static Instant inst(Object o) {
    if (o == null) return null;
    if (o instanceof Instant i) return i;
    if (o instanceof Timestamp t) return t.toInstant();
    if (o instanceof LocalDateTime l) return l.toInstant(ZoneOffset.UTC);
    if (o instanceof java.util.Date d) return d.toInstant();
    return Instant.parse(o.toString());
  }

  public static String iso(Object o) {
    Instant i = inst(o);
    return i == null ? null : i.truncatedTo(ChronoUnit.SECONDS).toString();
  }

  public static Timestamp ts(Instant i) {
    return i == null ? null : Timestamp.from(i);
  }

  public static Instant now() {
    return Instant.now().truncatedTo(ChronoUnit.SECONDS);
  }

  public static String local(Object o) {
    Instant i = inst(o);
    return i == null ? null : i.atZone(VN).format(HHMM);
  }

  public static int i(Object o) {
    return o == null ? 0 : ((Number) o).intValue();
  }

  public static Integer iN(Object o) {
    return o == null ? null : ((Number) o).intValue();
  }

  public static double d(Object o) {
    return o == null ? 0 : ((Number) o).doubleValue();
  }

  public static String s(Object o) {
    return o == null ? null : o.toString();
  }

  public static boolean b(Object o) {
    return o instanceof Boolean x ? x : o != null && Boolean.parseBoolean(o.toString());
  }

  public static List<String> csv(Object o) {
    if (o == null || o.toString().isBlank()) return new ArrayList<>();
    return new ArrayList<>(Arrays.stream(o.toString().split(",")).map(String::trim).filter(x -> !x.isEmpty()).toList());
  }

  public static String fold(String s) {
    if (s == null) return "";
    String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    return n.replace('đ', 'd').replace('Đ', 'D').toLowerCase();
  }

  /** Folded, punctuation-free, "tp" prefix removed: "TP. Hồ Chí Minh" -> "ho chi minh". */
  public static String norm(String s) {
    String n = fold(s).replaceAll("[^a-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
    if (n.startsWith("tp ")) n = n.substring(3);
    if (n.startsWith("thanh pho ")) n = n.substring(10);
    return n;
  }

  public static int clamp(int v, int lo, int hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  public static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
    double r = 6371.0;
    double dLat = Math.toRadians(lat2 - lat1);
    double dLng = Math.toRadians(lng2 - lng1);
    double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
        + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * r * Math.asin(Math.sqrt(a));
  }
}

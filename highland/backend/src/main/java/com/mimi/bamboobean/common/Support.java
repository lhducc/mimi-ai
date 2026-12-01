package com.mimi.bamboobean.common;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.regex.Pattern;

/** Các hàm tiện ích nhỏ dùng chung. */
public final class Support {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final String ORDER_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final Pattern DIACRITICS = Pattern.compile("\\p{M}+");
    private static final Pattern IDEMPOTENCY_KEY = Pattern.compile("^[A-Za-z0-9._:-]{8,128}$");
    private static final double EARTH_RADIUS_KM = 6371.0;

    private Support() {
    }

    /** Chuẩn hóa tiếng Việt để tìm kiếm: bỏ dấu, chữ thường ("Trà Đào Thạch" -> "tra thach dao"). */
    public static String normalizeText(String input) {
        if (input == null) {
            return "";
        }
        String lower = input.toLowerCase(Locale.ROOT).replace('đ', 'd');
        String stripped = DIACRITICS.matcher(Normalizer.normalize(lower, Normalizer.Form.NFD)).replaceAll("");
        return stripped.replaceAll("\\s+", " ").trim();
    }

    public static double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                        * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    public static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    public static String randomToken() {
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String randomCode(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    /** Ma don dang ddMMyy-XXXNNNN (XXX la 3 chu cai, NNNN la 4 chu so), vi du 291126-UAS1239. */
    public static String orderCode(String datePart) {
        StringBuilder sb = new StringBuilder(datePart).append('-');
        for (int i = 0; i < 3; i++) {
            sb.append(ORDER_LETTERS.charAt(RANDOM.nextInt(ORDER_LETTERS.length())));
        }
        for (int i = 0; i < 4; i++) {
            sb.append(RANDOM.nextInt(10));
        }
        return sb.toString();
    }

    public static String sha256(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Trả về null nếu không gửi; ném lỗi nếu gửi sai định dạng. */
    public static String validateIdempotencyKey(String key) {
        if (key == null) {
            return null;
        }
        if (!IDEMPOTENCY_KEY.matcher(key).matches()) {
            throw ApiException.badRequest("INVALID_IDEMPOTENCY_KEY",
                    "Idempotency-Key phải dài 8-128 ký tự, chỉ gồm chữ, số và . _ : -");
        }
        return key;
    }
}

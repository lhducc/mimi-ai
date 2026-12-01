package com.mimi.bamboobean.catalog;

import java.text.NumberFormat;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.cart.FulfillmentType;
import com.mimi.bamboobean.catalog.CatalogRepositories.PromotionRepository;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Dtos.AppliedPromotionDto;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.loyalty.LoyaltyService.Tier;
import com.mimi.bamboobean.order.OrderLifecycle.OrderStatusChanged;
import com.mimi.bamboobean.order.OrderStatus;

/** Voucher / khuyen mai: kiem tra moi dieu kien va tra ma loi cu the. */
@Service
@Transactional(readOnly = true)
public class PromotionService {

    private final PromotionRepository promotions;
    private final JdbcTemplate jdbc;
    private final LoyaltyService loyalty;
    private final Clock clock;
    private final SandboxProperties props;

    public PromotionService(PromotionRepository promotions, JdbcTemplate jdbc, LoyaltyService loyalty, Clock clock,
            SandboxProperties props) {
        this.promotions = promotions;
        this.jdbc = jdbc;
        this.loyalty = loyalty;
        this.clock = clock;
        this.props = props;
    }

    public record PromotionDto(String code, String title, String description, String type, int discountPercent,
            long discountAmount, long minSubtotal, Long maxDiscount, Instant validFrom, Instant validTo,
            Integer usageLimit, Integer perUserLimit, int usedCount, boolean firstOrderOnly, String fulfillmentType,
            String categoryId, String minTier, String imageUrl, LocalTime dailyFrom, LocalTime dailyTo, boolean active,
            int sortOrder, String status, String conditionText) {
    }

    public record VoucherDto(@com.fasterxml.jackson.annotation.JsonUnwrapped PromotionDto promotion, boolean usable,
            String unusableReason) {
    }

    /**
     * Ngu canh de kiem tra dieu kien. cartKnown=false: chi kiem tra dieu kien theo nguoi dung (vi voucher),
     * bo qua tam tinh, hinh thuc nhan hang va mon trong gio.
     */
    public record PromoContext(boolean cartKnown, long subtotal, long deliveryFee, FulfillmentType fulfillment,
            Map<String, Long> categoryTotals, UUID userId, String sessionId) {
        public static PromoContext userOnly(UUID userId) {
            return new PromoContext(false, 0, 0, null, Map.of(), userId, null);
        }
    }

    // ---------- danh sach cong khai ----------

    public List<PromotionDto> listPublic() {
        return promotions.findAll().stream().filter(Promotion::isActive)
                .sorted(java.util.Comparator.comparingInt(Promotion::getSortOrder))
                .map(this::toDto).toList();
    }

    public List<VoucherDto> vouchers(UUID userId, PromoContext ctx) {
        List<VoucherDto> result = new ArrayList<>();
        for (Promotion p : promotions.findAll().stream().filter(Promotion::isActive)
                .sorted(java.util.Comparator.comparingInt(Promotion::getSortOrder)).toList()) {
            String status = status(p);
            if (!status.equals("ACTIVE")) {
                continue;
            }
            try {
                check(p, ctx);
                result.add(new VoucherDto(toDto(p), true, null));
            } catch (ApiException e) {
                result.add(new VoucherDto(toDto(p), false, e.getMessage()));
            }
        }
        return result;
    }

    // ---------- goi y uu dai cho gio (muc 11.1) ----------

    public record PromoOffer(String code, String title, long discount, String conditionText) {
    }

    public record PromoUpsell(String code, String title, long addMore, long discountIfReached,
            String conditionText) {
    }

    public record PromoSuggestions(PromoOffer best, List<PromoOffer> usable, List<PromoUpsell> upsell) {
    }

    /**
     * Ma dung duoc ngay (giam nhieu nhat truoc) va ma chi thieu tam tinh toi thieu (upsell: them bao nhieu tien
     * de dat moc, khi do giam bao nhieu). Ma khong du dieu kien vi ly do khac (het han, hang, lan dung...) bi bo.
     */
    public PromoSuggestions suggest(PromoContext ctx) {
        List<PromoOffer> usable = new ArrayList<>();
        List<PromoUpsell> upsell = new ArrayList<>();
        for (Promotion p : promotions.findAll().stream().filter(Promotion::isActive)
                .sorted(java.util.Comparator.comparingInt(Promotion::getSortOrder)).toList()) {
            if (!status(p).equals("ACTIVE")) {
                continue;
            }
            try {
                check(p, ctx);
                long d = discount(p, ctx);
                if (d > 0) {
                    usable.add(new PromoOffer(p.getCode(), p.getTitle(), d, conditionText(p)));
                }
            } catch (ApiException e) {
                if (!"PROMO_MIN_SUBTOTAL".equals(e.getCode())) {
                    continue;
                }
                long addMore = p.getMinSubtotal() - minBase(p, ctx);
                Map<String, Long> cats = new java.util.HashMap<>(ctx.categoryTotals());
                if (p.getCategoryId() != null) {
                    cats.merge(p.getCategoryId(), addMore, Long::sum);
                }
                PromoContext reached = new PromoContext(true, ctx.subtotal() + addMore, ctx.deliveryFee(),
                        ctx.fulfillment(), cats, ctx.userId(), ctx.sessionId());
                long d = discount(p, reached);
                if (d > 0) {
                    upsell.add(new PromoUpsell(p.getCode(), p.getTitle(), addMore, d, conditionText(p)));
                }
            }
        }
        usable.sort(java.util.Comparator.comparingLong(PromoOffer::discount).reversed());
        upsell.sort(java.util.Comparator.comparingLong(PromoUpsell::addMore)
                .thenComparing(java.util.Comparator.comparingLong(PromoUpsell::discountIfReached).reversed()));
        return new PromoSuggestions(usable.isEmpty() ? null : usable.get(0), usable, upsell);
    }

    // ---------- ap ma ----------

    /** Dung khi ap ma vao gio: nem loi neu khong du dieu kien. */
    public Promotion requireApplicable(String rawCode, PromoContext ctx) {
        String code = normalize(rawCode);
        Promotion p = promotions.findById(code).filter(Promotion::isActive)
                .orElseThrow(() -> ApiException.unprocessable("PROMO_NOT_FOUND",
                        "Mã ưu đãi '" + code + "' không tồn tại hoặc đã bị tắt."));
        check(p, ctx);
        return p;
    }

    /** Danh gia lai ma da gan vao gio. Khong nem loi: khong du dieu kien thi applied=false, discount=0. */
    public AppliedPromotionDto evaluate(String code, PromoContext ctx) {
        if (code == null) {
            return null;
        }
        Promotion p = promotions.findById(code).orElse(null);
        if (p == null || !p.isActive()) {
            return new AppliedPromotionDto(code, null, false, 0, "Mã ưu đãi không còn hiệu lực.", "PROMO_NOT_FOUND");
        }
        try {
            check(p, ctx);
        } catch (ApiException e) {
            return new AppliedPromotionDto(p.getCode(), p.getTitle(), false, 0, e.getMessage(), e.getCode());
        }
        return new AppliedPromotionDto(p.getCode(), p.getTitle(), true, discount(p, ctx), null, null);
    }

    public long discount(Promotion p, PromoContext ctx) {
        long d = switch (p.getType()) {
            case "FIXED" -> Math.min(p.getDiscountAmount(), minBase(p, ctx));
            case "FREE_SHIP" -> p.getDiscountAmount() > 0 ? Math.min(p.getDiscountAmount(), ctx.deliveryFee())
                    : ctx.deliveryFee();
            default -> eligibleSubtotal(p, ctx) * p.getDiscountPercent() / 100;
        };
        if (p.getMaxDiscount() != null) {
            d = Math.min(d, p.getMaxDiscount());
        }
        return Math.max(0, d);
    }

    private static long eligibleSubtotal(Promotion p, PromoContext ctx) {
        if (p.getCategoryId() != null) {
            return ctx.categoryTotals().getOrDefault(p.getCategoryId(), 0L);
        }
        return minBase(p, ctx);
    }

    /** Tam tinh tinh cho dieu kien toi thieu: tru phan thuoc danh muc bi loai tru (neu co). */
    private static long minBase(Promotion p, PromoContext ctx) {
        if (p.getExcludedCategoryId() == null) {
            return ctx.subtotal();
        }
        return Math.max(0, ctx.subtotal() - ctx.categoryTotals().getOrDefault(p.getExcludedCategoryId(), 0L));
    }

    /** Kiem tra tat ca dieu kien theo thu tu; nem 422 voi ma loi cu the. */
    public void check(Promotion p, PromoContext ctx) {
        Instant now = clock.instant();
        if (p.getValidFrom() != null && now.isBefore(p.getValidFrom())) {
            throw fail("PROMO_NOT_STARTED", "Mã " + p.getCode() + " chưa đến thời gian áp dụng.");
        }
        if (p.getValidTo() != null && now.isAfter(p.getValidTo())) {
            throw fail("PROMO_EXPIRED", "Mã " + p.getCode() + " đã hết hạn.");
        }
        if (p.getDailyFrom() != null && p.getDailyTo() != null) {
            LocalTime t = LocalTime.now(clock.withZone(props.zoneId()));
            if (t.isBefore(p.getDailyFrom()) || !t.isBefore(p.getDailyTo())) {
                throw fail("PROMO_NOT_STARTED", "Mã " + p.getCode() + " chỉ áp dụng từ " + p.getDailyFrom() + " đến "
                        + p.getDailyTo() + " hằng ngày.");
            }
        }
        if (p.getUsageLimit() != null && p.getUsedCount() >= p.getUsageLimit()) {
            throw fail("PROMO_EXHAUSTED", "Mã " + p.getCode() + " đã hết lượt sử dụng.");
        }
        if (ctx.cartKnown() && p.getFulfillmentType() != null && ctx.fulfillment() != null
                && !p.getFulfillmentType().equals(ctx.fulfillment().name())) {
            throw fail("PROMO_WRONG_FULFILLMENT", "Mã " + p.getCode() + " chỉ áp dụng cho đơn "
                    + (p.getFulfillmentType().equals("DELIVERY") ? "giao hàng" : "tự đến lấy") + ".");
        }
        if (p.getMinTier() != null) {
            Tier need = Tier.valueOf(p.getMinTier());
            Tier have = loyalty.tierOf(ctx.userId());
            if (have.ordinal() < need.ordinal()) {
                throw fail("PROMO_TIER_REQUIRED", "Mã " + p.getCode() + " dành cho hạng " + need.label() + " trở lên.");
            }
        }
        if (p.isFirstOrderOnly() && priorPaidOrders(ctx) > 0) {
            throw fail("PROMO_FIRST_ORDER_ONLY", "Mã " + p.getCode() + " chỉ dành cho đơn đầu tiên.");
        }
        if (p.getPerUserLimit() != null && ctx.userId() != null) {
            Integer used = jdbc.queryForObject("SELECT COUNT(*) FROM orders WHERE promo_code = ? AND user_id = ?"
                    + " AND status NOT IN ('CANCELLED', 'PENDING_PAYMENT')", Integer.class, p.getCode(), ctx.userId());
            if (used != null && used >= p.getPerUserLimit()) {
                throw fail("PROMO_USER_LIMIT", "Bạn đã dùng hết số lần cho mã " + p.getCode() + ".");
            }
        }
        if (ctx.cartKnown()) {
            if (p.getCategoryId() != null && ctx.categoryTotals().getOrDefault(p.getCategoryId(), 0L) <= 0) {
                throw fail("PROMO_NO_ELIGIBLE_ITEMS", "Giỏ hàng chưa có món thuộc danh mục áp dụng của mã "
                        + p.getCode() + ".");
            }
            if (p.getExcludedCategoryId() != null && ctx.subtotal() > 0 && minBase(p, ctx) <= 0) {
                throw fail("PROMO_ONLY_EXCLUDED_ITEMS", "Mã " + p.getCode() + " không áp dụng cho "
                        + categoryName(p.getExcludedCategoryId()) + ". Giỏ hàng của bạn chỉ có món thuộc danh mục này.");
            }
            if (minBase(p, ctx) < p.getMinSubtotal()) {
                String scope = p.getExcludedCategoryId() == null ? "tạm tính"
                        : "tạm tính (chưa gồm " + categoryName(p.getExcludedCategoryId()) + ")";
                throw new ApiException(org.springframework.http.HttpStatus.UNPROCESSABLE_ENTITY, "PROMO_MIN_SUBTOTAL",
                        "Mã " + p.getCode() + " áp dụng cho đơn có " + scope + " từ " + money(p.getMinSubtotal()) + ".",
                        Map.of("code", p.getCode(), "min_subtotal", p.getMinSubtotal(), "subtotal", minBase(p, ctx)));
            }
        }
    }

    private int priorPaidOrders(PromoContext ctx) {
        String base = "SELECT COUNT(*) FROM orders WHERE status NOT IN ('CANCELLED', 'PENDING_PAYMENT') AND ";
        Integer n;
        if (ctx.userId() != null) {
            n = jdbc.queryForObject(base + "user_id = ?", Integer.class, ctx.userId());
        } else if (ctx.sessionId() != null) {
            n = jdbc.queryForObject(base + "user_id IS NULL AND session_id = ?", Integer.class, ctx.sessionId());
        } else {
            n = 0;
        }
        return n == null ? 0 : n;
    }

    private static ApiException fail(String code, String message) {
        return ApiException.unprocessable(code, message);
    }

    // ---------- dem luot dung ----------

    @EventListener
    @Transactional
    public void onOrderStatus(OrderStatusChanged e) {
        String code = e.order().getPromoCode();
        if (code == null) {
            return;
        }
        if (e.from() == OrderStatus.PENDING_PAYMENT && e.to() == OrderStatus.CONFIRMED) {
            jdbc.update("UPDATE promotion SET used_count = used_count + 1 WHERE code = ?", code);
        } else if (e.to() == OrderStatus.CANCELLED && e.from() != OrderStatus.PENDING_PAYMENT) {
            jdbc.update("UPDATE promotion SET used_count = used_count - 1 WHERE code = ? AND used_count > 0", code);
        }
    }

    // ---------- hien thi ----------

    public String status(Promotion p) {
        Instant now = clock.instant();
        if (p.getValidFrom() != null && now.isBefore(p.getValidFrom())) {
            return "UPCOMING";
        }
        if (p.getValidTo() != null && now.isAfter(p.getValidTo())) {
            return "EXPIRED";
        }
        if (p.getUsageLimit() != null && p.getUsedCount() >= p.getUsageLimit()) {
            return "EXHAUSTED";
        }
        return "ACTIVE";
    }

    public PromotionDto toDto(Promotion p) {
        return new PromotionDto(p.getCode(), p.getTitle(), p.getDescription(), p.getType(), p.getDiscountPercent(),
                p.getDiscountAmount(), p.getMinSubtotal(), p.getMaxDiscount(), p.getValidFrom(), p.getValidTo(),
                p.getUsageLimit(), p.getPerUserLimit(), p.getUsedCount(), p.isFirstOrderOnly(),
                p.getFulfillmentType(), p.getCategoryId(), p.getMinTier(), p.getImageUrl(), p.getDailyFrom(),
                p.getDailyTo(), p.isActive(), p.getSortOrder(), status(p), conditionText(p));
    }

    private String conditionText(Promotion p) {
        List<String> parts = new ArrayList<>();
        switch (p.getType()) {
            case "FIXED" -> parts.add("Giảm " + money(p.getDiscountAmount()));
            case "FREE_SHIP" -> parts.add(p.getDiscountAmount() > 0
                    ? "Giảm tối đa " + money(p.getDiscountAmount()) + " phí giao hàng" : "Miễn phí giao hàng");
            default -> parts.add("Giảm " + p.getDiscountPercent() + "%");
        }
        if (p.getMinSubtotal() > 0) {
            parts.add("đơn từ " + money(p.getMinSubtotal()));
        }
        if (p.getMaxDiscount() != null) {
            parts.add("giảm tối đa " + money(p.getMaxDiscount()));
        }
        if (p.getFulfillmentType() != null) {
            parts.add(p.getFulfillmentType().equals("DELIVERY") ? "chỉ đơn giao hàng" : "chỉ đơn tự đến lấy");
        }
        if (p.getCategoryId() != null) {
            String name = jdbc.queryForList("SELECT name FROM category WHERE id = ?", String.class, p.getCategoryId())
                    .stream().findFirst().orElse(p.getCategoryId());
            parts.add("chỉ tính trên món thuộc danh mục " + name);
        }
        if (p.getExcludedCategoryId() != null) {
            parts.add("áp dụng cho tất cả sản phẩm trừ " + categoryName(p.getExcludedCategoryId()));
        }
        if (p.getMinTier() != null) {
            parts.add("hạng " + Tier.valueOf(p.getMinTier()).label() + " trở lên");
        }
        if (p.isFirstOrderOnly()) {
            parts.add("dành cho đơn đầu tiên");
        }
        if (p.getDailyFrom() != null && p.getDailyTo() != null) {
            parts.add("khung giờ " + p.getDailyFrom() + "-" + p.getDailyTo());
        }
        if (p.getValidTo() != null) {
            parts.add("hạn đến " + DateTimeFormatter.ofPattern("dd/MM/yyyy")
                    .format(p.getValidTo().atZone(ZoneId.of(props.timezone()))));
        }
        String s = String.join(", ", parts);
        return s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1) + ".";
    }

    private String categoryName(String id) {
        return jdbc.queryForList("SELECT name FROM category WHERE id = ?", String.class, id).stream().findFirst()
                .orElse(id);
    }

    private static String money(long v) {
        return NumberFormat.getIntegerInstance(Locale.GERMANY).format(v) + "đ";
    }

    public static String normalize(String code) {
        return code == null ? null : code.trim().toUpperCase(Locale.ROOT);
    }
}

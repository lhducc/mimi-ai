package com.mimi.bamboobean.admin;

import java.time.Instant;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.mimi.bamboobean.catalog.Category;
import com.mimi.bamboobean.catalog.CatalogRepositories.CategoryRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.OptionGroupRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.ProductRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.PromotionRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.StoreRepository;
import com.mimi.bamboobean.catalog.OptionGroup;
import com.mimi.bamboobean.catalog.OptionItem;
import com.mimi.bamboobean.catalog.Product;
import com.mimi.bamboobean.catalog.ProductSize;
import com.mimi.bamboobean.catalog.Promotion;
import com.mimi.bamboobean.catalog.PromotionService;
import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.loyalty.LoyaltyService.Tier;

/** CRUD quan tri danh muc, mon, nhom tuy chon, cua hang, khuyen mai. Xoa muc dang duoc tham chieu -> 409 IN_USE. */
@Service
@Transactional
public class AdminCatalogService {

    private static final Pattern PROMO_CODE = Pattern.compile("^[A-Z0-9_-]{3,32}$");

    private final CategoryRepository categories;
    private final ProductRepository products;
    private final OptionGroupRepository groups;
    private final StoreRepository stores;
    private final PromotionRepository promotions;
    private final PromotionService promotionService;
    private final JdbcTemplate jdbc;

    public AdminCatalogService(CategoryRepository categories, ProductRepository products, OptionGroupRepository groups,
            StoreRepository stores, PromotionRepository promotions, PromotionService promotionService,
            JdbcTemplate jdbc) {
        this.categories = categories;
        this.products = products;
        this.groups = groups;
        this.stores = stores;
        this.promotions = promotions;
        this.promotionService = promotionService;
        this.jdbc = jdbc;
    }

    // ================= categories =================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listCategories() {
        return categories.findAllByOrderBySortOrderAsc().stream().map(AdminCatalogService::dto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCategory(String id) {
        return dto(requireCategory(id));
    }

    public Map<String, Object> createCategory(JsonNode b) {
        String name = required(b, "name");
        String id = idFor(b, name);
        if (categories.existsById(id)) {
            throw ApiException.conflict("ID_TAKEN", "Danh muc '" + id + "' da ton tai.");
        }
        Category c = new Category();
        c.setId(id);
        c.setName(name);
        c.setSortOrder(b.has("sort_order") ? b.get("sort_order").asInt() : categories.findAll().size() + 1);
        applyCategory(c, b);
        return dto(categories.saveAndFlush(c));
    }

    public Map<String, Object> patchCategory(String id, JsonNode b) {
        Category c = requireCategory(id);
        if (b.has("name")) {
            c.setName(required(b, "name"));
        }
        if (b.has("sort_order")) {
            c.setSortOrder(b.get("sort_order").asInt());
        }
        applyCategory(c, b);
        return dto(categories.saveAndFlush(c));
    }

    public void deleteCategory(String id) {
        requireCategory(id);
        if (products.countByCategory_Id(id) > 0 || count("SELECT COUNT(*) FROM promotion WHERE category_id = ? OR excluded_category_id = ?", id, id) > 0) {
            throw inUse("Danh muc dang co mon hoac khuyen mai tham chieu");
        }
        categories.deleteById(id);
        categories.flush();
    }

    private static void applyCategory(Category c, JsonNode b) {
        if (b.has("description")) {
            c.setDescription(str(b, "description"));
        }
        if (b.has("image_url")) {
            c.setImageUrl(str(b, "image_url"));
        }
        if (b.has("active")) {
            c.setActive(b.get("active").asBoolean());
        }
    }

    private static Map<String, Object> dto(Category c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("name", c.getName());
        m.put("description", c.getDescription());
        m.put("sort_order", c.getSortOrder());
        m.put("image_url", c.getImageUrl());
        m.put("active", c.isActive());
        return m;
    }

    // ================= products =================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listProducts() {
        return products.findAllByOrderBySortOrderAsc().stream().map(AdminCatalogService::dto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProduct(String id) {
        return dto(requireProduct(id));
    }

    public Map<String, Object> createProduct(JsonNode b) {
        String name = required(b, "name");
        String id = idFor(b, name);
        if (products.existsById(id)) {
            throw ApiException.conflict("ID_TAKEN", "San pham '" + id + "' da ton tai.");
        }
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setCategory(requireCategory(required(b, "category_id")));
        p.setAvailable(!b.has("available") || b.get("available").asBoolean());
        p.setSortOrder(products.findAll().size() + 1);
        long base = nonNegative(b, "base_price");
        applySimple(p, b);
        if (b.has("sizes") && b.get("sizes").isArray() && !b.get("sizes").isEmpty()) {
            mergeSizes(p, b.get("sizes"), base);
        } else {
            p.getSizes().add(size(p, "STD", "Tiêu chuẩn", base, 0));
        }
        applyOptionGroups(p, b);
        return dto(products.saveAndFlush(p));
    }

    public Map<String, Object> patchProduct(String id, JsonNode b) {
        Product p = requireProduct(id);
        if (b.has("name")) {
            p.setName(required(b, "name"));
        }
        if (b.has("category_id")) {
            p.setCategory(requireCategory(required(b, "category_id")));
        }
        if (b.has("available")) {
            p.setAvailable(b.get("available").asBoolean());
        }
        applySimple(p, b);
        long currentBase = basePrice(p);
        boolean sizesGiven = b.has("sizes") && b.get("sizes").isArray() && !b.get("sizes").isEmpty();
        if (b.has("base_price") && !sizesGiven) {
            long delta = nonNegative(b, "base_price") - currentBase;
            p.getSizes().forEach(s -> s.setPrice(Math.max(0, s.getPrice() + delta)));
        }
        if (sizesGiven) {
            mergeSizes(p, b.get("sizes"), b.has("base_price") ? nonNegative(b, "base_price") : currentBase);
        }
        applyOptionGroups(p, b);
        return dto(products.saveAndFlush(p));
    }

    public void deleteProduct(String id) {
        Product p = requireProduct(id);
        if (count("SELECT COUNT(*) FROM order_item WHERE product_id = ?", id) > 0
                || count("SELECT COUNT(*) FROM cart_item WHERE product_id = ?", id) > 0) {
            throw inUse("San pham dang nam trong don hang hoac gio hang");
        }
        p.getOptionGroups().clear();
        products.delete(p);
        products.flush();
    }

    private static void applySimple(Product p, JsonNode b) {
        if (b.has("description")) {
            p.setDescription(str(b, "description"));
        }
        if (b.has("image_url")) {
            p.setImageUrl(str(b, "image_url"));
        }
        if (b.has("featured")) {
            p.setFeatured(b.get("featured").asBoolean());
        }
        if (b.has("tags")) {
            p.setTags(b.get("tags").isArray() ? String.join(",", iter(b.get("tags"))) : str(b, "tags"));
        }
    }

    private void applyOptionGroups(Product p, JsonNode b) {
        if (!b.has("option_group_ids") || !b.get("option_group_ids").isArray()) {
            return;
        }
        List<String> ids = iter(b.get("option_group_ids"));
        List<OptionGroup> found = groups.findAllById(ids);
        if (found.size() != ids.stream().distinct().count()) {
            throw ApiException.unprocessable("OPTION_GROUP_NOT_FOUND", "Co nhom tuy chon khong ton tai.");
        }
        p.getOptionGroups().clear();
        p.getOptionGroups().addAll(found);
    }

    /** Cap nhat size theo code: giu ban ghi cu (tranh vi pham unique khi xoa + them cung code). */
    private static void mergeSizes(Product p, JsonNode sizes, long base) {
        Map<String, ProductSize> existing = new HashMap<>();
        p.getSizes().forEach(s -> existing.put(s.getCode(), s));
        List<ProductSize> result = new ArrayList<>();
        int order = 0;
        for (JsonNode n : sizes) {
            String code = required(n, "code").toUpperCase(Locale.ROOT);
            String label = n.has("label") ? required(n, "label") : code;
            long price = base + (n.has("extra_price") ? Math.max(0, n.get("extra_price").asLong()) : 0);
            ProductSize s = existing.getOrDefault(code, null);
            if (s == null) {
                s = size(p, code, label, price, order);
            } else {
                s.setLabel(label);
                s.setPrice(price);
                s.setSortOrder(order);
            }
            result.add(s);
            order++;
        }
        p.getSizes().removeIf(s -> !result.contains(s));
        for (ProductSize s : result) {
            if (!p.getSizes().contains(s)) {
                p.getSizes().add(s);
            }
        }
    }

    private static ProductSize size(Product p, String code, String label, long price, int sort) {
        ProductSize s = new ProductSize();
        s.setProduct(p);
        s.setCode(code);
        s.setLabel(label);
        s.setPrice(price);
        s.setSortOrder(sort);
        return s;
    }

    private static long basePrice(Product p) {
        return p.getSizes().stream().mapToLong(ProductSize::getPrice).min().orElse(0);
    }

    private static Map<String, Object> dto(Product p) {
        long base = basePrice(p);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("name", p.getName());
        m.put("description", p.getDescription());
        m.put("category_id", p.getCategory().getId());
        m.put("base_price", base);
        m.put("image_url", p.getImageUrl());
        m.put("available", p.isAvailable());
        m.put("featured", p.isFeatured());
        m.put("tags", p.tagList());
        m.put("sizes", p.getSizes().stream().sorted(Comparator.comparingInt(ProductSize::getSortOrder)).map(s -> {
            Map<String, Object> sm = new LinkedHashMap<>();
            sm.put("code", s.getCode());
            sm.put("label", s.getLabel());
            sm.put("extra_price", s.getPrice() - base);
            return sm;
        }).toList());
        m.put("option_group_ids", p.sortedOptionGroups().stream().map(OptionGroup::getId).toList());
        return m;
    }

    // ================= option groups =================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listGroups() {
        return groups.findAll().stream().sorted(Comparator.comparingInt(OptionGroup::getSortOrder))
                .map(AdminCatalogService::dto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getGroup(String id) {
        return dto(requireGroup(id));
    }

    public Map<String, Object> createGroup(JsonNode b) {
        String name = required(b, "name");
        String id = idFor(b, name);
        if (groups.existsById(id)) {
            throw ApiException.conflict("ID_TAKEN", "Nhom tuy chon '" + id + "' da ton tai.");
        }
        OptionGroup g = new OptionGroup();
        g.setId(id);
        g.setName(name);
        g.setSortOrder(groups.findAll().size() + 1);
        g.setRequired(b.path("required").asBoolean(false));
        g.setMinSelect(b.has("min_select") ? b.get("min_select").asInt() : (g.isRequired() ? 1 : 0));
        g.setMaxSelect(b.has("max_select") ? b.get("max_select").asInt() : 1);
        applyGroupShape(g);
        mergeItems(g, b.get("items"));
        return dto(groups.saveAndFlush(g));
    }

    public Map<String, Object> patchGroup(String id, JsonNode b) {
        OptionGroup g = requireGroup(id);
        if (b.has("name")) {
            g.setName(required(b, "name"));
        }
        if (b.has("required")) {
            g.setRequired(b.get("required").asBoolean());
        }
        if (b.has("min_select")) {
            g.setMinSelect(b.get("min_select").asInt());
        }
        if (b.has("max_select")) {
            g.setMaxSelect(b.get("max_select").asInt());
        }
        applyGroupShape(g);
        if (b.has("items")) {
            mergeItems(g, b.get("items"));
        }
        return dto(groups.saveAndFlush(g));
    }

    public void deleteGroup(String id) {
        requireGroup(id);
        if (count("SELECT COUNT(*) FROM product_option_group WHERE group_id = ?", id) > 0) {
            throw inUse("Nhom tuy chon dang gan cho san pham");
        }
        groups.deleteById(id);
        groups.flush();
    }

    private static void applyGroupShape(OptionGroup g) {
        if (g.getMaxSelect() < 1 || g.getMinSelect() < 0 || g.getMinSelect() > g.getMaxSelect()) {
            throw ApiException.unprocessable("INVALID_SELECTION_RANGE", "min_select/max_select khong hop le.");
        }
        g.setSelectionType(g.getMaxSelect() == 1 ? OptionGroup.SelectionType.SINGLE : OptionGroup.SelectionType.MULTI);
    }

    private void mergeItems(OptionGroup g, JsonNode items) {
        if (items == null || !items.isArray()) {
            return;
        }
        Map<String, OptionItem> existing = new HashMap<>();
        g.getOptions().forEach(o -> existing.put(o.getId(), o));
        List<OptionItem> result = new ArrayList<>();
        int order = 0;
        for (JsonNode n : items) {
            String name = required(n, "name");
            String itemId = n.has("id") && !n.get("id").asText().isBlank() ? n.get("id").asText().trim()
                    : g.getId() + "-" + slug(name);
            OptionItem o = existing.get(itemId);
            if (o == null) {
                if (count("SELECT COUNT(*) FROM option_item WHERE id = ?", itemId) > 0) {
                    throw ApiException.conflict("ID_TAKEN", "Tuy chon '" + itemId + "' da ton tai o nhom khac.");
                }
                o = new OptionItem();
                o.setId(itemId);
                o.setGroup(g);
            }
            o.setName(name);
            o.setPrice(n.has("extra_price") ? Math.max(0, n.get("extra_price").asLong()) : 0);
            o.setAvailable(!n.has("available") || n.get("available").asBoolean());
            o.setDefaultOption(n.path("is_default").asBoolean(false));
            o.setSortOrder(order++);
            result.add(o);
        }
        if (g.isRequired() && result.stream().noneMatch(OptionItem::isDefaultOption) && !result.isEmpty()) {
            result.getFirst().setDefaultOption(true); // nhom bat buoc luon co lua chon mac dinh
        }
        g.getOptions().removeIf(o -> !result.contains(o));
        for (OptionItem o : result) {
            if (!g.getOptions().contains(o)) {
                g.getOptions().add(o);
            }
        }
    }

    private static Map<String, Object> dto(OptionGroup g) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", g.getId());
        m.put("name", g.getName());
        m.put("required", g.isRequired());
        m.put("min_select", g.getMinSelect());
        m.put("max_select", g.effectiveMaxSelect());
        m.put("items", g.getOptions().stream().map(o -> {
            Map<String, Object> im = new LinkedHashMap<>();
            im.put("id", o.getId());
            im.put("name", o.getName());
            im.put("extra_price", o.getPrice());
            im.put("available", o.isAvailable());
            im.put("is_default", o.isDefaultOption());
            return im;
        }).toList());
        return m;
    }

    // ================= stores =================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listStores() {
        return stores.findAllByOrderByIdAsc().stream().map(AdminCatalogService::dto).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStore(String id) {
        return dto(requireStore(id));
    }

    public Map<String, Object> createStore(JsonNode b) {
        String name = required(b, "name");
        String id = idFor(b, name);
        if (stores.existsById(id)) {
            throw ApiException.conflict("ID_TAKEN", "Cua hang '" + id + "' da ton tai.");
        }
        Store s = new Store();
        s.setId(id);
        s.setName(name);
        s.setAddress(required(b, "address_line"));
        s.setDistrict("");
        s.setCity("TP. Hồ Chí Minh");
        s.setOpeningTime(LocalTime.of(7, 0));
        s.setClosingTime(LocalTime.of(22, 0));
        s.setStatus(Store.Status.OPEN);
        s.setSupportsDelivery(true);
        s.setSupportsPickup(true);
        if (!b.has("latitude") || !b.has("longitude")) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Can latitude va longitude.");
        }
        applyStore(s, b);
        return dto(stores.saveAndFlush(s));
    }

    public Map<String, Object> patchStore(String id, JsonNode b) {
        Store s = requireStore(id);
        if (b.has("name")) {
            s.setName(required(b, "name"));
        }
        if (b.has("address_line")) {
            s.setAddress(required(b, "address_line"));
        }
        applyStore(s, b);
        return dto(stores.saveAndFlush(s));
    }

    public void deleteStore(String id) {
        requireStore(id);
        if (count("SELECT COUNT(*) FROM orders WHERE store_id = ?", id) > 0
                || count("SELECT COUNT(*) FROM cart WHERE store_id = ?", id) > 0
                || count("SELECT COUNT(*) FROM app_user WHERE store_id = ?", id) > 0) {
            throw inUse("Cua hang dang co don hang, gio hang hoac tai khoan quan");
        }
        jdbc.update("DELETE FROM store_duty WHERE store_id = ?", id);
        stores.deleteById(id);
        stores.flush();
    }

    private static void applyStore(Store s, JsonNode b) {
        if (b.has("latitude")) {
            s.setLatitude(b.get("latitude").asDouble());
        }
        if (b.has("longitude")) {
            s.setLongitude(b.get("longitude").asDouble());
        }
        if (s.getLatitude() < -90 || s.getLatitude() > 90 || s.getLongitude() < -180 || s.getLongitude() > 180) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Toa do khong hop le.");
        }
        if (b.has("district")) {
            s.setDistrict(str(b, "district") == null ? "" : str(b, "district"));
        }
        if (b.has("city")) {
            s.setCity(str(b, "city") == null ? "" : str(b, "city"));
        }
        if (b.has("phone")) {
            s.setPhone(str(b, "phone"));
        }
        if (b.has("image_url")) {
            s.setImageUrl(str(b, "image_url"));
        }
        if (b.has("status")) {
            try {
                s.setStatus(Store.Status.valueOf(b.get("status").asText().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("VALIDATION_ERROR", "status phai la OPEN hoac TEMPORARILY_CLOSED.");
            }
        }
        if (b.has("supports_pickup")) {
            s.setSupportsPickup(b.get("supports_pickup").asBoolean());
        }
        if (b.has("supports_delivery")) {
            s.setSupportsDelivery(b.get("supports_delivery").asBoolean());
        }
        // shortcut: gio mo cua dung chung cho ca tuan (lay phan tu dau cua hours), nang cap khi can gio theo thu
        if (b.has("hours") && b.get("hours").isArray() && !b.get("hours").isEmpty()) {
            JsonNode h = b.get("hours").get(0);
            try {
                s.setOpeningTime(LocalTime.parse(h.get("open").asText()));
                s.setClosingTime(LocalTime.parse(h.get("close").asText()));
            } catch (RuntimeException e) {
                throw ApiException.badRequest("VALIDATION_ERROR", "hours[].open/close phai co dang HH:mm.");
            }
        }
    }

    private static Map<String, Object> dto(Store s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("name", s.getName());
        m.put("address_line", s.getAddress());
        m.put("district", s.getDistrict());
        m.put("city", s.getCity());
        m.put("latitude", s.getLatitude());
        m.put("longitude", s.getLongitude());
        m.put("phone", s.getPhone());
        m.put("status", s.getStatus());
        m.put("supports_pickup", s.isSupportsPickup());
        m.put("supports_delivery", s.isSupportsDelivery());
        m.put("image_url", s.getImageUrl());
        List<Map<String, Object>> hours = new ArrayList<>();
        for (int d = 1; d <= 7; d++) {
            Map<String, Object> h = new LinkedHashMap<>();
            h.put("day_of_week", d);
            h.put("open", s.getOpeningTime().toString());
            h.put("close", s.getClosingTime().toString());
            hours.add(h);
        }
        m.put("hours", hours);
        return m;
    }

    // ================= promotions =================

    @Transactional(readOnly = true)
    public List<PromotionService.PromotionDto> listPromotions() {
        return promotions.findAll().stream().sorted(Comparator.comparingInt(Promotion::getSortOrder))
                .map(promotionService::toDto).toList();
    }

    @Transactional(readOnly = true)
    public PromotionService.PromotionDto getPromotion(String code) {
        return promotionService.toDto(requirePromotion(code));
    }

    public PromotionService.PromotionDto createPromotion(JsonNode b) {
        String code = PromotionService.normalize(required(b, "code"));
        if (!PROMO_CODE.matcher(code).matches()) {
            throw ApiException.badRequest("VALIDATION_ERROR", "code gom 3-32 ky tu A-Z, 0-9, _ hoac -.");
        }
        if (promotions.existsById(code)) {
            throw ApiException.conflict("ID_TAKEN", "Ma '" + code + "' da ton tai.");
        }
        Promotion p = new Promotion();
        p.setCode(code);
        p.setTitle(required(b, "title"));
        p.setActive(!b.has("active") || b.get("active").asBoolean());
        p.setSortOrder(b.has("sort_order") ? b.get("sort_order").asInt() : promotions.findAll().size() + 1);
        applyPromotion(p, b);
        return promotionService.toDto(promotions.saveAndFlush(p));
    }

    public PromotionService.PromotionDto patchPromotion(String code, JsonNode b) {
        Promotion p = requirePromotion(code);
        if (b.has("title")) {
            p.setTitle(required(b, "title"));
        }
        if (b.has("active")) {
            p.setActive(b.get("active").asBoolean());
        }
        if (b.has("sort_order")) {
            p.setSortOrder(b.get("sort_order").asInt());
        }
        applyPromotion(p, b);
        return promotionService.toDto(promotions.saveAndFlush(p));
    }

    public void deletePromotion(String code) {
        Promotion p = requirePromotion(code);
        if (count("SELECT COUNT(*) FROM orders WHERE promo_code = ?", p.getCode()) > 0
                || count("SELECT COUNT(*) FROM cart WHERE promo_code = ?", p.getCode()) > 0) {
            throw inUse("Ma dang duoc dung trong don hang hoac gio hang");
        }
        promotions.deleteById(p.getCode());
        promotions.flush();
    }

    private void applyPromotion(Promotion p, JsonNode b) {
        if (b.has("description")) {
            p.setDescription(str(b, "description"));
        } else if (p.getDescription() == null) {
            p.setDescription("");
        }
        if (b.has("type")) {
            String t = b.get("type").asText("").toUpperCase(Locale.ROOT);
            if (!Set.of("PERCENT", "FIXED", "FREE_SHIP").contains(t)) {
                throw ApiException.badRequest("VALIDATION_ERROR", "type phai la PERCENT, FIXED hoac FREE_SHIP.");
            }
            p.setType(t);
        }
        if (b.has("discount_percent")) {
            int pct = b.get("discount_percent").asInt();
            if (pct < 0 || pct > 100) {
                throw ApiException.badRequest("VALIDATION_ERROR", "discount_percent phai tu 0 den 100.");
            }
            p.setDiscountPercent(pct);
        }
        if (b.has("discount_amount")) {
            p.setDiscountAmount(Math.max(0, b.get("discount_amount").asLong()));
        }
        if (b.has("min_subtotal")) {
            p.setMinSubtotal(Math.max(0, b.get("min_subtotal").asLong()));
        }
        if (b.has("max_discount")) {
            p.setMaxDiscount(b.get("max_discount").isNull() ? null : b.get("max_discount").asLong());
        }
        if (b.has("valid_from")) {
            p.setValidFrom(instant(b, "valid_from"));
        }
        if (b.has("valid_to")) {
            p.setValidTo(instant(b, "valid_to"));
        }
        if (p.getValidFrom() != null && p.getValidTo() != null && p.getValidTo().isBefore(p.getValidFrom())) {
            throw ApiException.badRequest("VALIDATION_ERROR", "valid_to phai sau valid_from.");
        }
        if (b.has("usage_limit")) {
            p.setUsageLimit(b.get("usage_limit").isNull() ? null : b.get("usage_limit").asInt());
        }
        if (b.has("per_user_limit")) {
            p.setPerUserLimit(b.get("per_user_limit").isNull() ? null : b.get("per_user_limit").asInt());
        }
        if (b.has("first_order_only")) {
            p.setFirstOrderOnly(b.get("first_order_only").asBoolean());
        }
        if (b.has("fulfillment_type")) {
            String f = str(b, "fulfillment_type");
            if (f != null && !Set.of("PICKUP", "DELIVERY").contains(f.toUpperCase(Locale.ROOT))) {
                throw ApiException.badRequest("VALIDATION_ERROR", "fulfillment_type phai la PICKUP, DELIVERY hoac null.");
            }
            p.setFulfillmentType(f == null ? null : f.toUpperCase(Locale.ROOT));
        }
        if (b.has("category_id")) {
            String c = str(b, "category_id");
            if (c != null) {
                requireCategory(c);
            }
            p.setCategoryId(c);
        }
        if (b.has("min_tier")) {
            String t = str(b, "min_tier");
            if (t != null) {
                try {
                    Tier.valueOf(t.toUpperCase(Locale.ROOT));
                } catch (IllegalArgumentException e) {
                    throw ApiException.badRequest("VALIDATION_ERROR", "min_tier phai la SILVER, GOLD hoac DIAMOND.");
                }
            }
            p.setMinTier(t == null ? null : t.toUpperCase(Locale.ROOT));
        }
        if (b.has("image_url")) {
            p.setImageUrl(str(b, "image_url"));
        }
        if (b.has("daily_from")) {
            p.setDailyFrom(str(b, "daily_from") == null ? null : LocalTime.parse(str(b, "daily_from")));
        }
        if (b.has("daily_to")) {
            p.setDailyTo(str(b, "daily_to") == null ? null : LocalTime.parse(str(b, "daily_to")));
        }
    }

    // ================= helpers =================

    private Category requireCategory(String id) {
        return categories.findById(id)
                .orElseThrow(() -> ApiException.notFound("CATEGORY_NOT_FOUND", "Khong tim thay danh muc '" + id + "'."));
    }

    private Product requireProduct(String id) {
        return products.findById(id)
                .orElseThrow(() -> ApiException.notFound("PRODUCT_NOT_FOUND", "Khong tim thay san pham '" + id + "'."));
    }

    private OptionGroup requireGroup(String id) {
        return groups.findById(id).orElseThrow(
                () -> ApiException.notFound("OPTION_GROUP_NOT_FOUND", "Khong tim thay nhom tuy chon '" + id + "'."));
    }

    private Store requireStore(String id) {
        return stores.findById(id)
                .orElseThrow(() -> ApiException.notFound("STORE_NOT_FOUND", "Khong tim thay cua hang '" + id + "'."));
    }

    private Promotion requirePromotion(String code) {
        return promotions.findById(PromotionService.normalize(code))
                .orElseThrow(() -> ApiException.notFound("PROMO_NOT_FOUND", "Khong tim thay ma '" + code + "'."));
    }

    private int count(String sql, Object... arg) {
        Integer n = jdbc.queryForObject(sql, Integer.class, arg);
        return n == null ? 0 : n;
    }

    private static ApiException inUse(String why) {
        return ApiException.conflict("IN_USE", why + ". Hay chuyen sang active=false / available=false thay vi xoa.");
    }

    private static String idFor(JsonNode b, String name) {
        String id = str(b, "id");
        id = id == null ? slug(name) : id.toLowerCase(Locale.ROOT);
        if (!id.matches("^[a-z0-9][a-z0-9-]{0,62}$")) {
            throw ApiException.badRequest("VALIDATION_ERROR", "id chi gom a-z, 0-9 va dau gach ngang.");
        }
        return id;
    }

    private static String slug(String s) {
        return Support.normalizeText(s).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
    }

    private static String required(JsonNode b, String field) {
        String v = str(b, field);
        if (v == null) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Thieu truong '" + field + "'.");
        }
        return v;
    }

    private static String str(JsonNode b, String field) {
        JsonNode n = b.get(field);
        if (n == null || n.isNull() || n.asText().isBlank()) {
            return null;
        }
        return n.asText().trim();
    }

    private static long nonNegative(JsonNode b, String field) {
        if (!b.has(field) || !b.get(field).isNumber() || b.get(field).asLong() < 0) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Truong '" + field + "' phai la so khong am.");
        }
        return b.get(field).asLong();
    }

    private static Instant instant(JsonNode b, String field) {
        String v = str(b, field);
        if (v == null) {
            return null;
        }
        try {
            return Instant.parse(v);
        } catch (RuntimeException e) {
            throw ApiException.badRequest("VALIDATION_ERROR", "'" + field + "' phai co dang ISO-8601 UTC.");
        }
    }

    private static List<String> iter(JsonNode arr) {
        List<String> out = new ArrayList<>();
        arr.forEach(n -> out.add(n.asText()));
        return out;
    }
}

package com.mimi.bamboobean.catalog;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.catalog.CatalogRepositories.OptionItemRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.ProductRepository;
import com.mimi.bamboobean.common.ApiException;

/**
 * Kiểm tra lựa chọn (size, đá, đường, topping) và tính giá ở backend.
 * Đây là nơi duy nhất quyết định giá một dòng sản phẩm.
 */
@Service
// noRollbackFor: chi doc; nguoi goi (vd CartService.fromOrder, evaluate) bat ApiException de bo qua mon loi
// ma khong danh dau transaction chung la rollback-only.
@Transactional(readOnly = true, noRollbackFor = ApiException.class)
public class PricingService {

    private static final int MAX_SUGGESTIONS = 3;

    private final ProductRepository products;
    private final OptionItemRepository optionItems;

    public PricingService(ProductRepository products, OptionItemRepository optionItems) {
        this.products = products;
        this.optionItems = optionItems;
    }

    public record ResolvedLine(Product product, ProductSize size, List<OptionItem> options, long unitPrice) {
        public Set<String> optionIds() {
            return options.stream().map(OptionItem::getId).collect(Collectors.toCollection(LinkedHashSet::new));
        }
    }

    /**
     * @param requireAvailable true khi thêm/sửa món (từ chối món hết hàng); false khi chỉ đánh giá lại giỏ.
     */
    public ResolvedLine resolve(String productId, String sizeCode, Collection<String> optionIds,
            boolean requireAvailable) {
        Product product = products.findById(productId)
                .orElseThrow(() -> ApiException.notFound("PRODUCT_NOT_FOUND",
                        "Không tìm thấy sản phẩm '" + productId + "'."));
        if (requireAvailable && !product.isAvailable()) {
            throw ApiException.unprocessable("PRODUCT_UNAVAILABLE",
                    "Sản phẩm " + product.getName() + " hiện đã hết.",
                    Map.of("product_id", product.getId(), "suggestions", suggestions(product)));
        }
        ProductSize size = resolveSize(product, sizeCode);
        List<OptionItem> chosen = resolveOptions(product, optionIds);
        long unitPrice = size.getPrice() + chosen.stream().mapToLong(OptionItem::getPrice).sum();
        return new ResolvedLine(product, size, chosen, unitPrice);
    }

    private ProductSize resolveSize(Product product, String sizeCode) {
        List<ProductSize> sizes = product.getSizes();
        if (sizeCode == null || sizeCode.isBlank()) {
            if (sizes.size() == 1) {
                return sizes.getFirst();
            }
            throw ApiException.unprocessable("SIZE_REQUIRED", "Vui lòng chọn size cho " + product.getName() + ".",
                    Map.of("product_id", product.getId(), "available_sizes", sizeList(sizes)));
        }
        return sizes.stream()
                .filter(s -> s.getCode().equalsIgnoreCase(sizeCode.trim()))
                .findFirst()
                .orElseThrow(() -> ApiException.unprocessable("INVALID_SIZE",
                        "Size '" + sizeCode + "' không có cho " + product.getName() + ".",
                        Map.of("product_id", product.getId(), "available_sizes", sizeList(sizes))));
    }

    private List<OptionItem> resolveOptions(Product product, Collection<String> optionIds) {
        Map<String, OptionGroup> allowedGroups = new LinkedHashMap<>();
        product.sortedOptionGroups().forEach(g -> allowedGroups.put(g.getId(), g));

        Map<String, List<OptionItem>> byGroup = new LinkedHashMap<>();
        Set<String> seen = new LinkedHashSet<>();
        for (String raw : optionIds == null ? List.<String>of() : optionIds) {
            if (raw == null || raw.isBlank() || !seen.add(raw.trim())) {
                continue;
            }
            String id = raw.trim();
            OptionItem option = optionItems.findById(id)
                    .orElseThrow(() -> ApiException.unprocessable("INVALID_OPTION",
                            "Tùy chọn '" + id + "' không tồn tại.",
                            Map.of("allowed_option_groups", List.copyOf(allowedGroups.keySet()))));
            OptionGroup group = option.getGroup();
            if (!allowedGroups.containsKey(group.getId())) {
                throw ApiException.unprocessable("OPTION_NOT_APPLICABLE",
                        "Tùy chọn '" + option.getName() + "' không áp dụng cho " + product.getName() + ".",
                        Map.of("option_id", id, "allowed_option_groups", List.copyOf(allowedGroups.keySet())));
            }
            if (!option.isAvailable()) {
                throw ApiException.unprocessable("OPTION_UNAVAILABLE",
                        "Tùy chọn '" + option.getName() + "' hiện đã hết.", Map.of("option_id", id));
            }
            byGroup.computeIfAbsent(group.getId(), k -> new ArrayList<>()).add(option);
        }

        List<OptionItem> result = new ArrayList<>();
        for (OptionGroup group : allowedGroups.values()) {
            List<OptionItem> chosen = byGroup.getOrDefault(group.getId(), List.of());
            if (chosen.size() > group.effectiveMaxSelect()) {
                throw ApiException.unprocessable("TOO_MANY_OPTIONS",
                        "Nhóm '" + group.getName() + "' chỉ được chọn tối đa " + group.effectiveMaxSelect() + ".",
                        Map.of("group_id", group.getId(), "max_select", group.effectiveMaxSelect()));
            }
            if (chosen.isEmpty() && group.isRequired()) {
                OptionItem fallback = group.getOptions().stream()
                        .filter(o -> o.isDefaultOption() && o.isAvailable())
                        .findFirst()
                        .orElseThrow(() -> ApiException.unprocessable("OPTION_REQUIRED",
                                "Vui lòng chọn '" + group.getName() + "'.", Map.of("group_id", group.getId())));
                chosen = List.of(fallback);
            }
            if (chosen.size() < group.getMinSelect()) {
                throw ApiException.unprocessable("OPTION_REQUIRED",
                        "Nhóm '" + group.getName() + "' cần chọn ít nhất " + group.getMinSelect() + ".",
                        Map.of("group_id", group.getId()));
            }
            chosen.stream().sorted(Comparator.comparingInt(OptionItem::getSortOrder)).forEach(result::add);
        }
        return result;
    }

    private List<Map<String, Object>> suggestions(Product product) {
        return products.findByCategory_IdOrderBySortOrderAsc(product.getCategory().getId()).stream()
                .filter(p -> p.isAvailable() && !p.getId().equals(product.getId()))
                .limit(MAX_SUGGESTIONS)
                .map(p -> Map.<String, Object>of("id", p.getId(), "name", p.getName()))
                .toList();
    }

    private static List<Map<String, Object>> sizeList(List<ProductSize> sizes) {
        return sizes.stream()
                .map(s -> Map.<String, Object>of("code", s.getCode(), "label", s.getLabel(), "price", s.getPrice()))
                .toList();
    }
}

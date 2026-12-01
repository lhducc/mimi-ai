package com.mimi.bamboobean.catalog;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.catalog.CatalogDtos.CategoryDto;
import com.mimi.bamboobean.catalog.CatalogDtos.OptionDto;
import com.mimi.bamboobean.catalog.CatalogDtos.OptionGroupDto;
import com.mimi.bamboobean.catalog.CatalogDtos.ProductDetailDto;
import com.mimi.bamboobean.catalog.CatalogDtos.ProductSummaryDto;
import com.mimi.bamboobean.catalog.CatalogDtos.SizeDto;
import com.mimi.bamboobean.catalog.CatalogDtos.StoreAreaDto;
import com.mimi.bamboobean.catalog.CatalogDtos.StoreDto;
import com.mimi.bamboobean.catalog.CatalogRepositories.CategoryRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.ProductRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.StoreRepository;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.routing.RoutingService;
import com.mimi.bamboobean.routing.RoutingService.RouteResult;

@Service
@Transactional(readOnly = true)
public class CatalogService {

    private final StoreRepository stores;
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final StoreHours storeHours;
    private final RoutingService routing;

    /** Chi hoi OSRM cho so cua hang gan nhat (theo haversine); cac cua hang con lai dung du phong. */
    private static final int ROUTED_STORES = 5;

    public CatalogService(StoreRepository stores, CategoryRepository categories, ProductRepository products,
            StoreHours storeHours, RoutingService routing) {
        this.stores = stores;
        this.categories = categories;
        this.products = products;
        this.storeHours = storeHours;
        this.routing = routing;
    }

    /** Danh sách cửa hàng; nếu có tọa độ thì sắp xếp theo khoảng cách gần nhất. */
    public List<StoreDto> listStores(Double lat, Double lng, String city) {
        return listStores(lat, lng, city, null, null, null, null);
    }

    /**
     * Tim / loc cua hang. q: tim khong dau theo tung tu tren ten + dia chi + quan; city: chua chuoi (khong dau);
     * district: trung khop (khong dau, vd "Quan 1" khong khop "Quan 10"); fulfillmentType: PICKUP | DELIVERY;
     * openNow: chi cua hang dang mo (true) hoac dang dong (false).
     */
    public List<StoreDto> listStores(Double lat, Double lng, String city, String q, String district,
            String fulfillmentType, Boolean openNow) {
        if ((lat == null) != (lng == null)) {
            throw ApiException.badRequest("INVALID_PARAMETER", "Cần gửi cả lat và lng.");
        }
        String cityFilter = Support.normalizeText(city);
        String districtFilter = Support.normalizeText(district);
        String[] terms = Support.normalizeText(q).isEmpty() ? new String[0] : Support.normalizeText(q).split(" ");
        String fulfillment = fulfillmentType == null || fulfillmentType.isBlank() ? null
                : fulfillmentType.trim().toUpperCase(java.util.Locale.ROOT);
        if (fulfillment != null && !fulfillment.equals("PICKUP") && !fulfillment.equals("DELIVERY")) {
            throw ApiException.badRequest("INVALID_PARAMETER", "fulfillment_type phải là PICKUP hoặc DELIVERY.");
        }
        List<Store> filtered = stores.findAllByOrderByIdAsc().stream()
                .filter(s -> cityFilter.isEmpty() || Support.normalizeText(s.getCity()).contains(cityFilter))
                .filter(s -> districtFilter.isEmpty() || Support.normalizeText(s.getDistrict()).equals(districtFilter))
                .filter(s -> fulfillment == null
                        || (fulfillment.equals("PICKUP") ? s.isSupportsPickup() : s.isSupportsDelivery()))
                .filter(s -> openNow == null || storeHours.isOpenNow(s) == openNow)
                .filter(s -> matchesStoreText(s, terms))
                .toList();
        if (lat == null) {
            return filtered.stream().map(s -> toStoreDto(s, null, null)).toList();
        }
        List<Store> nearest = filtered.stream()
                .sorted(Comparator.comparingDouble(s -> Support.distanceKm(lat, lng, s.getLatitude(), s.getLongitude())))
                .limit(ROUTED_STORES).toList();
        // Goi OSRM song song cho nhom gan nhat (moi cua hang -> vi tri khach, giong huong cua bao gia giao hang).
        Map<String, CompletableFuture<RouteResult>> routed = new HashMap<>();
        for (Store s : nearest) {
            routed.put(s.getId(), CompletableFuture.supplyAsync(
                    () -> routing.route(s.getLatitude(), s.getLongitude(), lat, lng)));
        }
        return filtered.stream()
                .map(s -> toStoreDto(s, lat, lng, routed.containsKey(s.getId()) ? routed.get(s.getId()).join()
                        : RoutingService.fallback(s.getLatitude(), s.getLongitude(), lat, lng)))
                .sorted(Comparator.comparing(StoreDto::distanceKm)).toList();
    }

    /** Khu vuc co cua hang: moi thanh pho kem cac quan/huyen (sap theo ten). */
    public List<StoreAreaDto> listStoreAreas() {
        Map<String, java.util.TreeSet<String>> byCity = new java.util.TreeMap<>();
        for (Store s : stores.findAllByOrderByIdAsc()) {
            byCity.computeIfAbsent(s.getCity(), k -> new java.util.TreeSet<>()).add(s.getDistrict());
        }
        return byCity.entrySet().stream()
                .map(e -> new StoreAreaDto(e.getKey(), List.copyOf(e.getValue()))).toList();
    }

    private static boolean matchesStoreText(Store s, String[] terms) {
        if (terms.length == 0) {
            return true;
        }
        String haystack = Support.normalizeText(s.getName() + " " + s.getAddress() + " " + s.getDistrict() + " "
                + s.getCity());
        for (String term : terms) {
            if (!haystack.contains(term)) {
                return false;
            }
        }
        return true;
    }

    public StoreDto getStore(String id) {
        return toStoreDto(requireStore(id), null, null);
    }

    public Store requireStore(String id) {
        return stores.findById(id)
                .orElseThrow(() -> ApiException.notFound("STORE_NOT_FOUND", "Không tìm thấy cửa hàng '" + id + "'."));
    }

    public List<CategoryDto> listCategories() {
        return categories.findAllByOrderBySortOrderAsc().stream().filter(Category::isActive)
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.getSortOrder(),
                        products.countByCategory_Id(c.getId()), c.getImageUrl()))
                .toList();
    }

    /**
     * Tìm sản phẩm. {@code q} so khớp không dấu, không phân biệt hoa thường, theo từng từ
     * (ví dụ "tra dao" khớp "Trà Đào Thạch").
     */
    public List<ProductSummaryDto> listProducts(String categoryId, String q, Boolean available) {
        List<Product> source = categoryId == null || categoryId.isBlank()
                ? products.findAllByOrderBySortOrderAsc()
                : products.findByCategory_IdOrderBySortOrderAsc(categoryId);
        String[] terms = Support.normalizeText(q).isEmpty() ? new String[0] : Support.normalizeText(q).split(" ");
        return source.stream()
                .filter(p -> available == null || p.isAvailable() == available)
                .filter(p -> matchesAll(p, terms))
                .map(CatalogService::toSummary)
                .toList();
    }

    public ProductDetailDto getProduct(String id) {
        Product p = products.findById(id)
                .orElseThrow(() -> ApiException.notFound("PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm '" + id + "'."));
        List<OptionGroupDto> groups = p.sortedOptionGroups().stream()
                .map(g -> new OptionGroupDto(g.getId(), g.getName(), g.getSelectionType(), g.isRequired(),
                        g.getMinSelect(), g.effectiveMaxSelect(),
                        g.getOptions().stream()
                                .map(o -> new OptionDto(o.getId(), o.getName(), o.getPrice(), o.isDefaultOption(),
                                        o.isAvailable()))
                                .toList()))
                .toList();
        return new ProductDetailDto(p.getId(), p.getCategory().getId(), p.getName(), p.getDescription(),
                p.getImageUrl(), p.isAvailable(), priceFrom(p), sizes(p), p.tagList(), groups);
    }

    public StoreDto toStoreDto(Store s, Double lat, Double lng) {
        return toStoreDto(s, lat, lng, lat == null ? null
                : RoutingService.fallback(s.getLatitude(), s.getLongitude(), lat, lng));
    }

    private StoreDto toStoreDto(Store s, Double lat, Double lng, RouteResult route) {
        Double distance = route == null ? null : Support.round1(route.distanceKm());
        return new StoreDto(s.getId(), s.getName(), s.getAddress(), s.getDistrict(), s.getCity(), s.getLatitude(),
                s.getLongitude(), s.getOpeningTime().toString(), s.getClosingTime().toString(), s.getStatus(),
                storeHours.isOpenNow(s), s.isSupportsDelivery(), s.isSupportsPickup(), distance, s.getImageUrl(),
                s.getPhone(), route == null ? null : route.durationMinutes(), route == null ? null : route.source());
    }

    public static ProductSummaryDto toSummary(Product p) {
        return new ProductSummaryDto(p.getId(), p.getCategory().getId(), p.getName(), p.getDescription(),
                p.getImageUrl(), p.isAvailable(), priceFrom(p), sizes(p), p.tagList());
    }

    private static boolean matchesAll(Product p, String[] terms) {
        if (terms.length == 0) {
            return true;
        }
        String haystack = Support.normalizeText(p.getName() + " " + p.getId() + " " + (p.getTags() == null ? "" : p.getTags()));
        for (String term : terms) {
            if (!haystack.contains(term)) {
                return false;
            }
        }
        return true;
    }

    private static List<SizeDto> sizes(Product p) {
        return p.getSizes().stream().map(s -> new SizeDto(s.getCode(), s.getLabel(), s.getPrice())).toList();
    }

    private static long priceFrom(Product p) {
        return p.getSizes().stream().mapToLong(ProductSize::getPrice).min().orElse(0);
    }
}

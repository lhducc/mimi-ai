package com.mimi.bamboobean.catalog;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.catalog.CatalogDtos.CategoryDto;
import com.mimi.bamboobean.catalog.CatalogDtos.ProductDetailDto;
import com.mimi.bamboobean.catalog.CatalogDtos.ProductSummaryDto;
import com.mimi.bamboobean.catalog.CatalogDtos.StoreAreaDto;
import com.mimi.bamboobean.catalog.CatalogDtos.StoreDto;
import com.mimi.bamboobean.catalog.CatalogDtos.TrendingProductDto;
import com.mimi.bamboobean.catalog.PromotionService.PromotionDto;
import com.mimi.bamboobean.me.DiscoveryService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/beverage")
@Tag(name = "Catalog", description = "Cửa hàng, danh mục và sản phẩm")
public class CatalogController {

    private final CatalogService catalog;
    private final PromotionService promotions;

    private final DiscoveryService discovery;

    public CatalogController(CatalogService catalog, PromotionService promotions, DiscoveryService discovery) {
        this.catalog = catalog;
        this.promotions = promotions;
        this.discovery = discovery;
    }

    @GetMapping("/promotions")
    @Operation(summary = "Mã ưu đãi đang hoạt động")
    public List<PromotionDto> promotions() {
        return promotions.listPublic();
    }

    @GetMapping("/stores")
    @Operation(summary = "Danh sách cửa hàng", description = "Loc: q (ten/dia chi/quan, khong dau), city, district (trung khop, khong dau), fulfillment_type=PICKUP|DELIVERY, open_now=true|false. Moi cua hang co city, district, opening_time, closing_time, supports_delivery, supports_pickup. Gửi lat/lng để sắp xếp theo khoảng cách. distance_km là km theo đường đi thật (OSRM), kèm duration_minutes và route_source (OSRM|FALLBACK). Chỉ 5 cửa hàng gần nhất theo haversine được hỏi OSRM, các cửa hàng còn lại là FALLBACK (haversine x 1.3).")
    public List<StoreDto> stores(@RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String district,
            @RequestParam(name = "fulfillment_type", required = false) String fulfillmentType,
            @RequestParam(name = "open_now", required = false) Boolean openNow) {
        return catalog.listStores(lat, lng, city, q, district, fulfillmentType, openNow);
    }

    @GetMapping("/store-areas")
    @Operation(summary = "Thanh pho va quan/huyen co cua hang",
            description = "Dung gia tri city/districts de loc GET /stores?city=&district=.")
    public List<StoreAreaDto> storeAreas() {
        return catalog.listStoreAreas();
    }

    @GetMapping("/products/trending")
    @Operation(summary = "Mon ban chay",
            description = "Theo so luong ban 30 ngay gan nhat (don da thanh toan, khong huy), chi mon con ban. store_id loc theo cua hang, "
                    + "limit mac dinh 10 (toi da 50). Moi phan tu la ProductSummary kem sold_count.")
    public List<TrendingProductDto> trending(@RequestParam(name = "store_id", required = false) String storeId,
            @RequestParam(required = false) Integer limit) {
        return discovery.trending(storeId, limit);
    }

    @GetMapping("/stores/{storeId}")
    public StoreDto store(@PathVariable String storeId) {
        return catalog.getStore(storeId);
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return catalog.listCategories();
    }

    @GetMapping("/products")
    @Operation(summary = "Danh sách / tìm kiếm sản phẩm",
            description = "q tìm không dấu theo từng từ, ví dụ q=tra dao. available=true để chỉ lấy món còn bán.")
    public List<ProductSummaryDto> products(@RequestParam(name = "category_id", required = false) String categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean available) {
        return catalog.listProducts(categoryId, q, available);
    }

    @GetMapping("/products/{productId}")
    @Operation(summary = "Chi tiết sản phẩm kèm size và nhóm tùy chọn (đá, đường, topping)")
    public ProductDetailDto product(@PathVariable String productId) {
        return catalog.getProduct(productId);
    }
}

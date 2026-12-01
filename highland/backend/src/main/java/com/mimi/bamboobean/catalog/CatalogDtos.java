package com.mimi.bamboobean.catalog;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record StoreDto(String id, String name, String address, String district, String city,
            double latitude, double longitude, String openingTime, String closingTime, Store.Status status,
            boolean isOpenNow, boolean supportsDelivery, boolean supportsPickup,
            @Schema(description = "Km theo duong di that khi gui lat/lng (null neu khong gui)") Double distanceKm,
            String imageUrl, String phone,
            @Schema(description = "Thoi gian di xe may (phut), null neu khong gui lat/lng") Integer durationMinutes,
            @Schema(description = "OSRM | FALLBACK; chi 5 cua hang gan nhat theo haversine duoc hoi OSRM") String routeSource) {
    }

    public record StoreAreaDto(String city, List<String> districts) {
    }

    /** Mon ban chay: nhu ProductSummaryDto kem sold_count (so luong ban 30 ngay gan nhat). */
    public record TrendingProductDto(@com.fasterxml.jackson.annotation.JsonUnwrapped ProductSummaryDto product,
            long soldCount) {
    }

    public record CategoryDto(String id, String name, String description, int sortOrder, long productCount,
            String imageUrl) {
    }

    public record SizeDto(String code, String label, long price) {
    }

    public record OptionDto(String id, String name, long price, boolean isDefault, boolean available) {
    }

    public record OptionGroupDto(String id, String name, OptionGroup.SelectionType selectionType, boolean required,
            int minSelect, int maxSelect, List<OptionDto> options) {
    }

    public record ProductSummaryDto(String id, String categoryId, String name, String description, String imageUrl,
            boolean available, long priceFrom, List<SizeDto> sizes, List<String> tags) {
    }

    public record ProductDetailDto(String id, String categoryId, String name, String description, String imageUrl,
            boolean available, long priceFrom, List<SizeDto> sizes, List<String> tags,
            List<OptionGroupDto> optionGroups) {
    }
}

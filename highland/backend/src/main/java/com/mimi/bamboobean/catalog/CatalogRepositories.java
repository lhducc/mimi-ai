package com.mimi.bamboobean.catalog;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

/** Gom các repository của catalog vào một file cho gọn. */
public final class CatalogRepositories {

    private CatalogRepositories() {
    }

    public interface StoreRepository extends JpaRepository<Store, String> {
        List<Store> findAllByOrderByIdAsc();
    }

    public interface CategoryRepository extends JpaRepository<Category, String> {
        List<Category> findAllByOrderBySortOrderAsc();
    }

    public interface ProductRepository extends JpaRepository<Product, String> {
        List<Product> findAllByOrderBySortOrderAsc();

        List<Product> findByCategory_IdOrderBySortOrderAsc(String categoryId);

        long countByCategory_Id(String categoryId);
    }

    public interface OptionItemRepository extends JpaRepository<OptionItem, String> {
    }

    public interface OptionGroupRepository extends JpaRepository<OptionGroup, String> {
    }

    public interface PromotionRepository extends JpaRepository<Promotion, String> {
        List<Promotion> findByActiveTrueOrderBySortOrderAsc();
    }
}

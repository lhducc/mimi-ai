package com.mimi.bamboobean.admin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.catalog.CatalogDtos.ProductSummaryDto;
import com.mimi.bamboobean.catalog.CatalogDtos.StoreDto;
import com.mimi.bamboobean.catalog.CatalogRepositories.ProductRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.StoreRepository;
import com.mimi.bamboobean.catalog.CatalogService;
import com.mimi.bamboobean.catalog.Product;
import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.config.SandboxProperties;

import jakarta.persistence.EntityManager;

@Service
public class AdminService implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminService.class);

    /** Thứ tự xóa tôn trọng khóa ngoại. */
    private static final String[] TABLES = { "review", "delivery_point", "delivery", "loyalty_txn", "notification",
            "webhook_delivery", "promotion",
            "payment_event", "payment", "order_status_history",
            "order_item_option", "order_item", "orders", "cart_item_option", "cart_item", "cart",
            "product_option_group", "option_item", "option_group", "product_size", "product", "category", "store_duty", "store",
            "user_address", "auth_session", "shipper", "app_user", "app_setting" };

    private final JdbcTemplate jdbc;
    private final EntityManager entityManager;
    private final SeedService seed;
    private final StoreRepository stores;
    private final ProductRepository products;
    private final CatalogService catalog;
    private final SandboxProperties props;

    public AdminService(JdbcTemplate jdbc, EntityManager entityManager, SeedService seed, StoreRepository stores,
            ProductRepository products, CatalogService catalog, SandboxProperties props) {
        this.jdbc = jdbc;
        this.entityManager = entityManager;
        this.seed = seed;
        this.stores = stores;
        this.products = products;
        this.catalog = catalog;
        this.props = props;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (props.seedOnStartup() && stores.count() == 0) {
            seed.seed();
            log.info("operation=seed status=done");
        }
    }

    /** Xóa toàn bộ dữ liệu (kể cả đơn hàng, thanh toán) và nạp lại bộ dữ liệu demo. */
    @Transactional
    public void reset() {
        entityManager.flush();
        entityManager.clear();
        // app_user.store_id tham chieu store: go lien ket truoc khi xoa store.
        jdbc.update("UPDATE app_user SET store_id = NULL");
        for (String table : TABLES) {
            jdbc.update("DELETE FROM " + table);
        }
        seed.seed();
        log.info("operation=sandbox_reset status=done");
    }

    @Transactional
    public ProductSummaryDto setProductAvailability(String productId, boolean available) {
        Product p = products.findById(productId)
                .orElseThrow(() -> ApiException.notFound("PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm."));
        p.setAvailable(available);
        return CatalogService.toSummary(p);
    }

    @Transactional
    public StoreDto setStoreStatus(String storeId, Store.Status status) {
        Store s = catalog.requireStore(storeId);
        s.setStatus(status);
        return catalog.toStoreDto(s, null, null);
    }
}

package com.mimi.bamboobean.admin;

import java.time.Instant;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.catalog.CatalogRepositories.CategoryRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.OptionGroupRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.ProductRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.PromotionRepository;
import com.mimi.bamboobean.catalog.CatalogRepositories.StoreRepository;
import com.mimi.bamboobean.catalog.Category;
import com.mimi.bamboobean.catalog.OptionGroup;
import com.mimi.bamboobean.catalog.OptionItem;
import com.mimi.bamboobean.catalog.Product;
import com.mimi.bamboobean.catalog.ProductSize;
import com.mimi.bamboobean.catalog.Promotion;
import com.mimi.bamboobean.catalog.Store;

/**
 * Dữ liệu demo. Bamboo Bean Coffee là thương hiệu hư cấu; tên món là tên đồ uống phổ biến, không gắn thương hiệu;
 * giá, địa chỉ, tọa độ và tình trạng còn hàng là dữ liệu tự xây dựng cho sandbox, KHÔNG phải dữ liệu chính thức.
 * Chạy khi khởi động (bảng store rỗng) và mỗi lần reset.
 */
@Service
public class SeedService {

    private static final String[][] SML = { { "S", "Nhỏ" }, { "M", "Vừa" }, { "L", "Lớn" } };

    private final StoreRepository stores;
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final OptionGroupRepository groups;
    private final PromotionRepository promotions;
    private final SeedPeopleService people;

    private int productOrder;

    public SeedService(StoreRepository stores, CategoryRepository categories, ProductRepository products,
            OptionGroupRepository groups, PromotionRepository promotions, SeedPeopleService people) {
        this.stores = stores;
        this.categories = categories;
        this.products = products;
        this.groups = groups;
        this.promotions = promotions;
        this.people = people;
    }

    @Transactional
    public void seed() {
        productOrder = 0;
        seedStores();

        OptionGroup ice = group("ice", "Lượng đá", OptionGroup.SelectionType.SINGLE, true, 1, 1, 1,
                opt("ice-none", "Không đá", 0), opt("ice-less", "Ít đá", 0),
                def("ice-normal", "Đá bình thường"), opt("ice-more", "Nhiều đá", 0));
        OptionGroup sugar = group("sugar", "Lượng đường", OptionGroup.SelectionType.SINGLE, true, 1, 1, 2,
                opt("sugar-0", "Không đường", 0), opt("sugar-30", "30% đường", 0), opt("sugar-50", "50% đường", 0),
                opt("sugar-70", "70% đường", 0), def("sugar-100", "100% đường (bình thường)"));
        OptionGroup toppingCoffee = group("topping-coffee", "Topping cà phê", OptionGroup.SelectionType.MULTI, false,
                0, 2, 3,
                opt("topping-espresso-shot", "Thêm shot espresso", 10000),
                opt("topping-kem-sua", "Kem sữa", 10000),
                opt("topping-thach-ca-phe", "Thạch cà phê", 10000));
        OptionGroup toppingTea = group("topping-tea", "Topping trà", OptionGroup.SelectionType.MULTI, false, 0, 3, 3,
                opt("topping-thach-dao", "Thạch đào", 10000),
                opt("topping-thach-vai", "Thạch vải", 10000),
                opt("topping-tran-chau-trang", "Trân châu trắng", 10000),
                opt("topping-cu-nang", "Củ năng", 10000));

        List<OptionGroup> icedCoffee = List.of(ice, sugar, toppingCoffee);
        List<OptionGroup> hotCoffee = List.of(sugar, toppingCoffee);
        List<OptionGroup> tea = List.of(ice, sugar, toppingTea);
        List<OptionGroup> iceSugar = List.of(ice, sugar);
        List<OptionGroup> sugarOnly = List.of(sugar);

        Category caPhe = category("ca-phe", "Cà Phê", 1,
                "Cà phê phin truyền thống, cà phê kem và cà phê espresso.");
        Category tra = category("tra", "Trà", 2, "Trà Việt phong cách hiện đại, kết hợp trái cây và thạch.");
        Category daXay = category("da-xay", "Đá Xay", 3, "Thức uống đá xay mát lạnh.");
        Category khac = category("khac", "Bánh & Khác", 4, "Bánh ngọt, bánh mì dùng kèm đồ uống.");
        Category matcha = category("matcha", "Matcha & Cacao", 5, "Matcha, cacao nóng và lạnh.");
        Category nuocEp = category("nuoc-ep", "Nước Ép & Sinh Tố", 6, "Nước ép và sinh tố trái cây tươi.");

        product(caPhe, "ca-phe-sua-da", "Cà Phê Sữa Đá", "Cà phê phin đậm đà pha cùng sữa đặc, uống với đá.",
                new long[] { 29000, 39000, 45000 }, true, icedCoffee, "best-seller,ca-phe-phin");
        product(caPhe, "ca-phe-den-da", "Cà Phê Đen Đá", "Cà phê phin nguyên chất, đậm vị, uống với đá.",
                new long[] { 29000, 35000, 39000 }, true, icedCoffee, "ca-phe-phin");
        product(caPhe, "bac-xiu-da", "Bạc Xỉu Đá", "Nhiều sữa, ít cà phê, vị ngọt béo nhẹ nhàng.",
                new long[] { 29000, 39000, 45000 }, true, icedCoffee, "ca-phe-phin");
        product(caPhe, "ca-phe-sua-nong", "Cà Phê Sữa Nóng", "Cà phê phin sữa đặc, dùng nóng.",
                new long[] { 29000, 39000 }, true, hotCoffee, "ca-phe-phin,nong");
        product(caPhe, "ca-phe-den-nong", "Cà Phê Đen Nóng", "Cà phê phin đen, dùng nóng.",
                new long[] { 29000, 35000 }, true, hotCoffee, "ca-phe-phin,nong");
        product(caPhe, "ca-phe-kem-hanh-nhan", "Cà Phê Kem Hạnh Nhân", "Cà phê phin êm vị kết hợp sữa hạnh nhân.",
                new long[] { 45000, 49000, 55000 }, true, icedCoffee, "ca-phe-kem");
        product(caPhe, "ca-phe-kem-sua", "Cà Phê Kem Sữa", "Cà phê phin êm vị phủ lớp kem sữa béo mịn.",
                new long[] { 45000, 49000, 55000 }, true, icedCoffee, "ca-phe-kem,best-seller");
        product(caPhe, "ca-phe-kem-socola", "Cà Phê Kem Sô-cô-la", "Cà phê phin êm vị hòa quyện sô-cô-la.",
                new long[] { 45000, 49000, 55000 }, true, icedCoffee, "ca-phe-kem");
        product(caPhe, "americano-da", "Americano Đá", "Espresso pha loãng với nước, uống với đá.",
                new long[] { 45000, 55000, 59000 }, true, icedCoffee, "espresso");
        product(caPhe, "latte-da", "Latte Đá", "Espresso và sữa tươi, uống với đá.",
                new long[] { 55000, 65000, 69000 }, true, icedCoffee, "espresso");
        product(caPhe, "cappuccino-nong", "Cappuccino Nóng", "Espresso, sữa nóng và lớp bọt sữa dày.",
                new long[] { 55000, 65000, 69000 }, true, hotCoffee, "espresso,nong");
        product(caPhe, "caramel-macchiato-da", "Caramel Macchiato Đá", "Sữa tươi, espresso và sốt caramel.",
                new long[] { 65000, 69000, 75000 }, true, icedCoffee, "espresso");
        product(caPhe, "ca-phe-muoi-da", "Cà Phê Muối Đá", "Cà phê phin phủ lớp kem muối béo mặn nhẹ.",
                new long[] { 39000, 49000, 55000 }, true, icedCoffee, "ca-phe-phin,best-seller");
        product(caPhe, "espresso-nong", "Espresso Nóng", "Espresso nguyên chất, đậm và thơm.",
                new long[] { 45000, 55000 }, true, hotCoffee, "espresso,nong");
        product(caPhe, "mocha-da", "Mocha Đá", "Espresso, sô-cô-la và sữa tươi, uống với đá.",
                new long[] { 55000, 65000, 69000 }, true, icedCoffee, "espresso");

        product(tra, "tra-sen-hat-sen", "Trà Sen Hạt Sen", "Trà Oolong, hạt sen và lớp kem sữa.",
                new long[] { 45000, 55000, 65000 }, true, tea, "best-seller");
        product(tra, "tra-dao-thach", "Trà Đào Thạch", "Trà đen, đào miếng và thạch đào.",
                new long[] { 45000, 55000, 65000 }, true, tea, "best-seller,trai-cay");
        product(tra, "tra-xanh-dao", "Trà Xanh Đào", "Trà xanh thanh mát với đào.",
                new long[] { 45000, 55000, 65000 }, true, tea, "trai-cay");
        product(tra, "tra-vai-thach", "Trà Vải Thạch", "Trà đen, vải và thạch vải.",
                new long[] { 45000, 55000, 65000 }, true, tea, "trai-cay");
        product(tra, "tra-xanh-dau-do", "Trà Xanh Đậu Đỏ", "Trà xanh sữa với đậu đỏ.",
                new long[] { 45000, 55000, 65000 }, false, tea, "");
        product(tra, "tra-chanh-day", "Trà Chanh Dây", "Trà xanh, chanh dây tươi và hạt chia.",
                new long[] { 45000, 55000, 65000 }, true, tea, "chanh-day");
        product(tra, "tra-xoai-nhiet-doi", "Trà Xoài Nhiệt Đới", "Trà ô long, xoài chín và thạch trái cây.",
                new long[] { 49000, 59000, 69000 }, true, tea, "xoai");

        product(daXay, "da-xay-tra-xanh", "Đá Xay Trà Xanh", "Trà xanh đá xay, thạch và kem.",
                new long[] { 55000, 65000, 69000 }, true, List.of(sugar, toppingTea), "best-seller");
        product(daXay, "da-xay-ca-phe-caramel", "Đá Xay Cà Phê Caramel", "Cà phê phin đá xay với sốt caramel.",
                new long[] { 55000, 65000, 69000 }, true, List.of(sugar, toppingCoffee), "ca-phe");
        product(daXay, "da-xay-ca-phe", "Đá Xay Cà Phê", "Cà phê phin đá xay vị truyền thống.",
                new long[] { 55000, 65000, 69000 }, true, List.of(sugar, toppingCoffee), "ca-phe");
        product(daXay, "da-xay-cookies-cream", "Đá Xay Cookies & Cream", "Bánh quy sô-cô-la đá xay cùng kem.",
                new long[] { 55000, 65000, 69000 }, true, List.of(sugar), "");
        product(daXay, "da-xay-socola", "Đá Xay Sô-cô-la", "Sô-cô-la đá xay đậm vị.",
                new long[] { 55000, 65000, 69000 }, true, List.of(sugar), "");

        product(matcha, "matcha-latte-da", "Matcha Latte Đá", "Bột matcha Nhật pha sữa tươi, uống với đá.",
                new long[] { 55000, 65000, 69000 }, true, iceSugar, "matcha,best-seller");
        product(matcha, "matcha-latte-nong", "Matcha Latte Nóng", "Matcha pha sữa tươi nóng.",
                new long[] { 55000, 65000 }, true, sugarOnly, "matcha,nong");
        product(matcha, "da-xay-matcha", "Đá Xay Matcha", "Matcha đá xay phủ kem tươi.",
                new long[] { 59000, 69000, 75000 }, true, sugarOnly, "matcha");
        product(matcha, "cacao-da", "Cacao Đá", "Cacao đậm vị pha sữa, uống với đá.",
                new long[] { 49000, 59000, 65000 }, true, iceSugar, "cacao");
        product(matcha, "cacao-nong", "Cacao Nóng", "Cacao nóng béo ngậy.",
                new long[] { 49000, 59000 }, true, sugarOnly, "cacao,nong");

        product(nuocEp, "nuoc-ep-cam", "Nước Ép Cam", "Cam tươi vắt nguyên chất.",
                new long[] { 39000, 49000 }, true, iceSugar, "trai-cay");
        product(nuocEp, "nuoc-ep-dua-hau", "Nước Ép Dưa Hấu", "Dưa hấu tươi ép mát lạnh.",
                new long[] { 35000, 45000 }, true, iceSugar, "trai-cay");
        product(nuocEp, "sinh-to-bo", "Sinh Tố Bơ", "Bơ sáp xay cùng sữa, béo mịn.",
                new long[] { 49000, 59000 }, true, sugarOnly, "trai-cay");
        product(nuocEp, "sinh-to-xoai", "Sinh Tố Xoài", "Xoài chín xay cùng sữa chua.",
                new long[] { 45000, 55000 }, true, sugarOnly, "trai-cay");

        product(khac, "banh-mi-thit-nuong", "Bánh Mì Thịt Nướng", "Bánh mì giòn với thịt nướng.",
                new long[] { 25000 }, true, List.of(), "an-nhe");
        product(khac, "banh-chuoi", "Bánh Chuối", "Bánh chuối nướng mềm thơm.",
                new long[] { 29000 }, true, List.of(), "banh-ngot");
        product(khac, "tiramisu", "Bánh Tiramisu", "Tiramisu vị cà phê.",
                new long[] { 35000 }, true, List.of(), "banh-ngot");
        product(khac, "mousse-dao", "Bánh Mousse Đào", "Mousse đào mát lạnh.",
                new long[] { 35000 }, true, List.of(), "banh-ngot");
        product(khac, "banh-pho-mai-chanh-day", "Bánh Phô Mai Chanh Dây", "Bánh phô mai vị chanh dây.",
                new long[] { 35000 }, true, List.of(), "banh-ngot");
        product(khac, "banh-croissant", "Bánh Croissant Bơ", "Bánh sừng bò bơ giòn xốp.",
                new long[] { 32000 }, true, List.of(), "an-nhe,banh-ngot");
        product(khac, "banh-mi-ga-xe", "Bánh Mì Gà Xé", "Bánh mì giòn với gà xé và rau.",
                new long[] { 29000 }, true, List.of(), "an-nhe");

        seedPromotions();
        people.seed();
    }

    private void seedStores() {
        store("bb-nguyen-hue", "Bamboo Bean Nguyễn Huệ", "Phố đi bộ Nguyễn Huệ, Phường Bến Nghé", "Quận 1",
                10.7740, 106.7038, "07:00", "23:00", Store.Status.OPEN, true, "028 0000 0001");
        store("bb-ly-thuong-kiet", "Bamboo Bean Lý Thường Kiệt", "Đường Lý Thường Kiệt, Phường 14", "Quận 10",
                10.7735, 106.6595, "07:00", "22:30", Store.Status.OPEN, true, "028 0000 0002");
        store("bb-vo-van-ngan", "Bamboo Bean Võ Văn Ngân", "Đường Võ Văn Ngân, Phường Linh Chiểu",
                "TP. Thủ Đức", 10.8504, 106.7717, "07:00", "22:30", Store.Status.OPEN, true, "028 0000 0003");
        store("bb-cong-hoa", "Bamboo Bean Cộng Hòa", "Đường Cộng Hòa, Phường 4", "Quận Tân Bình",
                10.8012, 106.6527, "06:30", "22:00", Store.Status.OPEN, false, "028 0000 0004");
        store("bb-phu-my-hung", "Bamboo Bean Phú Mỹ Hưng", "Đường Nguyễn Văn Linh, Phường Tân Phong", "Quận 7",
                10.7292, 106.7188, "07:00", "22:30", Store.Status.TEMPORARILY_CLOSED, true, "028 0000 0005");
        store("bb-pasteur", "Bamboo Bean Pasteur", "Đường Pasteur, Phường Bến Nghé", "Quận 1",
                10.7835, 106.6945, "07:00", "22:30", Store.Status.OPEN, true, "028 0000 0006");
        store("bb-thao-dien", "Bamboo Bean Thảo Điền", "Đường Xuân Thủy, Phường Thảo Điền", "TP. Thủ Đức",
                10.8035, 106.7407, "07:00", "22:30", Store.Status.OPEN, true, "028 0000 0007");
        store("bb-dien-bien-phu", "Bamboo Bean Điện Biên Phủ", "Đường Điện Biên Phủ, Phường 22",
                "Quận Bình Thạnh", 10.7990, 106.7110, "07:00", "22:30", Store.Status.OPEN, true, "028 0000 0008");
        store("bb-quang-trung", "Bamboo Bean Quang Trung", "Đường Quang Trung, Phường 10", "Quận Gò Vấp",
                10.8355, 106.6660, "06:30", "22:30", Store.Status.OPEN, true, "028 0000 0009");
        store("bb-landmark-81", "Bamboo Bean Landmark 81", "Vinhomes Central Park, Phường 22",
                "Quận Bình Thạnh", 10.7951, 106.7218, "08:00", "23:00", Store.Status.OPEN, true, "028 0000 0010");
    }

    /** 13 mã: đủ loại điều kiện và trạng thái (ACTIVE, UPCOMING, EXPIRED, EXHAUSTED). */
    private void seedPromotions() {
        Instant now = Instant.now();
        promo("BBSANDBOX5", "Giảm 5% cho đơn từ 100.000đ", "PERCENT", 5, 0, 100_000, null, 1).image("promo-sandbox");
        promo("BBSANDBOX10", "Giảm 10% cho đơn từ 250.000đ", "PERCENT", 10, 0, 250_000, null, 2)
                .image("promo-sandbox");
        promo("BBSANDBOX15", "Giảm 15% cho đơn từ 500.000đ", "PERCENT", 15, 0, 500_000, null, 3)
                .image("promo-sandbox");
        promo("BBSANDBOX20", "Giảm 20% cho đơn từ 800.000đ", "PERCENT", 20, 0, 800_000, null, 4)
                .image("promo-sandbox");
        promo("FREESHIP", "Miễn phí giao hàng (tối đa 30.000đ)", "FREE_SHIP", 0, 30_000, 60_000, null, 5)
                .image("promo-freeship").fulfillment("DELIVERY").limits(500, 5);
        promo("GIAM20K", "Giảm 20.000đ cho đơn từ 99.000đ", "FIXED", 0, 20_000, 99_000, null, 6)
                .image("promo-giam20k").limits(1000, null);
        promo("NEWUSER", "Khách mới giảm 30% (tối đa 40.000đ)", "PERCENT", 30, 0, 0, 40_000L, 7)
                .image("promo-newuser").firstOrder().limits(1000, 1);
        promo("TRAME", "Giảm 15% các món Trà", "PERCENT", 15, 0, 0, null, 8).image("promo-tra").category("tra");
        promo("GOLDONLY", "Đặc quyền hạng Vàng: giảm 10% (tối đa 50.000đ)", "PERCENT", 10, 0, 0, 50_000L, 9)
                .image("promo-gold").tier("GOLD");
        promo("HAPPYHOUR", "Happy Hour 14h-17h giảm 20% (tối đa 30.000đ)", "PERCENT", 20, 0, 0, 30_000L, 10)
                .image("promo-happyhour").daily(LocalTime.of(14, 0), LocalTime.of(17, 0))
                .window(now.minus(30, ChronoUnit.DAYS), now.plus(90, ChronoUnit.DAYS));
        promo("CHAOHE", "Chào hè giảm 25% (sắp diễn ra)", "PERCENT", 25, 0, 150_000, 50_000L, 11)
                .image("promo-sandbox").window(now.plus(7, ChronoUnit.DAYS), now.plus(60, ChronoUnit.DAYS));
        promo("TETSALE", "Ưu đãi Tết giảm 20.000đ (đã hết hạn)", "FIXED", 0, 20_000, 80_000, null, 12)
                .image("promo-sandbox").window(now.minus(60, ChronoUnit.DAYS), now.minus(3, ChronoUnit.DAYS));
        promo("FLASH50", "Flash sale giảm 50% (đã hết lượt)", "PERCENT", 50, 0, 0, 30_000L, 13)
                .image("promo-sandbox").limits(100, null).used(100);
    }

    /** Builder nhỏ để khai báo mã ưu đãi ngắn gọn. */
    private static final class PromoSpec {
        private final Promotion p;

        PromoSpec(Promotion p) {
            this.p = p;
        }

        PromoSpec image(String banner) {
            p.setImageUrl("/images/banners/" + banner + ".jpg");
            return this;
        }

        PromoSpec fulfillment(String f) {
            p.setFulfillmentType(f);
            return this;
        }

        PromoSpec limits(Integer total, Integer perUser) {
            p.setUsageLimit(total);
            p.setPerUserLimit(perUser);
            return this;
        }

        PromoSpec used(int n) {
            p.setUsedCount(n);
            return this;
        }

        PromoSpec firstOrder() {
            p.setFirstOrderOnly(true);
            return this;
        }

        PromoSpec category(String id) {
            p.setCategoryId(id);
            return this;
        }

        PromoSpec tier(String t) {
            p.setMinTier(t);
            return this;
        }

        PromoSpec daily(LocalTime from, LocalTime to) {
            p.setDailyFrom(from);
            p.setDailyTo(to);
            return this;
        }

        PromoSpec window(Instant from, Instant to) {
            p.setValidFrom(from);
            p.setValidTo(to);
            return this;
        }
    }

    private PromoSpec promo(String code, String title, String type, int percent, long amount, long min,
            Long maxDiscount, int sort) {
        Promotion p = new Promotion();
        p.setCode(code);
        p.setTitle(title);
        p.setDescription("Mã demo, chỉ dùng trong sandbox. Bamboo Bean Coffee là thương hiệu hư cấu dùng cho demo MoMo Tech Contest 2026.");
        p.setType(type);
        p.setDiscountPercent(percent);
        p.setDiscountAmount(amount);
        p.setMinSubtotal(min);
        p.setMaxDiscount(maxDiscount);
        p.setActive(true);
        p.setSortOrder(sort);
        return new PromoSpec(promotions.save(p)); // dung ban managed tra ve de cac thay doi tiep theo duoc luu
    }

    private void store(String id, String name, String address, String district, double lat, double lng,
            String open, String close, Store.Status status, boolean delivery, String phone) {
        Store s = new Store();
        s.setId(id);
        s.setName(name);
        s.setAddress(address);
        s.setDistrict(district);
        s.setCity("TP. Hồ Chí Minh");
        s.setLatitude(lat);
        s.setLongitude(lng);
        s.setOpeningTime(LocalTime.parse(open));
        s.setClosingTime(LocalTime.parse(close));
        s.setStatus(status);
        s.setSupportsDelivery(delivery);
        s.setSupportsPickup(true);
        s.setPhone(phone);
        s.setImageUrl("/images/stores/" + id + ".jpg");
        stores.save(s);
    }

    private Category category(String id, String name, int sort, String description) {
        Category c = new Category();
        c.setId(id);
        c.setName(name);
        c.setSortOrder(sort);
        c.setDescription(description);
        c.setImageUrl("/images/categories/" + id + ".jpg");
        c.setActive(true);
        return categories.save(c);
    }

    private record OptSpec(String id, String name, long price, boolean isDefault) {
    }

    private static OptSpec opt(String id, String name, long price) {
        return new OptSpec(id, name, price, false);
    }

    private static OptSpec def(String id, String name) {
        return new OptSpec(id, name, 0, true);
    }

    private OptionGroup group(String id, String name, OptionGroup.SelectionType type, boolean required, int min,
            int max, int sort, OptSpec... specs) {
        OptionGroup g = new OptionGroup();
        g.setId(id);
        g.setName(name);
        g.setSelectionType(type);
        g.setRequired(required);
        g.setMinSelect(min);
        g.setMaxSelect(max);
        g.setSortOrder(sort);
        int i = 0;
        for (OptSpec spec : specs) {
            OptionItem o = new OptionItem();
            o.setId(spec.id());
            o.setGroup(g);
            o.setName(spec.name());
            o.setPrice(spec.price());
            o.setDefaultOption(spec.isDefault());
            o.setAvailable(true);
            o.setSortOrder(i++);
            g.getOptions().add(o);
        }
        return groups.save(g);
    }

    private void product(Category category, String id, String name, String description, long[] prices,
            boolean available, List<OptionGroup> optionGroups, String tags) {
        Product p = new Product();
        p.setId(id);
        p.setCategory(category);
        p.setName(name);
        p.setDescription(description);
        p.setImageUrl("/images/products/" + id + ".jpg");
        p.setAvailable(available);
        p.setFeatured(tags != null && tags.contains("best-seller"));
        p.setSortOrder(++productOrder);
        p.setTags(tags == null || tags.isBlank() ? null : tags);
        if (prices.length == 1) {
            p.getSizes().add(size(p, "STD", "Tiêu chuẩn", prices[0], 0));
        } else {
            for (int i = 0; i < prices.length; i++) {
                p.getSizes().add(size(p, SML[i][0], SML[i][1], prices[i], i));
            }
        }
        p.getOptionGroups().addAll(optionGroups);
        products.save(p);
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
}

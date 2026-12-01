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
                opt("ice-none", "Không đá", 0), opt("ice-less", "Ít đá", 0), def("ice-normal", "Đá bình thường"));
        OptionGroup heat = group("heat", "Độ nóng", OptionGroup.SelectionType.SINGLE, true, 1, 1, 1,
                def("heat-warm", "Nóng vừa"), opt("heat-hot", "Nóng", 0));
        OptionGroup sugar = group("sugar", "Lượng đường", OptionGroup.SelectionType.SINGLE, true, 1, 1, 2,
                opt("sugar-0", "Không đường (0%)", 0), opt("sugar-30", "30% đường", 0), opt("sugar-50", "50% đường", 0),
                opt("sugar-70", "70% đường", 0), def("sugar-100", "100% đường (bình thường)"));
        OptionGroup topping = group("topping", "Topping", OptionGroup.SelectionType.MULTI, false, 0, 3, 3,
                opt("topping-tran-chau-trang", "Trân châu trắng", 10000),
                opt("topping-thach-dua", "Thạch dừa", 10000),
                opt("topping-thach-trai-cay", "Thạch trái cây", 10000),
                opt("topping-kem-pho-mai", "Kem phô mai", 15000),
                opt("topping-shot-ca-phe", "Shot cà phê thêm", 15000),
                opt("topping-kem-tuoi", "Kem tươi", 12000));

        List<OptionGroup> iced = List.of(ice, sugar, topping);
        List<OptionGroup> hot = List.of(heat, sugar, topping);
        List<OptionGroup> blended = List.of(sugar, topping);
        List<OptionGroup> juice = List.of(ice, sugar);
        List<OptionGroup> none = List.of();

        Category caPhe = category("ca-phe", "Cà Phê", 1, "Phin truyền thống và cà phê máy");
        Category caPheKem = category("ca-phe-kem", "Cà Phê Kem", 2, "Cà phê phủ lớp kem sữa mịn");
        Category traTraiCay = category("tra-trai-cay", "Trà Trái Cây", 3, "Trà ủ lạnh cùng trái cây và thạch");
        Category traSua = category("tra-sua", "Trà Sữa", 4, "Trà sữa và trân châu");
        Category daXay = category("da-xay", "Đá Xay", 5, "Đá xay mát lạnh, phủ kem tươi");
        Category matchaChoco = category("matcha-choco", "Matcha & Chocolate", 6, "Matcha Nhật và cacao nguyên chất");
        Category nuocEp = category("nuoc-ep", "Nước Ép & Soda", 7, "Nước ép tươi và soda trái cây");
        Category banh = category("banh", "Bánh Ngọt", 8, "Bánh ngọt dùng kèm đồ uống");
        Category doAn = category("do-an", "Bánh Mì & Đồ Ăn", 9, "Bánh mì, món mặn ăn nhanh");
        Category dongGoi = category("dong-goi", "Cà Phê Đóng Gói & Quà Tặng", 10,
                "Cà phê rang xay, bình giữ nhiệt, hộp quà");

        // ---- Cà Phê (9) ----
        product(caPhe, "ca-phe-sua-da", "Cà Phê Sữa Đá",
                "Cà phê phin rang đậm nhỏ giọt chậm, hòa với sữa đặc cho vị đắng dịu, hậu ngọt béo. Dùng với đá viên.",
                new long[] { 29000, 39000, 45000 }, true, iced, "best-seller,ca-phe-phin");
        product(caPhe, "ca-phe-den-da", "Cà Phê Đen Đá",
                "Cà phê phin nguyên chất không đường sữa, vị đắng rõ, hương rang đậm và hậu chua nhẹ. Dành cho người thích cà phê mạnh.",
                new long[] { 29000, 35000, 39000 }, true, iced, "ca-phe-phin");
        product(caPhe, "bac-xiu-da", "Bạc Xỉu Đá",
                "Sữa tươi và sữa đặc là chính, thêm một chút cà phê phin để lấy hương. Vị ngọt béo, êm, ít đắng.",
                new long[] { 29000, 39000, 45000 }, true, iced, "ca-phe-phin");
        product(caPhe, "ca-phe-sua-nong", "Cà Phê Sữa Nóng",
                "Cà phê phin pha cùng sữa đặc, dùng nóng. Hương rang thơm rõ, vị đậm vừa và ngọt béo.",
                new long[] { 29000, 39000 }, true, hot, "ca-phe-phin,nong");
        product(caPhe, "ca-phe-muoi-da", "Cà Phê Muối Đá",
                "Cà phê phin phủ lớp kem sữa có một chút muối biển. Vị mặn nhẹ cân lại vị đắng, béo mịn và dễ uống.",
                new long[] { 39000, 49000, 55000 }, true, iced, "ca-phe-phin,best-seller");
        product(caPhe, "americano-da", "Americano Đá",
                "Hai shot espresso pha với nước lạnh và đá. Vị đắng thanh, sạch, hương hạt rang rõ và không có sữa.",
                new long[] { 45000, 55000, 59000 }, true, iced, "espresso");
        product(caPhe, "latte-da", "Latte Đá",
                "Espresso đậm hòa cùng sữa tươi lạnh, uống với đá. Vị cà phê dịu, nhiều sữa, béo nhẹ.",
                new long[] { 55000, 65000, 69000 }, true, iced, "espresso");
        product(caPhe, "cappuccino-nong", "Cappuccino Nóng",
                "Espresso, sữa nóng và lớp bọt sữa dày mịn. Hương cà phê rõ hơn latte, vị béo và ấm.",
                new long[] { 55000, 65000 }, true, hot, "espresso,nong");
        product(caPhe, "caramel-macchiato-da", "Caramel Macchiato Đá",
                "Sữa tươi lạnh, một shot espresso rót lên trên và sốt caramel rưới mặt. Vị ngọt bơ, đắng nhẹ ở cuối.",
                new long[] { 65000, 69000, 75000 }, true, iced, "espresso");

        // ---- Cà Phê Kem (5) ----
        product(caPheKem, "ca-phe-kem-sua", "Cà Phê Kem Sữa",
                "Cà phê phin êm vị, phủ lớp kem sữa béo mịn. Uống từng ngụm sẽ thấy vị đắng chuyển dần sang béo ngọt.",
                new long[] { 45000, 49000, 55000 }, true, iced, "ca-phe-kem,best-seller");
        product(caPheKem, "ca-phe-kem-hanh-nhan", "Cà Phê Kem Hạnh Nhân",
                "Cà phê phin phủ kem sữa và hạnh nhân lát rang. Hương hạt bùi thơm, vị béo ngọt dịu.",
                new long[] { 45000, 49000, 55000 }, true, iced, "ca-phe-kem");
        product(caPheKem, "ca-phe-kem-socola", "Cà Phê Kem Sô-cô-la",
                "Cà phê phin hòa sô-cô-la đen, phủ kem sữa bên trên. Vị đắng của cà phê và cacao đi cùng lớp kem béo.",
                new long[] { 45000, 49000, 55000 }, true, iced, "ca-phe-kem");
        product(caPheKem, "ca-phe-kem-dua", "Cà Phê Kem Dừa",
                "Cà phê phin kết hợp nước cốt dừa, phủ kem dừa béo. Thơm mùi dừa, vị ngọt mát, hậu đắng nhẹ.",
                new long[] { 45000, 49000, 55000 }, true, iced, "ca-phe-kem");
        product(caPheKem, "ca-phe-kem-caramel", "Cà Phê Kem Caramel",
                "Cà phê phin, sốt caramel và lớp kem sữa mịn. Vị ngọt cháy của caramel làm dịu vị đắng của cà phê.",
                new long[] { 49000, 55000, 59000 }, true, iced, "ca-phe-kem");

        // ---- Trà Trái Cây (8) ----
        product(traTraiCay, "tra-dao-thach", "Trà Đào Thạch",
                "Trà đen ủ lạnh, đào ngâm cắt miếng và thạch đào dai giòn. Vị chua ngọt, thơm mùi đào, uống mát.",
                new long[] { 45000, 55000, 65000 }, true, iced, "best-seller,trai-cay");
        product(traTraiCay, "tra-dao-cam-sa", "Trà Đào Cam Sả",
                "Trà đen, đào miếng, cam tươi và sả đập. Vị chua thanh của cam, hương sả ấm và thơm.",
                new long[] { 49000, 59000, 65000 }, true, iced, "trai-cay,best-seller");
        product(traTraiCay, "tra-xanh-dao", "Trà Xanh Đào",
                "Trà xanh ủ lạnh thêm đào miếng. Vị chát nhẹ của trà, hậu ngọt thơm mùi đào.",
                new long[] { 45000, 55000, 65000 }, true, iced, "trai-cay");
        product(traTraiCay, "tra-vai-thach", "Trà Vải Thạch",
                "Trà đen ủ lạnh, quả vải ngâm và thạch vải. Vị ngọt thanh, hương vải thơm, thạch giòn mát.",
                new long[] { 45000, 55000, 65000 }, true, iced, "trai-cay");
        product(traTraiCay, "tra-chanh-day", "Trà Chanh Dây",
                "Trà xanh, nước cốt chanh dây tươi và hạt chia. Vị chua rõ, thơm mùi chanh dây, hậu ngọt.",
                new long[] { 45000, 55000, 65000 }, true, iced, "chanh-day");
        product(traTraiCay, "tra-xoai-nhiet-doi", "Trà Xoài Nhiệt Đới",
                "Trà ô long ủ lạnh, xoài chín xay nhuyễn và thạch trái cây. Vị ngọt thơm, béo nhẹ của xoài.",
                new long[] { 49000, 59000, 69000 }, true, iced, "xoai");
        product(traTraiCay, "tra-sen-hat-sen", "Trà Ô Long Hạt Sen",
                "Trà ô long ủ lạnh, hạt sen hầm mềm và lớp kem sữa. Hương trà thanh, hạt sen bùi, vị béo vừa.",
                new long[] { 45000, 55000, 65000 }, true, iced, "best-seller");
        product(traTraiCay, "tra-oi-hong", "Trà Ổi Hồng",
                "Trà xanh với nước ép ổi hồng và một chút muối. Vị ngọt thơm của ổi, chua nhẹ, hậu trà chát dịu.",
                new long[] { 49000, 59000, 65000 }, true, iced, "trai-cay");

        // ---- Trà Sữa (5) ----
        product(traSua, "tra-sua-tran-chau-duong-den", "Trà Sữa Trân Châu Đường Đen",
                "Trà đen pha sữa tươi, trân châu nấu mật đường đen còn ấm. Vị ngọt đậm kiểu caramel, trân châu dẻo dai.",
                new long[] { 45000, 55000, 65000 }, true, iced, "tra-sua,best-seller");
        product(traSua, "tra-sua-o-long", "Trà Sữa Ô Long",
                "Trà ô long rang đậm đà pha sữa tươi. Hương trà thơm khói nhẹ, vị béo vừa phải, hậu chát dịu.",
                new long[] { 45000, 55000, 65000 }, true, iced, "tra-sua");
        product(traSua, "tra-sua-hoa-nhai", "Trà Sữa Hoa Nhài",
                "Trà xanh ướp hoa nhài pha sữa tươi. Hương hoa nhài thoang thoảng, vị béo nhẹ và thanh.",
                new long[] { 45000, 55000, 65000 }, true, iced, "tra-sua");
        product(traSua, "tra-sua-khoai-mon", "Trà Sữa Khoai Môn",
                "Trà sữa trộn khoai môn nghiền, vị bùi ngọt kiểu khoai và béo mịn. Màu tím nhạt, rất dễ uống.",
                new long[] { 49000, 59000, 65000 }, true, iced, "tra-sua");
        product(traSua, "tra-xanh-dau-do", "Trà Xanh Sữa Đậu Đỏ",
                "Trà xanh pha sữa tươi cùng đậu đỏ ninh mềm. Vị trà chát nhẹ, đậu bùi ngọt, béo vừa.",
                new long[] { 45000, 55000, 65000 }, false, iced, "tra-sua");

        // ---- Đá Xay (6) ----
        product(daXay, "da-xay-tra-xanh", "Đá Xay Trà Xanh",
                "Trà xanh xay cùng đá và sữa, phủ kem tươi. Vị trà đậm, ngọt béo, mát lạnh.",
                new long[] { 55000, 65000, 69000 }, true, blended, "best-seller");
        product(daXay, "da-xay-ca-phe", "Đá Xay Cà Phê",
                "Cà phê phin xay đá mịn cùng sữa, phủ kem tươi. Vị đắng dịu, lạnh buốt, uống như kem tan.",
                new long[] { 55000, 65000, 69000 }, true, blended, "ca-phe");
        product(daXay, "da-xay-ca-phe-caramel", "Đá Xay Cà Phê Caramel",
                "Cà phê phin xay đá cùng sốt caramel, rưới caramel lên lớp kem tươi. Vị ngọt cháy và đắng nhẹ.",
                new long[] { 59000, 69000, 75000 }, true, blended, "ca-phe");
        product(daXay, "da-xay-cookies-cream", "Đá Xay Bánh Quy Kem",
                "Bánh quy sô-cô-la nghiền xay cùng sữa và đá, phủ kem tươi. Vị ngọt béo, có vụn bánh giòn trong ly.",
                new long[] { 55000, 65000, 69000 }, true, blended, "");
        product(daXay, "da-xay-socola", "Đá Xay Sô-cô-la",
                "Sô-cô-la đậm xay cùng sữa và đá, phủ kem tươi. Vị cacao đắng nhẹ, ngọt béo.",
                new long[] { 55000, 65000, 69000 }, true, blended, "");
        product(daXay, "da-xay-dau-sua-chua", "Đá Xay Dâu Sữa Chua",
                "Dâu tây xay cùng sữa chua và đá. Vị chua ngọt, thơm mùi dâu, mát và nhẹ bụng.",
                new long[] { 59000, 69000, 75000 }, true, blended, "trai-cay");

        // ---- Matcha & Chocolate (5) ----
        product(matchaChoco, "matcha-latte-da", "Matcha Latte Đá",
                "Bột matcha Nhật đánh mịn với sữa tươi lạnh, uống với đá. Vị trà xanh đậm, đắng nhẹ và béo.",
                new long[] { 55000, 65000, 69000 }, true, iced, "matcha,best-seller");
        product(matchaChoco, "matcha-latte-nong", "Matcha Latte Nóng",
                "Bột matcha Nhật đánh mịn với sữa tươi nóng. Hương trà xanh thơm, vị béo ấm.",
                new long[] { 55000, 65000 }, true, hot, "matcha,nong");
        product(matchaChoco, "da-xay-matcha", "Đá Xay Matcha",
                "Matcha xay cùng sữa và đá, phủ kem tươi. Vị trà xanh đậm, ngọt béo, mát lạnh.",
                new long[] { 59000, 69000, 75000 }, true, blended, "matcha");
        product(matchaChoco, "cacao-da", "Sô-cô-la Đá",
                "Cacao nguyên chất hòa với sữa tươi, uống với đá. Vị đắng nhẹ, béo, đậm hương cacao.",
                new long[] { 49000, 59000, 65000 }, true, iced, "cacao");
        product(matchaChoco, "cacao-nong", "Sô-cô-la Nóng",
                "Cacao nguyên chất nấu cùng sữa tươi nóng. Vị béo ngậy, đắng nhẹ và ấm.",
                new long[] { 49000, 59000 }, true, hot, "cacao,nong");

        // ---- Nước Ép & Soda (5) ----
        product(nuocEp, "nuoc-ep-cam", "Nước Ép Cam",
                "Cam tươi vắt nguyên chất, không thêm nước. Vị chua ngọt tự nhiên, nhiều vitamin C.",
                new long[] { 39000, 49000, 55000 }, true, juice, "trai-cay");
        product(nuocEp, "nuoc-ep-dua-hau", "Nước Ép Dưa Hấu",
                "Dưa hấu đỏ tươi ép lạnh. Vị ngọt thanh, nhiều nước, uống giải nhiệt.",
                new long[] { 35000, 45000, 49000 }, true, juice, "trai-cay");
        product(nuocEp, "nuoc-ep-dua", "Nước Ép Dứa",
                "Dứa chín ép tươi cùng một chút chanh. Vị chua ngọt, thơm, hơi sánh.",
                new long[] { 35000, 45000, 49000 }, true, juice, "trai-cay");
        product(nuocEp, "soda-chanh-bac-ha", "Soda Chanh Bạc Hà",
                "Nước cốt chanh, lá bạc hà tươi và nước soda có ga. Vị chua sảng khoái, mát the.",
                new long[] { 39000, 45000, 49000 }, true, juice, "soda");
        product(nuocEp, "soda-viet-quat", "Soda Việt Quất",
                "Mứt việt quất pha nước soda và đá. Vị chua ngọt, màu tím đậm, có ga.",
                new long[] { 45000, 49000, 55000 }, true, juice, "soda");

        // ---- Bánh Ngọt (6) ----
        product(banh, "banh-chuoi", "Bánh Chuối",
                "Bánh chuối nướng mềm ẩm, thơm mùi chuối chín và chút quế. Vị ngọt vừa, phù hợp dùng với cà phê.",
                new long[] { 29000 }, true, none, "banh-ngot");
        product(banh, "tiramisu", "Bánh Tiramisu",
                "Bánh bông lan thấm cà phê, xếp lớp kem phô mai mascarpone, rắc bột cacao. Vị béo mịn và đắng nhẹ.",
                new long[] { 35000 }, true, none, "banh-ngot");
        product(banh, "mousse-dao", "Bánh Mousse Đào",
                "Mousse kem tươi vị đào, phủ gel đào, đế bánh bông lan mềm. Vị ngọt thanh, mát và tan nhanh.",
                new long[] { 35000 }, true, none, "banh-ngot");
        product(banh, "banh-pho-mai-chanh-day", "Bánh Phô Mai Chanh Dây",
                "Bánh phô mai nướng nhẹ, đế bánh quy bơ, phủ sốt chanh dây. Vị béo mịn cân bằng với vị chua.",
                new long[] { 39000 }, false, none, "banh-ngot");
        product(banh, "banh-croissant", "Bánh Croissant Bơ",
                "Bánh sừng bò làm từ bột cán nhiều lớp bơ, nướng vàng. Vỏ giòn, ruột xốp, thơm mùi bơ.",
                new long[] { 32000 }, true, none, "an-nhe,banh-ngot");
        product(banh, "banh-brownie", "Bánh Brownie Sô-cô-la",
                "Bánh sô-cô-la đen nướng đặc, ruột dẻo, mặt bánh hơi giòn, rắc hạt óc chó. Vị đậm và ngọt.",
                new long[] { 35000 }, true, none, "banh-ngot");

        // ---- Bánh Mì & Đồ Ăn (5) ----
        product(doAn, "banh-mi-thit-nuong", "Bánh Mì Thịt Nướng",
                "Bánh mì giòn nhân thịt heo nướng sả ướp mật ong, dưa leo, đồ chua và rau mùi. Vị mặn ngọt, thơm khói.",
                new long[] { 39000 }, true, none, "an-nhe");
        product(doAn, "banh-mi-ga-xe", "Bánh Mì Gà Xé",
                "Bánh mì giòn với ức gà xé trộn sốt mayonnaise, dưa leo và rau thơm. Vị béo, thịt mềm.",
                new long[] { 39000 }, true, none, "an-nhe");
        product(doAn, "banh-mi-xiu-mai", "Bánh Mì Xíu Mại",
                "Bánh mì giòn ăn cùng xíu mại viên heo xay sốt cà chua. Vị đậm đà, sốt sánh thấm vào ruột bánh.",
                new long[] { 35000 }, true, none, "an-nhe");
        product(doAn, "banh-mi-op-la", "Bánh Mì Ốp La",
                "Bánh mì giòn với hai trứng ốp la lòng đào, pate, hành phi và tiêu. Vị béo, thơm, ăn sáng no vừa.",
                new long[] { 35000 }, true, none, "an-nhe");
        product(doAn, "sandwich-trung-pho-mai", "Sandwich Trứng Phô Mai",
                "Bánh sandwich nướng kẹp trứng chiên mềm và phô mai tan chảy. Vị béo mặn, vỏ bánh giòn nhẹ.",
                new long[] { 49000 }, true, none, "an-nhe");

        // ---- Cà Phê Đóng Gói & Quà Tặng (6): không size, không topping, không giảm giá ----
        product(dongGoi, "ca-phe-rang-xay-phin", "Cà Phê Rang Xay Phin Đậm Vị 500g",
                "Hỗn hợp Robusta và Arabica rang đậm, xay vừa cho phin. Pha ra vị đắng mạnh, hương cacao và hậu ngọt.",
                new long[] { 145000 }, true, none, "dong-goi");
        product(dongGoi, "ca-phe-hat-arabica", "Cà Phê Hạt Arabica Đà Lạt 250g",
                "Arabica trồng ở Đà Lạt, rang vừa, giữ nguyên hạt. Vị chua thanh, hương trái cây chín và hoa nhẹ.",
                new long[] { 135000 }, true, none, "dong-goi");
        product(dongGoi, "ca-phe-hoa-tan-sua", "Cà Phê Sữa Hòa Tan (Hộp 18 Gói)",
                "Cà phê rang xay hòa tan trộn sẵn đường và sữa, mỗi gói 18g. Pha nhanh với nước nóng hoặc nước lạnh.",
                new long[] { 90000 }, true, none, "dong-goi");
        product(dongGoi, "ly-giu-nhiet-350ml", "Ly Giữ Nhiệt Bamboo Bean 350ml",
                "Ly thép không gỉ hai lớp, nắp kín, giữ nóng khoảng 6 giờ và giữ lạnh khoảng 12 giờ. Vừa tay cầm, dễ mang đi.",
                new long[] { 220000 }, true, none, "dong-goi");
        product(dongGoi, "binh-giu-nhiet-500ml", "Bình Giữ Nhiệt Bamboo Bean 500ml",
                "Bình thép không gỉ hai lớp dung tích 500ml, nắp xoay chống tràn, giữ nóng khoảng 8 giờ và giữ lạnh khoảng 16 giờ.",
                new long[] { 290000 }, true, none, "dong-goi");
        product(dongGoi, "hop-qua-ca-phe", "Hộp Quà Cà Phê Bamboo Bean",
                "Hộp quà gồm cà phê rang xay 250g, cà phê hạt Arabica 250g và một ly sứ in logo. Đóng gói sẵn để tặng.",
                new long[] { 350000 }, true, none, "dong-goi");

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

    /** 13 mã, ba nhóm: bậc thang theo hóa đơn, mã dùng được, mã cố ý hỏng để thử câu báo lỗi. */
    private void seedPromotions() {
        Instant now = Instant.now();
        String exclude = "dong-goi";
        String packaged = " Không áp dụng cho Cà Phê Đóng Gói & Quà Tặng (cà phê rang xay, bình và ly giữ nhiệt, hộp quà).";

        // Nhóm 1: bậc thang theo giá trị hóa đơn, loại trừ danh mục đóng gói.
        promo("BBORDER5", "Giảm 5% cho đơn từ 200.000đ", "PERCENT", 5, 0, 200_000, null, 1,
                "Ưu đãi bậc 1 cho đơn đồ uống và bánh, tính trên tạm tính." + packaged)
                .image("promo-sandbox").excluding(exclude);
        promo("BBORDER10", "Giảm 10% cho đơn từ 400.000đ", "PERCENT", 10, 0, 400_000, null, 2,
                "Ưu đãi bậc 2 cho đơn lớn, thích hợp đặt cho cả nhóm." + packaged)
                .image("promo-sandbox").excluding(exclude);
        promo("BBORDER15", "Giảm 15% cho đơn từ 700.000đ", "PERCENT", 15, 0, 700_000, null, 3,
                "Ưu đãi bậc 3 cho đơn tiệc và đơn văn phòng." + packaged)
                .image("promo-sandbox").excluding(exclude);

        // Nhóm 2: mã dùng được.
        promo("BBSANDBOX5", "Giảm 5% cho đơn từ 100.000đ", "PERCENT", 5, 0, 100_000, null, 4,
                "Mã dùng thử cho mọi đơn từ 100.000đ." + packaged)
                .image("promo-sandbox").excluding(exclude);
        promo("GIAM20K", "Giảm 20.000đ cho đơn từ 99.000đ", "FIXED", 0, 20_000, 99_000, null, 5,
                "Giảm thẳng 20.000đ cho đơn từ 99.000đ, áp dụng cho cả đơn lấy tại quầy và giao hàng.")
                .image("promo-giam20k").limits(1000, null).excluding(exclude);
        promo("FREESHIP", "Miễn phí giao hàng (tối đa 30.000đ)", "FREE_SHIP", 0, 30_000, 60_000, null, 6,
                "Giảm phí giao hàng đến 30.000đ cho đơn giao tận nơi từ 60.000đ. Mỗi tài khoản dùng tối đa 5 lần.")
                .image("promo-freeship").fulfillment("DELIVERY").limits(500, 5);
        promo("NEWUSER", "Khách mới giảm 30% (tối đa 40.000đ)", "PERCENT", 30, 0, 0, 40_000L, 7,
                "Quà chào mừng cho đơn hàng đầu tiên của tài khoản mới, dùng một lần." + packaged)
                .image("promo-newuser").firstOrder().limits(1000, 1).excluding(exclude);
        promo("TRAME", "Giảm 15% các món Trà Trái Cây", "PERCENT", 15, 0, 0, null, 8,
                "Giảm 15% trên các món thuộc danh mục Trà Trái Cây trong giỏ, món khác giữ nguyên giá.")
                .image("promo-tra").category("tra-trai-cay");
        promo("GOLDONLY", "Đặc quyền hạng Vàng: giảm 10% (tối đa 50.000đ)", "PERCENT", 10, 0, 0, 50_000L, 9,
                "Dành cho thành viên từ hạng Vàng trở lên." + packaged)
                .image("promo-gold").tier("GOLD").excluding(exclude);
        promo("HAPPYHOUR", "Happy Hour 14h-17h giảm 20% (tối đa 30.000đ)", "PERCENT", 20, 0, 0, 30_000L, 10,
                "Áp dụng khi đặt trong khung giờ 14:00 đến 17:00 mỗi ngày." + packaged)
                .image("promo-happyhour").daily(LocalTime.of(14, 0), LocalTime.of(17, 0))
                .window(now.minus(30, ChronoUnit.DAYS), now.plus(90, ChronoUnit.DAYS)).excluding(exclude);

        // Nhóm 3: mã cố ý hỏng, để thử câu báo lỗi (chưa tới ngày, hết hạn, hết lượt).
        promo("CHAOHE", "Chào hè giảm 25% (sắp diễn ra)", "PERCENT", 25, 0, 150_000, 50_000L, 11,
                "Chương trình chưa bắt đầu, dùng để thử báo lỗi PROMO_NOT_STARTED.")
                .image("promo-sandbox").window(now.plus(7, ChronoUnit.DAYS), now.plus(60, ChronoUnit.DAYS));
        promo("TETSALE", "Ưu đãi Tết giảm 20.000đ (đã hết hạn)", "FIXED", 0, 20_000, 80_000, null, 12,
                "Chương trình đã kết thúc, dùng để thử báo lỗi PROMO_EXPIRED.")
                .image("promo-sandbox").window(now.minus(60, ChronoUnit.DAYS), now.minus(3, ChronoUnit.DAYS));
        promo("FLASH50", "Flash sale giảm 50% (đã hết lượt)", "PERCENT", 50, 0, 0, 30_000L, 13,
                "Đã dùng hết lượt phát hành, dùng để thử báo lỗi PROMO_EXHAUSTED.")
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

        PromoSpec excluding(String categoryId) {
            p.setExcludedCategoryId(categoryId);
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
            Long maxDiscount, int sort, String description) {
        Promotion p = new Promotion();
        p.setCode(code);
        p.setTitle(title);
        p.setDescription(description);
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

package com.mimi.bamboobean.cart;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mimi.bamboobean.cart.CartDtos.AddCartItemRequest;
import com.mimi.bamboobean.cart.CartDtos.CartDto;
import com.mimi.bamboobean.cart.CartDtos.CartItemDto;
import com.mimi.bamboobean.cart.CartDtos.CreateCartRequest;
import com.mimi.bamboobean.cart.CartDtos.DeliveryInfoDto;
import com.mimi.bamboobean.cart.CartDtos.UpdateCartItemRequest;
import com.mimi.bamboobean.cart.CartDtos.UpdateCartRequest;
import com.mimi.bamboobean.catalog.CatalogService;
import com.mimi.bamboobean.catalog.DeliveryService;
import com.mimi.bamboobean.catalog.DeliveryService.DeliveryQuote;
import com.mimi.bamboobean.catalog.OptionItem;
import com.mimi.bamboobean.catalog.PricingService;
import com.mimi.bamboobean.catalog.PricingService.ResolvedLine;
import com.mimi.bamboobean.catalog.PromotionService;
import com.mimi.bamboobean.catalog.PromotionService.PromoContext;
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.catalog.Store;
import com.mimi.bamboobean.catalog.StoreHours;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Dtos.AppliedPromotionDto;
import com.mimi.bamboobean.common.Dtos.DeliveryAddressDto;
import com.mimi.bamboobean.common.Dtos.IssueDto;
import com.mimi.bamboobean.common.Dtos.PricingDto;
import com.mimi.bamboobean.common.Dtos.SelectedOptionDto;
import com.mimi.bamboobean.common.Dtos.StoreRef;
import com.mimi.bamboobean.config.SandboxProperties;
import com.mimi.bamboobean.order.BeverageOrder;
import com.mimi.bamboobean.order.OrderItem;
import com.mimi.bamboobean.order.OrderRepository;

@Service
@Transactional
public class CartService {

    public static final String CURRENCY = "VND";
    private static final int MAX_QUANTITY_PER_LINE = 20;
    private static final int MAX_LINES = 30;

    private final CartRepository carts;
    private final CatalogService catalog;
    private final PricingService pricing;
    private final DeliveryService delivery;
    private final StoreHours storeHours;
    private final PromotionService promotions;
    private final LoyaltyService loyalty;
    private final Clock clock;
    private final SandboxProperties props;
    private final OrderRepository orderRepo;

    /** Dat truoc: som nhat sau 15 phut, muon nhat 7 ngay, lam tron len 5 phut. */
    public static final int SCHEDULE_MIN_MINUTES = 15;
    public static final int SCHEDULE_MAX_DAYS = 7;
    private static final long SCHEDULE_STEP_SECONDS = 300;
    /** Diem chi dung theo boi so cua 100; toi da 50% tam tinh. */
    public static final int POINTS_STEP = 100;

    public CartService(CartRepository carts, CatalogService catalog, PricingService pricing, DeliveryService delivery,
            StoreHours storeHours, PromotionService promotions, LoyaltyService loyalty, Clock clock,
            SandboxProperties props, OrderRepository orderRepo) {
        this.props = props;
        this.orderRepo = orderRepo;
        this.carts = carts;
        this.catalog = catalog;
        this.pricing = pricing;
        this.delivery = delivery;
        this.storeHours = storeHours;
        this.promotions = promotions;
        this.loyalty = loyalty;
        this.clock = clock;
    }

    /** Kết quả tính lại toàn bộ giỏ hàng từ catalog hiện tại. */
    public record EvaluatedItem(CartItem item, ResolvedLine line, boolean valid, long lineTotal, String issueCode) {
    }

    public record CartEvaluation(Cart cart, List<EvaluatedItem> items, long subtotal, long deliveryFee,
            long deliveryFeeDiscount, long discount, long pointsDiscount, int pointsAvailable, long total,
            DeliveryQuote deliveryQuote, AppliedPromotionDto promotion, List<IssueDto> issues,
            PromoContext promoContext) {
        public boolean readyToCheckout() {
            return issues.isEmpty();
        }
    }

    public CartDto create(CreateCartRequest req, UUID userId) {
        Instant now = clock.instant();
        Cart cart = new Cart();
        cart.setStatus(Cart.Status.ACTIVE);
        cart.setSessionId(req.sessionId());
        cart.setUserId(userId);
        cart.setFulfillmentType(req.fulfillmentType());
        if (req.storeId() != null && !req.storeId().isBlank()) {
            cart.setStore(catalog.requireStore(req.storeId()));
        }
        cart.setCreatedAt(now);
        cart.setUpdatedAt(now);
        carts.saveAndFlush(cart);
        return toDto(evaluate(cart));
    }

    @Transactional(readOnly = true)
    public CartDto get(UUID cartId) {
        return toDto(evaluate(require(cartId)));
    }

    public CartDto update(UUID cartId, UpdateCartRequest req, UUID userId) {
        Cart cart = requireActive(cartId);
        attachUser(cart, userId);
        if (req.storeId() != null) {
            cart.setStore(catalog.requireStore(req.storeId()));
        }
        if (req.fulfillmentType() != null) {
            cart.setFulfillmentType(req.fulfillmentType());
        }
        if (req.deliveryAddress() != null) {
            cart.setDeliveryAddressLine(req.deliveryAddress().addressLine().trim());
            cart.setDeliveryLatitude(req.deliveryAddress().latitude());
            cart.setDeliveryLongitude(req.deliveryAddress().longitude());
            cart.setDeliveryNote(req.deliveryAddress().note());
            cart.setDeliveryReceiverName(req.deliveryAddress().receiverName());
            cart.setDeliveryReceiverPhone(req.deliveryAddress().receiverPhone());
        }
        if (req.scheduledAt() != null) {
            cart.setScheduledAt(resolveSchedule(cart, req.scheduledAt()));
        }
        if (req.pointsToUse() != null) {
            if (req.pointsToUse() > 0) {
                CartEvaluation e = evaluate(cart);
                checkPoints(req.pointsToUse(), cart.getUserId(), e.pointsAvailable(), e.subtotal(), e.discount());
            }
            cart.setPointsToUse(req.pointsToUse());
        }
        return save(cart);
    }

    /** "" = bo hen gio (nhan ngay); con lai la ISO-8601, kiem tra quy tac dat truoc va lam tron len 5 phut. */
    public Instant resolveSchedule(Cart cart, String raw) {
        if (raw.isBlank()) {
            return null;
        }
        if (cart.getStore() == null) {
            throw ApiException.unprocessable("STORE_REQUIRED", "Hay chon cua hang truoc khi hen gio nhan.");
        }
        return validateScheduled(cart.getStore(), parseInstant(raw));
    }

    public static Instant parseInstant(String raw) {
        String s = raw.trim();
        try {
            return Instant.parse(s);
        } catch (java.time.format.DateTimeParseException e) {
            try {
                return java.time.OffsetDateTime.parse(s).toInstant();
            } catch (java.time.format.DateTimeParseException e2) {
                throw ApiException.badRequest("INVALID_PARAMETER",
                        "scheduled_at phai theo dinh dang ISO-8601, vi du 2026-11-30T03:30:00Z.");
            }
        }
    }

    /**
     * Quy tac don hen gio: som nhat sau 15 phut, muon nhat 7 ngay, phai trong gio mo cua cua hang, lam tron len 5 phut.
     * Tra ve gio da lam tron; nem 422 SCHEDULED_TOO_SOON / SCHEDULED_TOO_FAR / SCHEDULED_STORE_CLOSED.
     * Gio mo cua duoc kiem tra du co tat SANDBOX_ENFORCE_OPENING_HOURS (co nay chi ap cho don nhan ngay).
     */
    public Instant validateScheduled(Store store, Instant raw) {
        Instant now = clock.instant();
        if (raw.isBefore(now.plusSeconds(SCHEDULE_MIN_MINUTES * 60L))) {
            throw ApiException.unprocessable("SCHEDULED_TOO_SOON",
                    "Gio nhan phai sau thoi diem hien tai it nhat " + SCHEDULE_MIN_MINUTES + " phut.",
                    Map.of("min_minutes", SCHEDULE_MIN_MINUTES));
        }
        long step = SCHEDULE_STEP_SECONDS;
        long epoch = raw.getEpochSecond() + (raw.getNano() > 0 ? 1 : 0);
        Instant rounded = Instant.ofEpochSecond(((epoch + step - 1) / step) * step);
        if (rounded.isAfter(now.plus(java.time.Duration.ofDays(SCHEDULE_MAX_DAYS)))) {
            throw ApiException.unprocessable("SCHEDULED_TOO_FAR",
                    "Chi duoc hen gio nhan trong vong " + SCHEDULE_MAX_DAYS + " ngay toi.",
                    Map.of("max_days", SCHEDULE_MAX_DAYS));
        }
        if (!storeHours.isOpenAt(store, rounded)) {
            throw ApiException.unprocessable("SCHEDULED_STORE_CLOSED",
                    "Cua hang " + store.getName() + " khong mo cua vao gio da chon (mo cua tu "
                            + store.getOpeningTime() + " den " + store.getClosingTime() + ").",
                    Map.of("opening_time", store.getOpeningTime().toString(), "closing_time",
                            store.getClosingTime().toString()));
        }
        return rounded;
    }

    /** Kiem tra dung diem; nem NOT_ENOUGH_POINTS / POINTS_LIMIT_EXCEEDED / POINTS_REQUIRE_LOGIN (hoac INVALID_POINTS_AMOUNT). */
    public static void checkPoints(int points, UUID userId, int available, long subtotal, long discount) {
        if (userId == null) {
            throw ApiException.unprocessable("POINTS_REQUIRE_LOGIN", "Can dang nhap de dung diem.");
        }
        if (points % POINTS_STEP != 0) {
            throw ApiException.unprocessable("INVALID_POINTS_AMOUNT",
                    "So diem phai la boi so cua " + POINTS_STEP + ".", Map.of("step", POINTS_STEP));
        }
        if (points > available) {
            throw ApiException.unprocessable("NOT_ENOUGH_POINTS",
                    "Ban chi co " + available + " diem.", Map.of("points_available", available));
        }
        long max = Math.min(subtotal / 2, Math.max(0, subtotal - discount));
        if (points > max) {
            throw ApiException.unprocessable("POINTS_LIMIT_EXCEEDED",
                    "Chi duoc dung toi da 50% tam tinh (" + max + " diem cho gio hang nay).",
                    Map.of("max_points", max));
        }
    }

    public CartDto addItem(UUID cartId, AddCartItemRequest req) {
        Cart cart = requireActive(cartId);
        int quantity = req.quantity() == null ? 1 : req.quantity();
        ResolvedLine line = pricing.resolve(req.productId(), req.size(), req.options(), true);
        Set<String> optionIds = line.optionIds();
        String note = blankToNull(req.note());

        CartItem existing = cart.getItems().stream()
                .filter(i -> i.getProductId().equals(line.product().getId())
                        && i.getSizeCode().equals(line.size().getCode())
                        && i.getOptionIds().equals(optionIds)
                        && Objects.equals(i.getNote(), note))
                .findFirst()
                .orElse(null);

        if (existing != null) {
            int merged = existing.getQuantity() + quantity;
            checkQuantity(merged);
            existing.setQuantity(merged);
        } else {
            if (cart.getItems().size() >= MAX_LINES) {
                throw ApiException.unprocessable("CART_LIMIT_REACHED",
                        "Giỏ hàng tối đa " + MAX_LINES + " dòng sản phẩm.");
            }
            CartItem item = new CartItem();
            item.setCart(cart);
            item.setProductId(line.product().getId());
            item.setSizeCode(line.size().getCode());
            item.setOptionIds(optionIds);
            item.setQuantity(quantity);
            item.setNote(note);
            item.setCreatedAt(clock.instant());
            cart.getItems().add(item);
        }
        return save(cart);
    }

    public CartDto updateItem(UUID cartId, UUID itemId, UpdateCartItemRequest req) {
        Cart cart = requireActive(cartId);
        CartItem item = requireItem(cart, itemId);
        String size = req.size() != null ? req.size() : item.getSizeCode();
        List<String> options = req.options() != null ? req.options() : List.copyOf(item.getOptionIds());
        ResolvedLine line = pricing.resolve(item.getProductId(), size, options, true);
        item.setSizeCode(line.size().getCode());
        item.setOptionIds(line.optionIds());
        if (req.quantity() != null) {
            checkQuantity(req.quantity());
            item.setQuantity(req.quantity());
        }
        if (req.note() != null) {
            item.setNote(blankToNull(req.note()));
        }
        return save(cart);
    }

    public CartDto removeItem(UUID cartId, UUID itemId) {
        Cart cart = requireActive(cartId);
        cart.getItems().remove(requireItem(cart, itemId));
        return save(cart);
    }

    /** Áp mã ưu đãi; kiểm tra điều kiện theo tạm tính hiện tại của giỏ. */
    public CartDto applyPromo(UUID cartId, String code, UUID userId) {
        Cart cart = requireActive(cartId);
        attachUser(cart, userId);
        cart.setPromoCode(promotions.requireApplicable(code, evaluate(cart).promoContext()).getCode());
        return save(cart);
    }

    /** Gan nguoi dung dang nhap vao gio (de kiem tra hang, gioi han moi nguoi...). */
    public void attachUser(Cart cart, UUID userId) {
        if (userId != null && !userId.equals(cart.getUserId())) {
            cart.setUserId(userId);
        }
    }

    /** Ngu canh uu dai cua mot gio (dung cho vi voucher). */
    public PromoContext promoContextFor(UUID cartId, UUID userId) {
        Cart cart = require(cartId);
        attachUser(cart, userId);
        return evaluate(cart).promoContext();
    }

    /**
     * Dat lai: dung gio moi tu don cu. Mon het / khong con hop le bi bo qua, moi mon bi bo la mot issue
     * ITEM_SKIPPED (khong anh huong ready_to_checkout). Don co chu so huu chi chu do moi dung lai duoc.
     */
    public CartDto fromOrder(CartDtos.FromOrderRequest req, UUID userId) {
        BeverageOrder o = orderRepo.findById(req.orderId())
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Khong tim thay don hang."));
        if (o.getUserId() != null && !o.getUserId().equals(userId)) {
            throw ApiException.forbidden("NOT_ORDER_OWNER", "Don hang nay khong phai cua ban.");
        }
        FulfillmentType type = req.fulfillmentType() != null ? req.fulfillmentType() : o.getFulfillmentType();
        Instant now = clock.instant();
        Cart cart = new Cart();
        cart.setStatus(Cart.Status.ACTIVE);
        cart.setSessionId(o.getSessionId());
        cart.setUserId(userId);
        cart.setFulfillmentType(type);
        cart.setStore(req.storeId() != null && !req.storeId().isBlank() ? catalog.requireStore(req.storeId())
                : o.getStore());
        cart.setCreatedAt(now);
        cart.setUpdatedAt(now);
        carts.saveAndFlush(cart);

        List<IssueDto> skipped = new ArrayList<>();
        for (OrderItem item : o.getItems()) {
            try {
                addItem(cart.getId(), new CartDtos.AddCartItemRequest(item.getProductId(), item.getSizeCode(),
                        item.getOptions().stream().map(OrderItem.Option::getOptionId).toList(), item.getQuantity(),
                        item.getNote()));
            } catch (ApiException ex) {
                skipped.add(new IssueDto("ITEM_SKIPPED", "Da bo qua " + item.getProductName() + " (" + ex.getCode()
                        + "): " + ex.getMessage(), null));
            }
        }
        if (type == FulfillmentType.DELIVERY && o.getFulfillmentType() == FulfillmentType.DELIVERY
                && o.getDeliveryAddressLine() != null) {
            cart.setDeliveryAddressLine(o.getDeliveryAddressLine());
            cart.setDeliveryLatitude(o.getDeliveryLatitude());
            cart.setDeliveryLongitude(o.getDeliveryLongitude());
            cart.setDeliveryNote(o.getDeliveryNote());
            cart.setDeliveryReceiverName(o.getDeliveryReceiverName());
            cart.setDeliveryReceiverPhone(o.getDeliveryReceiverPhone());
        }
        cart.setUpdatedAt(clock.instant());
        carts.saveAndFlush(cart);
        CartDto dto = toDto(evaluate(cart));
        List<IssueDto> issues = new ArrayList<>(dto.issues());
        issues.addAll(skipped);
        return new CartDto(dto.id(), dto.sessionId(), dto.status(), dto.store(), dto.fulfillmentType(),
                dto.deliveryAddress(), dto.items(), dto.itemCount(), dto.pricing(), dto.promotion(), dto.delivery(),
                dto.readyToCheckout(), issues, dto.updatedAt(), dto.scheduledAt(), dto.isScheduled(),
                dto.pointsAvailable(), dto.pointsToUse());
    }

    public CartDto removePromo(UUID cartId) {
        Cart cart = requireActive(cartId);
        cart.setPromoCode(null);
        return save(cart);
    }

    public Cart require(UUID cartId) {
        return carts.findById(cartId)
                .orElseThrow(() -> ApiException.notFound("CART_NOT_FOUND", "Không tìm thấy giỏ hàng."));
    }

    public Cart requireActive(UUID cartId) {
        Cart cart = require(cartId);
        if (cart.getStatus() != Cart.Status.ACTIVE) {
            throw ApiException.conflict("CART_NOT_ACTIVE", "Giỏ hàng đã được đặt thành đơn, hãy tạo giỏ mới.");
        }
        return cart;
    }

    /** Tính lại giá và kiểm tra điều kiện đặt hàng. Không ném lỗi: vấn đề được trả trong {@code issues}. */
    @Transactional(readOnly = true)
    public CartEvaluation evaluate(Cart cart) {
        List<IssueDto> issues = new ArrayList<>();
        List<EvaluatedItem> items = new ArrayList<>();
        long subtotal = 0;

        for (CartItem item : cart.getItems()) {
            try {
                ResolvedLine line = pricing.resolve(item.getProductId(), item.getSizeCode(), item.getOptionIds(),
                        false);
                long lineTotal = line.unitPrice() * item.getQuantity();
                if (line.product().isAvailable()) {
                    subtotal += lineTotal;
                    items.add(new EvaluatedItem(item, line, true, lineTotal, null));
                } else {
                    issues.add(new IssueDto("PRODUCT_UNAVAILABLE",
                            line.product().getName() + " hiện đã hết, vui lòng xóa hoặc chọn món khác.",
                            item.getId()));
                    items.add(new EvaluatedItem(item, line, false, lineTotal, "PRODUCT_UNAVAILABLE"));
                }
            } catch (ApiException ex) {
                issues.add(new IssueDto("INVALID_ITEM", ex.getMessage(), item.getId()));
                items.add(new EvaluatedItem(item, null, false, 0, ex.getCode()));
            }
        }
        if (items.isEmpty()) {
            issues.add(new IssueDto("EMPTY_CART", "Giỏ hàng đang trống.", null));
        }

        Store store = cart.getStore();
        if (store == null) {
            issues.add(new IssueDto("STORE_REQUIRED", "Chưa chọn cửa hàng.", null));
        } else if (cart.getScheduledAt() != null) {
            // Don hen gio: khong can quan dang mo luc nay, nhung gio hen phai con hop le (thoi gian troi qua).
            try {
                validateScheduled(store, cart.getScheduledAt());
            } catch (ApiException ex) {
                issues.add(new IssueDto(ex.getCode(), ex.getMessage(), null));
            }
        } else if (!storeHours.isOpenNow(store)) {
            issues.add(new IssueDto("STORE_CLOSED", storeHours.closedReason(store), null));
        }

        long deliveryFee = 0;
        DeliveryQuote quote = null;
        FulfillmentType type = cart.getFulfillmentType();
        if (type == null) {
            issues.add(new IssueDto("FULFILLMENT_TYPE_REQUIRED", "Chưa chọn giao hàng hay tự đến lấy.", null));
        } else if (type == FulfillmentType.PICKUP) {
            if (store != null && !store.isSupportsPickup()) {
                issues.add(new IssueDto("PICKUP_NOT_SUPPORTED", "Cửa hàng này không hỗ trợ tự đến lấy.", null));
            }
        } else {
            if (store != null && !store.isSupportsDelivery()) {
                issues.add(new IssueDto("DELIVERY_NOT_SUPPORTED", "Cửa hàng này không hỗ trợ giao hàng.", null));
            }
            if (!cart.hasDeliveryAddress()) {
                issues.add(new IssueDto("DELIVERY_ADDRESS_REQUIRED", "Chưa có địa chỉ giao hàng.", null));
            } else if (store != null) {
                quote = delivery.quote(store, cart.getDeliveryLatitude(), cart.getDeliveryLongitude());
                if (quote.deliverable()) {
                    deliveryFee = quote.fee();
                } else {
                    issues.add(new IssueDto("OUT_OF_DELIVERY_RANGE",
                            "Địa chỉ cách cửa hàng " + quote.distanceKm() + " km, vượt bán kính giao "
                                    + delivery.maxDistanceKm() + " km.",
                            null));
                }
            }
        }

        long feeDiscount = LoyaltyService.deliveryFeeDiscount(loyalty.tierOf(cart.getUserId()), subtotal, deliveryFee);
        java.util.Map<String, Long> byCategory = new java.util.HashMap<>();
        for (EvaluatedItem e : items) {
            if (e.valid()) {
                byCategory.merge(e.line().product().getCategory().getId(), e.lineTotal(), Long::sum);
            }
        }
        PromoContext ctx = new PromoContext(true, subtotal, deliveryFee - feeDiscount, type, byCategory,
                cart.getUserId(), cart.getSessionId());
        AppliedPromotionDto promo = promotions.evaluate(cart.getPromoCode(), ctx);
        long discount = promo == null ? 0 : promo.discount();
        int pointsAvailable = cart.getUserId() == null ? 0 : loyalty.points(cart.getUserId());
        long pointsDiscount = 0;
        if (cart.getPointsToUse() > 0) {
            try {
                checkPoints(cart.getPointsToUse(), cart.getUserId(), pointsAvailable, subtotal, discount);
                pointsDiscount = cart.getPointsToUse();
            } catch (ApiException ex) {
                issues.add(new IssueDto(ex.getCode(), ex.getMessage(), null));
            }
        }
        return new CartEvaluation(cart, items, subtotal, deliveryFee, feeDiscount, discount, pointsDiscount,
                pointsAvailable, subtotal - discount + deliveryFee - feeDiscount - pointsDiscount, quote, promo,
                issues, ctx);
    }

    public CartDto toDto(CartEvaluation e) {
        Cart cart = e.cart();
        List<CartItemDto> items = e.items().stream().map(CartService::toItemDto).toList();
        int itemCount = cart.getItems().stream().mapToInt(CartItem::getQuantity).sum();
        Store store = cart.getStore();
        StoreRef storeRef = store == null ? null
                : new StoreRef(store.getId(), store.getName(), store.getAddress(), storeHours.isOpenNow(store));
        DeliveryAddressDto address = cart.hasDeliveryAddress()
                ? new DeliveryAddressDto(cart.getDeliveryAddressLine(), cart.getDeliveryLatitude(),
                        cart.getDeliveryLongitude(), cart.getDeliveryNote(), cart.getDeliveryReceiverName(),
                        cart.getDeliveryReceiverPhone())
                : null;
        DeliveryInfoDto deliveryInfo = e.deliveryQuote() == null ? null
                : new DeliveryInfoDto(e.deliveryQuote().distanceKm(), e.deliveryQuote().deliverable(),
                        delivery.maxDistanceKm(), e.deliveryQuote().durationMinutes(), e.deliveryQuote().routeSource(),
                        e.deliveryQuote().route());
        return new CartDto(cart.getId(), cart.getSessionId(), cart.getStatus(), storeRef, cart.getFulfillmentType(),
                address, items, itemCount,
                new PricingDto(e.subtotal(), e.deliveryFee(), e.deliveryFeeDiscount(), e.discount(),
                        e.pointsDiscount(), e.total(), CURRENCY), e.promotion(),
                deliveryInfo, e.readyToCheckout(), e.issues(), cart.getUpdatedAt(), cart.getScheduledAt(),
                cart.getScheduledAt() != null, e.pointsAvailable(), cart.getPointsToUse());
    }

    public static List<SelectedOptionDto> toOptionDtos(List<OptionItem> options) {
        return options.stream()
                .map(o -> new SelectedOptionDto(o.getGroup().getId(), o.getGroup().getName(), o.getId(), o.getName(),
                        o.getPrice()))
                .toList();
    }

    private static CartItemDto toItemDto(EvaluatedItem e) {
        CartItem item = e.item();
        ResolvedLine line = e.line();
        if (line == null) {
            return new CartItemDto(item.getId(), item.getProductId(), item.getProductId(), item.getSizeCode(), null,
                    List.of(), item.getQuantity(), null, null, item.getNote(), false, e.issueCode());
        }
        return new CartItemDto(item.getId(), item.getProductId(), line.product().getName(), line.size().getCode(),
                line.size().getLabel(), toOptionDtos(line.options()), item.getQuantity(), line.unitPrice(),
                e.lineTotal(), item.getNote(), e.valid(), e.issueCode());
    }

    private CartDto save(Cart cart) {
        cart.setUpdatedAt(clock.instant());
        carts.saveAndFlush(cart);
        return toDto(evaluate(cart));
    }

    private static CartItem requireItem(Cart cart, UUID itemId) {
        return cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("CART_ITEM_NOT_FOUND", "Không tìm thấy món trong giỏ."));
    }

    private static void checkQuantity(int quantity) {
        if (quantity < 1 || quantity > MAX_QUANTITY_PER_LINE) {
            throw ApiException.unprocessable("INVALID_QUANTITY",
                    "Số lượng mỗi món phải từ 1 đến " + MAX_QUANTITY_PER_LINE + ".",
                    Map.of("max_quantity", MAX_QUANTITY_PER_LINE));
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}

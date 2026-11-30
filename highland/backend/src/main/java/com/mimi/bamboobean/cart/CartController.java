package com.mimi.bamboobean.cart;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AuthInterceptor;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.cart.CartDtos.AddCartItemRequest;
import com.mimi.bamboobean.cart.CartDtos.ApplyPromoRequest;
import com.mimi.bamboobean.cart.CartDtos.CartDto;
import com.mimi.bamboobean.cart.CartDtos.CreateCartRequest;
import com.mimi.bamboobean.cart.CartDtos.UpdateCartItemRequest;
import com.mimi.bamboobean.cart.CartDtos.UpdateCartRequest;
import com.mimi.bamboobean.catalog.PromotionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/beverage/carts")
@Tag(name = "Cart", description = "Giỏ hàng. Giá luôn được backend tính lại; xem issues và ready_to_checkout trước khi đặt.")
public class CartController {

    private final CartService carts;
    private final PromotionService promotions;

    public CartController(CartService carts, PromotionService promotions) {
        this.carts = carts;
        this.promotions = promotions;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CartDto create(@Valid @RequestBody(required = false) CreateCartRequest req,
            @RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        return carts.create(req == null ? new CreateCartRequest(null, null, null) : req, user == null ? null : user.id());
    }

    @GetMapping("/{cartId}")
    public CartDto get(@PathVariable UUID cartId) {
        return carts.get(cartId);
    }

    @PostMapping("/from-order")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Dat lai: dung gio moi tu don cu",
            description = "Body {order_id, fulfillment_type?, store_id?}. Mon het / khong con hop le bi bo qua; moi mon bi bo "
                    + "la mot phan tu issues voi code ITEM_SKIPPED (khong anh huong ready_to_checkout). Don cua mot tai khoan "
                    + "chi chu don (Bearer) dung lai duoc: NOT_ORDER_OWNER (403).")
    public CartDto fromOrder(@Valid @RequestBody CartDtos.FromOrderRequest req,
            @RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        return carts.fromOrder(req, user == null ? null : user.id());
    }

    @GetMapping("/{cartId}/promotions")
    @Operation(summary = "Goi y uu dai cho gio",
            description = "best = ma giam nhieu nhat dung duoc ngay; usable = cac ma dung duoc ngay (giam nhieu nhat truoc); "
                    + "upsell = ma con thieu tam tinh toi thieu: add_more la so tien con thieu, discount_if_reached la so tien giam "
                    + "khi dat moc. Khong can dang nhap; co Bearer thi loc theo hang va luot dung cua nguoi do.")
    public PromotionService.PromoSuggestions suggestPromotions(@PathVariable UUID cartId,
            @RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        return promotions.suggest(carts.promoContextFor(cartId, user == null ? null : user.id()));
    }

    @PatchMapping("/{cartId}")
    @Operation(summary = "Đổi cửa hàng, hình thức nhận hàng hoặc địa chỉ giao")
    public CartDto update(@PathVariable UUID cartId, @Valid @RequestBody UpdateCartRequest req,
            @RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        return carts.update(cartId, req, user == null ? null : user.id());
    }

    @PostMapping("/{cartId}/items")
    @Operation(summary = "Thêm món", description = "Món trùng sản phẩm + size + tùy chọn + ghi chú sẽ được cộng dồn số lượng.")
    public CartDto addItem(@PathVariable UUID cartId, @Valid @RequestBody AddCartItemRequest req) {
        return carts.addItem(cartId, req);
    }

    @PatchMapping("/{cartId}/items/{itemId}")
    public CartDto updateItem(@PathVariable UUID cartId, @PathVariable UUID itemId,
            @Valid @RequestBody UpdateCartItemRequest req) {
        return carts.updateItem(cartId, itemId, req);
    }

    @PostMapping("/{cartId}/promotion")
    @Operation(summary = "Áp mã ưu đãi", description = "Lỗi PROMO_NOT_FOUND hoặc PROMO_MIN_SUBTOTAL nếu không áp được.")
    public CartDto applyPromo(@PathVariable UUID cartId, @Valid @RequestBody ApplyPromoRequest req,
            @RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        return carts.applyPromo(cartId, req.code(), user == null ? null : user.id());
    }

    @DeleteMapping("/{cartId}/promotion")
    public CartDto removePromo(@PathVariable UUID cartId) {
        return carts.removePromo(cartId);
    }

    @DeleteMapping("/{cartId}/items/{itemId}")
    public CartDto removeItem(@PathVariable UUID cartId, @PathVariable UUID itemId) {
        return carts.removeItem(cartId, itemId);
    }
}

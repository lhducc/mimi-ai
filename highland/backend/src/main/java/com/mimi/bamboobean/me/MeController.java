package com.mimi.bamboobean.me;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AuthInterceptor;
import com.mimi.bamboobean.cart.CartService;
import com.mimi.bamboobean.catalog.PromotionService;
import com.mimi.bamboobean.catalog.PromotionService.PromoContext;
import com.mimi.bamboobean.catalog.PromotionService.VoucherDto;
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.me.AddressService.AddressDto;
import com.mimi.bamboobean.notification.NotificationService;
import com.mimi.bamboobean.order.OrderDtos.OrderDto;
import com.mimi.bamboobean.order.OrderService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/me")
@Tag(name = "Customer (me)", description = "Dia chi, diem thanh vien, voucher, lich su don. Can Bearer CUSTOMER.")
@SecurityRequirement(name = "bearerAuth")
public class MeController {

    private final AddressService addresses;
    private final LoyaltyService loyalty;
    private final PromotionService promotions;
    private final OrderService orders;
    private final CartService carts;
    private final DiscoveryService discovery;
    private final NotificationService notifications;

    public MeController(AddressService addresses, LoyaltyService loyalty, PromotionService promotions,
            OrderService orders, CartService carts, DiscoveryService discovery, NotificationService notifications) {
        this.discovery = discovery;
        this.notifications = notifications;
        this.addresses = addresses;
        this.loyalty = loyalty;
        this.promotions = promotions;
        this.orders = orders;
        this.carts = carts;
    }

    @GetMapping("/addresses")
    public List<AddressDto> addresses(@RequestAttribute(AuthInterceptor.ATTR) AppUser user) {
        return addresses.list(user.id());
    }

    @PostMapping("/addresses")
    @ResponseStatus(HttpStatus.CREATED)
    public AddressDto createAddress(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @RequestBody JsonNode body) {
        return addresses.create(user.id(), body);
    }

    @PatchMapping("/addresses/{id}")
    public AddressDto updateAddress(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID id,
            @RequestBody JsonNode body) {
        return addresses.update(user.id(), id, body);
    }

    @DeleteMapping("/addresses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddress(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID id) {
        addresses.delete(user.id(), id);
    }

    @GetMapping("/loyalty")
    public Map<String, Object> loyalty(@RequestAttribute(AuthInterceptor.ATTR) AppUser user) {
        return loyalty.summary(user.id());
    }

    @GetMapping("/vouchers")
    @Operation(summary = "Vi voucher", description = "Ma dang ap dung duoc cho user. Truyen cart_id de kiem tra "
            + "them tam tinh / hinh thuc nhan hang / mon trong gio.")
    public List<VoucherDto> vouchers(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @RequestParam(name = "cart_id", required = false) UUID cartId) {
        PromoContext ctx = PromoContext.userOnly(user.id());
        if (cartId != null) {
            ctx = carts.promoContextFor(cartId, user.id());
        }
        return promotions.vouchers(user.id(), ctx);
    }

    @GetMapping("/orders")
    public List<OrderDto> orders(@RequestAttribute(AuthInterceptor.ATTR) AppUser user) {
        return orders.listByUser(user.id());
    }

    @GetMapping("/suggestions")
    @Operation(summary = "Goi y cho nguoi dung",
            description = "reorder = toi da 5 don gan nhat de dat lai (dung POST /beverage/carts/from-order); favorites = 5 mon dat nhieu nhat.")
    public DiscoveryService.SuggestionsDto suggestions(@RequestAttribute(AuthInterceptor.ATTR) AppUser user) {
        return discovery.suggestions(user.id());
    }

    @GetMapping("/recent-locations")
    @Operation(summary = "Dia diem giao gan day",
            description = "Lay tu cac don giao hang gan nhat, bo trung theo dia chi. limit mac dinh 5 (toi da 20).")
    public List<DiscoveryService.RecentLocationDto> recentLocations(
            @RequestAttribute(AuthInterceptor.ATTR) AppUser user, @RequestParam(required = false) Integer limit) {
        return discovery.recentLocations(user.id(), limit);
    }

    @GetMapping("/notifications")
    @Operation(summary = "Thong bao cua toi, moi nhat truoc",
            description = "unread_only=true chi lay chua doc; limit mac dinh 20 (toi da 100). type: PAYMENT_SUCCESS, PAYMENT_FAILED, "
                    + "ORDER_PREPARING, ORDER_READY, SHIPPER_ASSIGNED, ORDER_DELIVERING, ORDER_COMPLETED, ORDER_CANCELLED, SCHEDULED_REMINDER.")
    public List<NotificationService.NotificationDto> notifications(
            @RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @RequestParam(name = "unread_only", defaultValue = "false") boolean unreadOnly,
            @RequestParam(required = false) Integer limit) {
        return notifications.list(user.id(), unreadOnly, limit);
    }

    @PostMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable long id) {
        notifications.markRead(user.id(), id);
    }

    @PostMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@RequestAttribute(AuthInterceptor.ATTR) AppUser user) {
        notifications.markAllRead(user.id());
    }
}

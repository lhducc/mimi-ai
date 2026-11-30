package com.mimi.bamboobean.delivery;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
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

import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AuthInterceptor;
import com.mimi.bamboobean.delivery.DeliveryStore.ShipperDto;
import com.mimi.bamboobean.delivery.ShippingService.Job;
import com.mimi.bamboobean.delivery.ShippingService.Tracking;
import com.mimi.bamboobean.order.OrderService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@RestController
@Tag(name = "Shipper", description = "Ung dung giao hang. Can Bearer SHIPPER (tai khoan seed 0900000101..105 / shipper123).")
@SecurityRequirement(name = "bearerAuth")
public class ShipperController {

    private final ShippingService shipping;

    public ShipperController(ShippingService shipping) {
        this.shipping = shipping;
    }

    public record StatusRequest(@NotNull Boolean online) {
    }

    public record LocationRequest(@NotNull Double latitude, @NotNull Double longitude) {
    }

    public record DeliverRequest(Boolean codCollected) {
    }

    public record FailRequest(@NotBlank String reason) {
    }

    @GetMapping("/api/v1/shipper/me")
    public Map<String, Object> me(@RequestAttribute(AuthInterceptor.ATTR) AppUser user) {
        return shipping.me(user.id());
    }

    @PatchMapping("/api/v1/shipper/me/status")
    public ShipperDto status(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @Valid @RequestBody StatusRequest req) {
        return shipping.setOnline(user.id(), req.online());
    }

    @PostMapping("/api/v1/shipper/me/location")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void location(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @Valid @RequestBody LocationRequest req) {
        shipping.updateLocation(user.id(), req.latitude(), req.longitude());
    }

    @GetMapping("/api/v1/shipper/jobs")
    @Operation(summary = "Danh sach viec", description = "scope=available (cho nhan) | active | history")
    public List<Job> jobs(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @RequestParam(defaultValue = "active") String scope) {
        return shipping.jobs(user.id(), scope);
    }

    @PostMapping("/api/v1/shipper/jobs/{orderId}/accept")
    public Job accept(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID orderId) {
        return shipping.accept(user.id(), orderId);
    }

    @PostMapping("/api/v1/shipper/jobs/{orderId}/pickup")
    public Job pickup(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID orderId) {
        return shipping.pickup(user.id(), orderId);
    }

    @PostMapping("/api/v1/shipper/jobs/{orderId}/deliver")
    public Job deliver(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID orderId,
            @RequestBody(required = false) DeliverRequest req) {
        return shipping.deliver(user.id(), orderId, req == null ? null : req.codCollected());
    }

    @PostMapping("/api/v1/shipper/jobs/{orderId}/fail")
    public Job fail(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID orderId,
            @Valid @RequestBody FailRequest req) {
        return shipping.fail(user.id(), orderId, req.reason());
    }

    @GetMapping("/api/v1/shipper/earnings")
    public Map<String, Object> earnings(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return shipping.earnings(user.id(), from, to);
    }

    @GetMapping("/api/v1/beverage/orders/{orderId}/tracking")
    @io.swagger.v3.oas.annotations.security.SecurityRequirements({})
    @Operation(summary = "Theo doi don giao hang (cong khai theo id): vi tri shipper, duong di, moc thoi gian",
            description = "route = duong di that [[lat,lng],...] tu quan toi khach (OSRM, du phong haversine x 1.3; route_source), luu theo don. "
                    + "shipper_location noi suy doc theo route khi shipper chua gui vi tri that; eta_minutes tinh theo phan route con lai.")
    public Tracking tracking(@PathVariable UUID orderId) {
        return shipping.tracking(orderId);
    }
}

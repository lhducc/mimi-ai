package com.mimi.bamboobean.store;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AppUser.Role;
import com.mimi.bamboobean.auth.AuthInterceptor;
import com.mimi.bamboobean.catalog.CatalogDtos.ProductSummaryDto;
import com.mimi.bamboobean.catalog.CatalogService;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.order.OrderDtos.OrderDto;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1/store")
@Tag(name = "Store", description = "Man hinh quan (barista). Bearer STORE (tai khoan seed 0900000301..310 / store123); "
        + "ADMIN goi duoc kem ?store_id= de kiem tra. Sai vai tro: 403 FORBIDDEN_ROLE. Dang nhap bat truc, dang xuat "
        + "tat truc; 5 phut khong goi API cung coi la tat. Cua hang dang truc: timer tu dong bo qua buoc nhan don va pha xong.")
@SecurityRequirement(name = "bearerAuth")
public class StoreController {

    private final StoreOpsService ops;
    private final StoreDutyService duty;
    private final CatalogService catalog;

    public StoreController(StoreOpsService ops, StoreDutyService duty, CatalogService catalog) {
        this.ops = ops;
        this.duty = duty;
        this.catalog = catalog;
    }

    public record DutyRequest(@NotNull Boolean onDuty) {
    }

    public record RejectRequest(@NotBlank @Size(max = 200) String reason) {
    }

    public record AvailabilityRequest(@NotNull Boolean available) {
    }

    private static final String STORE_ID_DOC = "Chi dung khi goi bang ADMIN: id cua hang can xem.";

    @GetMapping("/me")
    @Operation(summary = "Thong tin quan, trang thai truc va so lieu hom nay",
            description = "today = {new_orders, preparing, ready, completed, revenue, orders}. Moi lan goi la mot nhip: "
                    + "5 phut khong goi thi quan bi coi la tat truc.")
    public Map<String, Object> me(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @Parameter(description = STORE_ID_DOC) @RequestParam(name = "store_id", required = false) String storeId) {
        return ops.me(user, storeId(user, storeId));
    }

    @PostMapping("/me/duty")
    @Operation(summary = "Bat/tat truc", description = "Tra ve cung dang voi GET /store/me.")
    public Map<String, Object> duty(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @Parameter(description = STORE_ID_DOC) @RequestParam(name = "store_id", required = false) String storeId,
            @Valid @RequestBody DutyRequest req) {
        return ops.setDuty(user, storeId(user, storeId), req.onDuty());
    }

    @GetMapping("/orders")
    @Operation(summary = "Don cua quan theo cot, moi nhat truoc",
            description = "scope: new (CONFIRMED, bo qua don hen gio chua den luc) | preparing | ready (READY_FOR_PICKUP) | "
                    + "scheduled (don hen gio da thanh toan, chua den scheduled_at - thoi gian pha, gio hen som nhat truoc) | "
                    + "history (DELIVERING, COMPLETED, CANCELLED). Toi da 100 don.")
    public List<OrderDto> orders(@RequestAttribute(AuthInterceptor.ATTR) AppUser user,
            @RequestParam(defaultValue = "new") String scope,
            @Parameter(description = STORE_ID_DOC) @RequestParam(name = "store_id", required = false) String storeId) {
        return ops.orders(storeId(user, storeId), scope);
    }

    @PostMapping("/orders/{orderId}/accept")
    @Operation(summary = "Nhan don: CONFIRMED -> PREPARING",
            description = "Loi: ORDER_NOT_IN_THIS_STORE (403), STORE_NOT_ON_DUTY (409), ORDER_INVALID_STATE (409).")
    public OrderDto accept(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID orderId,
            @Parameter(description = STORE_ID_DOC) @RequestParam(name = "store_id", required = false) String storeId) {
        return ops.accept(orderId, storeId(user, storeId), user.role() == Role.ADMIN);
    }

    @PostMapping("/orders/{orderId}/ready")
    @Operation(summary = "Pha xong: PREPARING -> READY_FOR_PICKUP (don giao hang tu gan shipper gan nhat)",
            description = "Loi: ORDER_NOT_IN_THIS_STORE (403), STORE_NOT_ON_DUTY (409), ORDER_INVALID_STATE (409).")
    public OrderDto ready(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID orderId,
            @Parameter(description = STORE_ID_DOC) @RequestParam(name = "store_id", required = false) String storeId) {
        return ops.ready(orderId, storeId(user, storeId), user.role() == Role.ADMIN);
    }

    @PostMapping("/orders/{orderId}/reject")
    @Operation(summary = "Tu choi don (CONFIRMED hoac PREPARING) -> CANCELLED, danh dau can hoan tien",
            description = "Body {reason} bat buoc. Don da tra tien: payment_status = REFUND_PENDING.")
    public OrderDto reject(@RequestAttribute(AuthInterceptor.ATTR) AppUser user, @PathVariable UUID orderId,
            @Parameter(description = STORE_ID_DOC) @RequestParam(name = "store_id", required = false) String storeId,
            @Valid @RequestBody RejectRequest req) {
        return ops.reject(orderId, storeId(user, storeId), user.role() == Role.ADMIN, req.reason());
    }

    @PatchMapping("/products/{productId}")
    @Operation(summary = "Bao het mon / co lai mon",
            description = "Mon dung chung moi cua hang, nen bao het mon la tat mon o tat ca cua hang.")
    public ProductSummaryDto product(@PathVariable String productId, @Valid @RequestBody AvailabilityRequest req) {
        return ops.setProductAvailable(productId, req.available());
    }

    /** Cua hang cua nguoi goi. STORE: cua hang cua tai khoan (va ghi nhan nhip hoat dong). ADMIN: bat buoc store_id. */
    private String storeId(AppUser user, String param) {
        if (user.role() == Role.STORE) {
            if (user.storeId() == null) {
                throw ApiException.forbidden("STORE_NOT_ASSIGNED", "Tai khoan chua duoc gan cua hang.");
            }
            duty.touch(user.storeId());
            return user.storeId();
        }
        if (param == null || param.isBlank()) {
            throw ApiException.badRequest("MISSING_PARAMETER", "ADMIN can truyen store_id.");
        }
        catalog.requireStore(param);
        return param;
    }
}

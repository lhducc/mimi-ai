package com.mimi.bamboobean.order;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AuthInterceptor;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.common.Dtos.CreateResult;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.order.OrderDtos.CancelOrderRequest;
import com.mimi.bamboobean.order.OrderDtos.CreateOrderRequest;
import com.mimi.bamboobean.order.OrderDtos.OrderDto;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/beverage/orders")
@Tag(name = "Order", description = "Đơn đồ uống. Trạng thái đơn (status) và thanh toán (payment_status) là hai trường riêng.")
public class OrderController {

    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @PostMapping
    @Operation(summary = "Tạo đơn từ giỏ hàng",
            description = "Nên gửi header Idempotency-Key. Gửi lại cùng key trả về đơn cũ (HTTP 200, Idempotent-Replayed: true).")
    public ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest req,
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        CreateResult<OrderDto> result = orders.create(req, Support.validateIdempotencyKey(idempotencyKey),
                user == null ? null : user.id());
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .header("Idempotent-Replayed", String.valueOf(!result.created()))
                .body(result.body());
    }

    @GetMapping("/{orderId}")
    public OrderDto get(@PathVariable UUID orderId) {
        return orders.get(orderId);
    }

    @GetMapping
    @Operation(summary = "Tra cứu đơn theo session_id hoặc mã đơn (code)")
    public List<OrderDto> list(@RequestParam(name = "session_id", required = false) String sessionId,
            @RequestParam(required = false) String code) {
        if (code != null && !code.isBlank()) {
            return List.of(orders.getByCode(code));
        }
        if (sessionId == null || sessionId.isBlank()) {
            throw ApiException.badRequest("MISSING_PARAMETER", "Cần session_id hoặc code.");
        }
        return orders.listBySession(sessionId);
    }

    @PostMapping("/{orderId}/cancel")
    public OrderDto cancel(@PathVariable UUID orderId, @Valid @RequestBody(required = false) CancelOrderRequest req) {
        return orders.cancel(orderId, req == null ? null : req.reason());
    }
}

package com.mimi.bamboobean.payment;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.common.AdminGuard;
import com.mimi.bamboobean.common.Dtos.CreateResult;
import com.mimi.bamboobean.common.Support;
import com.mimi.bamboobean.payment.PaymentDtos.CreatePaymentRequest;
import com.mimi.bamboobean.payment.PaymentDtos.PaymentDto;
import com.mimi.bamboobean.payment.PaymentDtos.SimulatePaymentRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@Tag(name = "Payment (sandbox)", description = "Thanh toán giả lập, không dùng tiền thật")
public class PaymentController {

    private final PaymentService payments;

    public PaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/api/v1/payments")
    @Operation(summary = "Tạo payment cho đơn hàng",
            description = "Số tiền lấy từ đơn hàng, client không gửi amount. Nên gửi header Idempotency-Key. "
                    + "Nếu đơn đã có payment PENDING còn hạn thì trả lại payment đó (HTTP 200).")
    public ResponseEntity<PaymentDto> create(@Valid @RequestBody CreatePaymentRequest req,
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey) {
        CreateResult<PaymentDto> result = payments.create(req, Support.validateIdempotencyKey(idempotencyKey));
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .header("Idempotent-Replayed", String.valueOf(!result.created()))
                .body(result.body());
    }

    @GetMapping("/api/v1/payments/{paymentId}")
    public PaymentDto get(@PathVariable UUID paymentId) {
        return payments.get(paymentId);
    }

    @PostMapping("/api/v1/sandbox/payments/{paymentId}/simulate")
    @Operation(summary = "Giả lập kết quả thanh toán (chỉ môi trường sandbox)",
            description = "Cần checkout_token của payment hoặc header X-Admin-Key.")
    public PaymentDto simulate(@PathVariable UUID paymentId, @Valid @RequestBody SimulatePaymentRequest req,
            @RequestHeader(name = AdminGuard.HEADER, required = false) String adminKey) {
        return payments.simulate(paymentId, req, adminKey);
    }
}

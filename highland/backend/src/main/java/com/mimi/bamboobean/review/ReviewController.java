package com.mimi.bamboobean.review;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.auth.AppUser;
import com.mimi.bamboobean.auth.AppUser.Role;
import com.mimi.bamboobean.auth.AuthInterceptor;
import com.mimi.bamboobean.auth.AuthService;
import com.mimi.bamboobean.review.ReviewService.ReviewDto;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1/beverage")
@Tag(name = "Review", description = "Danh gia don hang va shipper. Chi don COMPLETED cua chinh khach, 1 lan.")
public class ReviewController {

    private final ReviewService reviews;
    private final AuthService auth;

    public ReviewController(ReviewService reviews, AuthService auth) {
        this.reviews = reviews;
        this.auth = auth;
    }

    public record ReviewRequest(@NotNull @Min(1) @Max(5) Integer stars, @Size(max = 1000) String comment,
            @Min(1) @Max(5) Integer shipperStars, @Size(max = 500) String shipperComment) {
    }

    @PostMapping("/orders/{orderId}/review")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Danh gia don hang (can Bearer CUSTOMER)")
    public ReviewDto create(@PathVariable UUID orderId, @Valid @RequestBody ReviewRequest req,
            @RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        auth.requireRole(user, Role.CUSTOMER);
        return reviews.create(orderId, user, req.stars(), req.comment(), req.shipperStars(), req.shipperComment());
    }

    @GetMapping("/reviews")
    @Operation(summary = "Danh gia cong khai, loc theo product_id")
    public List<ReviewDto> list(@RequestParam(name = "product_id", required = false) String productId) {
        return reviews.list(productId);
    }
}

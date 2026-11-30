package com.mimi.bamboobean.auth;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.mimi.bamboobean.auth.AuthService.AuthResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth", description = "Dang ky / dang nhap. Token gui qua header Authorization: Bearer <token>. "
        + "Vai tro: CUSTOMER, ADMIN, SHIPPER, STORE (tai khoan quan 0900000301..310 / store123; dang nhap bat truc, dang xuat tat truc). Thieu hoac het han token: 401 UNAUTHENTICATED; sai vai tro: 403 FORBIDDEN_ROLE.")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    public record RegisterRequest(@NotBlank @Size(max = 100) String name, @NotBlank String phone,
            @NotBlank @Size(min = 6, max = 72) String password, @Size(max = 200) String email) {
    }

    public record LoginRequest(@NotBlank String phone, @NotBlank String password) {
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Dang ky khach hang (chi tao vai tro CUSTOMER)")
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return auth.register(req.name(), req.phone(), req.password(), req.email());
    }

    @PostMapping("/login")
    @Operation(summary = "Dang nhap bang so dien thoai + mat khau (ca 3 vai tro)")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return auth.login(req.phone(), req.password());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @SecurityRequirement(name = "bearerAuth")
    public void logout(@RequestHeader(name = "Authorization", required = false) String authorization) {
        auth.logout(AuthService.bearer(authorization));
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    public AppUser.View me(@RequestAttribute(name = AuthInterceptor.ATTR, required = false) AppUser user) {
        if (user == null) {
            throw AuthInterceptor.unauthenticated();
        }
        return user.view();
    }
}

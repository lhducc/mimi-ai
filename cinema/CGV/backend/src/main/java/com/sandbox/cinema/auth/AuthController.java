package com.sandbox.cinema.auth;

import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.common.AuditService;
import com.sandbox.cinema.security.AppPrincipal;
import com.sandbox.cinema.user.User;
import com.sandbox.cinema.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {
    public record RegisterRequest(@NotBlank @Email @Size(max = 160) String email,
                                  @NotBlank @Size(min = 8, max = 72, message = "Mật khẩu 8–72 ký tự") String password,
                                  @NotBlank @Size(max = 120) String fullName,
                                  @Pattern(regexp = "^$|^[0-9+ ]{8,20}$", message = "Số điện thoại không hợp lệ") String phone) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record ProfileRequest(@NotBlank @Size(max = 120) String fullName,
                                 @Pattern(regexp = "^$|^[0-9+ ]{8,20}$", message = "Số điện thoại không hợp lệ") String phone) {}
    public record UserResponse(Long id, String email, String fullName, String phone, String role) {
        static UserResponse of(User u) { return new UserResponse(u.getId(), u.getEmail(), u.getFullName(), u.getPhone(), u.getRole().name()); }
    }

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authManager;
    private final SecurityContextRepository contextRepo;
    private final AuditService audit;

    public AuthController(UserRepository users, PasswordEncoder encoder, AuthenticationManager authManager,
                          SecurityContextRepository contextRepo, AuditService audit) {
        this.users = users; this.encoder = encoder; this.authManager = authManager; this.contextRepo = contextRepo; this.audit = audit;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public UserResponse register(@Valid @RequestBody RegisterRequest r, HttpServletRequest req, HttpServletResponse res) {
        if (users.existsByEmailIgnoreCase(r.email())) throw ApiException.conflict("EMAIL_TAKEN", "Email đã được đăng ký");
        User u = users.save(new User(r.email().toLowerCase().trim(), encoder.encode(r.password()), r.fullName().trim(),
                r.phone() == null || r.phone().isBlank() ? null : r.phone().trim(), User.Role.CUSTOMER));
        audit.record(u.getId(), "REGISTER", "user", u.getId(), null);
        signIn(new UsernamePasswordAuthenticationToken(AppPrincipal.of(u), null, AppPrincipal.of(u).getAuthorities()), req, res);
        return UserResponse.of(u);
    }

    @PostMapping("/auth/login")
    public UserResponse login(@Valid @RequestBody LoginRequest r, HttpServletRequest req, HttpServletResponse res) {
        Authentication auth = authManager.authenticate(new UsernamePasswordAuthenticationToken(r.email().toLowerCase().trim(), r.password()));
        signIn(auth, req, res);
        AppPrincipal p = (AppPrincipal) auth.getPrincipal();
        return UserResponse.of(users.findById(p.id()).orElseThrow());
    }

    private void signIn(Authentication auth, HttpServletRequest req, HttpServletResponse res) {
        HttpSession old = req.getSession(false);
        if (old != null) old.invalidate();
        req.getSession(true);
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(auth);
        SecurityContextHolder.setContext(ctx);
        contextRepo.saveContext(ctx, req, res);
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        if (s != null) s.invalidate();
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/auth/me")
    public ResponseEntity<UserResponse> me(@AuthenticationPrincipal AppPrincipal p) {
        if (p == null) return ResponseEntity.noContent().build();
        return users.findById(p.id()).map(u -> ResponseEntity.ok(UserResponse.of(u))).orElse(ResponseEntity.noContent().build());
    }

    @PatchMapping("/me/profile")
    @Transactional
    public UserResponse updateProfile(@AuthenticationPrincipal AppPrincipal p, @Valid @RequestBody ProfileRequest r) {
        User u = users.findById(p.id()).orElseThrow();
        u.setFullName(r.fullName().trim());
        u.setPhone(r.phone() == null || r.phone().isBlank() ? null : r.phone().trim());
        return UserResponse.of(u);
    }
}

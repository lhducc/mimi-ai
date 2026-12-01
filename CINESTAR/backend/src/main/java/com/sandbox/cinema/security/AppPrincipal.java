package com.sandbox.cinema.security;

import com.sandbox.cinema.user.User;
import java.io.Serializable;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public record AppPrincipal(Long id, String email, String passwordHash, User.Role role) implements UserDetails, Serializable {
    public static AppPrincipal of(User u) {
        return new AppPrincipal(u.getId(), u.getEmail(), u.getPasswordHash(), u.getRole());
    }
    @Override public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }
    @Override public String getPassword() { return passwordHash; }
    @Override public String getUsername() { return email; }
    public boolean isStaffOrAdmin() { return role == User.Role.STAFF || role == User.Role.ADMIN; }
}

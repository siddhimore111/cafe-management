package com.ajalkar.cafe.security;

import com.ajalkar.cafe.entity.CafeUser;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;

@Getter
@AllArgsConstructor
@Builder
public class CafeUserPrincipal implements UserDetails {

    private final Long id;
    private final Long businessId;
    private final Long branchId;
    private final String username;
    private final String password;
    private final String role;
    private final String fullName;
    private final String email;
    private final boolean active;

    public static CafeUserPrincipal create(CafeUser user) {
        String roleStr = user.getRole() != null ? user.getRole().trim() : "ADMIN";
        if (!roleStr.startsWith("ROLE_")) {
            roleStr = "ROLE_" + roleStr;
        }

        return CafeUserPrincipal.builder()
                .id(user.getId())
                .businessId(user.getBusinessId() != null ? user.getBusinessId() : 1L)
                .branchId(user.getBranchId())
                .username(user.getUsername())
                .password(user.getPassword())
                .role(roleStr)
                .fullName(user.getFullName())
                .email(user.getEmail())
                .active(Boolean.TRUE.equals(user.getActive()))
                .build();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        java.util.List<GrantedAuthority> authorities = new java.util.ArrayList<>();
        if (this.role != null && !this.role.isBlank()) {
            authorities.add(new SimpleGrantedAuthority(this.role));
            String raw = this.role.startsWith("ROLE_") ? this.role.substring(5) : this.role;
            if (!this.role.equals(raw)) {
                authorities.add(new SimpleGrantedAuthority(raw));
            }
        } else {
            authorities.add(new SimpleGrantedAuthority("ROLE_USER"));
            authorities.add(new SimpleGrantedAuthority("USER"));
        }
        return authorities;
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return active;
    }
}

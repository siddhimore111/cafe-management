package com.ajalkar.cafe.platform.config;

import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.platform.entity.PlatformRole;
import com.ajalkar.cafe.platform.entity.UserRole;
import com.ajalkar.cafe.platform.repository.PlatformRoleRepository;
import com.ajalkar.cafe.platform.repository.UserRoleRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Component
@Order(1)
@RequiredArgsConstructor
@Slf4j
public class PlatformDataInitializer implements CommandLineRunner {

    private final CafeUserRepository userRepository;
    private final PlatformRoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;
    private final PlatformProperties platformProperties;

    @Override
    @Transactional
    public void run(String... args) {
        seedBootstrapSuperAdmin();
    }

    private void seedBootstrapSuperAdmin() {
        String email = platformProperties.getSuperadmin().getBootstrapEmail();
        String username = platformProperties.getSuperadmin().getBootstrapUsername();
        String rawPassword = platformProperties.getSuperadmin().getBootstrapPassword();
        String fullName = platformProperties.getSuperadmin().getBootstrapName();

        if (email == null || email.isBlank() || rawPassword == null || rawPassword.isBlank()) {
            log.warn("Super Admin bootstrap credentials not configured; skipping bootstrap seeding.");
            return;
        }

        boolean superAdminExists = userRepository.findAll().stream()
                .anyMatch(u -> "SUPER_ADMIN".equalsIgnoreCase(u.getRole()) && "PLATFORM".equalsIgnoreCase(u.getUserScope()));
        if (superAdminExists) {
            return;
        }

        CafeUser user = userRepository.findByUsernameIgnoreCase(username)
                .or(() -> userRepository.findByEmailIgnoreCase(email))
                .orElse(null);

        if (user == null) {
            user = CafeUser.builder()
                    .businessId(null)
                    .branchId(null)
                    .username(username.trim())
                    .email(email.trim().toLowerCase())
                    .password(passwordEncoder.encode(rawPassword))
                    .role("SUPER_ADMIN")
                    .userScope("PLATFORM")
                    .fullName(fullName != null ? fullName : "Platform Super Admin")
                    .active(true)
                    .failedLoginAttempts(0)
                    .twoFactorEnabled(false)
                    .mustChangePassword(false)
                    .updatedAt(LocalDateTime.now(ZoneOffset.UTC))
                    .build();
            user = userRepository.save(user);
            log.info("Bootstrapped initial PLATFORM SUPER_ADMIN account '{}'", user.getEmail());
        }

        final Long userId = user.getId();
        roleRepository.findByCode("SUPER_ADMIN").ifPresent(role -> {
            boolean alreadyMapped = userRoleRepository.findByUserId(userId).stream()
                    .anyMatch(ur -> ur.getRoleId().equals(role.getId()));
            if (!alreadyMapped) {
                userRoleRepository.save(UserRole.builder()
                        .userId(userId)
                        .roleId(role.getId())
                        .build());
            }
        });
    }
}

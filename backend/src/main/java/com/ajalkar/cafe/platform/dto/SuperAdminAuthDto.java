package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

public class SuperAdminAuthDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginRequest {
        @NotBlank(message = "Email or username is required")
        private String email;

        @NotBlank(message = "Password is required")
        private String password;

        private String totpCode;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthResponse {
        private String token;
        private String refreshToken;
        private String tokenType;
        private long expiresInMs;
        private boolean requiresTwoFactor;
        private PlatformUserProfile user;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlatformUserProfile {
        private Long id;
        private String username;
        private String email;
        private String fullName;
        private String phone;
        private String role;
        private String userScope;
        private Boolean active;
        private Boolean twoFactorEnabled;
        private Boolean mustChangePassword;
        private LocalDateTime lastLoginAt;
        private List<String> permissions;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RefreshRequest {
        @NotBlank(message = "Refresh token is required")
        private String refreshToken;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChangePasswordRequest {
        @NotBlank(message = "Current password is required")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "New password must be at least 8 characters")
        private String newPassword;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TwoFactorSetupResponse {
        private String secret;
        private String otpAuthUri;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TwoFactorVerifyRequest {
        @NotBlank(message = "6-digit TOTP code is required")
        private String code;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SessionItem {
        private Long id;
        private String jti;
        private Long userId;
        private String usernameAttempted;
        private String userScope;
        private String ipAddress;
        private String userAgent;
        private String loginStatus;
        private String failureReason;
        private LocalDateTime issuedAtUtc;
        private LocalDateTime expiresAtUtc;
        private LocalDateTime revokedAtUtc;
    }
}

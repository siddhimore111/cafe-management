package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

public class PlatformUserDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserSummary {
        private Long id;
        private String username;
        private String fullName;
        private String email;
        private String phone;
        private String role;
        private String userScope;
        private Long businessId;
        private String businessName;
        private Long branchId;
        private String branchName;
        private Boolean active;
        private Boolean twoFactorEnabled;
        private LocalDateTime lastLoginAt;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateUserRequest {
        @NotBlank(message = "Username is required")
        private String username;
        private String fullName;
        private String email;
        private String phone;
        @NotBlank(message = "Password is required")
        private String password;
        @NotBlank(message = "Role is required")
        private String role;
        private String userScope; // PLATFORM, BUSINESS, BRANCH
        private Long businessId;
        private Long branchId;
        private Boolean active;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateUserRequest {
        private String fullName;
        private String email;
        private String phone;
        private String role;
        private String userScope;
        private Long businessId;
        private Long branchId;
        private Boolean active;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResetPasswordRequest {
        @NotBlank(message = "New password is required")
        private String newPassword;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoleDto {
        private Long id;
        private String code;
        private String name;
        private String scope;
        private String description;
        private Boolean isSystem;
        private List<String> permissions;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateRolePermissionsRequest {
        private List<String> permissions;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserActivityResponse {
        private UserSummary user;
        private List<SuperAdminAuthDto.SessionItem> sessions;
        private List<PlatformBusinessDto.ActivityItem> auditActivities;
    }
}

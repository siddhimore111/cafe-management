package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

public class PlatformBranchDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BranchSummary {
        private Long id;
        private Long businessId;
        private String businessName;
        private String branchName;
        private String branchCode;
        private String address;
        private String city;
        private String state;
        private String pinCode;
        private String phone;
        private String managerName;
        private Long branchAdminUserId;
        private String branchAdminUsername;
        private String status;
        private long userCount;
        private String subscriptionStatus;
        private String subscriptionPlanName;
        private String subscriptionPlanType;
        private LocalDateTime subscriptionExpiresAtUtc;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotNull(message = "Business ID is required")
        private Long businessId;

        @NotBlank(message = "Branch name is required")
        private String branchName;

        private String branchCode;
        private String address;
        private String city;
        private String state;
        private String pinCode;
        private String phone;
        private String managerName;
        private Long branchAdminUserId;
        private String adminUsername;
        private String adminEmail;
        private String adminPassword; // optional initial password for new branch admin (hashed via BCrypt, never returned)
        private Long planId; // Subscription plan assigned to this branch
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateRequest {
        private String branchName;
        private String branchCode;
        private String address;
        private String city;
        private String state;
        private String pinCode;
        private String phone;
        private String managerName;
        private Long branchAdminUserId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusRequest {
        @NotBlank(message = "Status is required")
        private String status; // ACTIVE, INACTIVE, SUSPENDED
        private String reason;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssignUsersRequest {
        @NotNull(message = "User IDs list is required")
        private List<Long> userIds;
        private Long branchAdminUserId;
    }
}

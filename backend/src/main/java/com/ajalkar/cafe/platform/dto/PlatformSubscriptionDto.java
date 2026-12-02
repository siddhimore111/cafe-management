package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class PlatformSubscriptionDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlanDto {
        private Long id;
        private Long productId;
        private String productCode;
        private String code;
        private String name;
        private String planType;
        private Integer durationDays;
        private Integer durationMonths;
        private BigDecimal basePrice;
        private BigDecimal gstRate;
        private BigDecimal discountAmount;
        private BigDecimal finalPrice;
        private Boolean taxInclusive;
        private Integer userLimit;
        private String branchEligibility;
        private String featureLimitsJson;
        private String description;
        private String status;
        private Boolean active;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlanRequest {
        private Long productId;
        @NotBlank(message = "Plan code is required")
        private String code;
        @NotBlank(message = "Plan name is required")
        private String name;
        @NotBlank(message = "Plan type is required")
        private String planType; // TRIAL, YEARLY, THREE_YEAR, LIFETIME
        private Integer durationDays;
        private Integer durationMonths;
        @NotNull(message = "Base price is required")
        private BigDecimal basePrice;
        private BigDecimal gstRate;
        private BigDecimal discountAmount;
        private Boolean taxInclusive;
        private Integer userLimit;
        private String branchEligibility;
        private String featureLimitsJson;
        private String description;
        private String status;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubscriptionSummary {
        private Long id;
        private Long businessId;
        private String businessName;
        private Long branchId;
        private String branchName;
        private Long productId;
        private String productName;
        private Long planId;
        private String planCode;
        private String planName;
        private String planType;
        private String status;
        private LocalDateTime startsAtUtc;
        private LocalDateTime expiresAtUtc;
        private long daysRemaining;
        private Boolean trialUsed;
        private Boolean autoRenew;
        private String notes;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubscriptionDetail {
        private SubscriptionSummary subscription;
        private List<HistoryItem> history;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class HistoryItem {
        private Long id;
        private String action;
        private Long oldPlanId;
        private Long newPlanId;
        private String oldStatus;
        private String newStatus;
        private String notes;
        private Long performedBy;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateSubscriptionRequest {
        @NotNull(message = "Business ID is required")
        private Long businessId;
        @NotNull(message = "Branch ID is required")
        private Long branchId;
        @NotNull(message = "Plan ID is required")
        private Long planId;
        private Boolean autoRenew;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActionRequest {
        private Long planId;
        private Integer extendDays;
        private String notes;
    }
}

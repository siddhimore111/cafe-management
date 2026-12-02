package com.ajalkar.cafe.platform.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class PlatformProductDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductSummary {
        private Long id;
        private String code;
        private String name;
        private String description;
        private String version;
        private String status;
        private Integer defaultUserLimit;
        private Integer defaultBranchLimit;
        private String settingsJson;
        private long totalBusinesses;
        private long activeBusinesses;
        private long totalBranches;
        private BigDecimal totalRevenue;
        private List<ModuleItem> modules;
        private List<PlanSummaryItem> plans;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ModuleItem {
        private Long id;
        private Long productId;
        private String moduleCode;
        private String moduleName;
        private String description;
        private Integer displayOrder;
        private Boolean active;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlanSummaryItem {
        private Long id;
        private String code;
        private String name;
        private String planType;
        private BigDecimal basePrice;
        private BigDecimal finalPrice;
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateProductRequest {
        private String name;
        private String description;
        private String version;
        private Integer defaultUserLimit;
        private Integer defaultBranchLimit;
        private String settingsJson;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssignBusinessRequest {
        private Long businessId;
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ModuleToggleRequest {
        private Long moduleId;
        private String moduleName;
        private String description;
        private Boolean active;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlanModuleAssignment {
        private Long moduleId;
        private String allowedPermissions; // VIEW,CREATE,UPDATE,DELETE,EXPORT,MANAGE
        private Boolean active;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserModulePermissionRequest {
        private Long businessId;
        private Long branchId;
        private List<UserModuleEntry> entries;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserModuleEntry {
        private Long moduleId;
        private String permissionsCsv;
        private Boolean active;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductBusinessRow {
        private Long businessId;
        private String businessName;
        private String ownerName;
        private String status;
        private String productStatus;
        private LocalDateTime activatedAt;
        private long branchCount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EntitlementResponse {
        private Long businessId;
        private Long branchId;
        private String businessStatus;
        private String branchStatus;
        private String productStatus;
        private String subscriptionStatus;
        private String planCode;
        private String planName;
        private String planType;
        private LocalDateTime startsAtUtc;
        private LocalDateTime expiresAtUtc;
        private long daysRemaining;
        private boolean operationalAccessAllowed;
        private String blockReason;
        private Map<String, List<String>> modulePermissions;
    }
}

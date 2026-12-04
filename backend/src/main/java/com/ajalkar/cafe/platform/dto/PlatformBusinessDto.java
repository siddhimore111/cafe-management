package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class PlatformBusinessDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BusinessSummary {
        private Long id;
        private String businessName;
        private String ownerName;
        private String email;
        private String mobile;
        private String city;
        private String state;
        private String country;
        private String pinCode;
        private String gstin;
        private String businessType;
        private String status;
        private List<String> products;
        private long branchCount;
        private long userCount;
        private long activeSubscriptionCount;
        private Long currentPlanId;
        private String currentPlanName;
        private String currentPlanType;
        private String subscriptionStatus;
        private LocalDateTime subscriptionExpiresAtUtc;
        private Long primaryBranchId;
        private Long primarySubscriptionId;
        private LocalDateTime createdAt;
        private LocalDateTime archivedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Business name is required")
        private String businessName;

        @NotBlank(message = "Owner name is required")
        private String ownerName;

        @NotBlank(message = "Email is required")
        @Email(message = "Valid email is required")
        private String email;

        @NotBlank(message = "Mobile number is required")
        private String mobile;

        private String address;
        private String city;
        private String state;
        private String country;
        private String pinCode;
        private String gstin;
        private String businessType; // SINGLE or MULTIPLE (or CAFE)
        private List<String> selectedProducts; // e.g. ["CAFE"]
        private String status; // ACTIVE, INACTIVE
        private Long initialPlanId; // optional plan ID for HQ branch (defaults to trial if eligible)
        private String ownerUsername; // optional custom owner username
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateRequest {
        private String businessName;
        private String ownerName;
        private String email;
        private String mobile;
        private String address;
        private String city;
        private String state;
        private String country;
        private String pinCode;
        private String gstin;
        private String businessType;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusRequest {
        @NotBlank(message = "Status is required")
        private String status; // ACTIVE, INACTIVE, SUSPENDED, ARCHIVED
        private String reason;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BusinessDetail {
        private Long id;
        private String businessName;
        private String ownerName;
        private String email;
        private String mobile;
        private String address;
        private String city;
        private String state;
        private String country;
        private String pinCode;
        private String gstin;
        private String businessType;
        private String status;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private LocalDateTime archivedAt;
        private OwnerSummary owner;
        private List<ProductAssignmentItem> products;
        private List<PlatformBranchDto.BranchSummary> branches;
        private List<BusinessUserItem> users;
        private List<SubscriptionItem> activeSubscriptions;
        private List<SubscriptionItem> subscriptionHistory;
        private List<PaymentItem> payments;
        private List<InvoiceItem> invoices;
        private List<ActivityItem> activities;
        private List<TicketItem> supportTickets;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OwnerSummary {
        private Long userId;
        private String username;
        private String fullName;
        private String email;
        private String phone;
        private Boolean active;
        private LocalDateTime lastLoginAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductAssignmentItem {
        private Long productId;
        private String productCode;
        private String productName;
        private String status;
        private LocalDateTime activatedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BusinessUserItem {
        private Long id;
        private String username;
        private String fullName;
        private String email;
        private String phone;
        private String role;
        private Long branchId;
        private String branchName;
        private Boolean active;
        private LocalDateTime lastLoginAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubscriptionItem {
        private Long id;
        private Long branchId;
        private String branchName;
        private Long productId;
        private String productName;
        private Long planId;
        private String planName;
        private String planType;
        private String status;
        private LocalDateTime startsAtUtc;
        private LocalDateTime expiresAtUtc;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaymentItem {
        private Long id;
        private String paymentRef;
        private Long branchId;
        private String branchName;
        private BigDecimal totalAmount;
        private String status;
        private String gateway;
        private LocalDateTime paidAtUtc;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InvoiceItem {
        private Long id;
        private String invoiceNumber;
        private String planName;
        private String branchName;
        private BigDecimal finalAmount;
        private String paymentStatus;
        private LocalDateTime issuedAtUtc;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityItem {
        private Long id;
        private String username;
        private String module;
        private String action;
        private String result;
        private LocalDateTime createdAtUtc;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketItem {
        private Long id;
        private String ticketNumber;
        private String subject;
        private String priority;
        private String status;
        private LocalDateTime updatedAt;
    }
}

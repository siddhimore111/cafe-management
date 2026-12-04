package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class PlatformOperationsDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketSummary {
        private Long id;
        private String ticketNumber;
        private Long businessId;
        private String businessName;
        private Long branchId;
        private String branchName;
        private Long createdByUserId;
        private Long assignedToUserId;
        private String assignedToName;
        private String subject;
        private String description;
        private String priority;
        private String status;
        private LocalDateTime supportAccessGrantedUntil;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private List<TicketReplyItem> replies;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketReplyItem {
        private Long id;
        private Long authorUserId;
        private String authorName;
        private Boolean isInternalNote;
        private String message;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateTicketRequest {
        private Long businessId;
        private Long branchId;
        @NotBlank(message = "Subject is required")
        private String subject;
        @NotBlank(message = "Description is required")
        private String description;
        private String priority; // LOW, MEDIUM, HIGH, CRITICAL
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReplyTicketRequest {
        @NotBlank(message = "Message is required")
        private String message;
        private Boolean isInternalNote;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateTicketRequest {
        private String status;
        private String priority;
        private Long assignedToUserId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BroadcastNotificationRequest {
        @NotBlank(message = "Title is required")
        private String title;
        @NotBlank(message = "Message is required")
        private String message;
        private String channel; // IN_APP, EMAIL
        private Long businessId; // null = all active businesses
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NotificationItem {
        private Long id;
        private String eventCode;
        private String channel;
        private Long businessId;
        private String businessName;
        private Long branchId;
        private String recipientAddress;
        private String title;
        private String message;
        private String deliveryStatus;
        private String errorMessage;
        private LocalDateTime sentAtUtc;
        private LocalDateTime readAtUtc;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TemplateItem {
        private Long id;
        private String eventCode;
        private String channel;
        private String subject;
        private String bodyTemplate;
        private Boolean active;
        private LocalDateTime updatedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateTemplateRequest {
        private String subject;
        private String bodyTemplate;
        private Boolean active;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuditLogItem {
        private Long id;
        private Long userId;
        private String username;
        private String role;
        private Long businessId;
        private String businessName;
        private Long branchId;
        private String productCode;
        private String module;
        private String action;
        private String entityType;
        private String entityId;
        private String newValueJson;
        private String ipAddress;
        private String result;
        private LocalDateTime createdAtUtc;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SettingItem {
        private Long id;
        private String section;
        private String settingKey;
        private String settingValue;
        private Boolean isEncrypted;
        private Boolean isSecret;
        private Boolean hasSecretValue;
        private String description;
        private LocalDateTime updatedAtUtc;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SettingUpdateEntry {
        @NotBlank
        private String settingKey;
        private String settingValue;
        private Boolean clearSecret;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BulkSettingsUpdateRequest {
        private List<SettingUpdateEntry> settings;
    }
}

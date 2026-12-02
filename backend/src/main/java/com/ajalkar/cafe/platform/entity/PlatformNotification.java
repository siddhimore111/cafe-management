package com.ajalkar.cafe.platform.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "platform_notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlatformNotification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_code", nullable = false, length = 60)
    private String eventCode;

    @Column(nullable = false, length = 30)
    private String channel; // IN_APP, EMAIL, SMS, WHATSAPP

    @Column(name = "recipient_user_id")
    private Long recipientUserId;

    @Column(name = "business_id")
    private Long businessId;

    @Column(name = "branch_id")
    private Long branchId;

    @Column(name = "recipient_address", length = 255)
    private String recipientAddress;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String message;

    @Builder.Default
    @Column(name = "delivery_status", nullable = false, length = 30)
    private String deliveryStatus = "PENDING"; // PENDING, SENT, FAILED, READ

    @Column(name = "error_message", length = 500)
    private String errorMessage;

    @Column(name = "sent_at_utc")
    private LocalDateTime sentAtUtc;

    @Column(name = "read_at_utc")
    private LocalDateTime readAtUtc;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }
}

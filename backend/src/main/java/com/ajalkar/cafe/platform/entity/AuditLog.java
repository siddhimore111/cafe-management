package com.ajalkar.cafe.platform.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(length = 150)
    private String username;

    @Column(length = 60)
    private String role;

    @Column(name = "business_id")
    private Long businessId;

    @Column(name = "branch_id")
    private Long branchId;

    @Column(name = "product_code", length = 50)
    private String productCode;

    @Column(nullable = false, length = 100)
    private String module;

    @Column(nullable = false, length = 100)
    private String action;

    @Column(name = "entity_type", length = 100)
    private String entityType;

    @Column(name = "entity_id", length = 100)
    private String entityId;

    @Column(name = "old_value_json", columnDefinition = "NVARCHAR(MAX)")
    private String oldValueJson;

    @Column(name = "new_value_json", columnDefinition = "NVARCHAR(MAX)")
    private String newValueJson;

    @Column(name = "ip_address", length = 80)
    private String ipAddress;

    @Builder.Default
    @Column(nullable = false, length = 30)
    private String result = "SUCCESS";

    @Column(name = "created_at_utc", nullable = false, updatable = false)
    private LocalDateTime createdAtUtc;

    @PrePersist
    protected void onCreate() {
        if (createdAtUtc == null) createdAtUtc = LocalDateTime.now(ZoneOffset.UTC);
    }
}

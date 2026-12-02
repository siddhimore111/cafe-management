package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_branches")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeBranch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long businessId;

    @Column(nullable = false, length = 150)
    private String branchName;

    @Column(length = 50)
    private String branchCode;

    @Column(length = 300)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String state;

    @Column(length = 30)
    private String phone;

    @Column(length = 100)
    private String managerName;

    @Column(length = 100)
    private String adminUsername;

    @Column(length = 255)
    private String adminPassword;

    @Builder.Default
    @Column(nullable = false, length = 30)
    private String status = "ACTIVE"; // ACTIVE, INACTIVE, SUSPENDED

    @Column(name = "pin_code", length = 20)
    private String pinCode;

    @Column(name = "branch_admin_user_id")
    private Long branchAdminUserId;

    @Column(name = "suspended_at")
    private LocalDateTime suspendedAt;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}

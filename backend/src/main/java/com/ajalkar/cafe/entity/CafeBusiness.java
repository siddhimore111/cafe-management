package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_businesses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeBusiness {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_name", nullable = false, length = 255)
    private String businessName;

    @Builder.Default
    @Column(name = "business_type", nullable = false, length = 30)
    private String businessType = "MULTIPLE"; // SINGLE or MULTIPLE

    @Column(name = "owner_user_id")
    private Long ownerUserId;

    @Builder.Default
    @Column(name = "status", nullable = false, length = 30)
    private String status = "ACTIVE";

    @Column(name = "owner_name", length = 255)
    private String ownerName;

    @Column(name = "email", length = 255)
    private String email;

    @Column(name = "mobile", length = 30)
    private String mobile;

    @Column(name = "address", length = 500)
    private String address;

    @Column(name = "city", length = 100)
    private String city;

    @Column(name = "state", length = 100)
    private String state;

    @Builder.Default
    @Column(name = "country", nullable = false, length = 100)
    private String country = "India";

    @Column(name = "pin_code", length = 20)
    private String pinCode;

    @Column(name = "gstin", length = 30)
    private String gstin;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}

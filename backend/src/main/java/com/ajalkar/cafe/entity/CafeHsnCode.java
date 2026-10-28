package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_hsn_codes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeHsnCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @com.fasterxml.jackson.annotation.JsonAlias({"hsnCode", "code"})
    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String categoryType = "SERVICES"; // SERVICES or GOODS

    @Column(nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal taxRate = new BigDecimal("5.00");

    @Column(nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}

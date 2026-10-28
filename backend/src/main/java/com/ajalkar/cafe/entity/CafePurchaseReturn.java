package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_purchase_returns")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafePurchaseReturn {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @Column(nullable = false)
    private String returnNumber;

    private String grnNumber;

    @Column(nullable = false)
    private String supplier;

    @Column(nullable = false)
    private String returnDate;

    private String reason;

    @Builder.Default
    private BigDecimal creditAmount = BigDecimal.ZERO;

    @Builder.Default
    private String status = "Credit Note Received";

    @Column(columnDefinition = "VARCHAR(MAX)")
    private String itemsJson;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

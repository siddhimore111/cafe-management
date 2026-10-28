package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_goods_receipts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeGoodsReceipt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @Column(nullable = false)
    private String grnNumber;

    @Column(nullable = false)
    private String poNumber;

    @Column(nullable = false)
    private String supplier;

    @Column(nullable = false)
    private String receivedDate;

    private String challanNumber;
    private String receivedBy;

    @Builder.Default
    private String qualityStatus = "Approved";

    @Builder.Default
    private BigDecimal totalReceivedAmount = BigDecimal.ZERO;

    @Column(length = 1000)
    private String notes;

    @Column(columnDefinition = "VARCHAR(MAX)")
    private String itemsJson;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

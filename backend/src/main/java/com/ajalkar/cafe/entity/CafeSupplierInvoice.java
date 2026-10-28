package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_supplier_invoices")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeSupplierInvoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @Column(nullable = false)
    private String invoiceNumber;

    private String grnNumber;
    private String poNumber;

    @Column(nullable = false)
    private String supplier;

    @Column(nullable = false)
    private String invoiceDate;

    private String dueDate;

    @Builder.Default
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal balanceDue = BigDecimal.ZERO;

    @Builder.Default
    private String paymentStatus = "Unpaid";

    private String supplierGstin;

    @Builder.Default
    private BigDecimal taxableAmount = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal taxRate = new BigDecimal("5.00");

    @Builder.Default
    private BigDecimal cgstAmount = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal sgstAmount = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal igstAmount = BigDecimal.ZERO;

    @Builder.Default
    private String itcEligibility = "ELIGIBLE"; // ELIGIBLE, INELIGIBLE, PENDING, RECONCILIATION_REQUIRED

    @Builder.Default
    private String itcStatus = "AVAILABLE"; // AVAILABLE, CLAIMED, REVERSED, BLOCKED

    @Builder.Default
    private String gstr2bMatchStatus = "MATCHED"; // MATCHED, MISMATCH, NOT_IN_2B, IN_2B_ONLY

    @Builder.Default
    private String placeOfSupply = "27 - Maharashtra";

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

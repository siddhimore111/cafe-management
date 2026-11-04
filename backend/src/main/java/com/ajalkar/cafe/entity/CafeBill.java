package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import com.ajalkar.cafe.entity.enums.BillStatus;
import com.ajalkar.cafe.entity.enums.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_bills")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeBill {

    @Id
    @Column(length = 50)
    private String id; // Using string to match frontend's bill ID

    @Column(name = "business_id", nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @Column(name = "branch_id")
    @Builder.Default
    private Long branchId = 1L;

    @Column(nullable = false, unique = true)
    private String billNumber;

    @Column(nullable = false)
    private Long orderId;

    @Column(nullable = false)
    private String orderNumber;

    private Long tableId;
    private String tableNumber;

    private String orderType;

    private String customerName;
    private String customerPhone;

    @Column(length = 500)
    private String deliveryAddress;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(precision = 10, scale = 2)
    private BigDecimal taxableAmount;

    @Column(nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal gstRate = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal gstAmount = BigDecimal.ZERO;

    @Column(precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal cgstRate = BigDecimal.ZERO;

    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal cgstAmount = BigDecimal.ZERO;

    @Column(precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal sgstRate = BigDecimal.ZERO;

    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal sgstAmount = BigDecimal.ZERO;

    @Column(precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal igstRate = BigDecimal.ZERO;

    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal igstAmount = BigDecimal.ZERO;

    @Column(length = 50)
    private String customerGstin;

    @Column(length = 100)
    private String placeOfSupply;

    @Column(length = 50)
    private String registrationType;

    @Column(length = 255)
    private String legalName;

    @Column(length = 255)
    private String tradeName;

    @Column(length = 10)
    private String stateCode;

    @Column(length = 50)
    @Builder.Default
    private String invoiceType = "TAX_INVOICE";

    @Column(nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal serviceChargeRate = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal serviceChargeAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Transient
    private BigDecimal discountPercentage;

    @Transient
    private String discountReason;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal roundOff = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal grandTotal;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private BillStatus status; // PENDING, BILL_REQUESTED, PAID, CANCELLED

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @Enumerated(EnumType.STRING)
    private PaymentMethod paymentMethod;

    private LocalDateTime paidAt;

    private String paymentId;

    @Version
    private Long version;
}

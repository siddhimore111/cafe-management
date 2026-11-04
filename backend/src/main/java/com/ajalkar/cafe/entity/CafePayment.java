package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafePayment {

    @Id
    @Column(length = 50)
    private String id; // Matches frontend

    @Column(name = "business_id", nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @Column(name = "branch_id")
    @Builder.Default
    private Long branchId = 1L;

    @Column(nullable = false, unique = true)
    private String paymentId;

    @Column(nullable = false, length = 50)
    private String billId;

    private String billNumber;
    private Long orderId;
    private String orderNumber;
    private Long tableId;
    private String tableNumber;
    private String customerName;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethod paymentMethod;

    private String transactionRef;

    @Column(nullable = false)
    private String status; // PENDING, SUCCESS, FAILED, CANCELLED, REFUNDED

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime completedAt;

    @Column(length = 500)
    private String notes;

    @Column(precision = 10, scale = 2)
    private BigDecimal tenderedAmount;

    @Column(precision = 10, scale = 2)
    private BigDecimal changeAmount;

    @Column(name = "idempotency_key", length = 100)
    private String idempotencyKey;
}

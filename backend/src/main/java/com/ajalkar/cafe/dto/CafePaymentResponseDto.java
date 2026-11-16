package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.enums.PaymentMethod;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class CafePaymentResponseDto {
    private String id;
    private Long businessId;
    private Long branchId;
    private String paymentId;
    private String billId;
    private String billNumber;
    private Long orderId;
    private String orderNumber;
    private Long tableId;
    private String tableNumber;
    private String customerName;
    private BigDecimal amount;
    private PaymentMethod paymentMethod;
    private String transactionRef;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;
    private String notes;
    private BigDecimal tenderedAmount;
    private BigDecimal changeAmount;
    private String idempotencyKey;
}

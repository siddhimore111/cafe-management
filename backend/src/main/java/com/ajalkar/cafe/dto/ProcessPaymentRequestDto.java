package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.enums.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProcessPaymentRequestDto {

    @NotNull(message = "Bill ID is required")
    private String billId;

    private Long orderId;

    @NotNull(message = "Payment amount is required")
    private BigDecimal amount;

    private BigDecimal tenderedAmount;

    @NotNull(message = "Payment method is required")
    private PaymentMethod paymentMethod;

    private String transactionRef;
    private String customerName;
    private String notes;
    private BigDecimal discountAmount;
    private BigDecimal discountPercentage;
    private String discountReason;
    private String idempotencyKey;
    private Long businessId;
    private Long branchId;
    private Boolean autoFreeTable;
}

package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class PlatformPaymentDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateOrderRequest {
        private Long businessId;
        @NotNull(message = "Branch ID is required")
        private Long branchId;
        @NotNull(message = "Plan ID is required")
        private Long planId;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateOrderResponse {
        private Long paymentId;
        private String paymentRef;
        private String gateway;
        private String gatewayOrderId;
        private String keyId;
        private long amountInPaise;
        private String currency;
        private BigDecimal baseAmount;
        private BigDecimal discountAmount;
        private BigDecimal taxableAmount;
        private BigDecimal gstRate;
        private BigDecimal cgstAmount;
        private BigDecimal sgstAmount;
        private BigDecimal igstAmount;
        private BigDecimal totalAmount;
        private String planName;
        private String branchName;
        private String businessName;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VerifyPaymentRequest {
        @NotBlank(message = "Razorpay order ID is required")
        private String razorpayOrderId;
        @NotBlank(message = "Razorpay payment ID is required")
        private String razorpayPaymentId;
        @NotBlank(message = "Razorpay signature is required")
        private String razorpaySignature;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RefundRequest {
        @NotNull(message = "Refund amount is required")
        private BigDecimal amount;
        private String reason;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaymentSummary {
        private Long id;
        private String paymentRef;
        private Long businessId;
        private String businessName;
        private Long branchId;
        private String branchName;
        private Long productId;
        private String productName;
        private Long planId;
        private String planName;
        private String gateway;
        private String gatewayOrderId;
        private String gatewayPaymentId;
        private BigDecimal baseAmount;
        private BigDecimal discountAmount;
        private BigDecimal taxableAmount;
        private BigDecimal gstRate;
        private BigDecimal cgstAmount;
        private BigDecimal sgstAmount;
        private BigDecimal igstAmount;
        private BigDecimal totalAmount;
        private BigDecimal refundedAmount;
        private String currency;
        private String status;
        private String failureReason;
        private LocalDateTime paidAtUtc;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaymentDetail {
        private PaymentSummary payment;
        private InvoiceSummary invoice;
        private List<RefundItem> refunds;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RefundItem {
        private Long id;
        private String refundRef;
        private String gatewayRefundId;
        private BigDecimal amount;
        private String reason;
        private String status;
        private LocalDateTime processedAtUtc;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InvoiceSummary {
        private Long id;
        private String invoiceNumber;
        private Long paymentId;
        private Long businessId;
        private Long branchId;
        private String businessName;
        private String branchName;
        private String productName;
        private String planName;
        private String businessGstin;
        private String platformGstin;
        private String placeOfSupply;
        private Boolean isInterState;
        private BigDecimal baseAmount;
        private BigDecimal discountAmount;
        private BigDecimal taxableAmount;
        private BigDecimal gstRate;
        private BigDecimal cgstAmount;
        private BigDecimal sgstAmount;
        private BigDecimal igstAmount;
        private BigDecimal finalAmount;
        private String paymentStatus;
        private String transactionId;
        private LocalDateTime issuedAtUtc;
    }
}

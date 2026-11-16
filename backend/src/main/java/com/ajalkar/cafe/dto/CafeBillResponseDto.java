package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.enums.BillStatus;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CafeBillResponseDto {
    private String id;
    private Long businessId;
    private Long branchId;
    private String billNumber;
    private Long orderId;
    private String orderNumber;
    private Long tableId;
    private String tableNumber;
    private String orderType;
    private String customerName;
    private String customerPhone;
    private String deliveryAddress;
    private BigDecimal subtotal;
    private BigDecimal taxableAmount;
    private BigDecimal gstRate;
    private BigDecimal gstAmount;
    private BigDecimal cgstRate;
    private BigDecimal cgstAmount;
    private BigDecimal sgstRate;
    private BigDecimal sgstAmount;
    private BigDecimal igstRate;
    private BigDecimal igstAmount;
    private String customerGstin;
    private String placeOfSupply;
    private String registrationType;
    private String legalName;
    private String tradeName;
    private String stateCode;
    private String invoiceType;
    private BigDecimal serviceChargeRate;
    private BigDecimal serviceChargeAmount;
    private BigDecimal discountAmount;
    private BigDecimal discountPercentage;
    private String discountReason;
    private BigDecimal roundOff;
    private BigDecimal grandTotal;
    private BillStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime paidAt;
    private PaymentMethod paymentMethod;
    private String paymentId;

    @Builder.Default
    private List<CafeOrderItemResponseDto> items = new ArrayList<>();
}

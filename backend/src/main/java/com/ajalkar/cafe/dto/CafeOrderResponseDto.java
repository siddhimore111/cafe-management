package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.enums.OrderStatus;
import com.ajalkar.cafe.entity.enums.OrderType;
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
public class CafeOrderResponseDto {
    private Long id;
    private Long businessId;
    private Long branchId;
    private Long tableId;
    private String tableNumber;
    private String orderNumber;
    private OrderType orderType;
    private OrderStatus status;
    private BigDecimal subtotal;
    private BigDecimal taxAmount;
    private BigDecimal discountAmount;
    private BigDecimal serviceChargeAmount;
    private BigDecimal roundOffAmount;
    private BigDecimal totalAmount;
    private String notes;
    private String customerName;
    private String customerPhone;
    private String deliveryAddress;
    private String billId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private PaymentMethod paymentMethod;
    private Long version;

    @Builder.Default
    private List<String> kotIds = new ArrayList<>();

    @Builder.Default
    private List<CafeOrderItemResponseDto> items = new ArrayList<>();
}

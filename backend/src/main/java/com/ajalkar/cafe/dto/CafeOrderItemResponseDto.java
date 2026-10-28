package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.enums.OrderItemStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class CafeOrderItemResponseDto {
    private Long id;
    private Long menuItemId;
    private String itemName;
    private Integer quantity;
    private BigDecimal unitPrice;
    private BigDecimal totalPrice;
    private String specialInstructions;
    private String notes;
    private String variant;
    private String kotId;
    private OrderItemStatus status;
    private String hsnCode;
    private BigDecimal taxRate;
    private BigDecimal taxableAmount;
    private BigDecimal cgstAmount;
    private BigDecimal sgstAmount;
    private BigDecimal igstAmount;
}

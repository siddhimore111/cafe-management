package com.ajalkar.cafe.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class CafeOrderItemRequestDto {
    private Long menuItemId;
    private String itemName;
    private Integer quantity;
    private BigDecimal unitPrice;
    private String specialInstructions;
    private String notes;
    private String variant;
}

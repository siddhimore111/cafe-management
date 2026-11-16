package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.enums.OrderType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SendKotRequestDto {
    private Long businessId;
    private Long branchId;
    private Long orderId;
    private Long existingOrderId;
    private Long tableId;
    private String tableNumber;
    private OrderType orderType;
    private List<SendKotItemDto> items;
    private String notes;
    private String customerName;
    private String customerPhone;
    private String customerGstin;
    private String deliveryAddress;
    private String priority; // High, Medium, Low
}

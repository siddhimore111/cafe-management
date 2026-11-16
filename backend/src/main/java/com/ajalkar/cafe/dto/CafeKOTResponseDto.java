package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.enums.KotStatus;
import com.ajalkar.cafe.entity.enums.KotPriority;
import com.ajalkar.cafe.entity.enums.OrderType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CafeKOTResponseDto {
    private String id;
    private Long businessId;
    private Long branchId;
    private String kotNumber;
    private Long orderId;
    private String orderNumber;
    private Long tableId;
    private String tableNumber;
    private OrderType orderType;
    private KotStatus status;
    private KotPriority priority;
    private String notes;
    private String station;
    private String customerName;
    private String customerPhone;
    private String deliveryAddress;
    private LocalDateTime createdAt;
    private LocalDateTime servedAt;
    private List<CafeKOTItemResponseDto> items;
}

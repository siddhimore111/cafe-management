package com.ajalkar.cafe.dto;

import lombok.Data;
import java.util.List;
import com.ajalkar.cafe.entity.enums.OrderType;
import com.ajalkar.cafe.entity.enums.PaymentMethod;

@Data
public class CafeOrderRequestDto {
    private Long businessId;
    private Long branchId;
    private Long tableId;
    private String tableNumber;
    private OrderType orderType;
    private String customerName;
    private String customerPhone;
    private String notes;
    private Integer guests;
    private PaymentMethod paymentMethod;
    private List<CafeOrderItemRequestDto> items;
}

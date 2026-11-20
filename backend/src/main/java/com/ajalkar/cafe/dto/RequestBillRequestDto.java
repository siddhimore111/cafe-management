package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RequestBillRequestDto {
    private Long orderId;
    private Long tableId;
    private String tableNumber;
    private Long branchId;
    private java.math.BigDecimal discountAmount;
    private String discountReason;
}

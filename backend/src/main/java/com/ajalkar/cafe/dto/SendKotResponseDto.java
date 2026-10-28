package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SendKotResponseDto {
    private CafeOrderResponseDto order;
    private CafeKOTResponseDto kot;
    private CafeBillResponseDto bill;
    private Long orderId;
    private String kotId;
    private String billId;
}

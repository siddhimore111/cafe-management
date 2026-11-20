package com.ajalkar.cafe.dto;

import lombok.Data;

@Data
public class GenerateBillRequestDto {
    private Long orderId;
    private Long branchId;
}

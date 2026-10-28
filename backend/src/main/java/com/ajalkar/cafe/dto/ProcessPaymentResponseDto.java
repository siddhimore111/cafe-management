package com.ajalkar.cafe.dto;

import com.ajalkar.cafe.entity.CafeTable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProcessPaymentResponseDto {
    private CafePaymentResponseDto payment;
    private CafeBillResponseDto bill;
    private CafeOrderResponseDto order;
    private CafeTable table;
    private String status;
    private String paymentId;
    private String billId;
}

package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentMethodBreakdownDto {
    private String method; // CASH, UPI, CARD, WALLET
    private String label;
    private BigDecimal amount;
    private Integer count;
    private Double percentage;
    private String color;
}

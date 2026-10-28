package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HsnSummaryReportDto {
    private String period;
    private BigDecimal totalTaxableValue;
    private BigDecimal totalCgst;
    private BigDecimal totalSgst;
    private BigDecimal totalIgst;
    private BigDecimal totalTax;
    private int totalQuantity;

    @Builder.Default
    private List<HsnSummaryRowDto> rows = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class HsnSummaryRowDto {
        private String hsnCode;
        private String description;
        private String uqc; // Unit Quantity Code e.g. NOS, PAC, KGS
        private int totalQuantity;
        private BigDecimal totalValue;
        private BigDecimal taxableValue;
        private BigDecimal taxRate;
        private BigDecimal cgstAmount;
        private BigDecimal sgstAmount;
        private BigDecimal igstAmount;
        private BigDecimal totalTaxAmount;
    }
}

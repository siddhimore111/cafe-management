package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalesGstReportDto {
    private String period;
    private BigDecimal totalTaxableValue;
    private BigDecimal totalCgst;
    private BigDecimal totalSgst;
    private BigDecimal totalIgst;
    private BigDecimal totalGst;
    private BigDecimal totalInvoiceValue;
    private int totalInvoices;

    @Builder.Default
    private List<SalesGstInvoiceRowDto> invoices = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SalesGstInvoiceRowDto {
        private String invoiceNumber;
        private String invoiceDate;
        private String customerName;
        private String customerGstin;
        private String orderType;
        private String invoiceType;
        private BigDecimal taxableValue;
        private BigDecimal gstRate;
        private BigDecimal cgst;
        private BigDecimal sgst;
        private BigDecimal igst;
        private BigDecimal totalGst;
        private BigDecimal invoiceTotal;
        private String status;
        private String paymentMethod;
    }
}

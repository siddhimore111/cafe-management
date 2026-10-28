package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseGstReportDto {
    private String period;
    private BigDecimal totalTaxableValue;
    private BigDecimal totalCgst;
    private BigDecimal totalSgst;
    private BigDecimal totalIgst;
    private BigDecimal totalGst;
    private BigDecimal totalPurchaseValue;
    private BigDecimal totalEligibleItc;
    private BigDecimal totalIneligibleItc;
    // Breakdown of ineligible ITC by component
    private BigDecimal totalIneligibleCgst;
    private BigDecimal totalIneligibleSgst;
    private BigDecimal totalIneligibleIgst;
    // Exempt / nil‑rated purchase value (tax‑free purchases)
    private BigDecimal totalExemptNilPurchaseValue;
    private int totalInvoices;

    @Builder.Default
    private List<PurchaseGstInvoiceRowDto> invoices = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PurchaseGstInvoiceRowDto {
        private String invoiceNumber;
        private String invoiceDate;
        private String supplierName;
        private String supplierGstin;
        private BigDecimal taxableValue;
        private BigDecimal taxRate;
        private BigDecimal cgst;
        private BigDecimal sgst;
        private BigDecimal igst;
        private BigDecimal totalGst;
        private BigDecimal invoiceTotal;
        private String itcEligibility;
        private String itcStatus;
        private String gstr2bMatchStatus;
        private String paymentStatus;
    }
}

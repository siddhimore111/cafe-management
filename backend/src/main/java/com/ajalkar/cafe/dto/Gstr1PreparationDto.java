package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Gstr1PreparationDto {
    private String gstin;
    private String legalName;
    private String tradeName;
    private String returnPeriod;

    // Table 4: B2B Invoices
    private BigDecimal b2bTaxableValue;
    private BigDecimal b2bCgst;
    private BigDecimal b2bSgst;
    private BigDecimal b2bIgst;
    private BigDecimal b2bTotalTax;
    private int b2bInvoiceCount;
    @Builder.Default
    private List<Gstr1B2bInvoiceDto> b2bInvoices = new ArrayList<>();

    // Table 7: B2C Small (Intra-state consumer sales)
    private BigDecimal b2csTaxableValue;
    private BigDecimal b2csCgst;
    private BigDecimal b2csSgst;
    private BigDecimal b2csIgst;
    private BigDecimal b2csTotalTax;
    private int b2csInvoiceCount;

    // Table 12: HSN Summary
    @Builder.Default
    private List<HsnSummaryReportDto.HsnSummaryRowDto> hsnSummary = new ArrayList<>();

    // Table 13: Documents Issued
    private String documentPrefix;
    private String fromSerial;
    private String toSerial;
    private int totalIssued;
    private int cancelledCount;
    private int netIssued;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Gstr1B2bInvoiceDto {
        private String customerGstin;
        private String customerName;
        private String invoiceNumber;
        private String invoiceDate;
        private BigDecimal invoiceValue;
        private String placeOfSupply;
        private String reverseCharge;
        private BigDecimal rate;
        private BigDecimal taxableValue;
        private BigDecimal cgst;
        private BigDecimal sgst;
        private BigDecimal igst;
    }
}

package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Gstr2bReconciliationDto {
    private String period;
    private int totalRecordsInBooks;
    private int totalRecordsIn2B;
    private int matchedCount;
    private int mismatchCount;
    private int missingIn2bCount;
    private int missingInBooksCount;

    private BigDecimal itcAvailableInBooks;
    private BigDecimal itcAvailableIn2B;
    private BigDecimal reconciledItcAmount;
    private BigDecimal differenceAmount;

    @Builder.Default
    private List<ReconciliationRowDto> rows = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReconciliationRowDto {
        private String invoiceNumber;
        private String invoiceDate;
        private String supplierName;
        private String supplierGstin;
        private BigDecimal booksTaxable;
        private BigDecimal booksTotalTax;
        private BigDecimal gstr2bTaxable;
        private BigDecimal gstr2bTotalTax;
        private String matchStatus; // MATCHED, MISMATCH, MISSING_IN_2B, MISSING_IN_BOOKS
        private String itcAction;   // ELIGIBLE, INELIGIBLE_17_5, REVISE_CLAIM, HOLD
        private String remarks;
    }
}

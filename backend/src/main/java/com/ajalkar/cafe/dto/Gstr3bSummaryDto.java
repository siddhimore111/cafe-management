package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Gstr3bSummaryDto {
    private String gstin;
    private String legalName;
    private String tradeName;
    private String period;

    // 3.1 Details of Outward Supplies and inward supplies liable to reverse charge
    private BigDecimal outwardTaxableValue;
    private BigDecimal outwardCgst;
    private BigDecimal outwardSgst;
    private BigDecimal outwardIgst;
    private BigDecimal outwardTotalTax;
    private BigDecimal exemptNilTaxableValue;

    // 4. Eligible ITC
    private BigDecimal itcAvailableCgst;
    private BigDecimal itcAvailableSgst;
    private BigDecimal itcAvailableIgst;
    private BigDecimal itcAvailableTotal;

    private BigDecimal itcIneligibleCgst;
    private BigDecimal itcIneligibleSgst;
    private BigDecimal itcIneligibleIgst;
    private BigDecimal itcIneligibleTotal;

    private BigDecimal netItcCgst;
    private BigDecimal netItcSgst;
    private BigDecimal netItcIgst;
    private BigDecimal netItcTotal;

    // Net Cash Tax Liability (Payable after ITC setoff)
    private BigDecimal netPayableCgst;
    private BigDecimal netPayableSgst;
    private BigDecimal netPayableIgst;
    private BigDecimal netPayableTotal;
}

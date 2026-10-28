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
public class BillingCalculationResult {
    private BigDecimal subtotal;
    private BigDecimal discountAmount;
    private BigDecimal discountPercentage;
    private BigDecimal taxableAmount;
    private BigDecimal gstRate;
    private BigDecimal gstAmount;
    private BigDecimal cgstRate;
    private BigDecimal cgstAmount;
    private BigDecimal sgstRate;
    private BigDecimal sgstAmount;
    private BigDecimal igstRate;
    private BigDecimal igstAmount;
    private boolean interState;
    private String placeOfSupply;
    private String invoiceType;
    private BigDecimal serviceChargeRate;
    private BigDecimal serviceChargeAmount;
    private BigDecimal rawTotal;
    private BigDecimal roundOff;
    private BigDecimal grandTotal;
}

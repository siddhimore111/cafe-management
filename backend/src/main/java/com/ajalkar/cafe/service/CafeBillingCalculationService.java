package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.BillingCalculationResult;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.CafeSetting;

import java.math.BigDecimal;
import java.util.List;

public interface CafeBillingCalculationService {

    /**
     * Calculates authoritative subtotal, discounts, taxable base, GST components (CGST/SGST/IGST),
     * service charge, round-off, and grand total.
     *
     * @param items list of order items
     * @param discountAmount flat discount amount (optional)
     * @param discountPercentage discount percentage (optional)
     * @param customerGstin customer GSTIN for inter-state place of supply determination (optional)
     * @param settings business settings containing GST rate, tax-inclusive flag, service charge, round-off
     * @return authoritative calculation result with all monetary values scaled to 2 decimal places
     */
    BillingCalculationResult calculatePricing(
            List<CafeOrderItem> items,
            BigDecimal discountAmount,
            BigDecimal discountPercentage,
            String customerGstin,
            CafeSetting settings);

    /**
     * Server-side validation of line item prices and quantities against the authoritative menu catalog,
     * and snapshots item-level HSN and tax breakdowns on the CafeOrderItem.
     *
     * @param businessId target business ID
     * @param items order items to validate and snapshot
     * @param settings business settings
     * @param customerGstin customer GSTIN
     */
    void validateAndSnapshotItems(
            Long businessId,
            List<CafeOrderItem> items,
            CafeSetting settings,
            String customerGstin);

    /**
     * Validates and resolves discount amount against the given subtotal.
     *
     * @param subtotal gross order/bill subtotal
     * @param discountAmount flat discount amount
     * @param discountPercentage discount percentage [0..100]
     * @return valid non-negative discount amount, capped at subtotal
     */
    BigDecimal validateAndResolveDiscount(
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal discountPercentage);
}

package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.BillingCalculationResult;
import com.ajalkar.cafe.entity.CafeMenuItem;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.repository.CafeMenuItemRepository;
import com.ajalkar.cafe.service.CafeBillingCalculationService;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class CafeBillingCalculationServiceImpl implements CafeBillingCalculationService {

    private final CafeMenuItemRepository menuItemRepository;

    public CafeBillingCalculationServiceImpl(CafeMenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    @Override
    public BillingCalculationResult calculatePricing(
            List<CafeOrderItem> items,
            BigDecimal discountAmount,
            BigDecimal discountPercentage,
            String customerGstin,
            CafeSetting settings) {

        // 1. Calculate Subtotal from line items
        BigDecimal subtotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        if (items != null && !items.isEmpty()) {
            for (CafeOrderItem item : items) {
                int qty = (item.getQuantity() != null && item.getQuantity() > 0) ? item.getQuantity() : 1;
                if (item.getQuantity() != null && item.getQuantity() < 1) {
                    throw new IllegalArgumentException("Item quantity must be at least 1 for item: " + item.getItemName());
                }
                BigDecimal uPrice = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
                if (uPrice.compareTo(BigDecimal.ZERO) < 0) {
                    throw new IllegalArgumentException("Unit price cannot be negative for item: " + item.getItemName());
                }
                BigDecimal lineTotal = uPrice.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
                item.setQuantity(qty);
                item.setUnitPrice(uPrice.setScale(2, RoundingMode.HALF_UP));
                item.setTotalPrice(lineTotal);
                subtotal = subtotal.add(lineTotal);
            }
        }

        // 2. Resolve & Validate Discount
        BigDecimal resolvedDiscount = validateAndResolveDiscount(subtotal, discountAmount, discountPercentage);

        // 3. Resolve Business Settings & Registration Defaults
        boolean gstEnabled = settings == null || !Boolean.FALSE.equals(settings.getGstEnabled());
        String regType = (settings != null && settings.getRegistrationType() != null)
                ? settings.getRegistrationType().trim().toUpperCase()
                : "REGULAR";
        boolean isComposition = "COMPOSITION".equalsIgnoreCase(regType);
        boolean isTaxInclusive = settings != null && Boolean.TRUE.equals(settings.getTaxInclusivePricing());

        String cafeStateCode = (settings != null && settings.getStateCode() != null && !settings.getStateCode().isBlank())
                ? settings.getStateCode().trim()
                : "27";
        String cafeStateName = (settings != null && settings.getState() != null && !settings.getState().isBlank())
                ? settings.getState().trim()
                : "Maharashtra";
        String placeOfSupply = cafeStateCode + " - " + cafeStateName;

        boolean isInterState = false;
        if (customerGstin != null && customerGstin.trim().length() >= 2) {
            String custState = customerGstin.trim().substring(0, 2);
            if (!custState.equalsIgnoreCase(cafeStateCode)) {
                isInterState = true;
                placeOfSupply = custState + " - Inter-State Supply";
            }
        }

        // 4. Calculate Taxable Base & GST Breakdown
        BigDecimal gstRate = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal gstAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal cgstRate = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal cgstAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal sgstRate = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal sgstAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal igstRate = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal igstAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal taxableAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        String invoiceType;

        if (!gstEnabled) {
            invoiceType = "RETAIL_BILL";
            taxableAmount = subtotal.subtract(resolvedDiscount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        } else if (isComposition) {
            invoiceType = "BILL_OF_SUPPLY";
            taxableAmount = subtotal.subtract(resolvedDiscount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        } else {
            invoiceType = "TAX_INVOICE";
            BigDecimal configuredRate = (settings != null && settings.getGstRate() != null)
                    ? settings.getGstRate()
                    : BigDecimal.valueOf(5.00);
            gstRate = configuredRate.setScale(2, RoundingMode.HALF_UP);
            BigDecimal netBase = subtotal.subtract(resolvedDiscount).max(BigDecimal.ZERO);

            if (isTaxInclusive && gstRate.compareTo(BigDecimal.ZERO) > 0) {
                // Inclusive: Net Price = Taxable * (1 + rate / 100) => Taxable = Net Price / (1 + rate / 100)
                BigDecimal divider = BigDecimal.ONE.add(gstRate.divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP));
                taxableAmount = netBase.divide(divider, 2, RoundingMode.HALF_UP);
                gstAmount = netBase.subtract(taxableAmount).setScale(2, RoundingMode.HALF_UP);
            } else {
                taxableAmount = netBase.setScale(2, RoundingMode.HALF_UP);
                gstAmount = taxableAmount.multiply(gstRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            }

            if (isInterState) {
                igstRate = gstRate;
                igstAmount = gstAmount;
            } else {
                cgstRate = gstRate.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
                sgstRate = cgstRate;
                cgstAmount = gstAmount.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
                sgstAmount = gstAmount.subtract(cgstAmount).setScale(2, RoundingMode.HALF_UP);
            }
        }

        // 5. Calculate Service Charge
        boolean scEnabled = settings != null && Boolean.TRUE.equals(settings.getServiceChargeEnabled());
        BigDecimal scRate = (scEnabled && settings.getServiceChargeRate() != null)
                ? settings.getServiceChargeRate().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal scAmount = taxableAmount.multiply(scRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        // 6. Calculate Raw Total, Round-Off, and Grand Total
        BigDecimal rawTotal;
        if (isTaxInclusive) {
            rawTotal = subtotal.subtract(resolvedDiscount).add(scAmount);
        } else {
            rawTotal = taxableAmount.add(gstAmount).add(scAmount);
        }
        rawTotal = rawTotal.max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

        boolean roundOffEnabled = settings == null || !Boolean.FALSE.equals(settings.getRoundOff());
        BigDecimal grandTotal;
        if (roundOffEnabled) {
            grandTotal = rawTotal.setScale(0, RoundingMode.HALF_UP).setScale(2, RoundingMode.HALF_UP);
        } else {
            grandTotal = rawTotal.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal roundOff = grandTotal.subtract(rawTotal).setScale(2, RoundingMode.HALF_UP);

        return BillingCalculationResult.builder()
                .subtotal(subtotal)
                .discountAmount(resolvedDiscount)
                .discountPercentage(discountPercentage != null ? discountPercentage.setScale(2, RoundingMode.HALF_UP) : null)
                .taxableAmount(taxableAmount)
                .gstRate(gstRate)
                .gstAmount(gstAmount)
                .cgstRate(cgstRate)
                .cgstAmount(cgstAmount)
                .sgstRate(sgstRate)
                .sgstAmount(sgstAmount)
                .igstRate(igstRate)
                .igstAmount(igstAmount)
                .interState(isInterState)
                .placeOfSupply(placeOfSupply)
                .invoiceType(invoiceType)
                .serviceChargeRate(scRate)
                .serviceChargeAmount(scAmount)
                .rawTotal(rawTotal)
                .roundOff(roundOff)
                .grandTotal(grandTotal)
                .build();
    }

    @Override
    public void validateAndSnapshotItems(
            Long businessId,
            List<CafeOrderItem> items,
            CafeSetting settings,
            String customerGstin) {

        if (items == null || items.isEmpty()) {
            return;
        }

        BigDecimal defaultGstRate = (settings != null && settings.getGstRate() != null)
                ? settings.getGstRate()
                : BigDecimal.valueOf(5.00);

        String cafeStateCode = (settings != null && settings.getStateCode() != null) ? settings.getStateCode() : "27";
        boolean isInterState = false;
        if (customerGstin != null && customerGstin.trim().length() >= 2) {
            String custState = customerGstin.trim().substring(0, 2);
            if (!custState.equalsIgnoreCase(cafeStateCode)) {
                isInterState = true;
            }
        }

        for (CafeOrderItem item : items) {
            if (item.getQuantity() == null || item.getQuantity() < 1) {
                throw new IllegalArgumentException("Quantity must be at least 1 for item: " + item.getItemName());
            }

            BigDecimal authoritativeUnitPrice;
            String hsnCode = "996331";
            BigDecimal itemTaxRate = defaultGstRate;

            if (item.getMenuItemId() != null) {
                CafeMenuItem menuItem = menuItemRepository.findByIdAndBusinessId(item.getMenuItemId(), businessId)
                        .orElseThrow(() -> new IllegalArgumentException("Menu item ID " + item.getMenuItemId() + " does not belong to authorized business"));
                authoritativeUnitPrice = menuItem.getPrice();
                if (menuItem.getItemName() != null && !menuItem.getItemName().isBlank()) {
                    item.setItemName(menuItem.getItemName());
                }
                if (menuItem.getHsnCode() != null && !menuItem.getHsnCode().isBlank()) {
                    hsnCode = menuItem.getHsnCode();
                }
                if (menuItem.getTaxRate() != null) {
                    itemTaxRate = menuItem.getTaxRate();
                }
            } else {
                authoritativeUnitPrice = item.getUnitPrice();
                if (authoritativeUnitPrice == null || authoritativeUnitPrice.compareTo(BigDecimal.ZERO) < 0) {
                    throw new IllegalArgumentException("Unit price must be non-negative for ad-hoc item: " + item.getItemName());
                }
            }

            BigDecimal lineTotal = authoritativeUnitPrice.multiply(BigDecimal.valueOf(item.getQuantity())).setScale(2, RoundingMode.HALF_UP);
            item.setUnitPrice(authoritativeUnitPrice.setScale(2, RoundingMode.HALF_UP));
            item.setTotalPrice(lineTotal);
            item.setHsnCode(hsnCode);
            item.setTaxRate(itemTaxRate.setScale(2, RoundingMode.HALF_UP));

            // Snapshot line-item taxable and tax amounts
            item.setTaxableAmount(lineTotal);
            BigDecimal itemGst = lineTotal.multiply(itemTaxRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (isInterState) {
                item.setIgstAmount(itemGst);
                item.setCgstAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
                item.setSgstAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            } else {
                BigDecimal halfGst = itemGst.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
                item.setCgstAmount(halfGst);
                item.setSgstAmount(itemGst.subtract(halfGst).setScale(2, RoundingMode.HALF_UP));
                item.setIgstAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            }
        }
    }

    @Override
    public BigDecimal validateAndResolveDiscount(
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal discountPercentage) {

        if (subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal resolved = BigDecimal.ZERO;

        if (discountPercentage != null) {
            if (discountPercentage.compareTo(BigDecimal.ZERO) < 0 || discountPercentage.compareTo(BigDecimal.valueOf(100)) > 0) {
                throw new IllegalArgumentException("Discount percentage must be between 0% and 100%");
            }
            resolved = subtotal.multiply(discountPercentage).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        }

        if (discountAmount != null) {
            if (discountAmount.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Discount amount cannot be negative");
            }
            if (discountPercentage == null || discountAmount.compareTo(BigDecimal.ZERO) > 0) {
                resolved = discountAmount;
            }
        }

        if (resolved.compareTo(subtotal) > 0) {
            resolved = subtotal;
        }

        return resolved.setScale(2, RoundingMode.HALF_UP);
    }
}

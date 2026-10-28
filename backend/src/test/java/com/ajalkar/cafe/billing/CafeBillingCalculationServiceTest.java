package com.ajalkar.cafe.billing;

import com.ajalkar.cafe.dto.BillingCalculationResult;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.repository.CafeMenuItemRepository;
import com.ajalkar.cafe.service.impl.CafeBillingCalculationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CafeBillingCalculationServiceTest {

    private CafeMenuItemRepository menuItemRepository;
    private CafeBillingCalculationServiceImpl calculationService;

    @BeforeEach
    void setUp() {
        menuItemRepository = Mockito.mock(CafeMenuItemRepository.class);
        calculationService = new CafeBillingCalculationServiceImpl(menuItemRepository);
    }

    private CafeSetting createDefaultSettings() {
        return CafeSetting.builder()
                .businessId(1L)
                .gstEnabled(true)
                .gstRate(new BigDecimal("5.00"))
                .registrationType("REGULAR")
                .stateCode("27")
                .state("Maharashtra")
                .taxInclusivePricing(false)
                .serviceChargeEnabled(false)
                .roundOff(true)
                .build();
    }

    @Test
    @DisplayName("Standard intra-state GST calculation (CGST 2.5% + SGST 2.5%) with zero discount")
    void testStandardIntraStateGstCalculation() {
        CafeSetting settings = createDefaultSettings();
        CafeOrderItem item1 = CafeOrderItem.builder()
                .itemName("Cappuccino")
                .quantity(2)
                .unitPrice(new BigDecimal("160.00"))
                .build();

        BillingCalculationResult result = calculationService.calculatePricing(
                List.of(item1),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals(new BigDecimal("320.00"), result.getSubtotal());
        assertEquals(new BigDecimal("0.00"), result.getDiscountAmount());
        assertEquals(new BigDecimal("320.00"), result.getTaxableAmount());
        assertEquals(new BigDecimal("5.00"), result.getGstRate());
        assertEquals(new BigDecimal("16.00"), result.getGstAmount());
        assertEquals(new BigDecimal("2.50"), result.getCgstRate());
        assertEquals(new BigDecimal("8.00"), result.getCgstAmount());
        assertEquals(new BigDecimal("2.50"), result.getSgstRate());
        assertEquals(new BigDecimal("8.00"), result.getSgstAmount());
        assertEquals(new BigDecimal("0.00"), result.getIgstAmount());
        assertFalse(result.isInterState());
        assertEquals("TAX_INVOICE", result.getInvoiceType());
        assertEquals(new BigDecimal("336.00"), result.getGrandTotal());
        assertEquals(new BigDecimal("0.00"), result.getRoundOff());
    }

    @Test
    @DisplayName("Inter-state IGST calculation when customer GSTIN state differs from cafe state")
    void testInterStateIgstCalculation() {
        CafeSetting settings = createDefaultSettings(); // State 27 (MH)
        CafeOrderItem item = CafeOrderItem.builder()
                .itemName("Pizza")
                .quantity(1)
                .unitPrice(new BigDecimal("500.00"))
                .build();

        // Customer GSTIN with state code 24 (Gujarat)
        BillingCalculationResult result = calculationService.calculatePricing(
                List.of(item),
                BigDecimal.ZERO,
                null,
                "24AAACG1234F1Z5",
                settings);

        assertTrue(result.isInterState());
        assertEquals(new BigDecimal("5.00"), result.getIgstRate());
        assertEquals(new BigDecimal("25.00"), result.getIgstAmount());
        assertEquals(new BigDecimal("0.00"), result.getCgstAmount());
        assertEquals(new BigDecimal("0.00"), result.getSgstAmount());
        assertEquals(new BigDecimal("525.00"), result.getGrandTotal());
    }

    @Test
    @DisplayName("Tax-inclusive pricing accurately backs out GST and taxable base")
    void testTaxInclusivePricingCalculation() {
        CafeSetting settings = createDefaultSettings();
        settings.setTaxInclusivePricing(true);
        settings.setGstRate(new BigDecimal("5.00"));

        CafeOrderItem item = CafeOrderItem.builder()
                .itemName("Buffet Meal")
                .quantity(1)
                .unitPrice(new BigDecimal("105.00")) // Includes 5% GST
                .build();

        BillingCalculationResult result = calculationService.calculatePricing(
                List.of(item),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals(new BigDecimal("105.00"), result.getSubtotal());
        assertEquals(new BigDecimal("100.00"), result.getTaxableAmount());
        assertEquals(new BigDecimal("5.00"), result.getGstAmount());
        assertEquals(new BigDecimal("2.50"), result.getCgstAmount());
        assertEquals(new BigDecimal("2.50"), result.getSgstAmount());
        assertEquals(new BigDecimal("105.00"), result.getGrandTotal());
    }

    @Test
    @DisplayName("Composition scheme businesses generate BILL_OF_SUPPLY with 0 GST")
    void testCompositionSchemeNoGstCharged() {
        CafeSetting settings = createDefaultSettings();
        settings.setRegistrationType("COMPOSITION");

        CafeOrderItem item = CafeOrderItem.builder()
                .itemName("Thali")
                .quantity(1)
                .unitPrice(new BigDecimal("200.00"))
                .build();

        BillingCalculationResult result = calculationService.calculatePricing(
                List.of(item),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals("BILL_OF_SUPPLY", result.getInvoiceType());
        assertEquals(new BigDecimal("0.00"), result.getGstRate());
        assertEquals(new BigDecimal("0.00"), result.getGstAmount());
        assertEquals(new BigDecimal("200.00"), result.getGrandTotal());
    }

    @Test
    @DisplayName("GST disabled yields RETAIL_BILL with 0 tax")
    void testGstDisabledRetailBill() {
        CafeSetting settings = createDefaultSettings();
        settings.setGstEnabled(false);

        CafeOrderItem item = CafeOrderItem.builder()
                .itemName("Snack")
                .quantity(1)
                .unitPrice(new BigDecimal("100.00"))
                .build();

        BillingCalculationResult result = calculationService.calculatePricing(
                List.of(item),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals("RETAIL_BILL", result.getInvoiceType());
        assertEquals(new BigDecimal("0.00"), result.getGstAmount());
        assertEquals(new BigDecimal("100.00"), result.getGrandTotal());
    }

    @Test
    @DisplayName("Discounts: Percentage discount and flat discount capped at subtotal")
    void testDiscountsResolution() {
        CafeSetting settings = createDefaultSettings();
        CafeOrderItem item = CafeOrderItem.builder()
                .itemName("Course")
                .quantity(1)
                .unitPrice(new BigDecimal("500.00"))
                .build();

        // 10% discount
        BillingCalculationResult pctRes = calculationService.calculatePricing(
                List.of(item),
                null,
                new BigDecimal("10.00"),
                null,
                settings);
        assertEquals(new BigDecimal("50.00"), pctRes.getDiscountAmount());
        assertEquals(new BigDecimal("450.00"), pctRes.getTaxableAmount());
        // GST (5% of 450) = 22.50. Total = 450 + 22.50 = 472.50 -> rounded to 473.00
        assertEquals(new BigDecimal("22.50"), pctRes.getGstAmount());
        assertEquals(new BigDecimal("473.00"), pctRes.getGrandTotal());
        assertEquals(new BigDecimal("0.50"), pctRes.getRoundOff());

        // Flat discount greater than subtotal is safely capped
        BillingCalculationResult flatCappedRes = calculationService.calculatePricing(
                List.of(item),
                new BigDecimal("600.00"),
                null,
                null,
                settings);
        assertEquals(new BigDecimal("500.00"), flatCappedRes.getDiscountAmount());
        assertEquals(new BigDecimal("0.00"), flatCappedRes.getTaxableAmount());
        assertEquals(new BigDecimal("0.00"), flatCappedRes.getGrandTotal());
    }

    @Test
    @DisplayName("Rounding: Half-up rounding vs unrounded decimal preservation")
    void testRoundingRules() {
        CafeSetting settings = createDefaultSettings();
        settings.setRoundOff(true);

        // Price that creates fraction: 99.00 * 5% tax = 4.95 => raw total = 103.95
        CafeOrderItem item = CafeOrderItem.builder()
                .itemName("Item")
                .quantity(1)
                .unitPrice(new BigDecimal("99.00"))
                .build();

        BillingCalculationResult rounded = calculationService.calculatePricing(
                List.of(item),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals(new BigDecimal("4.95"), rounded.getGstAmount());
        assertEquals(new BigDecimal("103.95"), rounded.getRawTotal());
        assertEquals(new BigDecimal("104.00"), rounded.getGrandTotal());
        assertEquals(new BigDecimal("0.05"), rounded.getRoundOff());

        // Now with roundOff disabled
        settings.setRoundOff(false);
        BillingCalculationResult unrounded = calculationService.calculatePricing(
                List.of(item),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals(new BigDecimal("103.95"), unrounded.getGrandTotal());
        assertEquals(new BigDecimal("0.00"), unrounded.getRoundOff());
    }

    @Test
    @DisplayName("Service charge calculation on taxable amount")
    void testServiceChargeCalculation() {
        CafeSetting settings = createDefaultSettings();
        settings.setServiceChargeEnabled(true);
        settings.setServiceChargeRate(new BigDecimal("10.00")); // 10% service charge

        CafeOrderItem item = CafeOrderItem.builder()
                .itemName("Dinner")
                .quantity(1)
                .unitPrice(new BigDecimal("1000.00"))
                .build();

        BillingCalculationResult result = calculationService.calculatePricing(
                List.of(item),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals(new BigDecimal("1000.00"), result.getSubtotal());
        assertEquals(new BigDecimal("1000.00"), result.getTaxableAmount());
        assertEquals(new BigDecimal("50.00"), result.getGstAmount()); // 5% GST
        assertEquals(new BigDecimal("100.00"), result.getServiceChargeAmount()); // 10% SC
        // Raw total = 1000 + 50 + 100 = 1150.00
        assertEquals(new BigDecimal("1150.00"), result.getGrandTotal());
    }

    @Test
    @DisplayName("Zero values and empty item list handled gracefully without exceptions")
    void testZeroValuesAndEmptyList() {
        CafeSetting settings = createDefaultSettings();

        BillingCalculationResult result = calculationService.calculatePricing(
                Collections.emptyList(),
                BigDecimal.ZERO,
                null,
                null,
                settings);

        assertEquals(new BigDecimal("0.00"), result.getSubtotal());
        assertEquals(new BigDecimal("0.00"), result.getTaxableAmount());
        assertEquals(new BigDecimal("0.00"), result.getGrandTotal());
    }

    @Test
    @DisplayName("Invalid inputs throw clear validation errors")
    void testInvalidInputsThrowErrors() {
        CafeSetting settings = createDefaultSettings();

        // 1. Negative quantity
        CafeOrderItem badQty = CafeOrderItem.builder()
                .itemName("Item")
                .quantity(-1)
                .unitPrice(new BigDecimal("50.00"))
                .build();
        assertThrows(IllegalArgumentException.class, () ->
                calculationService.calculatePricing(List.of(badQty), BigDecimal.ZERO, null, null, settings));

        // 2. Negative unit price
        CafeOrderItem badPrice = CafeOrderItem.builder()
                .itemName("Item")
                .quantity(1)
                .unitPrice(new BigDecimal("-10.00"))
                .build();
        assertThrows(IllegalArgumentException.class, () ->
                calculationService.calculatePricing(List.of(badPrice), BigDecimal.ZERO, null, null, settings));

        // 3. Negative discount amount
        assertThrows(IllegalArgumentException.class, () ->
                calculationService.validateAndResolveDiscount(new BigDecimal("100.00"), new BigDecimal("-5.00"), null));

        // 4. Discount percentage greater than 100%
        assertThrows(IllegalArgumentException.class, () ->
                calculationService.validateAndResolveDiscount(new BigDecimal("100.00"), null, new BigDecimal("120.00")));

        // 5. Discount percentage negative
        assertThrows(IllegalArgumentException.class, () ->
                calculationService.validateAndResolveDiscount(new BigDecimal("100.00"), null, new BigDecimal("-10.00")));
    }
}

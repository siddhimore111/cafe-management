package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CafeReceiptPreviewDto {
    // Store Identity & Branding
    private String restaurantName;
    private String legalName;
    private String tradeName;
    private String stateCode;
    private String logo;
    private String receiptHeader;
    private String address;
    private String pin;
    private String phone;
    private String email;
    private String gstNumber;
    private String website;
    private String receiptFooter;
    private String currency;
    private String gstDeclaration;
    private String registrationType;
    private String invoiceType;
    private String placeOfSupply;

    // Bill / Invoice Details
    private String billId;
    private String billNumber;
    private Long orderId;
    private String orderNumber;
    private String tableNumber;
    private String orderType;
    private String customerName;
    private String customerPhone;
    private String customerGstin;
    private String date;
    private String time;
    private String status;
    private String paymentMethod;
    private String paymentId;
    private String barcode;

    // Financial Calculations
    private BigDecimal subtotal;
    private BigDecimal taxableAmount;
    private BigDecimal gstRate;
    private BigDecimal gstAmount;
    private BigDecimal cgstRate;
    private BigDecimal cgstAmount;
    private BigDecimal sgstRate;
    private BigDecimal sgstAmount;
    private BigDecimal igstRate;
    private BigDecimal igstAmount;
    private BigDecimal serviceChargeRate;
    private BigDecimal serviceChargeAmount;
    private BigDecimal discountAmount;
    private BigDecimal roundOff;
    private BigDecimal grandTotal;

    // Display Preferences & Options
    private Boolean showGstin;
    private Boolean showAddressContact;
    private Boolean showTaxBreakdown;
    private String paperWidth; // "80mm" or "58mm"

    @Builder.Default
    private List<CafeReceiptItemDto> items = new ArrayList<>();
}

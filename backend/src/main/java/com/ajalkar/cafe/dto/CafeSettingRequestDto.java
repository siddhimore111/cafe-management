package com.ajalkar.cafe.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import java.math.BigDecimal;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class CafeSettingRequestDto {
    private String restaurantName;
    private String logo;
    private String ownerName;
    private String phone;
    private String email;
    private String address;
    private String gstNumber;
    private String gst; // alias for frontend compatibility
    private String pin;
    private String website;
    private String language;
    private String dateFormat;
    private String currency;
    private String timezone;
    private Boolean autoSave;
    
    // Tax & Charges
    private Boolean gstEnabled;
    private BigDecimal gstRate;
    private String legalName;
    private String tradeName;
    private String state;
    private String stateCode;
    private String registrationType;
    private BigDecimal compositionRate;
    private BigDecimal cgstRate;
    private BigDecimal sgstRate;
    private BigDecimal igstRate;
    private Boolean splitGst;
    private String gstDeclaration;
    private String invoiceFooterText;
    private Boolean taxInclusivePricing;
    private Boolean hsnSummaryOnInvoice;

    private Boolean serviceChargeEnabled;
    private BigDecimal serviceChargeRate;
    private BigDecimal serviceCharge; // alias for frontend compatibility
    private String invoicePrefix;
    private String receiptHeader;
    private String receiptFooter;
    private Long nextInvoice;
    private Boolean roundOff;

    // Printer & Scanner
    private String receiptPrinter;
    private Boolean kotPrinter;
    private String kotPrinterDevice;
    private String barcodeScanner;
    private String receiptCopies;
    private String kotCopies;
    private String paperWidth;
    private Boolean directPrintEnabled;
    private Boolean cutPaper;
    private Boolean openCashDrawer;
    private Boolean kotSoundAlert;

    // Payment Methods
    private Boolean cashEnabled;
    private Boolean upiEnabled;
    private Boolean cardEnabled;
    private Boolean walletEnabled;

    // Floor & Tables
    private String tablePrefix;
    private Integer totalTables;
    private Integer defaultTableCapacity;

    // POS & Orders
    private String defaultOrderType;
    private Boolean dineInEnabled;
    private Boolean takeawayEnabled;
    private Boolean deliveryEnabled;
    private String orderPrefix;
    private Boolean hideOutOfStockInPos;

    // Display & Print Preferences
    private Boolean showGstin;
    private Boolean showAddressContact;
    private Boolean showTaxBreakdown;
    private Boolean printReceiptAfterPayment;
    private Boolean printReceiptOnPayment;
    private Boolean printKotWhenSent;

    private java.util.List<String> onlinePaymentMethods;
    private java.util.List<String> paymentMethods;
}

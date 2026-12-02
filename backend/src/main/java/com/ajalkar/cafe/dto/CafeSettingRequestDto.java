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

    // Bank Details
    private String bankName;

    @jakarta.validation.constraints.Pattern(
            regexp = "^$|^[a-zA-Z\\s.]{2,70}$",
            message = "Account Holder Name must contain only letters, dots and spaces (2-70 characters)"
    )
    private String accountHolderName;

    @jakarta.validation.constraints.Pattern(
            regexp = "^$|^\\d{9,18}$",
            message = "Account Number must be between 9 and 18 numeric digits"
    )
    private String accountNumber;

    @jakarta.validation.constraints.Pattern(
            regexp = "^$|^[A-Za-z]{4}0[A-Za-z0-9]{6}$",
            message = "Invalid IFSC Code. Must be 11 characters (e.g. SBIN0001234)"
    )
    private String ifscCode;

    @jakarta.validation.constraints.Pattern(
            regexp = "^$|^[a-zA-Z0-9.\\-_]{2,256}@[a-zA-Z]{2,64}$",
            message = "Invalid UPI ID / VPA format (e.g. name@bank)"
    )
    private String upiId;

    @jakarta.validation.constraints.Pattern(
            regexp = "^$|^[6-9]\\d{9}$",
            message = "Bank registered phone number must be 10 digits starting with 6-9"
    )
    private String bankPhoneNumber;

    // Floor & Tables
    private String tablePrefix;
    private Integer totalTables;
    private Integer defaultTableCapacity;

    // POS & Orders
    private String defaultOrderType;
    private Boolean dineInEnabled;
    private Boolean takeawayEnabled;
    private String orderPrefix;
    private Boolean hideOutOfStockInPos;

    // Display & Print Preferences
    private Boolean showGstin;
    private Boolean showAddressContact;
    private Boolean showTaxBreakdown;
    private Boolean printReceiptOnPayment;
    private Boolean printKotWhenSent;

    private java.util.List<String> onlinePaymentMethods;
    private java.util.List<String> paymentMethods;
    private java.util.List<CafePaymentMethodItemDto> paymentMethodItems;
}

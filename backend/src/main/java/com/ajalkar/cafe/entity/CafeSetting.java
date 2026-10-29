package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Entity
@Table(name = "cafe_settings")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CafeSetting {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_id", nullable = false, unique = true)
    private Long businessId;

    private String restaurantName;

    @Column(name = "logo", columnDefinition = "VARCHAR(MAX)")
    private String logo;
    private String ownerName;
    private String phone;
    private String email;
    private String address;
    private String gstNumber;
    private String pin;
    private String website;
    private String language;
    private String dateFormat;
    private String currency;
    private String timezone;

    @Column(name = "auto_save")
    private Boolean autoSave;

    // Tax & Charges
    private Boolean gstEnabled;

    @Column(precision = 5, scale = 2)
    private BigDecimal gstRate;

    private String legalName;
    private String tradeName;
    private String state;
    private String stateCode;
    private String registrationType;

    @Column(precision = 5, scale = 2)
    private BigDecimal compositionRate;

    @Column(precision = 5, scale = 2)
    private BigDecimal cgstRate;

    @Column(precision = 5, scale = 2)
    private BigDecimal sgstRate;

    @Column(precision = 5, scale = 2)
    private BigDecimal igstRate;

    private Boolean splitGst;
    private String gstDeclaration;
    private String invoiceFooterText;
    private Boolean taxInclusivePricing;
    private Boolean hsnSummaryOnInvoice;

    private Boolean serviceChargeEnabled;

    @Column(precision = 5, scale = 2)
    private BigDecimal serviceChargeRate;

    private String invoicePrefix;
    private String receiptHeader;
    private String receiptFooter;
    private Long nextInvoice;

    @Column(name = "round_off")
    private Boolean roundOff;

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

    private Boolean cashEnabled;
    private Boolean upiEnabled;
    private Boolean cardEnabled;
    private Boolean walletEnabled;


    // Floor & Table defaults
    private String tablePrefix;
    private Integer totalTables;
    private Integer defaultTableCapacity;

    // POS & Order defaults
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

    @Builder.Default
    @ElementCollection(fetch = jakarta.persistence.FetchType.EAGER)
    @CollectionTable(name = "cafe_setting_payment_methods", joinColumns = @JoinColumn(name = "cafe_setting_id"))
    @Column(name = "payment_method")
    private java.util.List<String> onlinePaymentMethods = new java.util.ArrayList<>();

    public java.util.List<String> getPaymentMethods() {
        return onlinePaymentMethods != null ? onlinePaymentMethods : new java.util.ArrayList<>();
    }

    public void setPaymentMethods(java.util.List<String> methods) {
        this.onlinePaymentMethods = methods != null ? methods : new java.util.ArrayList<>();
    }
}

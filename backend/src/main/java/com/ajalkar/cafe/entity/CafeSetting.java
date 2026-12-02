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

    // Bank Details
    @Column(name = "bank_name", length = 150)
    private String bankName;

    @Column(name = "account_holder_name", length = 150)
    private String accountHolderName;

    @Column(name = "account_number", length = 50)
    private String accountNumber;

    @Column(name = "ifsc_code", length = 20)
    private String ifscCode;

    @Column(name = "upi_id", length = 100)
    private String upiId;

    @Column(name = "bank_phone_number", length = 20)
    private String bankPhoneNumber;

    // Floor & Table defaults
    private String tablePrefix;
    private Integer totalTables;
    private Integer defaultTableCapacity;

    // POS & Order defaults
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

    @Builder.Default
    @ElementCollection(fetch = jakarta.persistence.FetchType.EAGER)
    @CollectionTable(name = "cafe_setting_payment_methods", joinColumns = @JoinColumn(name = "cafe_setting_id"))
    @Column(name = "payment_method")
    private java.util.List<String> onlinePaymentMethods = new java.util.ArrayList<>();

    @com.fasterxml.jackson.annotation.JsonIgnore
    @Column(name = "payment_method_items_json", columnDefinition = "VARCHAR(MAX)")
    private String paymentMethodItemsJson;

    private static final com.fasterxml.jackson.databind.ObjectMapper PAYMENT_ITEMS_MAPPER =
            new com.fasterxml.jackson.databind.ObjectMapper();

    @Transient
    public java.util.List<com.ajalkar.cafe.dto.CafePaymentMethodItemDto> getPaymentMethodItems() {
        if (paymentMethodItemsJson == null || paymentMethodItemsJson.isBlank()) {
            return null;
        }
        try {
            return PAYMENT_ITEMS_MAPPER.readValue(
                    paymentMethodItemsJson,
                    new com.fasterxml.jackson.core.type.TypeReference<java.util.List<com.ajalkar.cafe.dto.CafePaymentMethodItemDto>>() {}
            );
        } catch (Exception e) {
            return null;
        }
    }

    @Transient
    public void setPaymentMethodItems(java.util.List<com.ajalkar.cafe.dto.CafePaymentMethodItemDto> items) {
        if (items == null) {
            this.paymentMethodItemsJson = null;
            return;
        }
        try {
            this.paymentMethodItemsJson = PAYMENT_ITEMS_MAPPER.writeValueAsString(items);
        } catch (Exception ignored) {
        }
    }

    public void setOnlinePaymentMethods(java.util.List<String> methods) {
        if (this.onlinePaymentMethods == null) {
            this.onlinePaymentMethods = new java.util.ArrayList<>();
        } else {
            this.onlinePaymentMethods.clear();
        }
        if (methods != null) {
            for (String m : methods) {
                if (m != null && !m.isBlank() && !this.onlinePaymentMethods.contains(m)) {
                    this.onlinePaymentMethods.add(m);
                }
            }
        }
    }

    public java.util.List<String> getPaymentMethods() {
        return onlinePaymentMethods != null ? onlinePaymentMethods : new java.util.ArrayList<>();
    }

    public void setPaymentMethods(java.util.List<String> methods) {
        setOnlinePaymentMethods(methods);
    }
}

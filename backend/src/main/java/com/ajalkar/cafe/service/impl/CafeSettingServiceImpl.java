package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.CafeSettingRequestDto;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.*;
import com.ajalkar.cafe.repository.CafeSettingRepository;
import com.ajalkar.cafe.repository.CafeTableRepository;
import com.ajalkar.cafe.repository.CafeMenuItemRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.repository.CafeKOTRepository;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafePaymentRepository;
import com.ajalkar.cafe.service.CafeSettingService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CafeSettingServiceImpl implements CafeSettingService {

    private final CafeSettingRepository settingsRepository;
    private final CafeTableRepository tableRepository;
    private final CafeMenuItemRepository menuItemRepository;
    private final CafeOrderRepository orderRepository;
    private final CafeKOTRepository kotRepository;
    private final CafeBillRepository billRepository;
    private final CafePaymentRepository paymentRepository;

    public CafeSettingServiceImpl(CafeSettingRepository settingsRepository,
                                  CafeTableRepository tableRepository,
                                  CafeMenuItemRepository menuItemRepository,
                                  CafeOrderRepository orderRepository,
                                  CafeKOTRepository kotRepository,
                                  CafeBillRepository billRepository,
                                  CafePaymentRepository paymentRepository) {
        this.settingsRepository = settingsRepository;
        this.tableRepository = tableRepository;
        this.menuItemRepository = menuItemRepository;
        this.orderRepository = orderRepository;
        this.kotRepository = kotRepository;
        this.billRepository = billRepository;
        this.paymentRepository = paymentRepository;
    }

    @Override
    public CafeSetting getSettings(Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return settingsRepository.findByBusinessId(bId)
                .orElseGet(() -> createDefaultSettings(bId));
    }

    @Override
    @Transactional
    public CafeSetting updateSettings(Long businessId, CafeSettingRequestDto request) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeSetting setting = getSettings(bId);
        if (request == null) return settingsRepository.save(setting);
        
        if (request.getRestaurantName() != null) setting.setRestaurantName(request.getRestaurantName());
        if (request.getLogo() != null) setting.setLogo(request.getLogo());
        if (request.getOwnerName() != null) setting.setOwnerName(request.getOwnerName());
        if (request.getPhone() != null) setting.setPhone(request.getPhone());
        if (request.getEmail() != null) setting.setEmail(request.getEmail());
        if (request.getAddress() != null) setting.setAddress(request.getAddress());
        if (request.getGstNumber() != null) setting.setGstNumber(request.getGstNumber());
        if (request.getPin() != null) setting.setPin(request.getPin());
        if (request.getWebsite() != null) setting.setWebsite(request.getWebsite());
        if (request.getLanguage() != null) setting.setLanguage(request.getLanguage());
        if (request.getDateFormat() != null) setting.setDateFormat(request.getDateFormat());
        if (request.getCurrency() != null) setting.setCurrency(request.getCurrency());
        if (request.getTimezone() != null) setting.setTimezone(request.getTimezone());
        if (request.getAutoSave() != null) setting.setAutoSave(request.getAutoSave());
        
        // Tax & Charges
        if (request.getGstEnabled() != null) setting.setGstEnabled(request.getGstEnabled());
        if (request.getGstRate() != null) setting.setGstRate(request.getGstRate());
        if (request.getLegalName() != null) setting.setLegalName(request.getLegalName());
        if (request.getTradeName() != null) setting.setTradeName(request.getTradeName());
        if (request.getState() != null) setting.setState(request.getState());
        if (request.getStateCode() != null) setting.setStateCode(request.getStateCode());
        if (request.getRegistrationType() != null) setting.setRegistrationType(request.getRegistrationType());
        if (request.getCompositionRate() != null) setting.setCompositionRate(request.getCompositionRate());
        if (request.getCgstRate() != null) setting.setCgstRate(request.getCgstRate());
        if (request.getSgstRate() != null) setting.setSgstRate(request.getSgstRate());
        if (request.getIgstRate() != null) setting.setIgstRate(request.getIgstRate());
        if (request.getSplitGst() != null) setting.setSplitGst(request.getSplitGst());
        if (request.getGstDeclaration() != null) setting.setGstDeclaration(request.getGstDeclaration());
        if (request.getInvoiceFooterText() != null) setting.setInvoiceFooterText(request.getInvoiceFooterText());
        if (request.getTaxInclusivePricing() != null) setting.setTaxInclusivePricing(request.getTaxInclusivePricing());
        if (request.getHsnSummaryOnInvoice() != null) setting.setHsnSummaryOnInvoice(request.getHsnSummaryOnInvoice());

        if (request.getServiceChargeEnabled() != null) setting.setServiceChargeEnabled(request.getServiceChargeEnabled());
        if (request.getServiceChargeRate() != null) {
            setting.setServiceChargeRate(request.getServiceChargeRate());
        } else if (request.getServiceCharge() != null) {
            setting.setServiceChargeRate(request.getServiceCharge());
        }
        if (request.getInvoicePrefix() != null) setting.setInvoicePrefix(request.getInvoicePrefix());
        if (request.getReceiptHeader() != null) setting.setReceiptHeader(request.getReceiptHeader());
        if (request.getReceiptFooter() != null) setting.setReceiptFooter(request.getReceiptFooter());
        if (request.getNextInvoice() != null) setting.setNextInvoice(request.getNextInvoice());
        if (request.getRoundOff() != null) setting.setRoundOff(request.getRoundOff());

        // Printer
        if (request.getReceiptPrinter() != null) setting.setReceiptPrinter(request.getReceiptPrinter());
        if (request.getKotPrinter() != null) setting.setKotPrinter(request.getKotPrinter());
        if (request.getKotPrinterDevice() != null) setting.setKotPrinterDevice(request.getKotPrinterDevice());
        if (request.getBarcodeScanner() != null) setting.setBarcodeScanner(request.getBarcodeScanner());
        if (request.getReceiptCopies() != null) setting.setReceiptCopies(request.getReceiptCopies());
        if (request.getKotCopies() != null) setting.setKotCopies(request.getKotCopies());
        if (request.getPaperWidth() != null) setting.setPaperWidth(request.getPaperWidth());
        if (request.getDirectPrintEnabled() != null) setting.setDirectPrintEnabled(request.getDirectPrintEnabled());
        if (request.getCutPaper() != null) setting.setCutPaper(request.getCutPaper());
        if (request.getOpenCashDrawer() != null) setting.setOpenCashDrawer(request.getOpenCashDrawer());
        if (request.getKotSoundAlert() != null) setting.setKotSoundAlert(request.getKotSoundAlert());

        // Payments
        if (request.getCashEnabled() != null) setting.setCashEnabled(request.getCashEnabled());
        if (request.getUpiEnabled() != null) setting.setUpiEnabled(request.getUpiEnabled());
        if (request.getCardEnabled() != null) setting.setCardEnabled(request.getCardEnabled());
        if (request.getWalletEnabled() != null) setting.setWalletEnabled(request.getWalletEnabled());

        // Floor & Table
        if (request.getTablePrefix() != null) setting.setTablePrefix(request.getTablePrefix());
        if (request.getTotalTables() != null) setting.setTotalTables(request.getTotalTables());
        if (request.getDefaultTableCapacity() != null) setting.setDefaultTableCapacity(request.getDefaultTableCapacity());

        // POS & Order
        if (request.getDefaultOrderType() != null) setting.setDefaultOrderType(request.getDefaultOrderType());
        if (request.getDineInEnabled() != null) setting.setDineInEnabled(request.getDineInEnabled());
        if (request.getTakeawayEnabled() != null) setting.setTakeawayEnabled(request.getTakeawayEnabled());
        if (request.getDeliveryEnabled() != null) setting.setDeliveryEnabled(request.getDeliveryEnabled());
        if (request.getOrderPrefix() != null) setting.setOrderPrefix(request.getOrderPrefix());
        if (request.getHideOutOfStockInPos() != null) setting.setHideOutOfStockInPos(request.getHideOutOfStockInPos());

        // Display & Print
        if (request.getShowGstin() != null) setting.setShowGstin(request.getShowGstin());
        if (request.getShowAddressContact() != null) setting.setShowAddressContact(request.getShowAddressContact());
        if (request.getShowTaxBreakdown() != null) setting.setShowTaxBreakdown(request.getShowTaxBreakdown());
        if (request.getPrintReceiptAfterPayment() != null) setting.setPrintReceiptAfterPayment(request.getPrintReceiptAfterPayment());
        if (request.getPrintReceiptOnPayment() != null) setting.setPrintReceiptOnPayment(request.getPrintReceiptOnPayment());
        if (request.getPrintKotWhenSent() != null) setting.setPrintKotWhenSent(request.getPrintKotWhenSent());

        if (request.getOnlinePaymentMethods() != null) setting.setOnlinePaymentMethods(request.getOnlinePaymentMethods());
        if (request.getPaymentMethods() != null) setting.setPaymentMethods(request.getPaymentMethods());

        return settingsRepository.save(setting);
    }

    private CafeSetting createDefaultSettings(Long businessId) {
        CafeSetting setting = CafeSetting.builder()
                .businessId(businessId)
                .restaurantName("AJALKAR Cafe & Bistro")
                .ownerName("Admin")
                .phone("9876543210")
                .email("cafe@ajalkar.com")
                .address("Main High Street, Pune")
                .gstNumber("27ABCDE1234F1Z5")
                .pin("411001")
                .website("www.ajalkar.com")
                .language("English")
                .dateFormat("DD MMM YYYY")
                .currency("INR (₹)")
                .timezone("Asia/Kolkata")
                .autoSave(true)
                .gstEnabled(true)
                .gstRate(new BigDecimal("5.00"))
                .legalName("AJALKAR HOSPITALITY PRIVATE LIMITED")
                .tradeName("AJALKAR Cafe & Bistro")
                .state("Maharashtra")
                .stateCode("27")
                .registrationType("REGULAR")
                .compositionRate(BigDecimal.ZERO)
                .cgstRate(new BigDecimal("2.50"))
                .sgstRate(new BigDecimal("2.50"))
                .igstRate(BigDecimal.ZERO)
                .splitGst(true)
                .gstDeclaration("Certified that the particulars given above are true and correct and tax is not payable under reverse charge.")
                .invoiceFooterText("Thank you for dining with us! Please visit again.")
                .taxInclusivePricing(false)
                .hsnSummaryOnInvoice(true)
                .serviceChargeEnabled(false)
                .serviceChargeRate(BigDecimal.ZERO)
                .roundOff(true)
                .invoicePrefix("INV")
                .nextInvoice(1004L)
                .receiptHeader("Welcome to AJALKAR Cafe & Bistro")
                .receiptFooter("Thank you for dining with us! Please visit again.")
                .receiptPrinter("Default Thermal (80mm)")
                .kotPrinter(true)
                .receiptCopies("1")
                .kotCopies("1")
                .paperWidth("80mm")
                .directPrintEnabled(true)
                .cutPaper(true)
                .openCashDrawer(false)
                .kotSoundAlert(true)
                .cashEnabled(true)
                .upiEnabled(true)
                .cardEnabled(true)
                .walletEnabled(true)
                .onlinePaymentMethods(new java.util.ArrayList<>(java.util.List.of("Cash", "UPI", "Card", "Wallet")))
                .tablePrefix("T")
                .totalTables(12)
                .defaultTableCapacity(4)
                .defaultOrderType("DINE_IN")
                .dineInEnabled(true)
                .takeawayEnabled(true)
                .deliveryEnabled(true)
                .orderPrefix("ORD")
                .hideOutOfStockInPos(false)
                .showGstin(true)
                .showAddressContact(true)
                .showTaxBreakdown(true)
                .build();
        return settingsRepository.save(setting);
    }

    @Override
    @Transactional
    public synchronized Long getAndIncrementNextInvoice(Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeSetting setting = getSettings(bId);
        Long current = setting.getNextInvoice() != null ? setting.getNextInvoice() : 1001L;

        String prefix = setting.getInvoicePrefix() != null ? setting.getInvoicePrefix() : "INV";
        while (billRepository.existsById(prefix + "-" + current)
                || billRepository.findByBillNumber(prefix + "-" + current).isPresent()
                || billRepository.existsById("BILL-" + current)
                || billRepository.findByBillNumber("BILL-" + current).isPresent()
                || billRepository.existsById("INV-" + current)
                || billRepository.findByBillNumber("INV-" + current).isPresent()) {
            current++;
        }

        setting.setNextInvoice(current + 1);
        settingsRepository.save(setting);
        return current;
    }

    @Override
    @Transactional
    public void resetAllData() {
        throw new UnsupportedOperationException("Production database reset is disabled for safety.");
    }
}

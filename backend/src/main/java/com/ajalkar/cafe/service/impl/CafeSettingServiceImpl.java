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
    private final com.ajalkar.cafe.repository.CafeBusinessRepository businessRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;

    public CafeSettingServiceImpl(CafeSettingRepository settingsRepository,
                                  CafeTableRepository tableRepository,
                                  CafeMenuItemRepository menuItemRepository,
                                  CafeOrderRepository orderRepository,
                                  CafeKOTRepository kotRepository,
                                  CafeBillRepository billRepository,
                                  CafePaymentRepository paymentRepository,
                                  com.ajalkar.cafe.repository.CafeBusinessRepository businessRepository) {
        this.settingsRepository = settingsRepository;
        this.tableRepository = tableRepository;
        this.menuItemRepository = menuItemRepository;
        this.orderRepository = orderRepository;
        this.kotRepository = kotRepository;
        this.billRepository = billRepository;
        this.paymentRepository = paymentRepository;
        this.businessRepository = businessRepository;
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
        if (request.getReceiptCopies() != null) setting.setReceiptCopies(request.getReceiptCopies());
        if (request.getKotCopies() != null) setting.setKotCopies(request.getKotCopies());
        if (request.getPaperWidth() != null) setting.setPaperWidth(request.getPaperWidth());
        if (request.getDirectPrintEnabled() != null) setting.setDirectPrintEnabled(request.getDirectPrintEnabled());
        if (request.getCutPaper() != null) setting.setCutPaper(request.getCutPaper());
        if (request.getOpenCashDrawer() != null) setting.setOpenCashDrawer(request.getOpenCashDrawer());
        if (request.getKotSoundAlert() != null) setting.setKotSoundAlert(request.getKotSoundAlert());

        // Payments & Payment Modes (persisting both structured items and active flags/names)
        if (request.getCashEnabled() != null) setting.setCashEnabled(request.getCashEnabled());
        if (request.getUpiEnabled() != null) setting.setUpiEnabled(request.getUpiEnabled());
        if (request.getCardEnabled() != null) setting.setCardEnabled(request.getCardEnabled());
        if (request.getWalletEnabled() != null) setting.setWalletEnabled(request.getWalletEnabled());

        // Bank Details (Strict RBAC: In multi-user setups, only Admin / Owner can update Bank Details)
        boolean hasBankUpdates = request.getBankName() != null ||
                request.getAccountHolderName() != null ||
                request.getAccountNumber() != null ||
                request.getIfscCode() != null ||
                request.getUpiId() != null ||
                request.getBankPhoneNumber() != null;

        if (hasBankUpdates) {
            if (!com.ajalkar.cafe.security.SecurityUtils.canManageBankDetails()) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Permission Denied: Only Admin / Owner can configure or update Bank Details in a multi-user project."
                );
            }
            if (request.getBankName() != null) setting.setBankName(request.getBankName().trim());
            if (request.getAccountHolderName() != null) setting.setAccountHolderName(request.getAccountHolderName().trim());
            if (request.getAccountNumber() != null) setting.setAccountNumber(request.getAccountNumber().trim());
            if (request.getIfscCode() != null) setting.setIfscCode(request.getIfscCode().trim().toUpperCase());
            if (request.getUpiId() != null) setting.setUpiId(request.getUpiId().trim());
            if (request.getBankPhoneNumber() != null) setting.setBankPhoneNumber(request.getBankPhoneNumber().trim());
        }

        // Floor & Table
        if (request.getTablePrefix() != null) setting.setTablePrefix(request.getTablePrefix());
        if (request.getTotalTables() != null) setting.setTotalTables(request.getTotalTables());
        if (request.getDefaultTableCapacity() != null) setting.setDefaultTableCapacity(request.getDefaultTableCapacity());

        // POS & Order
        if (request.getDefaultOrderType() != null) setting.setDefaultOrderType(request.getDefaultOrderType());
        if (request.getDineInEnabled() != null) setting.setDineInEnabled(request.getDineInEnabled());
        if (request.getTakeawayEnabled() != null) setting.setTakeawayEnabled(request.getTakeawayEnabled());
        if (request.getOrderPrefix() != null) setting.setOrderPrefix(request.getOrderPrefix());
        if (request.getHideOutOfStockInPos() != null) setting.setHideOutOfStockInPos(request.getHideOutOfStockInPos());

        // Display & Print
        if (request.getShowGstin() != null) setting.setShowGstin(request.getShowGstin());
        if (request.getShowAddressContact() != null) setting.setShowAddressContact(request.getShowAddressContact());
        if (request.getShowTaxBreakdown() != null) setting.setShowTaxBreakdown(request.getShowTaxBreakdown());
        if (request.getPrintReceiptOnPayment() != null) setting.setPrintReceiptOnPayment(request.getPrintReceiptOnPayment());
        if (request.getPrintKotWhenSent() != null) setting.setPrintKotWhenSent(request.getPrintKotWhenSent());

        if (request.getOnlinePaymentMethods() != null) setting.setOnlinePaymentMethods(request.getOnlinePaymentMethods());
        if (request.getPaymentMethods() != null) setting.setPaymentMethods(request.getPaymentMethods());

        if (request.getPaymentMethodItems() != null) {
            java.util.List<com.ajalkar.cafe.dto.CafePaymentMethodItemDto> sanitizedItems = new java.util.ArrayList<>();
            java.util.List<String> derivedActiveNames = new java.util.ArrayList<>();
            boolean hasCash = false;
            boolean hasUpi = false;
            boolean hasCard = false;

            for (com.ajalkar.cafe.dto.CafePaymentMethodItemDto item : request.getPaymentMethodItems()) {
                if (item == null || item.getName() == null || item.getName().isBlank()) continue;
                sanitizedItems.add(item);
                boolean enabled = Boolean.TRUE.equals(item.getEnabled());
                if (enabled) {
                    derivedActiveNames.add(item.getName());
                    if (isDefaultSlotItem(item, "cash")) hasCash = true;
                    if (isDefaultSlotItem(item, "upi")) hasUpi = true;
                    if (isDefaultSlotItem(item, "card")) hasCard = true;
                }
            }

            setting.setPaymentMethodItems(sanitizedItems);
            setting.setOnlinePaymentMethods(derivedActiveNames);
            setting.setCashEnabled(hasCash);
            setting.setUpiEnabled(hasUpi);
            setting.setCardEnabled(hasCard);
            setting.setWalletEnabled(false);
        } else if (request.getCashEnabled() != null
                || request.getUpiEnabled() != null
                || request.getCardEnabled() != null
                || request.getPaymentMethods() != null
                || request.getOnlinePaymentMethods() != null) {
            java.util.List<com.ajalkar.cafe.dto.CafePaymentMethodItemDto> existingItems = setting.getPaymentMethodItems();
            if (existingItems != null && !existingItems.isEmpty()) {
                java.util.List<String> activeList = setting.getOnlinePaymentMethods();
                for (com.ajalkar.cafe.dto.CafePaymentMethodItemDto item : existingItems) {
                    if (isDefaultSlotItem(item, "cash") && request.getCashEnabled() != null) {
                        item.setEnabled(request.getCashEnabled());
                    } else if (isDefaultSlotItem(item, "upi") && request.getUpiEnabled() != null) {
                        item.setEnabled(request.getUpiEnabled());
                    } else if (isDefaultSlotItem(item, "card") && request.getCardEnabled() != null) {
                        item.setEnabled(request.getCardEnabled());
                    } else if (activeList != null && (request.getPaymentMethods() != null || request.getOnlinePaymentMethods() != null)) {
                        boolean isActive = activeList.stream().anyMatch(n -> n.equalsIgnoreCase(item.getName()));
                        item.setEnabled(isActive);
                    }
                }
                setting.setPaymentMethodItems(existingItems);
            }
        }

        CafeSetting savedSetting = settingsRepository.save(setting);
        if (realTimeSyncService != null) {
            try {
                // Keep SSE payload lightweight (omit heavy base64 logo) while carrying small payment mode metadata
                java.util.Map<String, Object> lightMeta = new java.util.HashMap<>();
                lightMeta.put("id", savedSetting.getId() != null ? savedSetting.getId() : 0L);
                lightMeta.put("businessId", savedSetting.getBusinessId());
                lightMeta.put("restaurantName", savedSetting.getRestaurantName() != null ? savedSetting.getRestaurantName() : "");
                lightMeta.put("language", savedSetting.getLanguage() != null ? savedSetting.getLanguage() : "English");
                lightMeta.put("cashEnabled", savedSetting.getCashEnabled());
                lightMeta.put("upiEnabled", savedSetting.getUpiEnabled());
                lightMeta.put("cardEnabled", savedSetting.getCardEnabled());
                lightMeta.put("paymentMethods", savedSetting.getPaymentMethods());
                if (savedSetting.getPaymentMethodItems() != null) {
                    lightMeta.put("paymentMethodItems", savedSetting.getPaymentMethodItems());
                }
                realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                        .eventType("SETTINGS_UPDATED")
                        .businessId(savedSetting.getBusinessId())
                        .branchId(null)
                        .branchName("All Branches")
                        .entityId(String.valueOf(savedSetting.getId()))
                        .action("UPDATE")
                        .timestamp(System.currentTimeMillis())
                        .message("Cafe settings updated")
                        .payload(lightMeta)
                        .build());
            } catch (Exception ignored) {}
        }
        return savedSetting;
    }

    private boolean isDefaultSlotItem(com.ajalkar.cafe.dto.CafePaymentMethodItemDto item, String slot) {
        if (item == null) return false;
        String id = item.getId() != null ? item.getId().trim().toLowerCase() : "";
        if (slot.equals(id)) return true;
        if (Boolean.TRUE.equals(item.getIsCustom())) return false;
        String name = item.getName() != null ? item.getName().trim().toLowerCase() : "";
        return switch (slot) {
            case "cash" -> name.equals("cash") || name.equals("cash in till");
            case "upi" -> name.equals("upi") || name.equals("upi / qr") || name.equals("upi / qr code");
            case "card" -> name.equals("card") || name.equals("card / pos") || name.equals("card (pos machine)");
            default -> false;
        };
    }

    private CafeSetting createDefaultSettings(Long businessId) {
        boolean isDemo = businessId != null && businessId == 1L;
        String businessName = isDemo ? "AJALKAR Cafe & Bistro" : "My Cafe & Bistro";
        if (!isDemo && businessId != null && businessRepository != null) {
            var bizOpt = businessRepository.findById(businessId);
            if (bizOpt.isPresent() && bizOpt.get().getBusinessName() != null && !bizOpt.get().getBusinessName().isBlank()) {
                businessName = bizOpt.get().getBusinessName();
            }
        }

        CafeSetting setting = CafeSetting.builder()
                .businessId(businessId)
                .restaurantName(businessName)
                .ownerName(isDemo ? "Admin" : "Admin / Owner")
                .phone(isDemo ? "9876543210" : "")
                .email(isDemo ? "cafe@ajalkar.com" : "")
                .address(isDemo ? "Main High Street, Pune" : "")
                .gstNumber(isDemo ? "27ABCDE1234F1Z5" : "")
                .pin(isDemo ? "411001" : "")
                .website(isDemo ? "www.ajalkar.com" : "")
                .language("English")
                .dateFormat("DD MMM YYYY")
                .currency("INR (₹)")
                .timezone("Asia/Kolkata")
                .autoSave(true)
                .gstEnabled(isDemo)
                .gstRate(new BigDecimal("5.00"))
                .legalName(isDemo ? "AJALKAR HOSPITALITY PRIVATE LIMITED" : businessName)
                .tradeName(businessName)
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
                .serviceChargeEnabled(false)
                .serviceChargeRate(BigDecimal.ZERO)
                .roundOff(true)
                .invoicePrefix("INV")
                .nextInvoice(1001L)
                .receiptHeader(isDemo ? "Welcome to AJALKAR Cafe & Bistro" : "Welcome to " + businessName)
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
                .walletEnabled(false)
                .bankName("")
                .accountHolderName("")
                .accountNumber("")
                .ifscCode("")
                .upiId("")
                .bankPhoneNumber("")
                .onlinePaymentMethods(new java.util.ArrayList<>(java.util.List.of("Cash", "UPI", "Card")))
                .tablePrefix("T")
                .totalTables(12)
                .defaultTableCapacity(4)
                .defaultOrderType("DINE_IN")
                .dineInEnabled(true)
                .takeawayEnabled(true)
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
        while (billRepository.findByBillNumberAndBusinessId(prefix + "-" + current, bId).isPresent()
                || billRepository.findByBillNumberAndBusinessId("BILL-" + current, bId).isPresent()
                || billRepository.findByBillNumberAndBusinessId("INV-" + current, bId).isPresent()) {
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

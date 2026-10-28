package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.CafeReceiptItemDto;
import com.ajalkar.cafe.dto.CafeReceiptPreviewDto;
import com.ajalkar.cafe.dto.CafeSettingRequestDto;
import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.service.CafeReceiptService;
import com.ajalkar.cafe.service.CafeSettingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class CafeReceiptServiceImpl implements CafeReceiptService {

    private final CafeSettingService settingService;
    private final CafeBillRepository billRepository;
    private final CafeOrderRepository orderRepository;

    public CafeReceiptServiceImpl(CafeSettingService settingService, CafeBillRepository billRepository, CafeOrderRepository orderRepository) {
        this.settingService = settingService;
        this.billRepository = billRepository;
        this.orderRepository = orderRepository;
    }

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    @Override
    public CafeReceiptPreviewDto getSampleReceiptPreview(Long businessId, String paperWidth, String orderType) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeSetting setting = settingService.getSettings(bId);
        return buildSimulatedReceipt(setting, paperWidth, orderType);
    }

    @Override
    public CafeReceiptPreviewDto getDraftReceiptPreview(Long businessId, String paperWidth, String orderType, CafeSettingRequestDto draft) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeSetting setting = settingService.getSettings(bId);
        // Overlay draft changes if provided
        if (draft != null) {
            if (draft.getRestaurantName() != null) setting.setRestaurantName(draft.getRestaurantName());
            if (draft.getLogo() != null) setting.setLogo(draft.getLogo());
            if (draft.getReceiptHeader() != null) setting.setReceiptHeader(draft.getReceiptHeader());
            if (draft.getReceiptFooter() != null) setting.setReceiptFooter(draft.getReceiptFooter());
            if (draft.getAddress() != null) setting.setAddress(draft.getAddress());
            if (draft.getPin() != null) setting.setPin(draft.getPin());
            if (draft.getPhone() != null) setting.setPhone(draft.getPhone());
            if (draft.getEmail() != null) setting.setEmail(draft.getEmail());
            if (draft.getGstNumber() != null) {
                setting.setGstNumber(draft.getGstNumber());
            } else if (draft.getGst() != null) {
                setting.setGstNumber(draft.getGst());
            }
            if (draft.getWebsite() != null) setting.setWebsite(draft.getWebsite());
            if (draft.getInvoicePrefix() != null) setting.setInvoicePrefix(draft.getInvoicePrefix());
            if (draft.getNextInvoice() != null) setting.setNextInvoice(draft.getNextInvoice());
            if (draft.getGstEnabled() != null) setting.setGstEnabled(draft.getGstEnabled());
            if (draft.getGstRate() != null) setting.setGstRate(draft.getGstRate());
            if (draft.getServiceChargeEnabled() != null) setting.setServiceChargeEnabled(draft.getServiceChargeEnabled());
            if (draft.getServiceChargeRate() != null) {
                setting.setServiceChargeRate(draft.getServiceChargeRate());
            } else if (draft.getServiceCharge() != null) {
                setting.setServiceChargeRate(draft.getServiceCharge());
            }
            if (draft.getRoundOff() != null) setting.setRoundOff(draft.getRoundOff());
            if (draft.getShowGstin() != null) setting.setShowGstin(draft.getShowGstin());
            if (draft.getShowAddressContact() != null) setting.setShowAddressContact(draft.getShowAddressContact());
            if (draft.getShowTaxBreakdown() != null) setting.setShowTaxBreakdown(draft.getShowTaxBreakdown());
            if (draft.getLegalName() != null) setting.setLegalName(draft.getLegalName());
            if (draft.getTradeName() != null) setting.setTradeName(draft.getTradeName());
            if (draft.getState() != null) setting.setState(draft.getState());
            if (draft.getStateCode() != null) setting.setStateCode(draft.getStateCode());
            if (draft.getRegistrationType() != null) setting.setRegistrationType(draft.getRegistrationType());
            if (draft.getGstDeclaration() != null) setting.setGstDeclaration(draft.getGstDeclaration());
            if (draft.getInvoiceFooterText() != null) setting.setInvoiceFooterText(draft.getInvoiceFooterText());
            if (draft.getCgstRate() != null) setting.setCgstRate(draft.getCgstRate());
            if (draft.getSgstRate() != null) setting.setSgstRate(draft.getSgstRate());
            if (draft.getIgstRate() != null) setting.setIgstRate(draft.getIgstRate());
            if (draft.getSplitGst() != null) setting.setSplitGst(draft.getSplitGst());
        }
        return buildSimulatedReceipt(setting, paperWidth, orderType);
    }

    private CafeReceiptPreviewDto buildSimulatedReceipt(CafeSetting setting, String paperWidth, String orderType) {
        String width = (paperWidth != null && !paperWidth.trim().isEmpty()) ? paperWidth.trim() : "80mm";
        String type = (orderType != null && !orderType.trim().isEmpty()) ? orderType.trim() : "DINE_IN";
        boolean isDineIn = type.equalsIgnoreCase("DINE_IN");

        // Sample Dishes
        List<CafeReceiptItemDto> items = new ArrayList<>();
        items.add(CafeReceiptItemDto.builder()
                .id(1L)
                .menuItemId(101L)
                .itemName("Artisan Cappuccino")
                .quantity(1)
                .unitPrice(new BigDecimal("160.00"))
                .totalPrice(new BigDecimal("160.00"))
                .notes("Medium roast, oat milk")
                .build());
        items.add(CafeReceiptItemDto.builder()
                .id(2L)
                .menuItemId(102L)
                .itemName("Peri Peri French Fries")
                .quantity(1)
                .unitPrice(new BigDecimal("130.00"))
                .totalPrice(new BigDecimal("130.00"))
                .notes("Crispy, extra seasoning")
                .build());

        BigDecimal subtotal = items.stream()
                .map(CafeReceiptItemDto::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Taxes
        BigDecimal gstRate = (Boolean.TRUE.equals(setting.getGstEnabled()) && setting.getGstRate() != null)
                ? setting.getGstRate() : BigDecimal.ZERO;
        BigDecimal gstAmount = subtotal.multiply(gstRate).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal halfRate = gstRate.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
        BigDecimal halfGst = gstAmount.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);

        BigDecimal scRate = (Boolean.TRUE.equals(setting.getServiceChargeEnabled()) && setting.getServiceChargeRate() != null)
                ? setting.getServiceChargeRate() : BigDecimal.ZERO;
        BigDecimal scAmount = subtotal.multiply(scRate).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        BigDecimal preRound = subtotal.add(gstAmount).add(scAmount);
        BigDecimal grandTotal = preRound;
        BigDecimal roundOff = BigDecimal.ZERO;
        if (Boolean.TRUE.equals(setting.getRoundOff())) {
            grandTotal = preRound.setScale(0, RoundingMode.HALF_UP).setScale(2, RoundingMode.HALF_UP);
            roundOff = grandTotal.subtract(preRound);
        }

        String invPrefix = setting.getInvoicePrefix() != null ? setting.getInvoicePrefix() : "INV";
        Long nextInv = setting.getNextInvoice() != null ? setting.getNextInvoice() : 1028L;
        String billCode = invPrefix + "-" + nextInv;

        LocalDateTime now = LocalDateTime.now();

        return CafeReceiptPreviewDto.builder()
                .restaurantName(setting.getRestaurantName() != null ? setting.getRestaurantName() : "AJALKAR Cafe & Bistro")
                .legalName(setting.getLegalName() != null ? setting.getLegalName() : "AJALKAR HOSPITALITY PRIVATE LIMITED")
                .tradeName(setting.getTradeName() != null ? setting.getTradeName() : setting.getRestaurantName())
                .stateCode(setting.getStateCode() != null ? setting.getStateCode() : "27")
                .placeOfSupply((setting.getStateCode() != null ? setting.getStateCode() : "27") + " - " + (setting.getState() != null ? setting.getState() : "Maharashtra"))
                .registrationType(setting.getRegistrationType() != null ? setting.getRegistrationType() : "REGULAR")
                .invoiceType("COMPOSITION".equalsIgnoreCase(setting.getRegistrationType()) ? "BILL_OF_SUPPLY" : (Boolean.FALSE.equals(setting.getGstEnabled()) ? "RETAIL_BILL" : "TAX_INVOICE"))
                .gstDeclaration(setting.getGstDeclaration() != null ? setting.getGstDeclaration() : "Certified that the particulars given above are true and correct.")
                .logo(setting.getLogo())
                .receiptHeader(setting.getReceiptHeader())
                .address(setting.getAddress() != null ? setting.getAddress() : "Main High Street, City Center")
                .pin(setting.getPin() != null ? setting.getPin() : "411001")
                .phone(setting.getPhone() != null ? setting.getPhone() : "9876543210")
                .email(setting.getEmail() != null ? setting.getEmail() : "cafe@ajalkar.com")
                .gstNumber(setting.getGstNumber() != null ? setting.getGstNumber() : "27ABCDE1234F1Z5")
                .website(setting.getWebsite())
                .receiptFooter(setting.getReceiptFooter() != null ? setting.getReceiptFooter() : "Thank you for dining with us! Please visit again.")
                .currency(setting.getCurrency() != null ? setting.getCurrency() : "₹")
                .billId(billCode)
                .billNumber(billCode)
                .orderId(501L)
                .orderNumber("#ORD-501")
                .tableNumber(isDineIn ? "T-04" : null)
                .orderType(isDineIn ? "DINE_IN" : "TAKEAWAY")
                .customerName(isDineIn ? "VIP Guest" : "Token #12")
                .customerPhone("+91 9876543210")
                .customerGstin(null)
                .date(now.format(DATE_FMT))
                .time(now.format(TIME_FMT))
                .status("PAID")
                .paymentMethod("UPI / Dynamic QR")
                .paymentId("PAY-" + System.currentTimeMillis() % 100000000)
                .barcode("*" + billCode + "*")
                .subtotal(subtotal)
                .taxableAmount(subtotal)
                .gstRate(gstRate)
                .gstAmount(gstAmount)
                .cgstRate(halfRate)
                .cgstAmount(halfGst)
                .sgstRate(halfRate)
                .sgstAmount(halfGst)
                .igstRate(BigDecimal.ZERO)
                .igstAmount(BigDecimal.ZERO)
                .serviceChargeRate(scRate)
                .serviceChargeAmount(scAmount)
                .discountAmount(BigDecimal.ZERO)
                .roundOff(roundOff)
                .grandTotal(grandTotal)
                .showGstin(setting.getShowGstin() != null ? setting.getShowGstin() : true)
                .showAddressContact(setting.getShowAddressContact() != null ? setting.getShowAddressContact() : true)
                .showTaxBreakdown(setting.getShowTaxBreakdown() != null ? setting.getShowTaxBreakdown() : true)
                .paperWidth(width)
                .items(items)
                .build();
    }

    @Override
    public CafeReceiptPreviewDto getReceiptForBill(String billId, String paperWidth) {
        CafeBill bill = billRepository.findById(billId)
                .or(() -> billRepository.findByBillNumber(billId))
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found with ID: " + billId));

        Long authBizId = com.ajalkar.cafe.security.SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(bill.getBusinessId())) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied: You do not have permission to access this bill receipt");
        }

        CafeOrder order = orderRepository.findById(bill.getOrderId()).orElse(null);
        CafeSetting setting = settingService.getSettings(bill.getBusinessId());

        String width = (paperWidth != null && !paperWidth.trim().isEmpty()) ? paperWidth.trim() : "80mm";

        List<CafeReceiptItemDto> items = new ArrayList<>();
        if (order != null && order.getItems() != null) {
            for (CafeOrderItem item : order.getItems()) {
                items.add(CafeReceiptItemDto.builder()
                        .id(item.getId())
                        .menuItemId(item.getMenuItemId())
                        .itemName(item.getItemName())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .totalPrice(item.getTotalPrice())
                        .notes(item.getNotes())
                        .build());
            }
        }

        BigDecimal gstRate = bill.getGstRate() != null ? bill.getGstRate() : BigDecimal.ZERO;
        BigDecimal gstAmount = bill.getGstAmount() != null ? bill.getGstAmount() : BigDecimal.ZERO;
        BigDecimal halfRate = gstRate.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
        BigDecimal halfGst = gstAmount.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);

        LocalDateTime createdAt = bill.getCreatedAt() != null ? bill.getCreatedAt() : LocalDateTime.now();

        BigDecimal cgstRate = bill.getCgstRate() != null ? bill.getCgstRate() : halfRate;
        BigDecimal cgstAmount = bill.getCgstAmount() != null ? bill.getCgstAmount() : halfGst;
        BigDecimal sgstRate = bill.getSgstRate() != null ? bill.getSgstRate() : halfRate;
        BigDecimal sgstAmount = bill.getSgstAmount() != null ? bill.getSgstAmount() : halfGst;
        BigDecimal igstRate = bill.getIgstRate() != null ? bill.getIgstRate() : BigDecimal.ZERO;
        BigDecimal igstAmount = bill.getIgstAmount() != null ? bill.getIgstAmount() : BigDecimal.ZERO;

        return CafeReceiptPreviewDto.builder()
                .restaurantName(bill.getTradeName() != null ? bill.getTradeName() : (setting.getRestaurantName() != null ? setting.getRestaurantName() : "AJALKAR Cafe & Bistro"))
                .legalName(bill.getLegalName() != null ? bill.getLegalName() : (setting.getLegalName() != null ? setting.getLegalName() : setting.getRestaurantName()))
                .tradeName(bill.getTradeName() != null ? bill.getTradeName() : (setting.getTradeName() != null ? setting.getTradeName() : setting.getRestaurantName()))
                .stateCode(bill.getStateCode() != null ? bill.getStateCode() : (setting.getStateCode() != null ? setting.getStateCode() : "27"))
                .placeOfSupply(bill.getPlaceOfSupply() != null ? bill.getPlaceOfSupply() : "27 - Maharashtra")
                .registrationType(bill.getRegistrationType() != null ? bill.getRegistrationType() : (setting.getRegistrationType() != null ? setting.getRegistrationType() : "REGULAR"))
                .invoiceType(bill.getInvoiceType() != null ? bill.getInvoiceType() : (Boolean.FALSE.equals(setting.getGstEnabled()) ? "RETAIL_BILL" : "TAX_INVOICE"))
                .gstDeclaration(setting.getGstDeclaration() != null ? setting.getGstDeclaration() : "Certified that the particulars given above are true and correct.")
                .logo(setting.getLogo())
                .receiptHeader(setting.getReceiptHeader())
                .address(setting.getAddress())
                .pin(setting.getPin())
                .phone(setting.getPhone())
                .email(setting.getEmail())
                .gstNumber(setting.getGstNumber())
                .website(setting.getWebsite())
                .receiptFooter(setting.getReceiptFooter())
                .currency(setting.getCurrency() != null ? setting.getCurrency() : "₹")
                .billId(bill.getId())
                .billNumber(bill.getBillNumber())
                .orderId(bill.getOrderId())
                .orderNumber(bill.getOrderNumber())
                .tableNumber(bill.getTableNumber())
                .orderType(bill.getOrderType())
                .customerName(bill.getCustomerName())
                .customerPhone(bill.getCustomerPhone())
                .customerGstin(bill.getCustomerGstin())
                .date(createdAt.format(DATE_FMT))
                .time(createdAt.format(TIME_FMT))
                .status(bill.getStatus() != null ? bill.getStatus().name() : "PAID")
                .paymentMethod(bill.getPaymentMethod() != null ? bill.getPaymentMethod().name() : null)
                .paymentId(bill.getPaymentId())
                .barcode("*" + bill.getBillNumber() + "*")
                .subtotal(bill.getSubtotal() != null ? bill.getSubtotal() : BigDecimal.ZERO)
                .taxableAmount(bill.getTaxableAmount() != null ? bill.getTaxableAmount() : (bill.getSubtotal() != null ? bill.getSubtotal() : BigDecimal.ZERO))
                .gstRate(gstRate)
                .gstAmount(gstAmount)
                .cgstRate(cgstRate)
                .cgstAmount(cgstAmount)
                .sgstRate(sgstRate)
                .sgstAmount(sgstAmount)
                .igstRate(igstRate)
                .igstAmount(igstAmount)
                .serviceChargeRate(bill.getServiceChargeRate() != null ? bill.getServiceChargeRate() : BigDecimal.ZERO)
                .serviceChargeAmount(bill.getServiceChargeAmount() != null ? bill.getServiceChargeAmount() : BigDecimal.ZERO)
                .discountAmount(bill.getDiscountAmount() != null ? bill.getDiscountAmount() : BigDecimal.ZERO)
                .roundOff(bill.getRoundOff() != null ? bill.getRoundOff() : BigDecimal.ZERO)
                .grandTotal(bill.getGrandTotal() != null ? bill.getGrandTotal() : BigDecimal.ZERO)
                .showGstin(setting.getShowGstin() != null ? setting.getShowGstin() : true)
                .showAddressContact(setting.getShowAddressContact() != null ? setting.getShowAddressContact() : true)
                .showTaxBreakdown(setting.getShowTaxBreakdown() != null ? setting.getShowTaxBreakdown() : true)
                .paperWidth(width)
                .items(items)
                .build();
    }

    @Override
    public CafeReceiptPreviewDto getReceiptForOrder(Long orderId, String paperWidth) {
        CafeOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + orderId));

        Long authBizId = com.ajalkar.cafe.security.SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(order.getBusinessId())) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied: You do not have permission to access this order receipt");
        }

        if (order.getBillId() != null) {
            return getReceiptForBill(order.getBillId(), paperWidth);
        }

        CafeSetting setting = settingService.getSettings(order.getBusinessId());
        String width = (paperWidth != null && !paperWidth.trim().isEmpty()) ? paperWidth.trim() : "80mm";

        List<CafeReceiptItemDto> items = new ArrayList<>();
        if (order.getItems() != null) {
            for (CafeOrderItem item : order.getItems()) {
                items.add(CafeReceiptItemDto.builder()
                        .id(item.getId())
                        .menuItemId(item.getMenuItemId())
                        .itemName(item.getItemName())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .totalPrice(item.getTotalPrice())
                        .notes(item.getNotes())
                        .build());
            }
        }

        BigDecimal subtotal = order.getSubtotal() != null ? order.getSubtotal() : BigDecimal.ZERO;
        BigDecimal gstRate = (Boolean.TRUE.equals(setting.getGstEnabled()) && setting.getGstRate() != null)
                ? setting.getGstRate() : BigDecimal.ZERO;
        BigDecimal gstAmount = order.getTaxAmount() != null ? order.getTaxAmount() : BigDecimal.ZERO;
        BigDecimal halfRate = gstRate.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
        BigDecimal halfGst = gstAmount.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);

        BigDecimal scAmount = order.getServiceChargeAmount() != null ? order.getServiceChargeAmount() : BigDecimal.ZERO;
        BigDecimal grandTotal = order.getTotalAmount() != null ? order.getTotalAmount() : subtotal.add(gstAmount);
        BigDecimal roundOff = order.getRoundOffAmount() != null ? order.getRoundOffAmount() : BigDecimal.ZERO;

        LocalDateTime now = LocalDateTime.now();

        return CafeReceiptPreviewDto.builder()
                .restaurantName(setting.getRestaurantName())
                .logo(setting.getLogo())
                .receiptHeader(setting.getReceiptHeader())
                .address(setting.getAddress())
                .pin(setting.getPin())
                .phone(setting.getPhone())
                .email(setting.getEmail())
                .gstNumber(setting.getGstNumber())
                .website(setting.getWebsite())
                .receiptFooter(setting.getReceiptFooter())
                .currency(setting.getCurrency())
                .billId("EST-" + order.getOrderNumber())
                .billNumber("EST-" + order.getOrderNumber())
                .orderId(order.getId())
                .orderNumber(order.getOrderNumber())
                .tableNumber(order.getTableNumber())
                .orderType(order.getOrderType() != null ? order.getOrderType().name() : "DINE_IN")
                .customerName(order.getCustomerName())
                .customerPhone(order.getCustomerPhone())
                .date(now.format(DATE_FMT))
                .time(now.format(TIME_FMT))
                .status(order.getStatus() != null ? order.getStatus().name() : "OPEN")
                .barcode("*" + order.getOrderNumber() + "*")
                .subtotal(subtotal)
                .gstRate(gstRate)
                .gstAmount(gstAmount)
                .cgstRate(halfRate)
                .cgstAmount(halfGst)
                .sgstRate(halfRate)
                .sgstAmount(halfGst)
                .serviceChargeRate(setting.getServiceChargeRate())
                .serviceChargeAmount(scAmount)
                .discountAmount(BigDecimal.ZERO)
                .roundOff(roundOff)
                .grandTotal(grandTotal)
                .showGstin(setting.getShowGstin() != null ? setting.getShowGstin() : true)
                .showAddressContact(setting.getShowAddressContact() != null ? setting.getShowAddressContact() : true)
                .showTaxBreakdown(setting.getShowTaxBreakdown() != null ? setting.getShowTaxBreakdown() : true)
                .paperWidth(width)
                .items(items)
                .build();
    }
}

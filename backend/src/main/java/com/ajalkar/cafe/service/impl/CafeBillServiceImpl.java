package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.config.AppProperties;
import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.BillStatus;
import com.ajalkar.cafe.entity.enums.OrderStatus;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.entity.enums.TableStatus;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.repository.CafePaymentRepository;
import com.ajalkar.cafe.repository.CafeTableRepository;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.service.CafeBillService;
import com.ajalkar.cafe.service.CafeBillingCalculationService;
import com.ajalkar.cafe.service.CafeSettingService;
import com.ajalkar.cafe.service.CafePaymentService;
import com.ajalkar.cafe.service.CafeTableService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CafeBillServiceImpl implements CafeBillService {

    private final CafeBillRepository billRepository;
    private final CafeOrderRepository orderRepository;
    private final CafePaymentRepository paymentRepository;
    private final CafeTableRepository tableRepository;
    private final CafeTableService tableService;
    private final CafeSettingService settingService;
    private final CafeBillingCalculationService billingCalculationService;
    private final AppProperties appProperties;
    private final CafePaymentService paymentService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;

    private String resolveBranchName(Long branchId) {
        if (branchId == null || branchRepository == null) return "Main Branch (HQ)";
        return branchRepository.findById(branchId).map(com.ajalkar.cafe.entity.CafeBranch::getBranchName).orElse("Branch #" + branchId);
    }

    private void notifyBillEvent(CafeBill bill, String action) {
        if (realTimeSyncService == null || bill == null) return;
        try {
            Long bId = bill.getBranchId() != null ? bill.getBranchId() : 1L;
            String bName = resolveBranchName(bId);
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("CREATE".equalsIgnoreCase(action) ? "BILL_CREATED" : "BILL_UPDATED")
                    .businessId(bill.getBusinessId())
                    .branchId(bId)
                    .branchName(bName)
                    .entityId(bill.getBillNumber() != null ? bill.getBillNumber() : bill.getId())
                    .action(action)
                    .timestamp(System.currentTimeMillis())
                    .message("Bill " + bill.getBillNumber() + " (₹" + bill.getGrandTotal() + ") at " + bName)
                    .payload(bill)
                    .build());
        } catch (Exception ignored) {}
    }

    public CafeBillServiceImpl(CafeBillRepository billRepository,
                               CafeOrderRepository orderRepository,
                               CafePaymentRepository paymentRepository,
                               CafeTableRepository tableRepository,
                               CafeTableService tableService,
                               CafeSettingService settingService,
                               CafeBillingCalculationService billingCalculationService,
                               AppProperties appProperties,
                               @org.springframework.context.annotation.Lazy CafePaymentService paymentService) {
        this.billRepository = billRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.tableRepository = tableRepository;
        this.tableService = tableService;
        this.settingService = settingService;
        this.billingCalculationService = billingCalculationService;
        this.appProperties = appProperties;
        this.paymentService = paymentService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeBill> getAllBills(String status) {
        return getAllBills(null, status);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeBill> getAllBills(Long businessId, String status) {
        return getAllBills(businessId, null, status);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeBill> getAllBills(Long businessId, Long branchId, String status) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = SecurityUtils.resolveEffectiveBranchId(branchId);
        List<CafeBill> bills = effBranchId != null
                ? billRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : billRepository.findByBusinessId(bId);
        if (status != null && !status.isEmpty() && !status.equalsIgnoreCase("ALL")) {
            bills = bills.stream().filter(b -> status.equalsIgnoreCase(b.getStatus().name())).collect(Collectors.toList());
        }
        return bills;
    }

    @Override
    @Transactional(readOnly = true)
    public CafeBill getBillById(String billId) {
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        CafeBill bill = (authBizId != null
                ? billRepository.findByIdAndBusinessId(billId, authBizId).or(() -> billRepository.findByBillNumberAndBusinessId(billId, authBizId))
                : Optional.<CafeBill>empty())
                .or(() -> billRepository.findById(billId))
                .or(() -> billRepository.findByBillNumber(billId))
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found with ID: " + billId));
        SecurityUtils.validateBusinessAndBranchAccess(bill.getBusinessId(), bill.getBranchId());
        return bill;
    }

    @Override
    @Transactional(readOnly = true)
    public CafeBill getBillByOrderId(Long orderId) {
        CafeBill bill = billRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found for Order ID: " + orderId));
        SecurityUtils.validateBusinessAndBranchAccess(bill.getBusinessId(), bill.getBranchId());
        return bill;
    }

    @Override
    @Transactional
    public CafeBill requestBill(RequestBillRequestDto request) {
        CafeOrder order = null;
        if (request.getOrderId() != null) {
            order = orderRepository.findById(request.getOrderId()).orElse(null);
        }

        if (order == null && (request.getTableId() != null || request.getTableNumber() != null)) {
            Long authBizId = SecurityUtils.validateAndGetBusinessId(null);
            Long effBranch = SecurityUtils.resolveEffectiveBranchId(request.getBranchId());
            List<CafeOrder> orders = orderRepository.findByBusinessId(authBizId);
            order = orders.stream()
                    .filter(o -> {
                        boolean match = (request.getTableId() != null && request.getTableId().equals(o.getTableId()))
                                || (request.getTableNumber() != null && request.getTableNumber().equalsIgnoreCase(o.getTableNumber()));
                        boolean matchBranch = (effBranch == null)
                                || (o.getBranchId() != null && o.getBranchId().equals(effBranch))
                                || (effBranch.equals(1L) && o.getBranchId() == null);
                        boolean active = o.getStatus() != OrderStatus.COMPLETED
                                && o.getStatus() != OrderStatus.CANCELLED
                                && o.getStatus() != OrderStatus.PAID;
                        return match && matchBranch && active;
                    })
                    .findFirst()
                    .orElse(null);
        }

        if (order == null) {
            throw new ResourceNotFoundException("Active order not found for request: " + request);
        }

        SecurityUtils.validateBusinessAndBranchAccess(order.getBusinessId(), order.getBranchId());

        if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("This order is already completed or cancelled");
        }

        if (order.getItems() == null || order.getItems().isEmpty()) {
            throw new IllegalArgumentException("Cannot request a bill for an empty order");
        }

        // Settings calculation based on order's businessId
        CafeSetting settings = settingService.getSettings(order.getBusinessId());
        
        // Server-side validation of line items and tax snapshotting
        billingCalculationService.validateAndSnapshotItems(order.getBusinessId(), order.getItems(), settings, order.getCustomerGstin());

        BigDecimal discount = request.getDiscountAmount() != null
                ? request.getDiscountAmount()
                : (order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO);

        BillingCalculationResult calc = billingCalculationService.calculatePricing(
                order.getItems(),
                discount,
                null,
                order.getCustomerGstin(),
                settings);

        CafeBill bill = billRepository.findByOrderId(order.getId()).orElse(null);
        if (bill != null && (bill.getStatus() == BillStatus.PAID || bill.getStatus() == BillStatus.CANCELLED)) {
            throw new IllegalStateException("Cannot modify finalized bill: " + bill.getBillNumber() + " (status: " + bill.getStatus() + ")");
        }

        if (bill == null) {
            String invPrefix = settings.getInvoicePrefix() != null ? settings.getInvoicePrefix() : "INV";
            Long nextInv = settingService.getAndIncrementNextInvoice(order.getBusinessId());
            String billNum = invPrefix + "-" + nextInv;
            String billPk = billRepository.existsById(billNum) ? (billNum + "-B" + order.getBusinessId()) : billNum;

            bill = CafeBill.builder()
                    .id(billPk)
                    .businessId(order.getBusinessId())
                    .branchId(order.getBranchId())
                    .billNumber(billNum)
                    .orderId(order.getId())
                    .orderNumber(order.getOrderNumber())
                    .tableId(order.getTableId())
                    .tableNumber(order.getTableNumber())
                    .orderType(order.getOrderType() != null ? order.getOrderType().name() : "DINE_IN")
                    .customerName(order.getCustomerName())
                    .customerPhone(order.getCustomerPhone())
                    .subtotal(calc.getSubtotal())
                    .taxableAmount(calc.getTaxableAmount())
                    .gstRate(calc.getGstRate())
                    .gstAmount(calc.getGstAmount())
                    .cgstRate(calc.getCgstRate())
                    .cgstAmount(calc.getCgstAmount())
                    .sgstRate(calc.getSgstRate())
                    .sgstAmount(calc.getSgstAmount())
                    .igstRate(calc.getIgstRate())
                    .igstAmount(calc.getIgstAmount())
                    .customerGstin(order.getCustomerGstin())
                    .placeOfSupply(calc.getPlaceOfSupply())
                    .registrationType(calc.getInvoiceType())
                    .legalName(settings.getLegalName() != null ? settings.getLegalName() : settings.getRestaurantName())
                    .tradeName(settings.getTradeName() != null ? settings.getTradeName() : settings.getRestaurantName())
                    .stateCode(settings.getStateCode() != null ? settings.getStateCode() : "27")
                    .invoiceType(calc.getInvoiceType())
                    .serviceChargeRate(calc.getServiceChargeRate())
                    .serviceChargeAmount(calc.getServiceChargeAmount())
                    .discountAmount(calc.getDiscountAmount())
                    .roundOff(calc.getRoundOff())
                    .grandTotal(calc.getGrandTotal())
                    .status(BillStatus.BILL_REQUESTED)
                    .createdAt(LocalDateTime.now())
                    .build();
        } else {
            if (order.getBranchId() != null) bill.setBranchId(order.getBranchId());
            bill.setSubtotal(calc.getSubtotal());
            bill.setTaxableAmount(calc.getTaxableAmount());
            bill.setGstRate(calc.getGstRate());
            bill.setGstAmount(calc.getGstAmount());
            bill.setCgstRate(calc.getCgstRate());
            bill.setCgstAmount(calc.getCgstAmount());
            bill.setSgstRate(calc.getSgstRate());
            bill.setSgstAmount(calc.getSgstAmount());
            bill.setIgstRate(calc.getIgstRate());
            bill.setIgstAmount(calc.getIgstAmount());
            bill.setInvoiceType(calc.getInvoiceType());
            bill.setServiceChargeRate(calc.getServiceChargeRate());
            bill.setServiceChargeAmount(calc.getServiceChargeAmount());
            bill.setDiscountAmount(calc.getDiscountAmount());
            bill.setRoundOff(calc.getRoundOff());
            bill.setGrandTotal(calc.getGrandTotal());
            bill.setPlaceOfSupply(calc.getPlaceOfSupply());
            bill.setStatus(BillStatus.BILL_REQUESTED);
            bill.setCustomerName(order.getCustomerName());
            bill.setCustomerPhone(order.getCustomerPhone());
            bill.setCustomerGstin(order.getCustomerGstin());
        }

        CafeBill savedBill = billRepository.save(bill);

        // Update Order with full tax audit
        order.setStatus(OrderStatus.BILL_REQUESTED);
        order.setBillId(savedBill.getId());
        order.setSubtotal(calc.getSubtotal());
        order.setTaxableAmount(calc.getTaxableAmount());
        order.setTaxAmount(calc.getGstAmount());
        order.setCgstAmount(calc.getCgstAmount());
        order.setSgstAmount(calc.getSgstAmount());
        order.setIgstAmount(calc.getIgstAmount());
        order.setRegistrationType(calc.getInvoiceType());
        order.setPlaceOfSupply(calc.getPlaceOfSupply());
        order.setServiceChargeAmount(calc.getServiceChargeAmount());
        order.setDiscountAmount(calc.getDiscountAmount());
        order.setRoundOffAmount(calc.getRoundOff());
        order.setTotalAmount(calc.getGrandTotal());
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);

        // Update Table
        if (order.getTableId() != null) {
            CafeTable table = tableRepository.findById(order.getTableId()).orElse(null);
            if (table != null) {
                table.setStatus(TableStatus.BILLING);
                table.setCurrentOrderId(order.getId());
                table.setCurrentOrderNumber(order.getOrderNumber());
                tableRepository.save(table);
            }
        }

        notifyBillEvent(savedBill, "CREATE");

        return savedBill;
    }

    @Override
    @Transactional
    public CafeBill generateBillForOrder(Long orderId) {
        RequestBillRequestDto req = new RequestBillRequestDto();
        req.setOrderId(orderId);
        return requestBill(req);
    }

    @Override
    @Transactional
    public CafeBill payBill(String billId, PaymentMethod method) {
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        CafeBill bill = null;
        if (billId != null) {
            bill = (authBizId != null
                    ? billRepository.findByIdAndBusinessId(billId, authBizId).or(() -> billRepository.findByBillNumberAndBusinessId(billId, authBizId))
                    : Optional.<CafeBill>empty())
                    .or(() -> billRepository.findById(billId))
                    .or(() -> billRepository.findByBillNumber(billId))
                    .orElse(null);

            if (bill == null && billId.contains("order_")) {
                try {
                    Long oId = Long.parseLong(billId.substring(billId.lastIndexOf('_') + 1));
                    bill = billRepository.findByOrderId(oId).orElse(null);
                    if (bill == null) {
                        bill = generateBillForOrder(oId);
                    }
                } catch (Exception ignored) {}
            }
        }
        if (bill == null) {
            bill = getBillById(billId);
        }

        if (bill.getStatus() == BillStatus.PAID) {
            return bill;
        }
        if (bill.getStatus() == BillStatus.CANCELLED) {
            bill.setStatus(BillStatus.BILL_REQUESTED);
            billRepository.save(bill);
        }

        ProcessPaymentRequestDto payRequest = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .orderId(bill.getOrderId())
                .amount(bill.getGrandTotal())
                .paymentMethod(method)
                .businessId(bill.getBusinessId())
                .branchId(bill.getBranchId())
                .customerName(bill.getCustomerName())
                .build();

        final String targetBillId = bill.getId();
        paymentService.processPayment(payRequest);

        return billRepository.findById(targetBillId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found with ID: " + targetBillId));
    }

    @Override
    @Transactional
    public CafeBill applyDiscount(String billId, BigDecimal discountAmount, String discountReason) {
        CafeBill bill = getBillById(billId);

        if (bill.getStatus() == BillStatus.PAID || bill.getStatus() == BillStatus.CANCELLED) {
            throw new IllegalStateException("Cannot apply discount to finalized bill: " + bill.getBillNumber() + " (status: " + bill.getStatus() + ")");
        }

        CafeOrder order = orderRepository.findById(bill.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + bill.getOrderId()));
        CafeSetting settings = settingService.getSettings(bill.getBusinessId());

        BillingCalculationResult calc = billingCalculationService.calculatePricing(
                order.getItems(),
                discountAmount,
                null,
                bill.getCustomerGstin(),
                settings);

        bill.setSubtotal(calc.getSubtotal());
        bill.setTaxableAmount(calc.getTaxableAmount());
        bill.setGstRate(calc.getGstRate());
        bill.setGstAmount(calc.getGstAmount());
        bill.setCgstRate(calc.getCgstRate());
        bill.setCgstAmount(calc.getCgstAmount());
        bill.setSgstRate(calc.getSgstRate());
        bill.setSgstAmount(calc.getSgstAmount());
        bill.setIgstRate(calc.getIgstRate());
        bill.setIgstAmount(calc.getIgstAmount());
        bill.setServiceChargeRate(calc.getServiceChargeRate());
        bill.setServiceChargeAmount(calc.getServiceChargeAmount());
        bill.setDiscountAmount(calc.getDiscountAmount());
        bill.setDiscountReason(discountReason);
        bill.setRoundOff(calc.getRoundOff());
        bill.setGrandTotal(calc.getGrandTotal());
        CafeBill saved = billRepository.save(bill);

        order.setSubtotal(calc.getSubtotal());
        order.setTaxableAmount(calc.getTaxableAmount());
        order.setTaxAmount(calc.getGstAmount());
        order.setCgstAmount(calc.getCgstAmount());
        order.setSgstAmount(calc.getSgstAmount());
        order.setIgstAmount(calc.getIgstAmount());
        order.setServiceChargeAmount(calc.getServiceChargeAmount());
        order.setDiscountAmount(calc.getDiscountAmount());
        order.setRoundOffAmount(calc.getRoundOff());
        order.setTotalAmount(calc.getGrandTotal());
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);

        notifyBillEvent(saved, "UPDATE");

        return saved;
    }
}

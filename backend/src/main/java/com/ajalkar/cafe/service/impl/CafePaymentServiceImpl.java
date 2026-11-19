package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.*;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.*;
import com.ajalkar.cafe.service.CafePaymentService;
import com.ajalkar.cafe.service.CafeSettingService;
import com.ajalkar.cafe.util.CafeMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@lombok.extern.slf4j.Slf4j
public class CafePaymentServiceImpl implements CafePaymentService {
    
    private final CafePaymentRepository paymentRepository;
    private final CafeBillRepository billRepository;
    private final CafeOrderRepository orderRepository;
    private final CafeTableRepository tableRepository;
    private final CafeSettingService settingService;
    private final CafeKOTRepository kotRepository;
    private final com.ajalkar.cafe.service.CafeBillingCalculationService billingCalculationService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;

    private String resolveBranchName(Long branchId) {
        if (branchId == null || branchRepository == null) return "Main Branch (HQ)";
        return branchRepository.findById(branchId).map(com.ajalkar.cafe.entity.CafeBranch::getBranchName).orElse("Branch #" + branchId);
    }

    private CafePaymentResponseDto mapToDto(CafePayment payment) {
        CafePaymentResponseDto dto = new CafePaymentResponseDto();
        dto.setId(payment.getId());
        dto.setBusinessId(payment.getBusinessId());
        dto.setBranchId(payment.getBranchId() != null ? payment.getBranchId() : 1L);
        dto.setPaymentId(payment.getPaymentId());
        dto.setBillId(payment.getBillId());
        dto.setBillNumber(payment.getBillNumber());
        dto.setOrderId(payment.getOrderId());
        dto.setOrderNumber(payment.getOrderNumber());
        dto.setTableId(payment.getTableId());
        dto.setTableNumber(payment.getTableNumber());
        dto.setCustomerName(payment.getCustomerName());
        dto.setAmount(payment.getAmount());
        dto.setPaymentMethod(payment.getPaymentMethod());
        dto.setTransactionRef(payment.getTransactionRef());
        dto.setStatus(payment.getStatus());
        dto.setCreatedAt(payment.getCreatedAt());
        dto.setCompletedAt(payment.getCompletedAt());
        dto.setNotes(payment.getNotes());
        dto.setTenderedAmount(payment.getTenderedAmount());
        dto.setChangeAmount(payment.getChangeAmount());
        dto.setIdempotencyKey(payment.getIdempotencyKey());
        return dto;
    }

    @Override
    public List<CafePaymentResponseDto> getAllPayments(Long businessId, String status) {
        return getAllPayments(businessId, null, status);
    }

    @Override
    public List<CafePaymentResponseDto> getAllPayments(Long businessId, Long branchId, String status) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        List<CafePayment> payments = paymentRepository.findByBusinessId(bId);
        if (branchId != null) {
            payments = payments.stream()
                    .filter(p -> {
                        Long pBranch = p.getBranchId() != null ? p.getBranchId() : 1L;
                        return pBranch.equals(branchId);
                    })
                    .collect(Collectors.toList());
        }
        if (status != null && !status.isEmpty() && !status.equalsIgnoreCase("ALL")) {
            payments = payments.stream().filter(p -> status.equalsIgnoreCase(p.getStatus())).collect(Collectors.toList());
        }
        return payments.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Override
    public CafePaymentResponseDto getPaymentById(String id) {
        CafePayment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with ID: " + id));
        Long authBizId = com.ajalkar.cafe.security.SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(payment.getBusinessId())) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied: You do not have permission to access this payment");
        }
        return mapToDto(payment);
    }

    @Override
    @Transactional
    public ProcessPaymentResponseDto processPayment(ProcessPaymentRequestDto request) {
        Long authBizId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(request.getBusinessId());

        // 1. Acquire pessimistic write lock on the bill to serialize settlement attempts
        CafeBill bill = billRepository.findByIdAndBusinessIdForUpdate(request.getBillId(), authBizId)
                .or(() -> billRepository.findByBillNumberAndBusinessIdForUpdate(request.getBillId(), authBizId))
                .orElse(null);

        if (bill == null) {
            CafeBill anyBill = billRepository.findById(request.getBillId())
                    .or(() -> billRepository.findByBillNumber(request.getBillId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Bill not found with ID: " + request.getBillId()));
            if (!anyBill.getBusinessId().equals(authBizId)) {
                throw new org.springframework.security.access.AccessDeniedException("Access denied: You do not have permission to process payment for this bill");
            }
            bill = anyBill;
        }

        // 2. Persistent Idempotency Check via idempotencyKey
        String idempotencyKey = request.getIdempotencyKey() != null ? request.getIdempotencyKey().trim() : null;
        if (idempotencyKey != null && !idempotencyKey.isEmpty()) {
            java.util.Optional<CafePayment> existing = paymentRepository.findByBusinessIdAndIdempotencyKey(bill.getBusinessId(), idempotencyKey);
            if (existing.isPresent()) {
                CafePayment existingPayment = existing.get();
                if (!existingPayment.getBillId().equals(bill.getId()) && !existingPayment.getBillNumber().equals(bill.getBillNumber())) {
                    throw new IllegalArgumentException("Idempotency key '" + idempotencyKey + "' was already used for a different bill: " + existingPayment.getBillNumber());
                }

                final Long orderId = bill.getOrderId();
                CafeOrder order = orderId != null ? orderRepository.findById(orderId).orElse(null) : null;
                return ProcessPaymentResponseDto.builder()
                        .payment(mapToDto(existingPayment))
                        .bill(order != null ? CafeMapper.mapToBillDto(bill, order.getItems()) : null)
                        .order(order != null ? CafeMapper.mapToOrderDto(order) : null)
                        .table(null)
                        .status(existingPayment.getStatus())
                        .paymentId(existingPayment.getId())
                        .billId(bill.getId())
                        .build();
            }
        }

        // 3. Status checks
        if (bill.getStatus() == BillStatus.CANCELLED) {
            log.info("Un-cancelling bill {} to allow payment settlement", bill.getBillNumber());
            bill.setStatus(BillStatus.BILL_REQUESTED);
            billRepository.save(bill);
            if (bill.getOrderId() != null) {
                orderRepository.findById(bill.getOrderId()).ifPresent(ord -> {
                    if (ord.getStatus() == OrderStatus.CANCELLED) {
                        ord.setStatus(OrderStatus.BILL_REQUESTED);
                        orderRepository.save(ord);
                    }
                });
            }
        }

        if (bill.getStatus() == BillStatus.PAID) {
            // Reject attempts to alter finalized discounts on already-settled bills
            if (request.getDiscountAmount() != null && bill.getDiscountAmount() != null
                    && request.getDiscountAmount().compareTo(bill.getDiscountAmount()) != 0) {
                throw new IllegalStateException("Cannot alter discount on an already finalized and paid bill: " + bill.getBillNumber());
            }

            // Return existing payment receipt safely and idempotently
            CafePayment existingPayment = null;
            if (bill.getPaymentId() != null) {
                existingPayment = paymentRepository.findById(bill.getPaymentId()).orElse(null);
            }
            if (existingPayment == null) {
                existingPayment = paymentRepository.findByBillIdAndStatus(bill.getId(), "SUCCESS").orElse(null);
            }

            final Long orderId = bill.getOrderId();
            CafeOrder order = orderId != null ? orderRepository.findById(orderId).orElse(null) : null;

            return ProcessPaymentResponseDto.builder()
                    .payment(existingPayment != null ? mapToDto(existingPayment) : null)
                    .bill(order != null ? CafeMapper.mapToBillDto(bill, order.getItems()) : null)
                    .order(order != null ? CafeMapper.mapToOrderDto(order) : null)
                    .table(null)
                    .status("SUCCESS")
                    .paymentId(bill.getPaymentId())
                    .billId(bill.getId())
                    .build();
        }

        final Long orderId = bill.getOrderId();
        CafeOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + orderId));

        // 4. Apply discount if supplied with payment request using authoritative calculation
        if (request.getDiscountAmount() != null && request.getDiscountAmount().compareTo(BigDecimal.ZERO) >= 0) {
            CafeSetting settings = settingService.getSettings(order.getBusinessId() != null ? order.getBusinessId() : 1L);
            com.ajalkar.cafe.dto.BillingCalculationResult calc = billingCalculationService.calculatePricing(
                    order.getItems(),
                    request.getDiscountAmount(),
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
            bill.setRoundOff(calc.getRoundOff());
            bill.setGrandTotal(calc.getGrandTotal());
            billRepository.save(bill);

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
        }

        // 5. Authoritative amount and cash validation
        BigDecimal amount = request.getAmount();
        if (amount == null) {
            amount = bill.getGrandTotal();
        } else if (bill.getGrandTotal().subtract(amount).abs().compareTo(BigDecimal.valueOf(0.01)) > 0) {
            throw new IllegalArgumentException("Payment amount (" + amount + ") does not match bill grand total (" + bill.getGrandTotal() + ")");
        }

        BigDecimal changeAmount = null;
        BigDecimal tendered = request.getTenderedAmount();
        if (request.getPaymentMethod() == PaymentMethod.CASH) {
            if (tendered != null && tendered.compareTo(bill.getGrandTotal()) < 0) {
                throw new IllegalArgumentException("Cash tendered (" + tendered + ") must be at least the bill grand total (" + bill.getGrandTotal() + ")");
            }
            if (tendered != null) {
                changeAmount = tendered.subtract(amount).max(BigDecimal.ZERO);
            }
        }

        // 6. Verify method against settings
        CafeSetting settings = settingService.getSettings(order.getBusinessId() != null ? order.getBusinessId() : 1L);
        boolean methodAllowed = true;
        if (request.getPaymentMethod() == PaymentMethod.CASH && settings.getCashEnabled() != null && !settings.getCashEnabled()) methodAllowed = false;
        if (request.getPaymentMethod() == PaymentMethod.UPI && settings.getUpiEnabled() != null && !settings.getUpiEnabled()) methodAllowed = false;
        if (request.getPaymentMethod() == PaymentMethod.CARD && settings.getCardEnabled() != null && !settings.getCardEnabled()) methodAllowed = false;
        if (request.getPaymentMethod() == PaymentMethod.WALLET && settings.getWalletEnabled() != null && !settings.getWalletEnabled()) methodAllowed = false;

        if (!methodAllowed) {
            throw new IllegalArgumentException(request.getPaymentMethod() + " payments are disabled in Cafe Settings");
        }

        String payId = "PAY-" + System.currentTimeMillis();
        String txRef = request.getTransactionRef() != null && !request.getTransactionRef().trim().isEmpty()
                ? request.getTransactionRef().trim()
                : request.getPaymentMethod().name() + "-" + (System.currentTimeMillis() % 10000000L);

        LocalDateTime now = LocalDateTime.now();

        Long effBranchId = request.getBranchId() != null
                ? request.getBranchId()
                : (bill.getBranchId() != null ? bill.getBranchId() : (order.getBranchId() != null ? order.getBranchId() : 1L));

        CafePayment payment = CafePayment.builder()
                .id(payId)
                .paymentId(payId)
                .businessId(bill.getBusinessId())
                .branchId(effBranchId)
                .idempotencyKey(idempotencyKey)
                .billId(bill.getId())
                .billNumber(bill.getBillNumber())
                .orderId(order.getId())
                .orderNumber(order.getOrderNumber())
                .tableId(order.getTableId())
                .tableNumber(order.getTableNumber())
                .customerName(request.getCustomerName() != null ? request.getCustomerName() : bill.getCustomerName())
                .amount(amount)
                .paymentMethod(request.getPaymentMethod())
                .transactionRef(txRef)
                .status("SUCCESS")
                .createdAt(now)
                .completedAt(now)
                .tenderedAmount(tendered)
                .changeAmount(changeAmount)
                .notes(request.getNotes())
                .build();

        CafePayment savedPayment;
        try {
            savedPayment = paymentRepository.save(payment);
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            if (idempotencyKey != null) {
                java.util.Optional<CafePayment> existing = paymentRepository.findByBusinessIdAndIdempotencyKey(bill.getBusinessId(), idempotencyKey);
                if (existing.isPresent()) {
                    savedPayment = existing.get();
                } else {
                    throw ex;
                }
            } else {
                throw ex;
            }
        }

        bill.setStatus(BillStatus.PAID);
        bill.setPaidAt(now);
        bill.setPaymentId(payId);
        bill.setPaymentMethod(request.getPaymentMethod());
        bill.setBranchId(effBranchId);
        CafeBill savedBill = billRepository.save(bill);

        if (realTimeSyncService != null) {
            try {
                String bName = resolveBranchName(effBranchId);
                realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                        .eventType("PAYMENT_RECORDED")
                        .businessId(savedPayment.getBusinessId())
                        .branchId(effBranchId)
                        .branchName(bName)
                        .entityId(savedPayment.getPaymentId())
                        .action("CREATE")
                        .timestamp(System.currentTimeMillis())
                        .message("Payment of ₹" + savedPayment.getAmount() + " received via " + savedPayment.getPaymentMethod() + " at " + bName)
                        .payload(mapToDto(savedPayment))
                        .build());
                realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                        .eventType("BILL_UPDATED")
                        .businessId(savedBill.getBusinessId())
                        .branchId(effBranchId)
                        .branchName(bName)
                        .entityId(savedBill.getBillNumber() != null ? savedBill.getBillNumber() : savedBill.getId())
                        .action("UPDATE")
                        .timestamp(System.currentTimeMillis())
                        .message("Bill " + savedBill.getBillNumber() + " marked PAID at " + bName)
                        .payload(savedBill)
                        .build());
            } catch (Exception ignored) {}
        }

        order.setStatus(OrderStatus.COMPLETED);
        order.setPaymentMethod(request.getPaymentMethod());
        order.setUpdatedAt(now);
        order.setBranchId(effBranchId);
        if (order.getItems() != null) {
            for (CafeOrderItem oi : order.getItems()) {
                oi.setStatus(OrderItemStatus.SERVED);
            }
        }
        CafeOrder savedOrder = orderRepository.save(order);

        // For Dine-in meals, payment closes KOTs. For Takeaway/Delivery, food may still be preparing
        if (order.getOrderType() == OrderType.DINE_IN) {
            List<CafeKOT> linkedKots = kotRepository.findByOrderId(order.getId());
            for (CafeKOT kot : linkedKots) {
                kot.setStatus(KotStatus.SERVED);
                if (kot.getServedAt() == null) {
                    kot.setServedAt(now);
                }
                kotRepository.save(kot);
            }
        }

        CafeTable updatedTable = null;
        CafeTable table = null;
        if (order.getTableId() != null) {
            table = tableRepository.findById(order.getTableId()).orElse(null);
        }
        if (table == null && order.getOrderNumber() != null) {
            table = tableRepository.findByBusinessId(order.getBusinessId()).stream()
                    .filter(t -> order.getOrderNumber().equals(t.getCurrentOrderNumber()) || (order.getId() != null && order.getId().equals(t.getCurrentOrderId())))
                    .findFirst().orElse(null);
        }
        if (table == null && order.getTableNumber() != null) {
            table = tableRepository.findByBusinessId(order.getBusinessId()).stream()
                    .filter(t -> order.getTableNumber().equalsIgnoreCase(t.getTableNumber()))
                    .findFirst().orElse(null);
        }
        if (table != null) {
            boolean autoFree = request.getAutoFreeTable() == null || Boolean.TRUE.equals(request.getAutoFreeTable());
            if (autoFree) {
                table.setStatus(TableStatus.AVAILABLE);
                table.setCurrentOrderId(null);
                table.setCurrentOrderNumber(null);
                table.setNote(null);
                table.setGuests(null);
                table.setTime(null);
            } else {
                table.setStatus(TableStatus.CLEANING);
                table.setCurrentOrderId(null);
                table.setCurrentOrderNumber(null);
                table.setNote("Cleaning in progress");
                table.setTime(null);
            }
            updatedTable = tableRepository.save(table);
        }

        if (realTimeSyncService != null) {
            try {
                String bName = resolveBranchName(effBranchId);
                realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                        .eventType("PAYMENT_RECORDED")
                        .businessId(savedPayment.getBusinessId())
                        .branchId(effBranchId)
                        .branchName(bName)
                        .entityId(String.valueOf(savedPayment.getId()))
                        .action("CREATE")
                        .timestamp(System.currentTimeMillis())
                        .message("Payment of ₹" + savedPayment.getAmount() + " (" + savedPayment.getPaymentMethod() + ") settled at " + bName)
                        .payload(mapToDto(savedPayment))
                        .build());

                realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                        .eventType("BILL_UPDATED")
                        .businessId(savedBill.getBusinessId())
                        .branchId(effBranchId)
                        .branchName(bName)
                        .entityId(savedBill.getBillNumber() != null ? savedBill.getBillNumber() : savedBill.getId())
                        .action("UPDATE")
                        .timestamp(System.currentTimeMillis())
                        .message("Bill " + savedBill.getBillNumber() + " paid and closed at " + bName)
                        .payload(CafeMapper.mapToBillDto(savedBill, savedOrder.getItems()))
                        .build());

                realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                        .eventType("ORDER_UPDATED")
                        .businessId(savedOrder.getBusinessId())
                        .branchId(effBranchId)
                        .branchName(bName)
                        .entityId(String.valueOf(savedOrder.getId()))
                        .action("UPDATE")
                        .timestamp(System.currentTimeMillis())
                        .message("Order " + savedOrder.getOrderNumber() + " completed after payment")
                        .payload(CafeMapper.mapToOrderDto(savedOrder))
                        .build());
                if (updatedTable != null) {
                    realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                            .eventType("TABLE_UPDATED")
                            .businessId(updatedTable.getBusinessId())
                            .branchId(effBranchId)
                            .branchName(bName)
                            .entityId(String.valueOf(updatedTable.getId()))
                            .action("UPDATE")
                            .timestamp(System.currentTimeMillis())
                            .message("Table " + updatedTable.getTableNumber() + " is now " + updatedTable.getStatus())
                            .payload(updatedTable)
                            .build());
                }
            } catch (Exception ignored) {}
        }

        return ProcessPaymentResponseDto.builder()
                .payment(mapToDto(savedPayment))
                .bill(CafeMapper.mapToBillDto(savedBill, savedOrder.getItems()))
                .order(CafeMapper.mapToOrderDto(savedOrder))
                .table(updatedTable)
                .status("SUCCESS")
                .paymentId(payId)
                .billId(bill.getId())
                .build();
    }
}

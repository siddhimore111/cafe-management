package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafeReceiptPreviewDto;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.service.CafeReceiptService;
import com.ajalkar.cafe.dto.CafeBillResponseDto;
import com.ajalkar.cafe.dto.GenerateBillRequestDto;
import com.ajalkar.cafe.dto.RequestBillRequestDto;
import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.service.CafeBillService;
import com.ajalkar.cafe.util.CafeMapper;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/cafe/bills")
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER', 'WAITER')")
public class CafeBillController {

    private final CafeBillService billService;
    private final CafeOrderRepository orderRepository;
    private final CafeReceiptService receiptService;

    public CafeBillController(CafeBillService billService, CafeOrderRepository orderRepository, CafeReceiptService receiptService) {
        this.billService = billService;
        this.orderRepository = orderRepository;
        this.receiptService = receiptService;
    }

    @Transactional(readOnly = true)
    public CafeBillResponseDto toResponseDto(CafeBill bill) {
        if (bill == null) return null;
        List<CafeOrderItem> items = Collections.emptyList();
        try {
            if (bill.getOrderId() != null) {
                CafeOrder order = orderRepository.findById(bill.getOrderId()).orElse(null);
                if (order != null && order.getItems() != null) {
                    order.getItems().size();
                    items = new ArrayList<>(order.getItems());
                }
            }
        } catch (Exception ignored) {
            items = Collections.emptyList();
        }
        return CafeMapper.mapToBillDto(bill, items);
    }

    @Transactional(readOnly = true)
    @GetMapping
    public ResponseEntity<List<CafeBillResponseDto>> getAllBills(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String status) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = SecurityUtils.resolveEffectiveBranchId(branchId);
        List<CafeBill> bills = billService.getAllBills(bId, effBranchId, status);
        if (bills == null || bills.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        List<CafeBillResponseDto> result = new ArrayList<>();
        for (CafeBill b : bills) {
            result.add(toResponseDto(b));
        }

        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CafeBillResponseDto> getBillById(@PathVariable String id) {
        try {
            return ResponseEntity.ok(toResponseDto(billService.getBillById(id)));
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<CafeBillResponseDto> getBillByOrderId(@PathVariable Long orderId) {
        try {
            return ResponseEntity.ok(toResponseDto(billService.getBillByOrderId(orderId)));
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }

    @Transactional
    @PostMapping("/request")
    public ResponseEntity<CafeBillResponseDto> requestBill(@RequestBody RequestBillRequestDto request) {
        return ResponseEntity.ok(toResponseDto(billService.requestBill(request)));
    }

    @Transactional
    @PostMapping("/generate")
    public ResponseEntity<CafeBillResponseDto> generateBill(@Valid @RequestBody GenerateBillRequestDto request) {
        return ResponseEntity.ok(toResponseDto(billService.generateBillForOrder(request.getOrderId())));
    }

    @PostMapping("/{id}/discount")
    public ResponseEntity<CafeBillResponseDto> applyDiscount(
            @PathVariable String id,
            @RequestBody Map<String, Object> body) {
        java.math.BigDecimal discountAmount = body.get("discountAmount") != null
                ? new java.math.BigDecimal(body.get("discountAmount").toString())
                : java.math.BigDecimal.ZERO;
        String discountReason = body.get("discountReason") != null ? body.get("discountReason").toString() : null;
        return ResponseEntity.ok(toResponseDto(billService.applyDiscount(id, discountAmount, discountReason)));
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<CafeBillResponseDto> payBill(@PathVariable String id, @RequestBody Map<String, String> request) {
        PaymentMethod method = PaymentMethod.valueOf(request.get("paymentMethod").toUpperCase());
        return ResponseEntity.ok(toResponseDto(billService.payBill(id, method)));
    }

    @GetMapping("/{id}/receipt")
    public ResponseEntity<CafeReceiptPreviewDto> getBillReceipt(
            @PathVariable String id,
            @RequestParam(required = false, defaultValue = "80mm") String paperWidth) {
        try {
            return ResponseEntity.ok(receiptService.getReceiptForBill(id, paperWidth));
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }

    @GetMapping("/order/{orderId}/receipt")
    public ResponseEntity<CafeReceiptPreviewDto> getOrderReceipt(
            @PathVariable Long orderId,
            @RequestParam(required = false, defaultValue = "80mm") String paperWidth) {
        try {
            return ResponseEntity.ok(receiptService.getReceiptForOrder(orderId, paperWidth));
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }
}

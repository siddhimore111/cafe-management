package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafePaymentResponseDto;
import com.ajalkar.cafe.dto.ProcessPaymentRequestDto;
import com.ajalkar.cafe.dto.ProcessPaymentResponseDto;
import com.ajalkar.cafe.service.CafePaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cafe/payments")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER', 'USER')")
public class CafePaymentController {

    private final CafePaymentService paymentService;

    @GetMapping
    public ResponseEntity<List<CafePaymentResponseDto>> getAllPayments(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String status) {
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(branchId);
        return ResponseEntity.ok(paymentService.getAllPayments(businessId, effBranchId, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CafePaymentResponseDto> getPaymentById(@PathVariable String id) {
        try {
            return ResponseEntity.ok(paymentService.getPaymentById(id));
        } catch (org.springframework.security.access.AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }

    @PostMapping("/process")
    public ResponseEntity<ProcessPaymentResponseDto> processPayment(@Valid @RequestBody ProcessPaymentRequestDto request) {
        return ResponseEntity.ok(paymentService.processPayment(request));
    }
}

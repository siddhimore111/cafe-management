package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.entity.CafeGstRate;
import com.ajalkar.cafe.entity.CafeHsnCode;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.CafeGstRateRepository;
import com.ajalkar.cafe.repository.CafeHsnCodeRepository;
import com.ajalkar.cafe.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@RestController
@RequestMapping("/api/cafe/gst")
@RequiredArgsConstructor
public class CafeGstController {

    private final CafeGstRateRepository gstRateRepository;
    private final CafeHsnCodeRepository hsnCodeRepository;

    @GetMapping("/tax-rates")
    public ResponseEntity<List<CafeGstRate>> getTaxRates(@RequestParam(required = false) Long businessId) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        List<CafeGstRate> rates = gstRateRepository.findByBusinessId(bId);
        return ResponseEntity.ok(rates);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    @PostMapping("/tax-rates")
    public ResponseEntity<CafeGstRate> saveTaxRate(@RequestBody CafeGstRate rate) {
        Long bId = SecurityUtils.validateAndGetBusinessId(rate.getBusinessId());
        rate.setBusinessId(bId);
        if (rate.getRatePercentage() != null) {
            BigDecimal half = rate.getRatePercentage().divide(new BigDecimal("2.00"), 2, RoundingMode.HALF_UP);
            rate.setCgstPercentage(half);
            rate.setSgstPercentage(half);
            rate.setIgstPercentage(rate.getRatePercentage());
        }
        if (Boolean.TRUE.equals(rate.getIsDefault())) {
            List<CafeGstRate> existing = gstRateRepository.findByBusinessId(bId);
            for (CafeGstRate r : existing) {
                if (!r.getId().equals(rate.getId()) && Boolean.TRUE.equals(r.getIsDefault())) {
                    r.setIsDefault(false);
                    gstRateRepository.save(r);
                }
            }
        }
        return ResponseEntity.ok(gstRateRepository.save(rate));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    @DeleteMapping("/tax-rates/{id}")
    public ResponseEntity<Void> deleteTaxRate(@PathVariable Long id) {
        CafeGstRate rate = gstRateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("GST rate not found"));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(rate.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this tax rate");
        }
        gstRateRepository.delete(rate);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/hsn-codes")
    public ResponseEntity<List<CafeHsnCode>> getHsnCodes(@RequestParam(required = false) Long businessId) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        List<CafeHsnCode> codes = hsnCodeRepository.findByBusinessId(bId);
        return ResponseEntity.ok(codes);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    @PostMapping("/hsn-codes")
    public ResponseEntity<CafeHsnCode> saveHsnCode(@RequestBody CafeHsnCode code) {
        Long bId = SecurityUtils.validateAndGetBusinessId(code.getBusinessId());
        code.setBusinessId(bId);
        return ResponseEntity.ok(hsnCodeRepository.save(code));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    @DeleteMapping("/hsn-codes/{id}")
    public ResponseEntity<Void> deleteHsnCode(@PathVariable Long id) {
        CafeHsnCode code = hsnCodeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("HSN code not found"));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(code.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this HSN code");
        }
        hsnCodeRepository.delete(code);
        return ResponseEntity.noContent().build();
    }
}

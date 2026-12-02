package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafeReceiptPreviewDto;
import com.ajalkar.cafe.dto.CafeSettingRequestDto;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.service.CafeReceiptService;
import com.ajalkar.cafe.service.CafeSettingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cafe/settings")
public class CafeSettingController {

    private final CafeSettingService settingService;
    private final CafeReceiptService receiptService;

    public CafeSettingController(CafeSettingService settingService, CafeReceiptService receiptService) {
        this.settingService = settingService;
        this.receiptService = receiptService;
    }

    @GetMapping
    public ResponseEntity<CafeSetting> getSettings(@RequestParam(required = false) Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return ResponseEntity.ok(settingService.getSettings(bId));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'USER')")
    @PutMapping
    public ResponseEntity<CafeSetting> updateSettings(
            @RequestParam(required = false) Long businessId,
            @Valid @RequestBody CafeSettingRequestDto request) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return ResponseEntity.ok(settingService.updateSettings(bId, request));
    }

    @GetMapping("/receipt-preview")
    public ResponseEntity<CafeReceiptPreviewDto> getReceiptPreview(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "80mm") String paperWidth,
            @RequestParam(required = false, defaultValue = "DINE_IN") String orderType) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return ResponseEntity.ok(receiptService.getSampleReceiptPreview(bId, paperWidth, orderType));
    }

    @PostMapping("/receipt-preview")
    public ResponseEntity<CafeReceiptPreviewDto> getDraftReceiptPreview(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "80mm") String paperWidth,
            @RequestParam(required = false, defaultValue = "DINE_IN") String orderType,
            @RequestBody(required = false) CafeSettingRequestDto draft) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return ResponseEntity.ok(receiptService.getDraftReceiptPreview(bId, paperWidth, orderType, draft));
    }

    @PostMapping("/reset")
    public ResponseEntity<String> resetAllData() {
        return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN).body("Database reset is disabled for safety.");
    }
}

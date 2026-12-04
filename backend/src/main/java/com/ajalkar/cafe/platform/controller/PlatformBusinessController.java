package com.ajalkar.cafe.platform.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.platform.dto.PlatformBusinessDto;
import com.ajalkar.cafe.platform.service.PlatformBusinessService;
import com.ajalkar.cafe.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/superadmin/businesses")
@RequiredArgsConstructor
@Tag(name = "Super Admin - Business Management", description = "Centralized tenant business provisioning, details, status control, and export")
public class PlatformBusinessController {

    private final PlatformBusinessService businessService;

    @GetMapping
    @Operation(summary = "List businesses with search, filters, and pagination")
    public ResponseEntity<ApiResponse<Page<PlatformBusinessDto.BusinessSummary>>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String businessType,
            @RequestParam(required = false) String subscriptionStatus,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Businesses fetched", businessService.listBusinesses(search, status, businessType, subscriptionStatus, page, size)));
    }

    @PostMapping
    @Operation(summary = "Register a new business with owner user, HQ branch, and initial subscription")
    public ResponseEntity<ApiResponse<PlatformBusinessDto.BusinessDetail>> create(
            @Valid @RequestBody PlatformBusinessDto.CreateRequest request
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Business registered successfully", businessService.createBusiness(request)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get 360-degree details of a business")
    public ResponseEntity<ApiResponse<PlatformBusinessDto.BusinessDetail>> detail(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Business detail fetched", businessService.getBusinessDetail(id)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update business details")
    public ResponseEntity<ApiResponse<PlatformBusinessDto.BusinessDetail>> update(
            @PathVariable Long id,
            @RequestBody PlatformBusinessDto.UpdateRequest request
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Business updated", businessService.updateBusiness(id, request)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Activate, deactivate, suspend, reactivate, or archive a business")
    public ResponseEntity<ApiResponse<PlatformBusinessDto.BusinessSummary>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody PlatformBusinessDto.StatusRequest request
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Business status updated", businessService.updateBusinessStatus(id, request)));
    }

    @GetMapping("/export")
    @Operation(summary = "Export filtered businesses to CSV")
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status
    ) {
        String csv = businessService.exportBusinessesCsv(search, status);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=businesses.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
}

package com.ajalkar.cafe.platform.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.platform.dto.PlatformBranchDto;
import com.ajalkar.cafe.platform.service.PlatformBranchService;
import com.ajalkar.cafe.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/superadmin/branches")
@RequiredArgsConstructor
@Tag(name = "Super Admin - Branch Management", description = "Centralized branch creation, status control, admin assignment, and branch subscription provisioning")
public class PlatformBranchController {

    private final PlatformBranchService branchService;

    @GetMapping
    @Operation(summary = "List branches across businesses with filters and pagination")
    public ResponseEntity<ApiResponse<Page<PlatformBranchDto.BranchSummary>>> list(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Branches fetched", branchService.listBranches(businessId, search, status, page, size)));
    }

    @PostMapping
    @Operation(summary = "Create a branch under a business with independent subscription record")
    public ResponseEntity<ApiResponse<PlatformBranchDto.BranchSummary>> create(
            @Valid @RequestBody PlatformBranchDto.CreateRequest request
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Branch created", branchService.createBranch(request)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update branch details or assign branch admin")
    public ResponseEntity<ApiResponse<PlatformBranchDto.BranchSummary>> update(
            @PathVariable Long id,
            @RequestBody PlatformBranchDto.UpdateRequest request
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Branch updated", branchService.updateBranch(id, request)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Activate, deactivate, or suspend a branch")
    public ResponseEntity<ApiResponse<PlatformBranchDto.BranchSummary>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody PlatformBranchDto.StatusRequest request
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Branch status updated", branchService.updateBranchStatus(id, request)));
    }

    @PostMapping("/{id}/assign-users")
    @Operation(summary = "Assign users and optional branch admin to a branch")
    public ResponseEntity<ApiResponse<Void>> assignUsers(
            @PathVariable Long id,
            @Valid @RequestBody PlatformBranchDto.AssignUsersRequest request
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        branchService.assignUsers(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Users assigned to branch", null));
    }
}

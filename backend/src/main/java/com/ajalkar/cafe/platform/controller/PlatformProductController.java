package com.ajalkar.cafe.platform.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.platform.dto.PlatformProductDto;
import com.ajalkar.cafe.platform.entity.PlanFeature;
import com.ajalkar.cafe.platform.entity.UserModulePermission;
import com.ajalkar.cafe.platform.service.EntitlementService;
import com.ajalkar.cafe.platform.service.PlatformProductService;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@Tag(name = "Super Admin - Product & Module Permission Management", description = "Cafe product catalog, module toggles, plan features, and API entitlements")
public class PlatformProductController {

    private final PlatformProductService productService;
    private final EntitlementService entitlementService;

    @GetMapping("/api/superadmin/products")
    @Operation(summary = "List software products and aggregate usage/revenue")
    public ResponseEntity<ApiResponse<List<PlatformProductDto.ProductSummary>>> listProducts() {
        return ResponseEntity.ok(ApiResponse.ok("Products fetched", productService.listProducts()));
    }

    @GetMapping("/api/superadmin/products/{id}")
    public ResponseEntity<ApiResponse<PlatformProductDto.ProductSummary>> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Product fetched", productService.getProduct(id)));
    }

    @PutMapping("/api/superadmin/products/{id}")
    public ResponseEntity<ApiResponse<PlatformProductDto.ProductSummary>> updateProduct(
            @PathVariable Long id,
            @RequestBody PlatformProductDto.UpdateProductRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Product updated", productService.updateProduct(id, req)));
    }

    @PatchMapping("/api/superadmin/products/{id}/status")
    public ResponseEntity<ApiResponse<PlatformProductDto.ProductSummary>> updateProductStatus(
            @PathVariable Long id,
            @RequestParam String status
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Product status updated", productService.updateProductStatus(id, status)));
    }

    @GetMapping("/api/superadmin/products/{id}/businesses")
    public ResponseEntity<ApiResponse<List<PlatformProductDto.ProductBusinessRow>>> getProductBusinesses(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Product businesses fetched", productService.listProductBusinesses(id)));
    }

    @PostMapping("/api/superadmin/products/{id}/assign-business")
    public ResponseEntity<ApiResponse<Void>> assignToBusiness(
            @PathVariable Long id,
            @RequestBody PlatformProductDto.AssignBusinessRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        productService.assignToBusiness(id, req);
        return ResponseEntity.ok(ApiResponse.ok("Product assigned to business", null));
    }

    @GetMapping("/api/superadmin/products/{id}/modules")
    public ResponseEntity<ApiResponse<List<PlatformProductDto.ModuleItem>>> getModules(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Product modules fetched", productService.listModules(id)));
    }

    @PutMapping("/api/superadmin/products/{id}/modules")
    public ResponseEntity<ApiResponse<List<PlatformProductDto.ModuleItem>>> updateModules(
            @PathVariable Long id,
            @RequestBody List<PlatformProductDto.ModuleToggleRequest> updates
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Modules updated", productService.updateModules(id, updates)));
    }

    @GetMapping("/api/superadmin/plans/{planId}/modules")
    public ResponseEntity<ApiResponse<List<PlanFeature>>> getPlanModules(@PathVariable Long planId) {
        return ResponseEntity.ok(ApiResponse.ok("Plan modules fetched", productService.getPlanModules(planId)));
    }

    @PutMapping("/api/superadmin/plans/{planId}/modules")
    public ResponseEntity<ApiResponse<List<PlanFeature>>> updatePlanModules(
            @PathVariable Long planId,
            @RequestBody List<PlatformProductDto.PlanModuleAssignment> assignments
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Plan modules updated", productService.updatePlanModules(planId, assignments)));
    }

    @PutMapping("/api/superadmin/permissions/branch/{branchId}")
    public ResponseEntity<ApiResponse<Void>> updateBranchModules(
            @PathVariable Long branchId,
            @RequestBody Map<String, Boolean> overrides
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        productService.updateBranchModuleOverrides(branchId, overrides);
        return ResponseEntity.ok(ApiResponse.ok("Branch module permissions updated", null));
    }

    @GetMapping("/api/superadmin/permissions/user/{userId}")
    public ResponseEntity<ApiResponse<List<UserModulePermission>>> getUserPermissions(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("User permissions fetched", productService.getUserModulePermissions(userId)));
    }

    @PutMapping("/api/superadmin/permissions/user/{userId}")
    public ResponseEntity<ApiResponse<List<UserModulePermission>>> updateUserPermissions(
            @PathVariable Long userId,
            @RequestBody PlatformProductDto.UserModulePermissionRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("User permissions updated", productService.updateUserModulePermissions(userId, req)));
    }

    @GetMapping("/api/owner/entitlements")
    @Operation(summary = "Resolve live product, subscription, and module entitlements for authenticated tenant")
    public ResponseEntity<ApiResponse<PlatformProductDto.EntitlementResponse>> getTenantEntitlements(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId
    ) {
        Long effBiz = SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranch = SecurityUtils.resolveEffectiveBranchId(branchId);
        CafeUserPrincipal user = SecurityUtils.getCurrentUser();
        return ResponseEntity.ok(ApiResponse.ok("Entitlements fetched",
                entitlementService.resolveEntitlement(effBiz, effBranch, user != null ? user.getId() : null)));
    }
}

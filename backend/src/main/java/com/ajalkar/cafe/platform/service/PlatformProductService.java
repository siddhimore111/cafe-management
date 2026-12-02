package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformProductDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
public class PlatformProductService {

    private final ProductRepository productRepository;
    private final ProductModuleRepository moduleRepository;
    private final BusinessProductRepository businessProductRepository;
    private final BranchProductRepository branchProductRepository;
    private final SubscriptionPlanRepository planRepository;
    private final PlanFeatureRepository planFeatureRepository;
    private final PlatformPaymentRepository paymentRepository;
    private final UserModulePermissionRepository userModulePermissionRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<PlatformProductDto.ProductSummary> listProducts() {
        return productRepository.findAll().stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public PlatformProductDto.ProductSummary getProduct(Long id) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        return toSummary(p);
    }

    @Transactional
    public PlatformProductDto.ProductSummary updateProduct(Long id, PlatformProductDto.UpdateProductRequest req) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        if (req.getName() != null && !req.getName().isBlank()) p.setName(req.getName().trim());
        if (req.getDescription() != null) p.setDescription(req.getDescription().trim());
        if (req.getVersion() != null && !req.getVersion().isBlank()) p.setVersion(req.getVersion().trim());
        if (req.getDefaultUserLimit() != null) p.setDefaultUserLimit(req.getDefaultUserLimit());
        if (req.getDefaultBranchLimit() != null) p.setDefaultBranchLimit(req.getDefaultBranchLimit());
        if (req.getSettingsJson() != null) p.setSettingsJson(req.getSettingsJson());
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        p.setUpdatedBy(actor != null ? actor.getId() : null);
        p = productRepository.save(p);

        auditLogService.record("PRODUCT", "PRODUCT_UPDATED", "PRODUCT", String.valueOf(id),
                null, null, p.getCode(), null, p.getName(), "SUCCESS");
        return toSummary(p);
    }

    @Transactional
    public PlatformProductDto.ProductSummary updateProductStatus(Long id, String status) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        String oldStatus = p.getStatus();
        String nextStatus = "DISABLED".equalsIgnoreCase(status) ? "DISABLED" : "ACTIVE";
        p.setStatus(nextStatus);
        p.setActive("ACTIVE".equals(nextStatus));
        p = productRepository.save(p);

        auditLogService.record("PRODUCT", "PRODUCT_STATUS_CHANGED", "PRODUCT", String.valueOf(id),
                null, null, p.getCode(), oldStatus, nextStatus, "SUCCESS");
        return toSummary(p);
    }

    @Transactional
    public void assignToBusiness(Long productId, PlatformProductDto.AssignBusinessRequest req) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        CafeBusiness biz = businessRepository.findById(req.getBusinessId())
                .orElseThrow(() -> new ResourceNotFoundException("Business not found"));

        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        BusinessProduct bp = businessProductRepository.findByBusinessIdAndProductId(biz.getId(), productId)
                .orElse(BusinessProduct.builder().businessId(biz.getId()).productId(productId).build());
        String nextStatus = req.getStatus() != null ? req.getStatus().toUpperCase() : "ACTIVE";
        bp.setStatus(nextStatus);
        if ("ACTIVE".equals(nextStatus)) {
            bp.setActivatedAt(nowUtc);
            bp.setDisabledAt(null);
        } else {
            bp.setDisabledAt(nowUtc);
        }
        businessProductRepository.save(bp);

        for (CafeBranch br : branchRepository.findByBusinessId(biz.getId())) {
            BranchProduct brp = branchProductRepository.findByBranchIdAndProductId(br.getId(), productId)
                    .orElse(BranchProduct.builder().businessId(biz.getId()).branchId(br.getId()).productId(productId).build());
            brp.setStatus(nextStatus);
            branchProductRepository.save(brp);
        }

        auditLogService.record("PRODUCT", "PRODUCT_BUSINESS_ASSIGNED", "BUSINESS_PRODUCT", String.valueOf(biz.getId()),
                biz.getId(), null, product.getCode(), null, nextStatus, "SUCCESS");
    }

    @Transactional(readOnly = true)
    public List<PlatformProductDto.ProductBusinessRow> listProductBusinesses(Long productId) {
        List<BusinessProduct> bps = businessProductRepository.findByProductId(productId);
        List<PlatformProductDto.ProductBusinessRow> rows = new ArrayList<>();
        for (BusinessProduct bp : bps) {
            businessRepository.findById(bp.getBusinessId()).ifPresent(biz -> rows.add(
                    PlatformProductDto.ProductBusinessRow.builder()
                            .businessId(biz.getId())
                            .businessName(biz.getBusinessName())
                            .ownerName(biz.getOwnerName())
                            .status(biz.getStatus())
                            .productStatus(bp.getStatus())
                            .activatedAt(bp.getActivatedAt())
                            .branchCount(branchRepository.countByBusinessId(biz.getId()))
                            .build()
            ));
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public List<PlatformProductDto.ModuleItem> listModules(Long productId) {
        return moduleRepository.findByProductIdOrderByDisplayOrderAsc(productId).stream()
                .map(this::toModuleDto)
                .toList();
    }

    @Transactional
    public List<PlatformProductDto.ModuleItem> updateModules(Long productId, List<PlatformProductDto.ModuleToggleRequest> updates) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        for (PlatformProductDto.ModuleToggleRequest u : updates) {
            if (u.getModuleId() == null) continue;
            moduleRepository.findById(u.getModuleId()).ifPresent(m -> {
                if (productId.equals(m.getProductId())) {
                    if (u.getModuleName() != null && !u.getModuleName().isBlank()) m.setModuleName(u.getModuleName().trim());
                    if (u.getDescription() != null) m.setDescription(u.getDescription().trim());
                    if (u.getActive() != null) m.setActive(u.getActive());
                    moduleRepository.save(m);
                }
            });
        }
        auditLogService.record("MODULE", "PRODUCT_MODULES_UPDATED", "PRODUCT", String.valueOf(productId),
                null, null, product.getCode(), null, updates.size() + " modules updated", "SUCCESS");
        return listModules(productId);
    }

    @Transactional(readOnly = true)
    public List<PlanFeature> getPlanModules(Long planId) {
        return planFeatureRepository.findByPlanId(planId);
    }

    @Transactional
    public List<PlanFeature> updatePlanModules(Long planId, List<PlatformProductDto.PlanModuleAssignment> assignments) {
        SubscriptionPlan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));
        planFeatureRepository.deleteByPlanId(planId);
        for (PlatformProductDto.PlanModuleAssignment a : assignments) {
            if (Boolean.FALSE.equals(a.getActive())) continue;
            planFeatureRepository.save(PlanFeature.builder()
                    .planId(planId)
                    .moduleId(a.getModuleId())
                    .allowedPermissions(a.getAllowedPermissions() != null && !a.getAllowedPermissions().isBlank()
                            ? a.getAllowedPermissions().toUpperCase() : "VIEW")
                    .active(true)
                    .build());
        }
        auditLogService.record("MODULE", "PLAN_MODULES_UPDATED", "SUBSCRIPTION_PLAN", String.valueOf(planId),
                null, null, "CAFE", null, plan.getCode(), "SUCCESS");
        return planFeatureRepository.findByPlanId(planId);
    }

    @Transactional
    public void updateBranchModuleOverrides(Long branchId, Map<String, Boolean> overrides) {
        CafeBranch branch = branchRepository.findById(branchId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));
        Product cafe = productRepository.findByCode("CAFE")
                .orElseThrow(() -> new ResourceNotFoundException("CAFE product not found"));
        BranchProduct brp = branchProductRepository.findByBranchIdAndProductId(branchId, cafe.getId())
                .orElse(BranchProduct.builder().businessId(branch.getBusinessId()).branchId(branchId).productId(cafe.getId()).status("ACTIVE").build());
        try {
            brp.setModuleOverridesJson(objectMapper.writeValueAsString(overrides));
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid module override JSON");
        }
        branchProductRepository.save(brp);
        auditLogService.record("MODULE", "BRANCH_MODULES_UPDATED", "BRANCH_PRODUCT", String.valueOf(branchId),
                branch.getBusinessId(), branchId, "CAFE", null, overrides, "SUCCESS");
    }

    @Transactional(readOnly = true)
    public List<UserModulePermission> getUserModulePermissions(Long userId) {
        return userModulePermissionRepository.findByUserId(userId);
    }

    @Transactional
    public List<UserModulePermission> updateUserModulePermissions(Long userId, PlatformProductDto.UserModulePermissionRequest req) {
        userModulePermissionRepository.deleteByUserId(userId);
        if (req.getEntries() != null) {
            for (PlatformProductDto.UserModuleEntry entry : req.getEntries()) {
                userModulePermissionRepository.save(UserModulePermission.builder()
                        .userId(userId)
                        .businessId(req.getBusinessId())
                        .branchId(req.getBranchId())
                        .moduleId(entry.getModuleId())
                        .permissionsCsv(entry.getPermissionsCsv() != null && !entry.getPermissionsCsv().isBlank()
                                ? entry.getPermissionsCsv().toUpperCase() : "VIEW")
                        .active(entry.getActive() == null || entry.getActive())
                        .build());
            }
        }
        auditLogService.record("MODULE", "USER_MODULE_PERMISSIONS_UPDATED", "USER", String.valueOf(userId),
                req.getBusinessId(), req.getBranchId(), "CAFE", null, "Updated module permissions", "SUCCESS");
        return userModulePermissionRepository.findByUserId(userId);
    }

    private PlatformProductDto.ProductSummary toSummary(Product p) {
        List<BusinessProduct> bps = businessProductRepository.findByProductId(p.getId());
        long activeBiz = bps.stream().filter(b -> "ACTIVE".equalsIgnoreCase(b.getStatus())).count();
        long totalBranches = branchProductRepository.findAll().stream()
                .filter(bp -> p.getId().equals(bp.getProductId()))
                .count();
        BigDecimal revenue = paymentRepository.findAll().stream()
                .filter(pay -> p.getId().equals(pay.getProductId()) && "SUCCESS".equalsIgnoreCase(pay.getStatus()))
                .map(PlatformPayment::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<PlatformProductDto.ModuleItem> modules = listModules(p.getId());
        List<PlatformProductDto.PlanSummaryItem> plans = planRepository.findByProductIdAndActiveTrue(p.getId()).stream()
                .map(pl -> PlatformProductDto.PlanSummaryItem.builder()
                        .id(pl.getId())
                        .code(pl.getCode())
                        .name(pl.getName())
                        .planType(pl.getPlanType())
                        .basePrice(pl.getBasePrice())
                        .finalPrice(pl.getFinalPrice())
                        .status(pl.getStatus())
                        .build())
                .toList();

        return PlatformProductDto.ProductSummary.builder()
                .id(p.getId())
                .code(p.getCode())
                .name(p.getName())
                .description(p.getDescription())
                .version(p.getVersion())
                .status(p.getStatus())
                .defaultUserLimit(p.getDefaultUserLimit())
                .defaultBranchLimit(p.getDefaultBranchLimit())
                .settingsJson(p.getSettingsJson())
                .totalBusinesses(bps.size())
                .activeBusinesses(activeBiz)
                .totalBranches(totalBranches)
                .totalRevenue(revenue)
                .modules(modules)
                .plans(plans)
                .build();
    }

    private PlatformProductDto.ModuleItem toModuleDto(ProductModule m) {
        return PlatformProductDto.ModuleItem.builder()
                .id(m.getId())
                .productId(m.getProductId())
                .moduleCode(m.getModuleCode())
                .moduleName(m.getModuleName())
                .description(m.getDescription())
                .displayOrder(m.getDisplayOrder())
                .active(m.getActive())
                .build();
    }
}

package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.platform.dto.PlatformProductDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.security.SecurityUtils;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EntitlementService {

    private final ProductRepository productRepository;
    private final ProductModuleRepository productModuleRepository;
    private final BusinessProductRepository businessProductRepository;
    private final BranchProductRepository branchProductRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionPlanRepository planRepository;
    private final PlanFeatureRepository planFeatureRepository;
    private final UserModulePermissionRepository userModulePermissionRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final PlatformSettingRepository settingRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public PlatformProductDto.EntitlementResponse resolveEntitlement(Long businessId, Long branchId, Long userId) {
        CafeBusiness biz = businessRepository.findById(businessId).orElse(null);
        CafeBranch branch = branchId != null
                ? branchRepository.findById(branchId).orElse(null)
                : branchRepository.findByBusinessId(businessId).stream().findFirst().orElse(null);

        Long effBranchId = branch != null ? branch.getId() : branchId;
        Product cafeProduct = productRepository.findByCode("CAFE").orElse(null);

        String bizStatus = biz != null ? biz.getStatus() : "INACTIVE";
        String branchStatus = branch != null ? branch.getStatus() : "INACTIVE";
        String prodStatus = cafeProduct != null ? cafeProduct.getStatus() : "ACTIVE";

        if (cafeProduct != null) {
            BusinessProduct bp = businessProductRepository.findByBusinessIdAndProductId(businessId, cafeProduct.getId()).orElse(null);
            if (bp != null && !"ACTIVE".equalsIgnoreCase(bp.getStatus())) {
                prodStatus = bp.getStatus();
            }
            if (effBranchId != null) {
                BranchProduct brp = branchProductRepository.findByBranchIdAndProductId(effBranchId, cafeProduct.getId()).orElse(null);
                if (brp != null && !"ACTIVE".equalsIgnoreCase(brp.getStatus())) {
                    prodStatus = brp.getStatus();
                }
            }
        }

        Subscription sub = null;
        if (effBranchId != null && cafeProduct != null) {
            sub = subscriptionRepository.findByBranchIdOrderByCreatedAtDesc(effBranchId).stream()
                    .filter(s -> cafeProduct.getId().equals(s.getProductId()))
                    .findFirst().orElse(null);
        }

        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        int graceDays = getGracePeriodDays();

        String subStatus = sub != null ? sub.getStatus() : "NONE";
        SubscriptionPlan plan = sub != null ? planRepository.findById(sub.getPlanId()).orElse(null) : null;

        long daysRemaining = 0;
        boolean subActive = false;
        if (sub != null) {
            if ("LIFETIME".equalsIgnoreCase(sub.getPlanType()) && "ACTIVE".equalsIgnoreCase(sub.getStatus())) {
                subActive = true;
                daysRemaining = 36500;
            } else if (Set.of("ACTIVE", "TRIAL").contains(sub.getStatus())) {
                if (sub.getExpiresAtUtc() == null || !sub.getExpiresAtUtc().isBefore(nowUtc)) {
                    subActive = true;
                    daysRemaining = sub.getExpiresAtUtc() != null
                            ? Math.max(0, ChronoUnit.DAYS.between(nowUtc, sub.getExpiresAtUtc()))
                            : 365;
                } else if (sub.getExpiresAtUtc().plusDays(graceDays).isAfter(nowUtc)) {
                    subActive = true;
                    daysRemaining = 0;
                } else {
                    subStatus = "EXPIRED";
                }
            }
        }

        String blockReason = null;
        if (!"ACTIVE".equalsIgnoreCase(bizStatus)) {
            blockReason = "Business account is " + bizStatus;
        } else if (!"ACTIVE".equalsIgnoreCase(branchStatus)) {
            blockReason = "Branch is " + branchStatus;
        } else if (!"ACTIVE".equalsIgnoreCase(prodStatus)) {
            blockReason = "Cafe product is " + prodStatus;
        } else if (!subActive) {
            blockReason = "Branch subscription is " + subStatus + ". Please renew to continue.";
        }

        Map<String, List<String>> modulePerms = computeModulePermissions(cafeProduct, plan, effBranchId, userId);

        return PlatformProductDto.EntitlementResponse.builder()
                .businessId(businessId)
                .branchId(effBranchId)
                .businessStatus(bizStatus)
                .branchStatus(branchStatus)
                .productStatus(prodStatus)
                .subscriptionStatus(subStatus)
                .planCode(plan != null ? plan.getCode() : null)
                .planName(plan != null ? plan.getName() : null)
                .planType(sub != null ? sub.getPlanType() : null)
                .startsAtUtc(sub != null ? sub.getStartsAtUtc() : null)
                .expiresAtUtc(sub != null ? sub.getExpiresAtUtc() : null)
                .daysRemaining(daysRemaining)
                .operationalAccessAllowed(blockReason == null)
                .blockReason(blockReason)
                .modulePermissions(modulePerms)
                .build();
    }

    @Transactional(readOnly = true)
    public boolean hasModulePermission(Long businessId, Long branchId, Long userId, String moduleCode, String requiredPerm) {
        if (SecurityUtils.isPlatformUser()) {
            return true;
        }
        PlatformProductDto.EntitlementResponse ent = resolveEntitlement(businessId, branchId, userId);
        if (!ent.isOperationalAccessAllowed()) {
            return false;
        }
        if (moduleCode == null || moduleCode.isBlank()) {
            return true;
        }
        List<String> perms = ent.getModulePermissions().get(moduleCode.toUpperCase());
        if (perms == null || perms.isEmpty()) {
            return false;
        }
        if (requiredPerm == null || requiredPerm.isBlank()) {
            return true;
        }
        return perms.contains("MANAGE") || perms.contains(requiredPerm.toUpperCase());
    }

    private Map<String, List<String>> computeModulePermissions(Product cafeProduct, SubscriptionPlan plan, Long branchId, Long userId) {
        Map<String, List<String>> result = new LinkedHashMap<>();
        if (cafeProduct == null) return result;

        List<ProductModule> modules = productModuleRepository.findByProductIdOrderByDisplayOrderAsc(cafeProduct.getId());
        Map<Long, String> planPermsByModuleId = plan != null
                ? planFeatureRepository.findByPlanId(plan.getId()).stream()
                    .filter(pf -> Boolean.TRUE.equals(pf.getActive()))
                    .collect(Collectors.toMap(PlanFeature::getModuleId, PlanFeature::getAllowedPermissions, (a, b) -> a))
                : Collections.emptyMap();

        Map<String, Boolean> branchDisabledOverrides = Collections.emptyMap();
        if (branchId != null) {
            BranchProduct brp = branchProductRepository.findByBranchIdAndProductId(branchId, cafeProduct.getId()).orElse(null);
            if (brp != null && brp.getModuleOverridesJson() != null && !brp.getModuleOverridesJson().isBlank()) {
                try {
                    branchDisabledOverrides = objectMapper.readValue(brp.getModuleOverridesJson(), new TypeReference<>() {});
                } catch (Exception ignored) {}
            }
        }

        Map<Long, UserModulePermission> userOverrideMap = userId != null
                ? userModulePermissionRepository.findByUserId(userId).stream()
                    .collect(Collectors.toMap(UserModulePermission::getModuleId, u -> u, (a, b) -> a))
                : Collections.emptyMap();

        for (ProductModule mod : modules) {
            if (!Boolean.TRUE.equals(mod.getActive())) continue;
            if (Boolean.FALSE.equals(branchDisabledOverrides.get(mod.getModuleCode()))) continue;

            String csv = planPermsByModuleId.getOrDefault(mod.getId(), "VIEW,CREATE,UPDATE,DELETE,EXPORT,MANAGE");
            UserModulePermission userPerm = userOverrideMap.get(mod.getId());
            if (userPerm != null) {
                if (!Boolean.TRUE.equals(userPerm.getActive())) continue;
                csv = userPerm.getPermissionsCsv();
            }
            List<String> list = Arrays.stream(csv.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .map(String::toUpperCase)
                    .toList();
            result.put(mod.getModuleCode(), list);
        }
        return result;
    }

    private int getGracePeriodDays() {
        try {
            return Integer.parseInt(settingRepository.findBySettingKey("subscription.grace_period_days")
                    .map(PlatformSetting::getSettingValue).orElse("3"));
        } catch (Exception ex) {
            return 3;
        }
    }
}

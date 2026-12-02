package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformSubscriptionDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlatformSubscriptionService {

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionHistoryRepository historyRepository;
    private final ProductRepository productRepository;
    private final ProductModuleRepository moduleRepository;
    private final PlanFeatureRepository planFeatureRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final PlatformSettingRepository settingRepository;
    private final AuditLogService auditLogService;
    private final PlatformNotificationService notificationService;

    // ==================== PLANS ====================

    @Transactional(readOnly = true)
    public List<PlatformSubscriptionDto.PlanDto> listPlans(boolean activeOnly) {
        List<SubscriptionPlan> plans = activeOnly
                ? planRepository.findAll().stream().filter(p -> Boolean.TRUE.equals(p.getActive())).toList()
                : planRepository.findAll();
        return plans.stream().map(this::toPlanDto).toList();
    }

    @Transactional
    public PlatformSubscriptionDto.PlanDto createPlan(PlatformSubscriptionDto.PlanRequest req) {
        if (planRepository.findByCode(req.getCode().trim().toUpperCase()).isPresent()) {
            throw new IllegalArgumentException("Plan code already exists: " + req.getCode());
        }
        Product product = req.getProductId() != null
                ? productRepository.findById(req.getProductId()).orElseThrow(() -> new ResourceNotFoundException("Product not found"))
                : productRepository.findByCode("CAFE").orElseThrow(() -> new IllegalStateException("CAFE product missing"));

        BigDecimal base = req.getBasePrice() != null ? req.getBasePrice() : BigDecimal.ZERO;
        BigDecimal gst = req.getGstRate() != null ? req.getGstRate() : getDefaultGstRate();
        BigDecimal disc = req.getDiscountAmount() != null ? req.getDiscountAmount() : BigDecimal.ZERO;
        boolean taxInc = Boolean.TRUE.equals(req.getTaxInclusive());
        BigDecimal finalPrice = calculatePlanFinalPrice(base, disc, gst, taxInc);

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        SubscriptionPlan plan = SubscriptionPlan.builder()
                .productId(product.getId())
                .code(req.getCode().trim().toUpperCase())
                .name(req.getName().trim())
                .planType(req.getPlanType().trim().toUpperCase())
                .durationDays(req.getDurationDays())
                .durationMonths(req.getDurationMonths())
                .basePrice(base)
                .gstRate(gst)
                .discountAmount(disc)
                .finalPrice(finalPrice)
                .taxInclusive(taxInc)
                .userLimit(req.getUserLimit() != null ? req.getUserLimit() : 25)
                .branchEligibility(req.getBranchEligibility() != null ? req.getBranchEligibility() : "PER_BRANCH")
                .featureLimitsJson(req.getFeatureLimitsJson())
                .description(req.getDescription())
                .status(req.getStatus() != null ? req.getStatus().toUpperCase() : "ACTIVE")
                .active(!"INACTIVE".equalsIgnoreCase(req.getStatus()))
                .createdBy(actor != null ? actor.getId() : null)
                .updatedBy(actor != null ? actor.getId() : null)
                .build();
        plan = planRepository.save(plan);

        // Seed default module features for newly created plan
        for (ProductModule mod : moduleRepository.findByProductIdOrderByDisplayOrderAsc(product.getId())) {
            planFeatureRepository.save(PlanFeature.builder()
                    .planId(plan.getId())
                    .moduleId(mod.getId())
                    .allowedPermissions("VIEW,CREATE,UPDATE,DELETE,EXPORT,MANAGE")
                    .active(true)
                    .build());
        }

        auditLogService.record("SUBSCRIPTION_PLAN", "PLAN_CREATED", "SUBSCRIPTION_PLAN", String.valueOf(plan.getId()),
                null, null, product.getCode(), null, plan.getCode(), "SUCCESS");
        return toPlanDto(plan);
    }

    @Transactional
    public PlatformSubscriptionDto.PlanDto updatePlan(Long id, PlatformSubscriptionDto.PlanRequest req) {
        SubscriptionPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));
        if (req.getName() != null && !req.getName().isBlank()) plan.setName(req.getName().trim());
        if (req.getPlanType() != null && !req.getPlanType().isBlank()) plan.setPlanType(req.getPlanType().trim().toUpperCase());
        if (req.getDurationDays() != null) plan.setDurationDays(req.getDurationDays());
        if (req.getDurationMonths() != null) plan.setDurationMonths(req.getDurationMonths());
        if (req.getBasePrice() != null) plan.setBasePrice(req.getBasePrice());
        if (req.getGstRate() != null) plan.setGstRate(req.getGstRate());
        if (req.getDiscountAmount() != null) plan.setDiscountAmount(req.getDiscountAmount());
        if (req.getTaxInclusive() != null) plan.setTaxInclusive(req.getTaxInclusive());
        if (req.getUserLimit() != null) plan.setUserLimit(req.getUserLimit());
        if (req.getBranchEligibility() != null) plan.setBranchEligibility(req.getBranchEligibility());
        if (req.getFeatureLimitsJson() != null) plan.setFeatureLimitsJson(req.getFeatureLimitsJson());
        if (req.getDescription() != null) plan.setDescription(req.getDescription());
        if (req.getStatus() != null && !req.getStatus().isBlank()) {
            plan.setStatus(req.getStatus().toUpperCase());
            plan.setActive("ACTIVE".equalsIgnoreCase(req.getStatus()));
        }

        plan.setFinalPrice(calculatePlanFinalPrice(plan.getBasePrice(), plan.getDiscountAmount(), plan.getGstRate(), Boolean.TRUE.equals(plan.getTaxInclusive())));
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        plan.setUpdatedBy(actor != null ? actor.getId() : null);
        plan = planRepository.save(plan);

        auditLogService.record("SUBSCRIPTION_PLAN", "PLAN_UPDATED", "SUBSCRIPTION_PLAN", String.valueOf(id),
                null, null, "CAFE", null, plan.getCode(), "SUCCESS");
        return toPlanDto(plan);
    }

    // ==================== SUBSCRIPTIONS ====================

    @Transactional(readOnly = true)
    public Page<PlatformSubscriptionDto.SubscriptionSummary> listSubscriptions(
            Long businessId, Long branchId, String status, String planType, String search, int page, int size
    ) {
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        Map<Long, String> branchNames = branchRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));
        Map<Long, Product> productMap = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, p -> p, (a, b) -> a));
        Map<Long, SubscriptionPlan> planMap = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));

        String q = search != null ? search.trim().toLowerCase() : "";
        List<Subscription> filtered = subscriptionRepository.findAll().stream()
                .filter(s -> businessId == null || businessId.equals(s.getBusinessId()))
                .filter(s -> branchId == null || branchId.equals(s.getBranchId()))
                .filter(s -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) || status.equalsIgnoreCase(s.getStatus()))
                .filter(s -> planType == null || planType.isBlank() || "ALL".equalsIgnoreCase(planType) || planType.equalsIgnoreCase(s.getPlanType()))
                .filter(s -> q.isEmpty()
                        || bizNames.getOrDefault(s.getBusinessId(), "").toLowerCase().contains(q)
                        || branchNames.getOrDefault(s.getBranchId(), "").toLowerCase().contains(q))
                .sorted(Comparator.comparing(Subscription::getId).reversed())
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int from = Math.min(safePage * safeSize, filtered.size());
        int to = Math.min(from + safeSize, filtered.size());

        List<PlatformSubscriptionDto.SubscriptionSummary> content = filtered.subList(from, to).stream()
                .map(s -> toSubSummary(s, bizNames, branchNames, productMap, planMap))
                .toList();
        return new PageImpl<>(content, PageRequest.of(safePage, safeSize), filtered.size());
    }

    @Transactional(readOnly = true)
    public PlatformSubscriptionDto.SubscriptionDetail getSubscriptionDetail(Long id) {
        Subscription s = subscriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found"));
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        Map<Long, String> branchNames = branchRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));
        Map<Long, Product> productMap = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, p -> p, (a, b) -> a));
        Map<Long, SubscriptionPlan> planMap = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));

        List<PlatformSubscriptionDto.HistoryItem> hist = historyRepository.findBySubscriptionIdOrderByCreatedAtDesc(id).stream()
                .map(h -> PlatformSubscriptionDto.HistoryItem.builder()
                        .id(h.getId())
                        .action(h.getAction())
                        .oldPlanId(h.getOldPlanId())
                        .newPlanId(h.getNewPlanId())
                        .oldStatus(h.getOldStatus())
                        .newStatus(h.getNewStatus())
                        .notes(h.getNotes())
                        .performedBy(h.getPerformedBy())
                        .createdAt(h.getCreatedAt())
                        .build())
                .toList();

        return PlatformSubscriptionDto.SubscriptionDetail.builder()
                .subscription(toSubSummary(s, bizNames, branchNames, productMap, planMap))
                .history(hist)
                .build();
    }

    @Transactional
    public PlatformSubscriptionDto.SubscriptionSummary createSubscription(PlatformSubscriptionDto.CreateSubscriptionRequest req) {
        CafeBusiness biz = businessRepository.findById(req.getBusinessId())
                .orElseThrow(() -> new ResourceNotFoundException("Business not found"));
        CafeBranch branch = branchRepository.findByIdAndBusinessId(req.getBranchId(), biz.getId())
                .orElseThrow(() -> new IllegalArgumentException("Branch does not belong to specified business"));
        SubscriptionPlan plan = planRepository.findById(req.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));

        boolean isTrial = "TRIAL".equalsIgnoreCase(plan.getPlanType());
        if (isTrial) {
            enforceTrialEligibility(biz.getId(), branch.getId(), plan.getProductId());
        }

        // Expire/cancel any prior active/trial/pending record for this branch+product to preserve history without violating unique filtered index
        subscriptionRepository.findFirstByBranchIdAndProductIdAndStatusInOrderByCreatedAtDesc(
                branch.getId(), plan.getProductId(), List.of("TRIAL", "ACTIVE", "PENDING")
        ).ifPresent(prev -> {
            String prevStatus = prev.getStatus();
            prev.setStatus("CANCELLED");
            prev.setActive(false);
            subscriptionRepository.save(prev);
            recordHistory(prev, "REPLACED", prev.getPlanId(), plan.getId(), prevStatus, "CANCELLED", "Replaced by new subscription");
        });

        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        String nextStatus = isTrial ? "TRIAL" : "ACTIVE";
        LocalDateTime expiresAt = computeExpiry(plan, nowUtc);
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();

        Subscription sub = subscriptionRepository.save(Subscription.builder()
                .businessId(biz.getId())
                .branchId(branch.getId())
                .productId(plan.getProductId())
                .planId(plan.getId())
                .planType(plan.getPlanType())
                .status(nextStatus)
                .startsAtUtc(nowUtc)
                .expiresAtUtc(expiresAt)
                .trialUsed(isTrial)
                .autoRenew(Boolean.TRUE.equals(req.getAutoRenew()))
                .notes(req.getNotes())
                .active(true)
                .createdBy(actor != null ? actor.getId() : null)
                .updatedBy(actor != null ? actor.getId() : null)
                .build());

        recordHistory(sub, isTrial ? "TRIAL_STARTED" : "ACTIVATED", null, plan.getId(), null, nextStatus,
                req.getNotes() != null ? req.getNotes() : "Manual subscription provisioning by Super Admin");

        auditLogService.record("SUBSCRIPTION", "SUBSCRIPTION_CREATED", "SUBSCRIPTION", String.valueOf(sub.getId()),
                biz.getId(), branch.getId(), "CAFE", null, plan.getCode() + ":" + nextStatus, "SUCCESS");

        return getSubscriptionDetail(sub.getId()).getSubscription();
    }

    @Transactional
    public PlatformSubscriptionDto.SubscriptionSummary renewSubscription(Long id, PlatformSubscriptionDto.ActionRequest req) {
        Subscription sub = subscriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found"));
        if ("LIFETIME".equalsIgnoreCase(sub.getPlanType()) && (req.getPlanId() == null)) {
            throw new IllegalArgumentException("Lifetime subscriptions do not require recurring renewal.");
        }

        SubscriptionPlan nextPlan = req.getPlanId() != null
                ? planRepository.findById(req.getPlanId()).orElseThrow(() -> new ResourceNotFoundException("Plan not found"))
                : planRepository.findById(sub.getPlanId()).orElseThrow(() -> new ResourceNotFoundException("Plan not found"));

        if ("TRIAL".equalsIgnoreCase(nextPlan.getPlanType())) {
            throw new IllegalArgumentException("Cannot renew using a free trial plan.");
        }

        String oldStatus = sub.getStatus();
        Long oldPlanId = sub.getPlanId();
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        LocalDateTime baseDate = (sub.getExpiresAtUtc() != null && sub.getExpiresAtUtc().isAfter(nowUtc))
                ? sub.getExpiresAtUtc() : nowUtc;

        sub.setPlanId(nextPlan.getId());
        sub.setPlanType(nextPlan.getPlanType());
        sub.setStatus("ACTIVE");
        sub.setActive(true);
        sub.setExpiresAtUtc(computeExpiry(nextPlan, baseDate));
        sub = subscriptionRepository.save(sub);

        recordHistory(sub, "RENEWED", oldPlanId, nextPlan.getId(), oldStatus, "ACTIVE",
                req.getNotes() != null ? req.getNotes() : "Subscription renewed");
        auditLogService.record("SUBSCRIPTION", "SUBSCRIPTION_RENEWED", "SUBSCRIPTION", String.valueOf(id),
                sub.getBusinessId(), sub.getBranchId(), "CAFE", oldStatus, "ACTIVE:" + nextPlan.getCode(), "SUCCESS");

        notificationService.dispatch("SUBSCRIPTION_RENEWED", "IN_APP", null, sub.getBusinessId(), sub.getBranchId(),
                null, "Subscription Renewed", "Subscription renewed on plan " + nextPlan.getName(),
                Map.of("planName", nextPlan.getName()));

        return getSubscriptionDetail(id).getSubscription();
    }

    @Transactional
    public PlatformSubscriptionDto.SubscriptionSummary extendSubscription(Long id, PlatformSubscriptionDto.ActionRequest req) {
        Subscription sub = subscriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found"));
        if ("LIFETIME".equalsIgnoreCase(sub.getPlanType())) {
            throw new IllegalArgumentException("Lifetime subscriptions have no expiry date to extend.");
        }
        int days = req.getExtendDays() != null && req.getExtendDays() > 0 ? req.getExtendDays() : 14;
        String oldStatus = sub.getStatus();
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        LocalDateTime base = (sub.getExpiresAtUtc() != null && sub.getExpiresAtUtc().isAfter(nowUtc)) ? sub.getExpiresAtUtc() : nowUtc;
        sub.setExpiresAtUtc(base.plusDays(days));
        if ("EXPIRED".equalsIgnoreCase(sub.getStatus()) || "PENDING".equalsIgnoreCase(sub.getStatus())) {
            sub.setStatus("TRIAL".equalsIgnoreCase(sub.getPlanType()) ? "TRIAL" : "ACTIVE");
        }
        sub.setActive(true);
        sub = subscriptionRepository.save(sub);

        recordHistory(sub, "EXTENDED", sub.getPlanId(), sub.getPlanId(), oldStatus, sub.getStatus(),
                "Extended by " + days + " days. " + (req.getNotes() != null ? req.getNotes() : ""));
        auditLogService.record("SUBSCRIPTION", "SUBSCRIPTION_EXTENDED", "SUBSCRIPTION", String.valueOf(id),
                sub.getBusinessId(), sub.getBranchId(), "CAFE", oldStatus, "+" + days + "d", "SUCCESS");
        return getSubscriptionDetail(id).getSubscription();
    }

    @Transactional
    public PlatformSubscriptionDto.SubscriptionSummary changePlan(Long id, PlatformSubscriptionDto.ActionRequest req) {
        if (req.getPlanId() == null) throw new IllegalArgumentException("Target planId is required");
        Subscription sub = subscriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found"));
        SubscriptionPlan nextPlan = planRepository.findById(req.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("Target plan not found"));

        String oldStatus = sub.getStatus();
        Long oldPlanId = sub.getPlanId();
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);

        sub.setPlanId(nextPlan.getId());
        sub.setPlanType(nextPlan.getPlanType());
        sub.setStatus("TRIAL".equalsIgnoreCase(nextPlan.getPlanType()) ? "TRIAL" : "ACTIVE");
        sub.setStartsAtUtc(nowUtc);
        sub.setExpiresAtUtc(computeExpiry(nextPlan, nowUtc));
        sub.setActive(true);
        sub = subscriptionRepository.save(sub);

        recordHistory(sub, "PLAN_CHANGED", oldPlanId, nextPlan.getId(), oldStatus, sub.getStatus(),
                req.getNotes() != null ? req.getNotes() : "Plan updated by Super Admin");
        auditLogService.record("SUBSCRIPTION", "SUBSCRIPTION_PLAN_CHANGED", "SUBSCRIPTION", String.valueOf(id),
                sub.getBusinessId(), sub.getBranchId(), "CAFE", oldPlanId, nextPlan.getId(), "SUCCESS");
        return getSubscriptionDetail(id).getSubscription();
    }

    @Transactional
    public PlatformSubscriptionDto.SubscriptionSummary transitionStatus(Long id, String targetStatus, String notes) {
        Subscription sub = subscriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found"));
        String oldStatus = sub.getStatus();
        String nextStatus = targetStatus.trim().toUpperCase();
        if (!Set.of("ACTIVE", "SUSPENDED", "CANCELLED", "EXPIRED").contains(nextStatus)) {
            throw new IllegalArgumentException("Invalid subscription status transition: " + nextStatus);
        }
        if ("ACTIVE".equals(nextStatus) && "TRIAL".equalsIgnoreCase(sub.getPlanType())) {
            nextStatus = "TRIAL";
        }
        sub.setStatus(nextStatus);
        sub.setActive(Set.of("ACTIVE", "TRIAL").contains(nextStatus));
        sub = subscriptionRepository.save(sub);

        recordHistory(sub, nextStatus, sub.getPlanId(), sub.getPlanId(), oldStatus, nextStatus, notes);
        auditLogService.record("SUBSCRIPTION", "SUBSCRIPTION_" + nextStatus, "SUBSCRIPTION", String.valueOf(id),
                sub.getBusinessId(), sub.getBranchId(), "CAFE", oldStatus, nextStatus, "SUCCESS");
        return getSubscriptionDetail(id).getSubscription();
    }

    private void enforceTrialEligibility(Long businessId, Long branchId, Long productId) {
        String policy = settingRepository.findBySettingKey("subscription.trial_policy")
                .map(PlatformSetting::getSettingValue)
                .orElse("ONE_PER_BUSINESS_PRODUCT");
        if ("ONE_PER_BUSINESS_PRODUCT".equalsIgnoreCase(policy)
                && subscriptionRepository.existsByBusinessIdAndProductIdAndTrialUsedTrue(businessId, productId)) {
            throw new IllegalArgumentException("Free trial already used for this business under policy " + policy);
        }
        if (subscriptionRepository.existsByBranchIdAndProductIdAndTrialUsedTrue(branchId, productId)) {
            throw new IllegalArgumentException("Free trial already used for this branch.");
        }
    }

    public LocalDateTime computeExpiry(SubscriptionPlan plan, LocalDateTime baseUtc) {
        if ("LIFETIME".equalsIgnoreCase(plan.getPlanType())) {
            return null;
        }
        if (plan.getDurationMonths() != null && plan.getDurationMonths() > 0) {
            return baseUtc.plusMonths(plan.getDurationMonths());
        }
        int days = plan.getDurationDays() != null && plan.getDurationDays() > 0
                ? plan.getDurationDays()
                : getDefaultTrialDays();
        return baseUtc.plusDays(days);
    }

    public BigDecimal calculatePlanFinalPrice(BigDecimal basePrice, BigDecimal discount, BigDecimal gstRate, boolean taxInclusive) {
        BigDecimal net = basePrice.subtract(discount != null ? discount : BigDecimal.ZERO).max(BigDecimal.ZERO);
        if (taxInclusive || gstRate == null || gstRate.compareTo(BigDecimal.ZERO) <= 0) {
            return net.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal tax = net.multiply(gstRate).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        return net.add(tax).setScale(2, RoundingMode.HALF_UP);
    }

    private void recordHistory(Subscription sub, String action, Long oldPlan, Long newPlan, String oldSt, String newSt, String notes) {
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        historyRepository.save(SubscriptionHistory.builder()
                .subscriptionId(sub.getId())
                .businessId(sub.getBusinessId())
                .branchId(sub.getBranchId())
                .action(action)
                .oldPlanId(oldPlan)
                .newPlanId(newPlan)
                .oldStatus(oldSt)
                .newStatus(newSt)
                .notes(notes)
                .performedBy(actor != null ? actor.getId() : null)
                .build());
    }

    private PlatformSubscriptionDto.PlanDto toPlanDto(SubscriptionPlan p) {
        String prodCode = productRepository.findById(p.getProductId()).map(Product::getCode).orElse("CAFE");
        return PlatformSubscriptionDto.PlanDto.builder()
                .id(p.getId())
                .productId(p.getProductId())
                .productCode(prodCode)
                .code(p.getCode())
                .name(p.getName())
                .planType(p.getPlanType())
                .durationDays(p.getDurationDays())
                .durationMonths(p.getDurationMonths())
                .basePrice(p.getBasePrice())
                .gstRate(p.getGstRate())
                .discountAmount(p.getDiscountAmount())
                .finalPrice(p.getFinalPrice())
                .taxInclusive(p.getTaxInclusive())
                .userLimit(p.getUserLimit())
                .branchEligibility(p.getBranchEligibility())
                .featureLimitsJson(p.getFeatureLimitsJson())
                .description(p.getDescription())
                .status(p.getStatus())
                .active(p.getActive())
                .build();
    }

    private PlatformSubscriptionDto.SubscriptionSummary toSubSummary(
            Subscription s,
            Map<Long, String> bizNames,
            Map<Long, String> branchNames,
            Map<Long, Product> productMap,
            Map<Long, SubscriptionPlan> planMap
    ) {
        Product prod = productMap.get(s.getProductId());
        SubscriptionPlan pl = planMap.get(s.getPlanId());
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        long daysLeft = 0;
        if ("LIFETIME".equalsIgnoreCase(s.getPlanType())) {
            daysLeft = 36500;
        } else if (s.getExpiresAtUtc() != null && s.getExpiresAtUtc().isAfter(nowUtc)) {
            daysLeft = ChronoUnit.DAYS.between(nowUtc, s.getExpiresAtUtc());
        }
        return PlatformSubscriptionDto.SubscriptionSummary.builder()
                .id(s.getId())
                .businessId(s.getBusinessId())
                .businessName(bizNames.getOrDefault(s.getBusinessId(), "Business #" + s.getBusinessId()))
                .branchId(s.getBranchId())
                .branchName(branchNames.getOrDefault(s.getBranchId(), "Branch #" + s.getBranchId()))
                .productId(s.getProductId())
                .productName(prod != null ? prod.getName() : "Cafe Management")
                .planId(s.getPlanId())
                .planCode(pl != null ? pl.getCode() : null)
                .planName(pl != null ? pl.getName() : s.getPlanType())
                .planType(s.getPlanType())
                .status(s.getStatus())
                .startsAtUtc(s.getStartsAtUtc())
                .expiresAtUtc(s.getExpiresAtUtc())
                .daysRemaining(daysLeft)
                .trialUsed(s.getTrialUsed())
                .autoRenew(s.getAutoRenew())
                .notes(s.getNotes())
                .createdAt(s.getCreatedAt())
                .build();
    }

    private BigDecimal getDefaultGstRate() {
        try {
            return new BigDecimal(settingRepository.findBySettingKey("gst.default_rate")
                    .map(PlatformSetting::getSettingValue).orElse("18.00"));
        } catch (Exception ex) {
            return new BigDecimal("18.00");
        }
    }

    private int getDefaultTrialDays() {
        try {
            return Integer.parseInt(settingRepository.findBySettingKey("subscription.default_trial_days")
                    .map(PlatformSetting::getSettingValue).orElse("28"));
        } catch (Exception ex) {
            return 28;
        }
    }
}

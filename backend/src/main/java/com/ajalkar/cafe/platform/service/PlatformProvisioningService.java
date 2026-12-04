package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PlatformProvisioningService {

    private final ProductRepository productRepository;
    private final BusinessProductRepository businessProductRepository;
    private final BranchProductRepository branchProductRepository;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionHistoryRepository subscriptionHistoryRepository;
    private final PlatformRoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final BusinessUserRepository businessUserRepository;
    private final BranchUserRepository branchUserRepository;
    private final PlatformSettingRepository settingRepository;
    private final CafeBusinessRepository businessRepository;

    public void provisionOnSelfRegistration(CafeBusiness biz, CafeBranch branch, CafeUser owner, String rawEmail, String rawPhone, String rawGstin) {
        try {
            linkUserScope(biz.getId(), branch.getId(), owner.getId(), "BUSINESS_OWNER", true);

            Product cafeProduct = productRepository.findByCode("CAFE").orElse(null);
            if (cafeProduct == null) {
                return;
            }
            LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);

            if (businessProductRepository.findByBusinessIdAndProductId(biz.getId(), cafeProduct.getId()).isEmpty()) {
                businessProductRepository.save(BusinessProduct.builder()
                        .businessId(biz.getId())
                        .productId(cafeProduct.getId())
                        .status("ACTIVE")
                        .activatedAt(nowUtc)
                        .createdBy(owner.getId())
                        .updatedBy(owner.getId())
                        .build());
            }

            ensureBranchProduct(biz.getId(), branch.getId(), cafeProduct.getId(), "ACTIVE", owner.getId());

            boolean priorTrialUsed = isTrialAbuseDetected(biz.getId(), cafeProduct.getId(), rawEmail, rawPhone, rawGstin);
            if (!priorTrialUsed) {
                SubscriptionPlan trialPlan = planRepository.findByCode("CAFE_TRIAL_28D").orElse(null);
                if (trialPlan != null) {
                    int days = trialPlan.getDurationDays() != null ? trialPlan.getDurationDays() : 28;
                    Subscription sub = subscriptionRepository.save(Subscription.builder()
                            .businessId(biz.getId())
                            .branchId(branch.getId())
                            .productId(cafeProduct.getId())
                            .planId(trialPlan.getId())
                            .planType("TRIAL")
                            .status("TRIAL")
                            .startsAtUtc(nowUtc)
                            .expiresAtUtc(nowUtc.plusDays(days))
                            .trialUsed(true)
                            .active(true)
                            .notes("Initial 28-day free trial at self-registration")
                            .createdBy(owner.getId())
                            .updatedBy(owner.getId())
                            .build());
                    recordHistory(sub, "TRIAL_STARTED", trialPlan.getId(), "TRIAL", owner.getId(), "Self-registration trial");
                    return;
                }
            }

            createPendingSubscription(biz.getId(), branch.getId(), cafeProduct.getId(), owner.getId(),
                    "Free trial already utilized for matching contact/GSTIN — paid plan required");
        } catch (Exception ex) {
            log.warn("Platform provisioning notice during registration for business {}: {}", biz.getId(), ex.getMessage());
        }
    }

    public void ensureTrialOnLogin(CafeUser user) {
        if (user == null || user.getBusinessId() == null) {
            return;
        }
        try {
            Long bizId = user.getBusinessId();
            Long branchId = user.getBranchId();
            if (branchId == null) {
                return;
            }
            if (!subscriptionRepository.findByBranchIdOrderByCreatedAtDesc(branchId).isEmpty()) {
                return;
            }
            Product cafeProduct = productRepository.findByCode("CAFE").orElse(null);
            if (cafeProduct == null) {
                return;
            }
            LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
            if (businessProductRepository.findByBusinessIdAndProductId(bizId, cafeProduct.getId()).isEmpty()) {
                businessProductRepository.save(BusinessProduct.builder()
                        .businessId(bizId)
                        .productId(cafeProduct.getId())
                        .status("ACTIVE")
                        .activatedAt(nowUtc)
                        .createdBy(user.getId())
                        .updatedBy(user.getId())
                        .build());
            }
            ensureBranchProduct(bizId, branchId, cafeProduct.getId(), "ACTIVE", user.getId());

            boolean alreadyUsedBizTrial = subscriptionRepository.existsByBusinessIdAndProductIdAndTrialUsedTrue(
                    bizId, cafeProduct.getId());
            if (!alreadyUsedBizTrial) {
                SubscriptionPlan trialPlan = planRepository.findByCode("CAFE_TRIAL_28D").orElse(null);
                if (trialPlan != null) {
                    int days = trialPlan.getDurationDays() != null ? trialPlan.getDurationDays() : 28;
                    Subscription sub = subscriptionRepository.save(Subscription.builder()
                            .businessId(bizId)
                            .branchId(branchId)
                            .productId(cafeProduct.getId())
                            .planId(trialPlan.getId())
                            .planType("TRIAL")
                            .status("TRIAL")
                            .startsAtUtc(nowUtc)
                            .expiresAtUtc(nowUtc.plusDays(days))
                            .trialUsed(true)
                            .active(true)
                            .notes("Auto-provisioned 28-day free trial on login")
                            .createdBy(user.getId())
                            .updatedBy(user.getId())
                            .build());
                    recordHistory(sub, "TRIAL_STARTED", trialPlan.getId(), "TRIAL", user.getId(), "Login free trial provisioned");
                }
            }
        } catch (Exception ex) {
            log.warn("Platform provisioning notice during login for user {}: {}", user.getUsername(), ex.getMessage());
        }
    }

    public void provisionOnOwnerBranchCreate(CafeBusiness biz, CafeBranch branch, CafeUser branchAdmin, Long actorId) {
        try {
            if (branchAdmin != null) {
                linkUserScope(biz.getId(), branch.getId(), branchAdmin.getId(), "BRANCH_ADMIN", false);
            }
            Product cafeProduct = productRepository.findByCode("CAFE").orElse(null);
            if (cafeProduct == null) {
                return;
            }
            ensureBranchProduct(biz.getId(), branch.getId(), cafeProduct.getId(), branch.getStatus(), actorId);
            if (!subscriptionRepository.findByBranchIdOrderByCreatedAtDesc(branch.getId()).isEmpty()) {
                return;
            }

            String trialPolicy = settingRepository.findBySettingKey("subscription.trial_policy")
                    .map(PlatformSetting::getSettingValue)
                    .orElse("ONE_PER_BUSINESS_PRODUCT");
            boolean alreadyUsedBizTrial = subscriptionRepository.existsByBusinessIdAndProductIdAndTrialUsedTrue(
                    biz.getId(), cafeProduct.getId());

            if ("ONE_PER_BRANCH_PRODUCT".equalsIgnoreCase(trialPolicy) && !alreadyUsedBizTrial) {
                SubscriptionPlan trialPlan = planRepository.findByCode("CAFE_TRIAL_28D").orElse(null);
                if (trialPlan != null) {
                    LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
                    int days = trialPlan.getDurationDays() != null ? trialPlan.getDurationDays() : 28;
                    Subscription sub = subscriptionRepository.save(Subscription.builder()
                            .businessId(biz.getId())
                            .branchId(branch.getId())
                            .productId(cafeProduct.getId())
                            .planId(trialPlan.getId())
                            .planType("TRIAL")
                            .status("TRIAL")
                            .startsAtUtc(nowUtc)
                            .expiresAtUtc(nowUtc.plusDays(days))
                            .trialUsed(true)
                            .active(true)
                            .notes("Branch trial provisioned")
                            .createdBy(actorId)
                            .updatedBy(actorId)
                            .build());
                    recordHistory(sub, "TRIAL_STARTED", trialPlan.getId(), "TRIAL", actorId, "New branch trial");
                    return;
                }
            }

            createPendingSubscription(biz.getId(), branch.getId(), cafeProduct.getId(), actorId,
                    "Independent branch subscription pending Razorpay checkout or Super Admin activation");
        } catch (Exception ex) {
            log.warn("Platform provisioning notice during branch creation for branch {}: {}", branch.getId(), ex.getMessage());
        }
    }

    private boolean isTrialAbuseDetected(Long currentBizId, Long productId, String email, String phone, String gstin) {
        if (subscriptionRepository.existsByBusinessIdAndProductIdAndTrialUsedTrue(currentBizId, productId)) {
            return true;
        }
        List<CafeBusiness> all = businessRepository.findAll();
        for (CafeBusiness b : all) {
            if (b.getId().equals(currentBizId)) continue;
            boolean sameEmail = email != null && !email.isBlank() && email.equalsIgnoreCase(b.getEmail());
            boolean samePhone = phone != null && !phone.isBlank() && phone.equalsIgnoreCase(b.getMobile());
            boolean sameGstin = gstin != null && !gstin.isBlank() && gstin.equalsIgnoreCase(b.getGstin());
            if ((sameEmail || samePhone || sameGstin)
                    && subscriptionRepository.existsByBusinessIdAndProductIdAndTrialUsedTrue(b.getId(), productId)) {
                return true;
            }
        }
        return false;
    }

    private void ensureBranchProduct(Long bizId, Long branchId, Long productId, String status, Long actorId) {
        if (branchProductRepository.findByBranchIdAndProductId(branchId, productId).isEmpty()) {
            branchProductRepository.save(BranchProduct.builder()
                    .businessId(bizId)
                    .branchId(branchId)
                    .productId(productId)
                    .status(status != null ? status : "ACTIVE")
                    .createdBy(actorId)
                    .updatedBy(actorId)
                    .build());
        }
    }

    private void createPendingSubscription(Long bizId, Long branchId, Long productId, Long actorId, String note) {
        SubscriptionPlan defaultPaid = planRepository.findByCode("CAFE_YEARLY")
                .orElseGet(() -> planRepository.findAll().stream().findFirst().orElse(null));
        if (defaultPaid == null) return;
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        Subscription sub = subscriptionRepository.save(Subscription.builder()
                .businessId(bizId)
                .branchId(branchId)
                .productId(productId)
                .planId(defaultPaid.getId())
                .planType(defaultPaid.getPlanType())
                .status("PENDING")
                .startsAtUtc(nowUtc)
                .expiresAtUtc(nowUtc)
                .trialUsed(false)
                .active(true)
                .notes(note)
                .createdBy(actorId)
                .updatedBy(actorId)
                .build());
        recordHistory(sub, "CREATED", defaultPaid.getId(), "PENDING", actorId, note);
    }

    private void linkUserScope(Long bizId, Long branchId, Long userId, String roleCode, boolean primaryOwner) {
        roleRepository.findByCode(roleCode).ifPresent(r -> {
            boolean has = userRoleRepository.findByUserId(userId).stream()
                    .anyMatch(ur -> ur.getRoleId().equals(r.getId()));
            if (!has) {
                userRoleRepository.save(UserRole.builder().userId(userId).roleId(r.getId()).assignedBy(userId).build());
            }
        });
        if (primaryOwner && businessUserRepository.findByBusinessIdAndUserId(bizId, userId).isEmpty()) {
            businessUserRepository.save(BusinessUser.builder()
                    .businessId(bizId).userId(userId).isPrimaryOwner(true).active(true).build());
        }
        if (branchUserRepository.findByBranchIdAndUserId(branchId, userId).isEmpty()) {
            branchUserRepository.save(BranchUser.builder()
                    .businessId(bizId).branchId(branchId).userId(userId).isBranchAdmin(true).active(true).build());
        }
    }

    private void recordHistory(Subscription sub, String action, Long planId, String status, Long actorId, String note) {
        subscriptionHistoryRepository.save(SubscriptionHistory.builder()
                .subscriptionId(sub.getId())
                .businessId(sub.getBusinessId())
                .branchId(sub.getBranchId())
                .action(action)
                .newPlanId(planId)
                .newStatus(status)
                .notes(note)
                .performedBy(actorId)
                .build());
    }
}

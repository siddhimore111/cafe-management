package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformBranchDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlatformBranchService {

    private final CafeBranchRepository branchRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeUserRepository userRepository;
    private final ProductRepository productRepository;
    private final BranchProductRepository branchProductRepository;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionHistoryRepository subscriptionHistoryRepository;
    private final PlatformSettingRepository settingRepository;
    private final PlatformRoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final BranchUserRepository branchUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final PlatformBusinessService businessService;
    private final AuditLogService auditLogService;
    private final PlatformNotificationService notificationService;

    @Transactional(readOnly = true)
    public Page<PlatformBranchDto.BranchSummary> listBranches(Long businessId, String search, String status, int page, int size) {
        List<CafeBranch> branches = businessId != null
                ? branchRepository.findByBusinessId(businessId)
                : branchRepository.findAll();

        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        Map<Long, SubscriptionPlan> planMap = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));

        String q = search != null ? search.trim().toLowerCase() : "";
        List<CafeBranch> filtered = branches.stream()
                .filter(br -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || status.equalsIgnoreCase(br.getStatus()))
                .filter(br -> q.isEmpty()
                        || (br.getBranchName() != null && br.getBranchName().toLowerCase().contains(q))
                        || (br.getBranchCode() != null && br.getBranchCode().toLowerCase().contains(q))
                        || (br.getCity() != null && br.getCity().toLowerCase().contains(q))
                        || bizNames.getOrDefault(br.getBusinessId(), "").toLowerCase().contains(q))
                .sorted(Comparator.comparing(CafeBranch::getId).reversed())
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int from = Math.min(safePage * safeSize, filtered.size());
        int to = Math.min(from + safeSize, filtered.size());

        List<PlatformBranchDto.BranchSummary> content = filtered.subList(from, to).stream()
                .map(br -> toSummary(br, bizNames.getOrDefault(br.getBusinessId(), "Business #" + br.getBusinessId()), planMap))
                .toList();
        return new PageImpl<>(content, PageRequest.of(safePage, safeSize), filtered.size());
    }

    @Transactional
    public PlatformBranchDto.BranchSummary createBranch(PlatformBranchDto.CreateRequest req) {
        CafeBusiness biz = businessRepository.findById(req.getBusinessId())
                .orElseThrow(() -> new ResourceNotFoundException("Business not found with ID: " + req.getBusinessId()));

        Product cafeProduct = productRepository.findByCode("CAFE")
                .orElseThrow(() -> new IllegalStateException("CAFE product not found"));

        long currentCount = branchRepository.countByBusinessId(biz.getId());
        if ("SINGLE".equalsIgnoreCase(biz.getBusinessType()) && currentCount >= 1) {
            throw new IllegalStateException("Single-branch business cannot add additional branches unless upgraded to MULTIPLE.");
        }
        int branchLimit = cafeProduct.getDefaultBranchLimit() != null ? cafeProduct.getDefaultBranchLimit() : 25;
        if (currentCount >= branchLimit) {
            throw new IllegalStateException("Branch limit (" + branchLimit + ") reached for this business.");
        }

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        Long actorId = actor != null ? actor.getId() : null;
        String code = req.getBranchCode() != null && !req.getBranchCode().isBlank()
                ? req.getBranchCode().trim().toUpperCase()
                : "BR-" + String.format("%02d", currentCount + 1);

        // Enforce independent branch subscription rule: cannot grant free access automatically
        SubscriptionPlan plan = req.getPlanId() != null
                ? planRepository.findById(req.getPlanId())
                    .orElseThrow(() -> new ResourceNotFoundException("Subscription plan not found"))
                : null;

        String branchStatus = req.getStatus() != null && !req.getStatus().isBlank()
                ? req.getStatus().trim().toUpperCase()
                : "ACTIVE";

        if (plan != null && "TRIAL".equalsIgnoreCase(plan.getPlanType())) {
            String trialPolicy = settingRepository.findBySettingKey("subscription.trial_policy")
                    .map(PlatformSetting::getSettingValue)
                    .orElse("ONE_PER_BUSINESS_PRODUCT");
            if ("ONE_PER_BUSINESS_PRODUCT".equalsIgnoreCase(trialPolicy)
                    && subscriptionRepository.existsByBusinessIdAndProductIdAndTrialUsedTrue(biz.getId(), cafeProduct.getId())) {
                throw new IllegalArgumentException("Free trial already used for this business. Select a paid plan (Yearly, 3-Year, or Lifetime) for the new branch.");
            }
        }

        CafeBranch branch = CafeBranch.builder()
                .businessId(biz.getId())
                .branchName(req.getBranchName().trim())
                .branchCode(code)
                .address(req.getAddress() != null ? req.getAddress().trim() : biz.getAddress())
                .city(req.getCity() != null && !req.getCity().isBlank() ? req.getCity().trim() : biz.getCity())
                .state(req.getState() != null && !req.getState().isBlank() ? req.getState().trim() : biz.getState())
                .pinCode(req.getPinCode() != null ? req.getPinCode().trim() : null)
                .phone(req.getPhone() != null ? req.getPhone().trim() : biz.getMobile())
                .managerName(req.getManagerName() != null ? req.getManagerName().trim() : "Branch Manager")
                .adminUsername(req.getAdminUsername() != null ? req.getAdminUsername().trim() : null)
                .status(branchStatus)
                .createdBy(actorId)
                .updatedBy(actorId)
                .build();
        branch = branchRepository.save(branch);

        // Assign or create Branch Admin (BCrypt hashed, never plaintext)
        Long resolvedAdminId = req.getBranchAdminUserId();
        if (resolvedAdminId != null) {
            CafeUser existingUser = userRepository.findById(resolvedAdminId)
                    .orElseThrow(() -> new ResourceNotFoundException("Branch admin user not found"));
            if (!biz.getId().equals(existingUser.getBusinessId())) {
                throw new IllegalArgumentException("User does not belong to the target business.");
            }
            existingUser.setBranchId(branch.getId());
            existingUser.setUserScope("BRANCH");
            userRepository.save(existingUser);
            branch.setAdminUsername(existingUser.getUsername());
            branch.setBranchAdminUserId(existingUser.getId());
            branchRepository.save(branch);
            upsertBranchUser(biz.getId(), branch.getId(), existingUser.getId(), true);
        } else if (req.getAdminUsername() != null && !req.getAdminUsername().isBlank()) {
            String uname = req.getAdminUsername().trim();
            if (userRepository.findByUsernameIgnoreCase(uname).isPresent()) {
                throw new IllegalArgumentException("Branch admin username '" + uname + "' is already taken.");
            }
            String rawPwd = req.getAdminPassword() != null && req.getAdminPassword().length() >= 6
                    ? req.getAdminPassword().trim()
                    : "Branch@" + (1000 + new Random().nextInt(9000));
            CafeUser branchAdmin = userRepository.save(CafeUser.builder()
                    .businessId(biz.getId())
                    .branchId(branch.getId())
                    .username(uname)
                    .email(req.getAdminEmail() != null ? req.getAdminEmail().trim().toLowerCase() : null)
                    .phone(branch.getPhone())
                    .fullName(branch.getManagerName())
                    .password(passwordEncoder.encode(rawPwd))
                    .role("BRANCH_ADMIN")
                    .userScope("BRANCH")
                    .active(true)
                    .mustChangePassword(true)
                    .createdBy(actorId)
                    .updatedBy(actorId)
                    .updatedAt(LocalDateTime.now(ZoneOffset.UTC))
                    .build());
            resolvedAdminId = branchAdmin.getId();
            branch.setBranchAdminUserId(resolvedAdminId);
            branchRepository.save(branch);
            final Long adminId = resolvedAdminId;
            roleRepository.findByCode("BRANCH_ADMIN").ifPresent(r ->
                    userRoleRepository.save(UserRole.builder().userId(adminId).roleId(r.getId()).assignedBy(actorId).build()));
            upsertBranchUser(biz.getId(), branch.getId(), adminId, true);
        }

        branchProductRepository.save(BranchProduct.builder()
                .businessId(biz.getId())
                .branchId(branch.getId())
                .productId(cafeProduct.getId())
                .status(branchStatus)
                .createdBy(actorId)
                .updatedBy(actorId)
                .build());

        // Provision branch-level subscription (PENDING if no plan or paid plan pending payment unless Super Admin activates)
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        if (plan != null) {
            boolean isTrial = "TRIAL".equalsIgnoreCase(plan.getPlanType());
            String subStatus = isTrial ? "TRIAL" : "ACTIVE";
            LocalDateTime expiresAt = businessService.resolveExpiry(plan, nowUtc);
            Subscription sub = subscriptionRepository.save(Subscription.builder()
                    .businessId(biz.getId())
                    .branchId(branch.getId())
                    .productId(cafeProduct.getId())
                    .planId(plan.getId())
                    .planType(plan.getPlanType())
                    .status(subStatus)
                    .startsAtUtc(nowUtc)
                    .expiresAtUtc(expiresAt)
                    .trialUsed(isTrial)
                    .active(true)
                    .createdBy(actorId)
                    .updatedBy(actorId)
                    .build());
            subscriptionHistoryRepository.save(SubscriptionHistory.builder()
                    .subscriptionId(sub.getId())
                    .businessId(biz.getId())
                    .branchId(branch.getId())
                    .action(isTrial ? "TRIAL_STARTED" : "ACTIVATED")
                    .newPlanId(plan.getId())
                    .newStatus(subStatus)
                    .notes("Branch subscription provisioned at branch creation")
                    .performedBy(actorId)
                    .build());
        } else {
            // Default to PENDING paid yearly plan — requires payment or manual Super Admin activation before POS access
            SubscriptionPlan defaultPaidPlan = planRepository.findByCode("CAFE_YEARLY")
                    .orElseGet(() -> planRepository.findAll().get(0));
            Subscription sub = subscriptionRepository.save(Subscription.builder()
                    .businessId(biz.getId())
                    .branchId(branch.getId())
                    .productId(cafeProduct.getId())
                    .planId(defaultPaidPlan.getId())
                    .planType(defaultPaidPlan.getPlanType())
                    .status("PENDING")
                    .startsAtUtc(nowUtc)
                    .expiresAtUtc(nowUtc)
                    .trialUsed(false)
                    .active(true)
                    .notes("Awaiting branch subscription payment or Super Admin activation")
                    .createdBy(actorId)
                    .updatedBy(actorId)
                    .build());
            subscriptionHistoryRepository.save(SubscriptionHistory.builder()
                    .subscriptionId(sub.getId())
                    .businessId(biz.getId())
                    .branchId(branch.getId())
                    .action("CREATED")
                    .newPlanId(defaultPaidPlan.getId())
                    .newStatus("PENDING")
                    .notes("New branch created with PENDING subscription (no free access)")
                    .performedBy(actorId)
                    .build());
        }

        auditLogService.record("BRANCH", "BRANCH_CREATED", "CAFE_BRANCH", String.valueOf(branch.getId()),
                biz.getId(), branch.getId(), "CAFE", null,
                Map.of("branchName", branch.getBranchName(), "code", code), "SUCCESS");

        notificationService.dispatch("NEW_BRANCH", "IN_APP", biz.getOwnerUserId(), biz.getId(), branch.getId(),
                biz.getEmail(), "New Branch Added",
                "Branch '" + branch.getBranchName() + "' was added to '" + biz.getBusinessName() + "'.",
                Map.of("branchName", branch.getBranchName(), "businessName", biz.getBusinessName()));

        Map<Long, SubscriptionPlan> planMap = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));
        return toSummary(branch, biz.getBusinessName(), planMap);
    }

    @Transactional
    public PlatformBranchDto.BranchSummary updateBranch(Long id, PlatformBranchDto.UpdateRequest req) {
        CafeBranch branch = branchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found with ID: " + id));
        if (req.getBranchName() != null && !req.getBranchName().isBlank()) branch.setBranchName(req.getBranchName().trim());
        if (req.getBranchCode() != null && !req.getBranchCode().isBlank()) branch.setBranchCode(req.getBranchCode().trim().toUpperCase());
        if (req.getAddress() != null) branch.setAddress(req.getAddress().trim());
        if (req.getCity() != null) branch.setCity(req.getCity().trim());
        if (req.getState() != null) branch.setState(req.getState().trim());
        if (req.getPinCode() != null) branch.setPinCode(req.getPinCode().trim());
        if (req.getPhone() != null) branch.setPhone(req.getPhone().trim());
        if (req.getManagerName() != null) branch.setManagerName(req.getManagerName().trim());
        if (req.getBranchAdminUserId() != null) {
            CafeUser adminUser = userRepository.findById(req.getBranchAdminUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));
            if (!branch.getBusinessId().equals(adminUser.getBusinessId())) {
                throw new IllegalArgumentException("User belongs to a different business");
            }
            adminUser.setBranchId(branch.getId());
            userRepository.save(adminUser);
            branch.setBranchAdminUserId(adminUser.getId());
            branch.setAdminUsername(adminUser.getUsername());
            upsertBranchUser(branch.getBusinessId(), branch.getId(), adminUser.getId(), true);
        }
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        branch.setUpdatedBy(actor != null ? actor.getId() : null);
        branch = branchRepository.save(branch);

        auditLogService.record("BRANCH", "BRANCH_UPDATED", "CAFE_BRANCH", String.valueOf(id),
                branch.getBusinessId(), id, "CAFE", null, branch.getBranchName(), "SUCCESS");

        String bizName = businessRepository.findById(branch.getBusinessId()).map(CafeBusiness::getBusinessName).orElse("Business");
        Map<Long, SubscriptionPlan> planMap = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));
        return toSummary(branch, bizName, planMap);
    }

    @Transactional
    public PlatformBranchDto.BranchSummary updateBranchStatus(Long id, PlatformBranchDto.StatusRequest req) {
        CafeBranch branch = branchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found with ID: " + id));
        String oldStatus = branch.getStatus();
        String nextStatus = req.getStatus().trim().toUpperCase();
        if (!Set.of("ACTIVE", "INACTIVE", "SUSPENDED").contains(nextStatus)) {
            throw new IllegalArgumentException("Allowed branch statuses: ACTIVE, INACTIVE, SUSPENDED");
        }
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        branch.setStatus(nextStatus);
        branch.setUpdatedBy(actor != null ? actor.getId() : null);
        branch.setSuspendedAt("SUSPENDED".equals(nextStatus) ? LocalDateTime.now(ZoneOffset.UTC) : null);
        branch = branchRepository.save(branch);
        final Long updatedBranchId = branch.getId();

        boolean isActive = "ACTIVE".equals(nextStatus);
        userRepository.findByBusinessId(branch.getBusinessId()).stream()
                .filter(u -> updatedBranchId.equals(u.getBranchId()))
                .filter(u -> "BRANCH".equalsIgnoreCase(u.getUserScope()))
                .forEach(u -> {
                    u.setActive(isActive);
                    userRepository.save(u);
                });

        if ("SUSPENDED".equals(nextStatus)) {
            notificationService.dispatch("BRANCH_SUSPENDED", "IN_APP", null, branch.getBusinessId(), id,
                    null, "Branch Suspended", "Branch '" + branch.getBranchName() + "' has been suspended.",
                    Map.of("branchName", branch.getBranchName()));
        }

        auditLogService.record("BRANCH", "BRANCH_STATUS_CHANGED", "CAFE_BRANCH", String.valueOf(id),
                branch.getBusinessId(), id, "CAFE", oldStatus, nextStatus, "SUCCESS");

        String bizName = businessRepository.findById(branch.getBusinessId()).map(CafeBusiness::getBusinessName).orElse("Business");
        Map<Long, SubscriptionPlan> planMap = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));
        return toSummary(branch, bizName, planMap);
    }

    @Transactional
    public void assignUsers(Long branchId, PlatformBranchDto.AssignUsersRequest req) {
        CafeBranch branch = branchRepository.findById(branchId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));
        for (Long userId : req.getUserIds()) {
            CafeUser u = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
            if (!branch.getBusinessId().equals(u.getBusinessId())) {
                throw new IllegalArgumentException("User " + u.getUsername() + " does not belong to this branch's business");
            }
            u.setBranchId(branchId);
            userRepository.save(u);
            boolean isAdmin = req.getBranchAdminUserId() != null && req.getBranchAdminUserId().equals(userId);
            upsertBranchUser(branch.getBusinessId(), branchId, userId, isAdmin);
        }
        if (req.getBranchAdminUserId() != null) {
            branch.setBranchAdminUserId(req.getBranchAdminUserId());
            userRepository.findById(req.getBranchAdminUserId()).ifPresent(u -> branch.setAdminUsername(u.getUsername()));
            branchRepository.save(branch);
        }
        auditLogService.record("BRANCH", "BRANCH_USERS_ASSIGNED", "CAFE_BRANCH", String.valueOf(branchId),
                branch.getBusinessId(), branchId, "CAFE", null, req.getUserIds(), "SUCCESS");
    }

    private void upsertBranchUser(Long businessId, Long branchId, Long userId, boolean isAdmin) {
        BranchUser bu = branchUserRepository.findByBranchIdAndUserId(branchId, userId)
                .orElse(BranchUser.builder().businessId(businessId).branchId(branchId).userId(userId).build());
        bu.setIsBranchAdmin(isAdmin);
        bu.setActive(true);
        branchUserRepository.save(bu);
    }

    private PlatformBranchDto.BranchSummary toSummary(CafeBranch br, String bizName, Map<Long, SubscriptionPlan> planMap) {
        List<Subscription> subs = subscriptionRepository.findByBranchIdOrderByCreatedAtDesc(br.getId());
        Subscription currentSub = subs.isEmpty() ? null : subs.get(0);
        SubscriptionPlan plan = currentSub != null ? planMap.get(currentSub.getPlanId()) : null;
        long userCount = userRepository.findByBusinessId(br.getBusinessId()).stream()
                .filter(u -> br.getId().equals(u.getBranchId()))
                .count();

        return PlatformBranchDto.BranchSummary.builder()
                .id(br.getId())
                .businessId(br.getBusinessId())
                .businessName(bizName)
                .branchName(br.getBranchName())
                .branchCode(br.getBranchCode())
                .address(br.getAddress())
                .city(br.getCity())
                .state(br.getState())
                .pinCode(br.getPinCode())
                .phone(br.getPhone())
                .managerName(br.getManagerName())
                .branchAdminUserId(br.getBranchAdminUserId())
                .branchAdminUsername(br.getAdminUsername())
                .status(br.getStatus())
                .userCount(userCount)
                .subscriptionStatus(currentSub != null ? currentSub.getStatus() : "NONE")
                .subscriptionPlanName(plan != null ? plan.getName() : "None")
                .subscriptionPlanType(currentSub != null ? currentSub.getPlanType() : null)
                .subscriptionExpiresAtUtc(currentSub != null ? currentSub.getExpiresAtUtc() : null)
                .createdAt(br.getCreatedAt())
                .build();
    }
}

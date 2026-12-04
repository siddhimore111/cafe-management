package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformBranchDto;
import com.ajalkar.cafe.platform.dto.PlatformBusinessDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.*;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlatformBusinessService {

    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final CafeUserRepository userRepository;
    private final CafeSettingRepository settingRepository;
    private final ProductRepository productRepository;
    private final BusinessProductRepository businessProductRepository;
    private final BranchProductRepository branchProductRepository;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionHistoryRepository subscriptionHistoryRepository;
    private final PlatformPaymentRepository paymentRepository;
    private final PlatformInvoiceRepository invoiceRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final AuditLogRepository auditLogRepository;
    private final PlatformRoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final BusinessUserRepository businessUserRepository;
    private final BranchUserRepository branchUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final PlatformNotificationService notificationService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;

    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional(readOnly = true)
    public Page<PlatformBusinessDto.BusinessSummary> listBusinesses(String search, String status, String businessType, int page, int size) {
        return listBusinesses(search, status, businessType, null, page, size);
    }

    @Transactional(readOnly = true)
    public Page<PlatformBusinessDto.BusinessSummary> listBusinesses(String search, String status, String businessType, String subscriptionStatus, int page, int size) {
        List<CafeBusiness> all = businessRepository.findAll();
        String q = search != null ? search.trim().toLowerCase() : "";

        List<CafeBusiness> filtered = all.stream()
                .filter(b -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || status.equalsIgnoreCase(b.getStatus()))
                .filter(b -> businessType == null || businessType.isBlank() || "ALL".equalsIgnoreCase(businessType)
                        || businessType.equalsIgnoreCase(b.getBusinessType()))
                .filter(b -> q.isEmpty()
                        || (b.getBusinessName() != null && b.getBusinessName().toLowerCase().contains(q))
                        || (b.getOwnerName() != null && b.getOwnerName().toLowerCase().contains(q))
                        || (b.getEmail() != null && b.getEmail().toLowerCase().contains(q))
                        || (b.getCity() != null && b.getCity().toLowerCase().contains(q))
                        || (b.getMobile() != null && b.getMobile().toLowerCase().contains(q)))
                .sorted(Comparator.comparing(CafeBusiness::getId).reversed())
                .toList();

        List<PlatformBusinessDto.BusinessSummary> mapped = filtered.stream()
                .map(this::toSummary)
                .filter(s -> subscriptionStatus == null || subscriptionStatus.isBlank() || "ALL".equalsIgnoreCase(subscriptionStatus)
                        || subscriptionStatus.equalsIgnoreCase(s.getSubscriptionStatus()))
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int from = Math.min(safePage * safeSize, mapped.size());
        int to = Math.min(from + safeSize, mapped.size());
        List<PlatformBusinessDto.BusinessSummary> content = mapped.subList(from, to);
        return new PageImpl<>(content, PageRequest.of(safePage, safeSize), mapped.size());
    }

    @Transactional(readOnly = true)
    public String exportBusinessesCsv(String search, String status) {
        List<PlatformBusinessDto.BusinessSummary> rows = listBusinesses(search, status, null, 0, 5000).getContent();
        StringBuilder sb = new StringBuilder();
        sb.append("ID,Business Name,Owner Name,Email,Mobile,City,State,GSTIN,Type,Status,Branches,Users,Active Subscriptions,Created At\n");
        for (PlatformBusinessDto.BusinessSummary r : rows) {
            sb.append(r.getId()).append(',')
              .append(csv(r.getBusinessName())).append(',')
              .append(csv(r.getOwnerName())).append(',')
              .append(csv(r.getEmail())).append(',')
              .append(csv(r.getMobile())).append(',')
              .append(csv(r.getCity())).append(',')
              .append(csv(r.getState())).append(',')
              .append(csv(r.getGstin())).append(',')
              .append(csv(r.getBusinessType())).append(',')
              .append(csv(r.getStatus())).append(',')
              .append(r.getBranchCount()).append(',')
              .append(r.getUserCount()).append(',')
              .append(r.getActiveSubscriptionCount()).append(',')
              .append(r.getCreatedAt() != null ? r.getCreatedAt() : "")
              .append('\n');
        }
        return sb.toString();
    }

    @Transactional
    public PlatformBusinessDto.BusinessDetail createBusiness(PlatformBusinessDto.CreateRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new IllegalArgumentException("An account with email '" + email + "' already exists.");
        }

        String ownerUsername = req.getOwnerUsername() != null && !req.getOwnerUsername().isBlank()
                ? req.getOwnerUsername().trim()
                : deriveUniqueUsername(email, req.getOwnerName());
        if (userRepository.findByUsernameIgnoreCase(ownerUsername).isPresent()) {
            throw new IllegalArgumentException("Username '" + ownerUsername + "' is already taken.");
        }

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        Long actorId = actor != null ? actor.getId() : null;
        String bizType = req.getBusinessType() != null && "SINGLE".equalsIgnoreCase(req.getBusinessType())
                ? "SINGLE" : "MULTIPLE";
        String status = req.getStatus() != null && !req.getStatus().isBlank()
                ? req.getStatus().trim().toUpperCase() : "ACTIVE";

        CafeBusiness business = CafeBusiness.builder()
                .businessName(req.getBusinessName().trim())
                .businessType(bizType)
                .ownerName(req.getOwnerName().trim())
                .email(email)
                .mobile(req.getMobile().trim())
                .address(req.getAddress() != null ? req.getAddress().trim() : "")
                .city(req.getCity() != null && !req.getCity().isBlank() ? req.getCity().trim() : "Pune")
                .state(req.getState() != null && !req.getState().isBlank() ? req.getState().trim() : "Maharashtra")
                .country(req.getCountry() != null && !req.getCountry().isBlank() ? req.getCountry().trim() : "India")
                .pinCode(req.getPinCode() != null ? req.getPinCode().trim() : null)
                .gstin(req.getGstin() != null && !req.getGstin().isBlank() ? req.getGstin().trim().toUpperCase() : null)
                .status(status)
                .createdBy(actorId)
                .updatedBy(actorId)
                .build();
        business = businessRepository.save(business);

        // Primary HQ branch
        CafeBranch hqBranch = CafeBranch.builder()
                .businessId(business.getId())
                .branchName(business.getBusinessName() + " (HQ)")
                .branchCode("HQ-01")
                .address(business.getAddress())
                .city(business.getCity())
                .state(business.getState())
                .pinCode(business.getPinCode())
                .phone(business.getMobile())
                .managerName(business.getOwnerName())
                .adminUsername(ownerUsername)
                .status("ACTIVE".equalsIgnoreCase(status) ? "ACTIVE" : "INACTIVE")
                .createdBy(actorId)
                .updatedBy(actorId)
                .build();
        hqBranch = branchRepository.save(hqBranch);

        // Generate secure temporary password (hashed via BCrypt, never returned in API response)
        String tempPassword = generateTempPassword();
        CafeUser ownerUser = CafeUser.builder()
                .businessId(business.getId())
                .branchId(hqBranch.getId())
                .username(ownerUsername)
                .email(email)
                .phone(business.getMobile())
                .fullName(business.getOwnerName())
                .password(passwordEncoder.encode(tempPassword))
                .role("BUSINESS_OWNER")
                .userScope("BUSINESS")
                .active("ACTIVE".equalsIgnoreCase(status))
                .mustChangePassword(true)
                .createdBy(actorId)
                .updatedBy(actorId)
                .updatedAt(LocalDateTime.now(ZoneOffset.UTC))
                .build();
        ownerUser = userRepository.save(ownerUser);

        business.setOwnerUserId(ownerUser.getId());
        business = businessRepository.save(business);
        hqBranch.setBranchAdminUserId(ownerUser.getId());
        branchRepository.save(hqBranch);

        final Long finalOwnerId = ownerUser.getId();
        roleRepository.findByCode("BUSINESS_OWNER").ifPresent(r ->
                userRoleRepository.save(UserRole.builder().userId(finalOwnerId).roleId(r.getId()).assignedBy(actorId).build()));
        businessUserRepository.save(BusinessUser.builder()
                .businessId(business.getId())
                .userId(ownerUser.getId())
                .isPrimaryOwner(true)
                .active(true)
                .build());
        branchUserRepository.save(BranchUser.builder()
                .businessId(business.getId())
                .branchId(hqBranch.getId())
                .userId(ownerUser.getId())
                .isBranchAdmin(true)
                .active(true)
                .build());

        // Initialize Cafe settings
        CafeSetting setting = CafeSetting.builder()
                .businessId(business.getId())
                .restaurantName(business.getBusinessName())
                .tradeName(business.getBusinessName())
                .ownerName(business.getOwnerName())
                .email(business.getEmail())
                .phone(business.getMobile())
                .address(business.getAddress())
                .state(business.getState())
                .pin(business.getPinCode())
                .gstNumber(business.getGstin())
                .currency("INR (₹)")
                .build();
        settingRepository.save(setting);

        // Assign CAFE product + initial subscription on HQ branch
        Product cafeProduct = productRepository.findByCode("CAFE")
                .orElseThrow(() -> new IllegalStateException("CAFE product catalog entry missing"));
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);

        businessProductRepository.save(BusinessProduct.builder()
                .businessId(business.getId())
                .productId(cafeProduct.getId())
                .status("ACTIVE")
                .activatedAt(nowUtc)
                .createdBy(actorId)
                .updatedBy(actorId)
                .build());

        branchProductRepository.save(BranchProduct.builder()
                .businessId(business.getId())
                .branchId(hqBranch.getId())
                .productId(cafeProduct.getId())
                .status("ACTIVE")
                .createdBy(actorId)
                .updatedBy(actorId)
                .build());

        SubscriptionPlan plan = req.getInitialPlanId() != null
                ? planRepository.findById(req.getInitialPlanId())
                    .orElseThrow(() -> new ResourceNotFoundException("Subscription plan not found"))
                : planRepository.findByCode("CAFE_TRIAL_28D")
                    .orElseThrow(() -> new IllegalStateException("Default trial plan missing"));

        String subStatus = "TRIAL".equalsIgnoreCase(plan.getPlanType()) ? "TRIAL" : "ACTIVE";
        LocalDateTime expiresAt = resolveExpiry(plan, nowUtc);
        Subscription sub = subscriptionRepository.save(Subscription.builder()
                .businessId(business.getId())
                .branchId(hqBranch.getId())
                .productId(cafeProduct.getId())
                .planId(plan.getId())
                .planType(plan.getPlanType())
                .status(subStatus)
                .startsAtUtc(nowUtc)
                .expiresAtUtc(expiresAt)
                .trialUsed("TRIAL".equalsIgnoreCase(plan.getPlanType()))
                .autoRenew(false)
                .active(true)
                .createdBy(actorId)
                .updatedBy(actorId)
                .build());

        subscriptionHistoryRepository.save(SubscriptionHistory.builder()
                .subscriptionId(sub.getId())
                .businessId(business.getId())
                .branchId(hqBranch.getId())
                .action("TRIAL".equalsIgnoreCase(plan.getPlanType()) ? "TRIAL_STARTED" : "ACTIVATED")
                .newPlanId(plan.getId())
                .newStatus(subStatus)
                .notes("Initial subscription provisioned with business registration")
                .performedBy(actorId)
                .build());

        auditLogService.record("BUSINESS", "BUSINESS_CREATED", "CAFE_BUSINESS", String.valueOf(business.getId()),
                business.getId(), hqBranch.getId(), "CAFE", null,
                Map.of("businessName", business.getBusinessName(), "ownerEmail", email, "plan", plan.getCode()),
                "SUCCESS");

        notificationService.dispatch(
                "BUSINESS_REGISTERED",
                "EMAIL",
                ownerUser.getId(),
                business.getId(),
                hqBranch.getId(),
                email,
                "Welcome to Ajalkar Cafe Platform - Account Activated",
                "Hello " + ownerUser.getFullName() + ", your business '" + business.getBusinessName()
                        + "' is registered. Username: " + ownerUsername
                        + ". Use 'Forgot Password' on login or your configured activation channel to set your password.",
                Map.of("businessName", business.getBusinessName())
        );

        if (realTimeSyncService != null) {
            realTimeSyncService.publishAfterCommit(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("BUSINESS_REGISTERED")
                    .businessId(business.getId())
                    .branchId(hqBranch.getId())
                    .branchName(hqBranch.getBranchName())
                    .entityId(String.valueOf(business.getId()))
                    .action("CREATE")
                    .timestamp(System.currentTimeMillis())
                    .message("New business registered: " + business.getBusinessName())
                    .build());
        }

        return getBusinessDetail(business.getId());
    }

    @Transactional(readOnly = true)
    public PlatformBusinessDto.BusinessDetail getBusinessDetail(Long id) {
        CafeBusiness biz = businessRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Business not found with ID: " + id));

        CafeUser owner = biz.getOwnerUserId() != null ? userRepository.findById(biz.getOwnerUserId()).orElse(null) : null;
        List<CafeBranch> branches = branchRepository.findByBusinessId(id);
        Map<Long, String> branchNameMap = branches.stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));
        Map<Long, String> productNameMap = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, Product::getName, (a, b) -> a));
        Map<Long, Product> productMap = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, p -> p, (a, b) -> a));
        Map<Long, SubscriptionPlan> planMap = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));

        List<Subscription> allSubs = subscriptionRepository.findByBusinessIdOrderByCreatedAtDesc(id);
        List<PlatformBusinessDto.SubscriptionItem> subDtos = allSubs.stream().map(s -> {
            SubscriptionPlan pl = planMap.get(s.getPlanId());
            return PlatformBusinessDto.SubscriptionItem.builder()
                    .id(s.getId())
                    .branchId(s.getBranchId())
                    .branchName(branchNameMap.getOrDefault(s.getBranchId(), "Branch #" + s.getBranchId()))
                    .productId(s.getProductId())
                    .productName(productNameMap.getOrDefault(s.getProductId(), "Cafe Management"))
                    .planId(s.getPlanId())
                    .planName(pl != null ? pl.getName() : s.getPlanType())
                    .planType(s.getPlanType())
                    .status(s.getStatus())
                    .startsAtUtc(s.getStartsAtUtc())
                    .expiresAtUtc(s.getExpiresAtUtc())
                    .build();
        }).toList();

        List<PlatformBusinessDto.SubscriptionItem> activeSubs = subDtos.stream()
                .filter(s -> Set.of("ACTIVE", "TRIAL").contains(s.getStatus()))
                .toList();

        List<PlatformBranchDto.BranchSummary> branchDtos = branches.stream().map(br -> {
            Subscription activeSub = allSubs.stream()
                    .filter(s -> s.getBranchId().equals(br.getId()))
                    .findFirst().orElse(null);
            SubscriptionPlan pl = activeSub != null ? planMap.get(activeSub.getPlanId()) : null;
            return PlatformBranchDto.BranchSummary.builder()
                    .id(br.getId())
                    .businessId(br.getBusinessId())
                    .businessName(biz.getBusinessName())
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
                    .userCount(userRepository.findByBusinessId(id).stream().filter(u -> br.getId().equals(u.getBranchId())).count())
                    .subscriptionStatus(activeSub != null ? activeSub.getStatus() : "NONE")
                    .subscriptionPlanName(pl != null ? pl.getName() : "None")
                    .subscriptionPlanType(activeSub != null ? activeSub.getPlanType() : null)
                    .subscriptionExpiresAtUtc(activeSub != null ? activeSub.getExpiresAtUtc() : null)
                    .createdAt(br.getCreatedAt())
                    .build();
        }).toList();

        List<PlatformBusinessDto.BusinessUserItem> userDtos = userRepository.findByBusinessId(id).stream()
                .map(u -> PlatformBusinessDto.BusinessUserItem.builder()
                        .id(u.getId())
                        .username(u.getUsername())
                        .fullName(u.getFullName())
                        .email(u.getEmail())
                        .phone(u.getPhone())
                        .role(u.getRole())
                        .branchId(u.getBranchId())
                        .branchName(u.getBranchId() != null ? branchNameMap.getOrDefault(u.getBranchId(), "Branch #" + u.getBranchId()) : "All Branches")
                        .active(u.getActive())
                        .lastLoginAt(u.getLastLoginAt())
                        .build())
                .toList();

        List<PlatformBusinessDto.ProductAssignmentItem> prodDtos = businessProductRepository.findByBusinessId(id).stream()
                .map(bp -> {
                    Product pr = productMap.get(bp.getProductId());
                    return PlatformBusinessDto.ProductAssignmentItem.builder()
                            .productId(bp.getProductId())
                            .productCode(pr != null ? pr.getCode() : "CAFE")
                            .productName(pr != null ? pr.getName() : "Cafe Management")
                            .status(bp.getStatus())
                            .activatedAt(bp.getActivatedAt())
                            .build();
                }).toList();

        List<PlatformBusinessDto.PaymentItem> payDtos = paymentRepository.findByBusinessIdOrderByCreatedAtDesc(id).stream()
                .map(p -> PlatformBusinessDto.PaymentItem.builder()
                        .id(p.getId())
                        .paymentRef(p.getPaymentRef())
                        .branchId(p.getBranchId())
                        .branchName(branchNameMap.getOrDefault(p.getBranchId(), "Branch #" + p.getBranchId()))
                        .totalAmount(p.getTotalAmount())
                        .status(p.getStatus())
                        .gateway(p.getGateway())
                        .paidAtUtc(p.getPaidAtUtc())
                        .createdAt(p.getCreatedAt())
                        .build())
                .toList();

        List<PlatformBusinessDto.InvoiceItem> invDtos = invoiceRepository.findByBusinessIdOrderByIssuedAtUtcDesc(id).stream()
                .map(inv -> PlatformBusinessDto.InvoiceItem.builder()
                        .id(inv.getId())
                        .invoiceNumber(inv.getInvoiceNumber())
                        .planName(inv.getPlanName())
                        .branchName(inv.getBranchName())
                        .finalAmount(inv.getFinalAmount())
                        .paymentStatus(inv.getPaymentStatus())
                        .issuedAtUtc(inv.getIssuedAtUtc())
                        .build())
                .toList();

        List<PlatformBusinessDto.ActivityItem> actDtos = auditLogRepository
                .findByBusinessIdOrderByCreatedAtUtcDesc(id, PageRequest.of(0, 25))
                .getContent().stream()
                .map(a -> PlatformBusinessDto.ActivityItem.builder()
                        .id(a.getId())
                        .username(a.getUsername())
                        .module(a.getModule())
                        .action(a.getAction())
                        .result(a.getResult())
                        .createdAtUtc(a.getCreatedAtUtc())
                        .build())
                .toList();

        List<PlatformBusinessDto.TicketItem> ticketDtos = supportTicketRepository.findByBusinessIdOrderByUpdatedAtDesc(id).stream()
                .map(t -> PlatformBusinessDto.TicketItem.builder()
                        .id(t.getId())
                        .ticketNumber(t.getTicketNumber())
                        .subject(t.getSubject())
                        .priority(t.getPriority())
                        .status(t.getStatus())
                        .updatedAt(t.getUpdatedAt())
                        .build())
                .toList();

        return PlatformBusinessDto.BusinessDetail.builder()
                .id(biz.getId())
                .businessName(biz.getBusinessName())
                .ownerName(biz.getOwnerName())
                .email(biz.getEmail())
                .mobile(biz.getMobile())
                .address(biz.getAddress())
                .city(biz.getCity())
                .state(biz.getState())
                .country(biz.getCountry())
                .pinCode(biz.getPinCode())
                .gstin(biz.getGstin())
                .businessType(biz.getBusinessType())
                .status(biz.getStatus())
                .createdAt(biz.getCreatedAt())
                .updatedAt(biz.getUpdatedAt())
                .archivedAt(biz.getArchivedAt())
                .owner(owner != null ? PlatformBusinessDto.OwnerSummary.builder()
                        .userId(owner.getId())
                        .username(owner.getUsername())
                        .fullName(owner.getFullName())
                        .email(owner.getEmail())
                        .phone(owner.getPhone())
                        .active(owner.getActive())
                        .lastLoginAt(owner.getLastLoginAt())
                        .build() : null)
                .products(prodDtos)
                .branches(branchDtos)
                .users(userDtos)
                .activeSubscriptions(activeSubs)
                .subscriptionHistory(subDtos)
                .payments(payDtos)
                .invoices(invDtos)
                .activities(actDtos)
                .supportTickets(ticketDtos)
                .build();
    }

    @Transactional
    public PlatformBusinessDto.BusinessDetail updateBusiness(Long id, PlatformBusinessDto.UpdateRequest req) {
        CafeBusiness biz = businessRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Business not found with ID: " + id));
        String oldSnapshot = biz.getBusinessName() + "|" + biz.getStatus() + "|" + biz.getGstin();

        if (req.getBusinessName() != null && !req.getBusinessName().isBlank()) biz.setBusinessName(req.getBusinessName().trim());
        if (req.getOwnerName() != null) biz.setOwnerName(req.getOwnerName().trim());
        if (req.getEmail() != null) biz.setEmail(req.getEmail().trim().toLowerCase());
        if (req.getMobile() != null) biz.setMobile(req.getMobile().trim());
        if (req.getAddress() != null) biz.setAddress(req.getAddress().trim());
        if (req.getCity() != null) biz.setCity(req.getCity().trim());
        if (req.getState() != null) biz.setState(req.getState().trim());
        if (req.getCountry() != null) biz.setCountry(req.getCountry().trim());
        if (req.getPinCode() != null) biz.setPinCode(req.getPinCode().trim());
        if (req.getGstin() != null) biz.setGstin(req.getGstin().trim().toUpperCase());
        if (req.getBusinessType() != null && !req.getBusinessType().isBlank()) biz.setBusinessType(req.getBusinessType().trim().toUpperCase());

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        biz.setUpdatedBy(actor != null ? actor.getId() : null);
        businessRepository.save(biz);

        auditLogService.record("BUSINESS", "BUSINESS_UPDATED", "CAFE_BUSINESS", String.valueOf(id),
                id, null, "CAFE", oldSnapshot, biz.getBusinessName() + "|" + biz.getStatus() + "|" + biz.getGstin(), "SUCCESS");

        return getBusinessDetail(id);
    }

    @Transactional
    public PlatformBusinessDto.BusinessSummary updateBusinessStatus(Long id, PlatformBusinessDto.StatusRequest req) {
        CafeBusiness biz = businessRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Business not found with ID: " + id));
        String oldStatus = biz.getStatus();
        String nextStatus = req.getStatus().trim().toUpperCase();
        if (!Set.of("ACTIVE", "INACTIVE", "SUSPENDED", "ARCHIVED").contains(nextStatus)) {
            throw new IllegalArgumentException("Invalid status. Allowed: ACTIVE, INACTIVE, SUSPENDED, ARCHIVED");
        }

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        biz.setStatus(nextStatus);
        biz.setUpdatedBy(actor != null ? actor.getId() : null);
        if ("ARCHIVED".equals(nextStatus)) {
            biz.setArchivedAt(LocalDateTime.now(ZoneOffset.UTC));
        } else if ("ACTIVE".equals(nextStatus)) {
            biz.setArchivedAt(null);
        }
        businessRepository.save(biz);

        if ("SUSPENDED".equals(nextStatus) && biz.getEmail() != null) {
            notificationService.dispatch(
                    "BUSINESS_SUSPENDED", "EMAIL", biz.getOwnerUserId(), id, null,
                    biz.getEmail(), "Business Account Suspended",
                    "Business '" + biz.getBusinessName() + "' has been suspended. Reason: " + (req.getReason() != null ? req.getReason() : "Administrative action"),
                    Map.of("businessName", biz.getBusinessName())
            );
        }

        auditLogService.record("BUSINESS", "BUSINESS_STATUS_CHANGED", "CAFE_BUSINESS", String.valueOf(id),
                id, null, "CAFE", oldStatus, nextStatus + (req.getReason() != null ? " (" + req.getReason() + ")" : ""), "SUCCESS");

        return toSummary(biz);
    }

    private PlatformBusinessDto.BusinessSummary toSummary(CafeBusiness b) {
        List<CafeBranch> branches = branchRepository.findByBusinessId(b.getId());
        List<CafeUser> users = userRepository.findByBusinessId(b.getId());
        List<Subscription> subs = subscriptionRepository.findByBusinessIdOrderByCreatedAtDesc(b.getId());
        long activeSubCount = subs.stream().filter(s -> Set.of("ACTIVE", "TRIAL").contains(s.getStatus())).count();
        List<String> products = businessProductRepository.findByBusinessId(b.getId()).stream()
                .map(bp -> productRepository.findById(bp.getProductId()).map(Product::getCode).orElse("CAFE"))
                .distinct().toList();

        Subscription primarySub = subs.stream()
                .filter(s -> "ACTIVE".equalsIgnoreCase(s.getStatus()))
                .findFirst()
                .or(() -> subs.stream().filter(s -> "TRIAL".equalsIgnoreCase(s.getStatus())).findFirst())
                .or(() -> subs.stream().findFirst())
                .orElse(null);

        SubscriptionPlan primaryPlan = primarySub != null && primarySub.getPlanId() != null
                ? planRepository.findById(primarySub.getPlanId()).orElse(null)
                : null;

        Long primaryBranchId = primarySub != null && primarySub.getBranchId() != null
                ? primarySub.getBranchId()
                : (branches.isEmpty() ? null : branches.get(0).getId());

        String planName = primaryPlan != null
                ? primaryPlan.getName()
                : (primarySub != null ? primarySub.getPlanType() : "No Plan");

        return PlatformBusinessDto.BusinessSummary.builder()
                .id(b.getId())
                .businessName(b.getBusinessName())
                .ownerName(b.getOwnerName())
                .email(b.getEmail())
                .mobile(b.getMobile())
                .city(b.getCity())
                .state(b.getState())
                .country(b.getCountry())
                .pinCode(b.getPinCode())
                .gstin(b.getGstin())
                .businessType(b.getBusinessType())
                .status(b.getStatus())
                .products(products.isEmpty() ? List.of("CAFE") : products)
                .branchCount(branches.size())
                .userCount(users.size())
                .activeSubscriptionCount(activeSubCount)
                .currentPlanId(primarySub != null ? primarySub.getPlanId() : null)
                .currentPlanName(planName)
                .currentPlanType(primarySub != null ? primarySub.getPlanType() : null)
                .subscriptionStatus(primarySub != null ? primarySub.getStatus() : "NONE")
                .subscriptionExpiresAtUtc(primarySub != null ? primarySub.getExpiresAtUtc() : null)
                .primaryBranchId(primaryBranchId)
                .primarySubscriptionId(primarySub != null ? primarySub.getId() : null)
                .createdAt(b.getCreatedAt())
                .archivedAt(b.getArchivedAt())
                .build();
    }

    public LocalDateTime resolveExpiry(SubscriptionPlan plan, LocalDateTime startsAtUtc) {
        if ("LIFETIME".equalsIgnoreCase(plan.getPlanType())) {
            return null;
        }
        if (plan.getDurationMonths() != null && plan.getDurationMonths() > 0) {
            return startsAtUtc.plusMonths(plan.getDurationMonths());
        }
        int days = plan.getDurationDays() != null && plan.getDurationDays() > 0 ? plan.getDurationDays() : 28;
        return startsAtUtc.plusDays(days);
    }

    private String deriveUniqueUsername(String email, String ownerName) {
        String base = ownerName != null && !ownerName.isBlank()
                ? ownerName.trim().toLowerCase().replaceAll("[^a-z0-9]", "")
                : email.split("@")[0].replaceAll("[^a-z0-9]", "");
        if (base.isBlank()) base = "owner";
        String candidate = base;
        int suffix = 1;
        while (userRepository.findByUsernameIgnoreCase(candidate).isPresent()) {
            candidate = base + suffix++;
        }
        return candidate;
    }

    private String generateTempPassword() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#!";
        StringBuilder sb = new StringBuilder(14);
        for (int i = 0; i < 14; i++) {
            sb.append(chars.charAt(secureRandom.nextInt(chars.length())));
        }
        return sb.toString();
    }

    private String csv(String v) {
        if (v == null) return "";
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }
}

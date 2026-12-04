package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformPaymentDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PlatformPaymentService {

    private final PlatformPaymentRepository paymentRepository;
    private final PaymentWebhookEventRepository webhookEventRepository;
    private final PlatformInvoiceRepository invoiceRepository;
    private final RefundRepository refundRepository;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionHistoryRepository historyRepository;
    private final ProductRepository productRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final PlatformSettingRepository settingRepository;
    private final RazorpayClientService razorpayClientService;
    private final PlatformInvoiceService invoiceService;
    private final PlatformSubscriptionService subscriptionService;
    private final PlatformNotificationService notificationService;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    @Transactional
    public PlatformPaymentDto.CreateOrderResponse createPaymentOrder(PlatformPaymentDto.CreateOrderRequest req) {
        Long effBizId = SecurityUtils.isPlatformUser() && req.getBusinessId() != null
                ? req.getBusinessId()
                : SecurityUtils.validateAndGetBusinessId(req.getBusinessId());

        CafeBusiness biz = businessRepository.findById(effBizId)
                .orElseThrow(() -> new ResourceNotFoundException("Business not found"));
        CafeBranch branch = branchRepository.findByIdAndBusinessId(req.getBranchId(), effBizId)
                .orElseThrow(() -> new IllegalArgumentException("Branch does not belong to specified business"));
        SubscriptionPlan plan = planRepository.findById(req.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("Subscription plan not found"));

        if ("TRIAL".equalsIgnoreCase(plan.getPlanType())) {
            throw new IllegalArgumentException("Free trial plans do not require gateway checkout.");
        }

        // Compute authoritative BigDecimal GST breakdown
        BigDecimal base = plan.getBasePrice() != null ? plan.getBasePrice() : BigDecimal.ZERO;
        BigDecimal discount = plan.getDiscountAmount() != null ? plan.getDiscountAmount() : BigDecimal.ZERO;
        BigDecimal gstRate = plan.getGstRate() != null ? plan.getGstRate() : getDefaultGstRate();
        boolean taxInclusive = Boolean.TRUE.equals(plan.getTaxInclusive());

        BigDecimal netAfterDiscount = base.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal taxableAmount;
        BigDecimal gstAmount;
        BigDecimal totalAmount;

        if (taxInclusive && gstRate.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal divisor = BigDecimal.ONE.add(gstRate.divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP));
            taxableAmount = netAfterDiscount.divide(divisor, 2, RoundingMode.HALF_UP);
            gstAmount = netAfterDiscount.subtract(taxableAmount).setScale(2, RoundingMode.HALF_UP);
            totalAmount = netAfterDiscount.setScale(2, RoundingMode.HALF_UP);
        } else {
            taxableAmount = netAfterDiscount.setScale(2, RoundingMode.HALF_UP);
            gstAmount = taxableAmount.multiply(gstRate).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            totalAmount = taxableAmount.add(gstAmount).setScale(2, RoundingMode.HALF_UP);
        }

        String platformStateCode = getSetting("gst.platform_state_code", "27");
        String bizGstin = biz.getGstin();
        boolean isInterState = bizGstin != null && bizGstin.length() >= 2 && !bizGstin.substring(0, 2).equals(platformStateCode);

        BigDecimal cgst = isInterState ? BigDecimal.ZERO : gstAmount.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
        BigDecimal sgst = isInterState ? BigDecimal.ZERO : gstAmount.subtract(cgst);
        BigDecimal igst = isInterState ? gstAmount : BigDecimal.ZERO;

        String paymentRef = "PAY-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        long paise = totalAmount.multiply(new BigDecimal("100")).longValue();

        String gatewayOrderId = razorpayClientService.createOrder(
                paise, "INR", paymentRef,
                Map.of("businessId", effBizId, "branchId", branch.getId(), "planId", plan.getId())
        );

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        PlatformPayment payment = paymentRepository.save(PlatformPayment.builder()
                .paymentRef(paymentRef)
                .businessId(effBizId)
                .branchId(branch.getId())
                .productId(plan.getProductId())
                .planId(plan.getId())
                .gateway("RAZORPAY")
                .gatewayOrderId(gatewayOrderId)
                .baseAmount(base)
                .discountAmount(discount)
                .taxableAmount(taxableAmount)
                .gstRate(gstRate)
                .cgstAmount(cgst)
                .sgstAmount(sgst)
                .igstAmount(igst)
                .totalAmount(totalAmount)
                .currency("INR")
                .status("PENDING")
                .createdBy(actor != null ? actor.getId() : null)
                .build());

        auditLogService.record("PAYMENT", "PAYMENT_ORDER_CREATED", "PLATFORM_PAYMENT", String.valueOf(payment.getId()),
                effBizId, branch.getId(), "CAFE", null, paymentRef + ":" + totalAmount, "SUCCESS");

        return PlatformPaymentDto.CreateOrderResponse.builder()
                .paymentId(payment.getId())
                .paymentRef(paymentRef)
                .gateway("RAZORPAY")
                .gatewayOrderId(gatewayOrderId)
                .keyId(razorpayClientService.getKeyId())
                .amountInPaise(paise)
                .currency("INR")
                .baseAmount(base)
                .discountAmount(discount)
                .taxableAmount(taxableAmount)
                .gstRate(gstRate)
                .cgstAmount(cgst)
                .sgstAmount(sgst)
                .igstAmount(igst)
                .totalAmount(totalAmount)
                .planName(plan.getName())
                .branchName(branch.getBranchName())
                .businessName(biz.getBusinessName())
                .build();
    }

    @Transactional
    public PlatformPaymentDto.PaymentDetail verifyAndActivate(PlatformPaymentDto.VerifyPaymentRequest req) {
        PlatformPayment payment = paymentRepository.findByGatewayOrderId(req.getRazorpayOrderId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Payment order not found"));

        if ("SUCCESS".equalsIgnoreCase(payment.getStatus())) {
            return getPaymentDetail(payment.getId());
        }

        boolean validSig = razorpayClientService.verifyPaymentSignature(
                req.getRazorpayOrderId().trim(),
                req.getRazorpayPaymentId().trim(),
                req.getRazorpaySignature().trim()
        );
        if (!validSig) {
            payment.setStatus("FAILED");
            payment.setFailureReason("HMAC signature verification failed");
            paymentRepository.save(payment);
            auditLogService.record("PAYMENT", "PAYMENT_VERIFICATION_FAILED", "PLATFORM_PAYMENT", String.valueOf(payment.getId()),
                    payment.getBusinessId(), payment.getBranchId(), "CAFE", "PENDING", "FAILED", "FAILURE");
            throw new IllegalArgumentException("Payment signature verification failed.");
        }

        markPaymentPendingApproval(payment, req.getRazorpayPaymentId().trim(), req.getRazorpaySignature().trim());
        return getPaymentDetail(payment.getId());
    }

    @Transactional
    public PlatformPaymentDto.PaymentDetail approvePayment(Long paymentId) {
        PlatformPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        if ("SUCCESS".equalsIgnoreCase(payment.getStatus())) {
            return getPaymentDetail(payment.getId());
        }
        if ("FAILED".equalsIgnoreCase(payment.getStatus()) || "REFUNDED".equalsIgnoreCase(payment.getStatus())) {
            throw new IllegalArgumentException("Cannot approve a payment with status " + payment.getStatus());
        }
        String gwPayId = payment.getGatewayPaymentId() != null ? payment.getGatewayPaymentId() : "MANUAL_APPROVED";
        String gwSig = payment.getGatewaySignature() != null ? payment.getGatewaySignature() : "SUPERADMIN_APPROVED";
        settleVerifiedPayment(payment, gwPayId, gwSig);
        return getPaymentDetail(payment.getId());
    }

    @Transactional
    public void processWebhook(String rawPayload, String signatureHeader, String eventIdHeader) {
        boolean sigValid = razorpayClientService.verifyWebhookSignature(rawPayload, signatureHeader);
        if (!sigValid) {
            throw new SecurityException("Invalid Razorpay webhook signature");
        }

        try {
            JsonNode root = objectMapper.readTree(rawPayload);
            String eventType = root.has("event") ? root.get("event").asText() : "unknown";
            String eventId = (eventIdHeader != null && !eventIdHeader.isBlank())
                    ? eventIdHeader.trim()
                    : razorpayClientService.hmacSha256Hex(rawPayload, "dedup");

            if (webhookEventRepository.existsByEventId(eventId)) {
                log.info("Ignoring duplicate Razorpay webhook event {}", eventId);
                return;
            }

            PaymentWebhookEvent evt = webhookEventRepository.save(PaymentWebhookEvent.builder()
                    .gateway("RAZORPAY")
                    .eventId(eventId)
                    .eventType(eventType)
                    .payloadJson(rawPayload)
                    .signatureVerified(true)
                    .processed(false)
                    .build());

            JsonNode payEntity = root.path("payload").path("payment").path("entity");
            String orderId = payEntity.path("order_id").asText(null);
            String paymentId = payEntity.path("id").asText(null);

            if (orderId != null) {
                paymentRepository.findByGatewayOrderId(orderId).ifPresent(payment -> {
                    if ("payment.captured".equalsIgnoreCase(eventType) && !"SUCCESS".equalsIgnoreCase(payment.getStatus())) {
                        markPaymentPendingApproval(payment, paymentId, "WEBHOOK_VERIFIED");
                        evt.setProcessingNotes("Recorded payment pending Super Admin approval for order " + orderId);
                    } else if ("payment.failed".equalsIgnoreCase(eventType) && "PENDING".equalsIgnoreCase(payment.getStatus())) {
                        payment.setStatus("FAILED");
                        payment.setFailureReason(payEntity.path("error_description").asText("Payment failed at gateway"));
                        paymentRepository.save(payment);
                        evt.setProcessingNotes("Marked payment FAILED for order " + orderId);
                    }
                });
            }

            evt.setProcessed(true);
            evt.setProcessedAtUtc(LocalDateTime.now(ZoneOffset.UTC));
            webhookEventRepository.save(evt);
        } catch (SecurityException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Webhook processing failed: " + ex.getMessage(), ex);
        }
    }

    private void markPaymentPendingApproval(PlatformPayment payment, String gatewayPaymentId, String signature) {
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        payment.setGatewayPaymentId(gatewayPaymentId);
        payment.setGatewaySignature(signature);
        payment.setStatus("PENDING");
        payment.setPaidAtUtc(nowUtc);
        payment = paymentRepository.save(payment);

        SubscriptionPlan plan = planRepository.findById(payment.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));

        Optional<Subscription> existingOpt = subscriptionRepository.findFirstByBranchIdAndProductIdAndStatusInOrderByCreatedAtDesc(
                payment.getBranchId(), payment.getProductId(), List.of("TRIAL", "ACTIVE", "PENDING", "EXPIRED"));
        Subscription sub;
        if (existingOpt.isPresent()) {
            sub = existingOpt.get();
            String oldStatus = sub.getStatus();
            Long oldPlanId = sub.getPlanId();
            sub.setPlanId(plan.getId());
            sub.setPlanType(plan.getPlanType());
            sub.setStatus("PENDING");
            sub.setActive(false);
            sub.setLastPaymentId(payment.getId());
            sub.setNotes("Payment submitted (" + payment.getPaymentRef() + "). Waiting for Super Admin approval.");
            sub = subscriptionRepository.save(sub);

            historyRepository.save(SubscriptionHistory.builder()
                    .subscriptionId(sub.getId())
                    .businessId(sub.getBusinessId())
                    .branchId(sub.getBranchId())
                    .action("PAYMENT_PENDING_APPROVAL")
                    .oldPlanId(oldPlanId)
                    .newPlanId(plan.getId())
                    .oldStatus(oldStatus)
                    .newStatus("PENDING")
                    .notes("Payment " + payment.getPaymentRef() + " waiting for Super Admin approval")
                    .build());
        } else {
            sub = subscriptionRepository.save(Subscription.builder()
                    .businessId(payment.getBusinessId())
                    .branchId(payment.getBranchId())
                    .productId(payment.getProductId())
                    .planId(plan.getId())
                    .planType(plan.getPlanType())
                    .status("PENDING")
                    .startsAtUtc(nowUtc)
                    .expiresAtUtc(nowUtc)
                    .trialUsed(false)
                    .lastPaymentId(payment.getId())
                    .active(false)
                    .notes("Payment submitted (" + payment.getPaymentRef() + "). Waiting for Super Admin approval.")
                    .build());

            historyRepository.save(SubscriptionHistory.builder()
                    .subscriptionId(sub.getId())
                    .businessId(sub.getBusinessId())
                    .branchId(sub.getBranchId())
                    .action("PAYMENT_PENDING_APPROVAL")
                    .newPlanId(plan.getId())
                    .newStatus("PENDING")
                    .notes("Payment " + payment.getPaymentRef() + " waiting for Super Admin approval")
                    .build());
        }

        payment.setSubscriptionId(sub.getId());
        paymentRepository.save(payment);

        String email = businessRepository.findById(payment.getBusinessId()).map(CafeBusiness::getEmail).orElse(null);
        notificationService.dispatch("PAYMENT_PENDING_APPROVAL", "IN_APP", null, payment.getBusinessId(), payment.getBranchId(),
                email, "Payment Pending Super Admin Approval - " + payment.getPaymentRef(),
                "Payment " + payment.getPaymentRef() + " of INR " + payment.getTotalAmount() + " received and awaiting Super Admin approval.",
                Map.of("paymentRef", payment.getPaymentRef(), "amount", payment.getTotalAmount().toPlainString()));

        auditLogService.record("PAYMENT", "PAYMENT_PENDING_APPROVAL", "PLATFORM_PAYMENT", String.valueOf(payment.getId()),
                payment.getBusinessId(), payment.getBranchId(), "CAFE", "PENDING", "PENDING", "SUCCESS");
    }

    private void settleVerifiedPayment(PlatformPayment payment, String gatewayPaymentId, String signature) {
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        payment.setGatewayPaymentId(gatewayPaymentId);
        payment.setGatewaySignature(signature);
        payment.setStatus("SUCCESS");
        payment.setPaidAtUtc(nowUtc);
        payment = paymentRepository.save(payment);

        SubscriptionPlan plan = planRepository.findById(payment.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found"));

        // Activate or renew branch subscription
        Optional<Subscription> existingOpt = subscriptionRepository.findFirstByBranchIdAndProductIdAndStatusInOrderByCreatedAtDesc(
                payment.getBranchId(), payment.getProductId(), List.of("TRIAL", "ACTIVE", "PENDING"));
        Subscription sub;
        if (existingOpt.isPresent()) {
            sub = existingOpt.get();
            String oldStatus = sub.getStatus();
            Long oldPlanId = sub.getPlanId();
            LocalDateTime base = ("ACTIVE".equalsIgnoreCase(oldStatus) && sub.getExpiresAtUtc() != null && sub.getExpiresAtUtc().isAfter(nowUtc))
                    ? sub.getExpiresAtUtc() : nowUtc;
            sub.setPlanId(plan.getId());
            sub.setPlanType(plan.getPlanType());
            sub.setStatus("ACTIVE");
            sub.setActive(true);
            sub.setLastPaymentId(payment.getId());
            sub.setExpiresAtUtc(subscriptionService.computeExpiry(plan, base));
            sub = subscriptionRepository.save(sub);

            historyRepository.save(SubscriptionHistory.builder()
                    .subscriptionId(sub.getId())
                    .businessId(sub.getBusinessId())
                    .branchId(sub.getBranchId())
                    .action("ACTIVATED")
                    .oldPlanId(oldPlanId)
                    .newPlanId(plan.getId())
                    .oldStatus(oldStatus)
                    .newStatus("ACTIVE")
                    .notes("Activated via verified payment " + payment.getPaymentRef())
                    .build());
        } else {
            sub = subscriptionRepository.save(Subscription.builder()
                    .businessId(payment.getBusinessId())
                    .branchId(payment.getBranchId())
                    .productId(payment.getProductId())
                    .planId(plan.getId())
                    .planType(plan.getPlanType())
                    .status("ACTIVE")
                    .startsAtUtc(nowUtc)
                    .expiresAtUtc(subscriptionService.computeExpiry(plan, nowUtc))
                    .trialUsed(false)
                    .lastPaymentId(payment.getId())
                    .active(true)
                    .build());

            historyRepository.save(SubscriptionHistory.builder()
                    .subscriptionId(sub.getId())
                    .businessId(sub.getBusinessId())
                    .branchId(sub.getBranchId())
                    .action("ACTIVATED")
                    .newPlanId(plan.getId())
                    .newStatus("ACTIVE")
                    .notes("Activated via verified payment " + payment.getPaymentRef())
                    .build());
        }

        payment.setSubscriptionId(sub.getId());
        paymentRepository.save(payment);

        PlatformInvoice inv = invoiceService.ensureInvoiceForPayment(payment);
        String email = businessRepository.findById(payment.getBusinessId()).map(CafeBusiness::getEmail).orElse(null);

        notificationService.dispatch("PAYMENT_SUCCESS", "EMAIL", null, payment.getBusinessId(), payment.getBranchId(),
                email, "Payment Successful - Invoice " + inv.getInvoiceNumber(),
                "Your payment " + payment.getPaymentRef() + " of INR " + payment.getTotalAmount() + " succeeded. Invoice: " + inv.getInvoiceNumber(),
                Map.of("paymentRef", payment.getPaymentRef(), "amount", payment.getTotalAmount().toPlainString(), "invoiceNumber", inv.getInvoiceNumber()));

        auditLogService.record("PAYMENT", "PAYMENT_VERIFIED", "PLATFORM_PAYMENT", String.valueOf(payment.getId()),
                payment.getBusinessId(), payment.getBranchId(), "CAFE", "PENDING", "SUCCESS:" + inv.getInvoiceNumber(), "SUCCESS");
    }

    @Transactional
    public PlatformPaymentDto.PaymentDetail processRefund(Long paymentId, PlatformPaymentDto.RefundRequest req) {
        PlatformPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        if (!Set.of("SUCCESS", "PARTIALLY_REFUNDED").contains(payment.getStatus())) {
            throw new IllegalStateException("Only succeeded payments can be refunded.");
        }
        BigDecimal remainingRefundable = payment.getTotalAmount().subtract(payment.getRefundedAmount());
        if (req.getAmount().compareTo(BigDecimal.ZERO) <= 0 || req.getAmount().compareTo(remainingRefundable) > 0) {
            throw new IllegalArgumentException("Refund amount must be between 0.01 and " + remainingRefundable);
        }

        String gatewayRefundId = null;
        if ("RAZORPAY".equalsIgnoreCase(payment.getGateway()) && payment.getGatewayPaymentId() != null) {
            gatewayRefundId = razorpayClientService.createRefund(payment.getGatewayPaymentId(), req.getAmount(), req.getReason());
        }

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        String refundRef = "REF-" + System.currentTimeMillis();
        refundRepository.save(Refund.builder()
                .refundRef(refundRef)
                .paymentId(payment.getId())
                .businessId(payment.getBusinessId())
                .branchId(payment.getBranchId())
                .gatewayRefundId(gatewayRefundId)
                .amount(req.getAmount().setScale(2, RoundingMode.HALF_UP))
                .reason(req.getReason())
                .status("SUCCESS")
                .processedBy(actor != null ? actor.getId() : null)
                .processedAtUtc(nowUtc)
                .build());

        BigDecimal newRefunded = payment.getRefundedAmount().add(req.getAmount()).setScale(2, RoundingMode.HALF_UP);
        payment.setRefundedAmount(newRefunded);
        payment.setStatus(newRefunded.compareTo(payment.getTotalAmount()) >= 0 ? "REFUNDED" : "PARTIALLY_REFUNDED");
        paymentRepository.save(payment);

        auditLogService.record("PAYMENT", "REFUND_PROCESSED", "PLATFORM_PAYMENT", String.valueOf(paymentId),
                payment.getBusinessId(), payment.getBranchId(), "CAFE", null, refundRef + ":" + req.getAmount(), "SUCCESS");

        return getPaymentDetail(paymentId);
    }

    @Transactional(readOnly = true)
    public Page<PlatformPaymentDto.PaymentSummary> listPayments(Long businessId, Long branchId, String status, String search, int page, int size) {
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        Map<Long, String> branchNames = branchRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));
        Map<Long, String> prodNames = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, Product::getName, (a, b) -> a));
        Map<Long, String> planNames = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, SubscriptionPlan::getName, (a, b) -> a));

        String q = search != null ? search.trim().toLowerCase() : "";
        List<PlatformPayment> filtered = paymentRepository.findAll().stream()
                .filter(p -> businessId == null || businessId.equals(p.getBusinessId()))
                .filter(p -> branchId == null || branchId.equals(p.getBranchId()))
                .filter(p -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) || status.equalsIgnoreCase(p.getStatus()))
                .filter(p -> q.isEmpty()
                        || p.getPaymentRef().toLowerCase().contains(q)
                        || (p.getGatewayPaymentId() != null && p.getGatewayPaymentId().toLowerCase().contains(q))
                        || bizNames.getOrDefault(p.getBusinessId(), "").toLowerCase().contains(q)
                        || branchNames.getOrDefault(p.getBranchId(), "").toLowerCase().contains(q))
                .sorted(Comparator.comparing(PlatformPayment::getId).reversed())
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int from = Math.min(safePage * safeSize, filtered.size());
        int to = Math.min(from + safeSize, filtered.size());
        return new PageImpl<>(filtered.subList(from, to).stream()
                .map(p -> toSummary(p, bizNames, branchNames, prodNames, planNames)).toList(),
                PageRequest.of(safePage, safeSize), filtered.size());
    }

    @Transactional(readOnly = true)
    public PlatformPaymentDto.PaymentDetail getPaymentDetail(Long id) {
        PlatformPayment p = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        Map<Long, String> branchNames = branchRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));
        Map<Long, String> prodNames = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, Product::getName, (a, b) -> a));
        Map<Long, String> planNames = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, SubscriptionPlan::getName, (a, b) -> a));

        PlatformInvoice inv = invoiceRepository.findByPaymentId(id).orElse(null);
        List<PlatformPaymentDto.RefundItem> refunds = refundRepository.findByPaymentIdOrderByCreatedAtDesc(id).stream()
                .map(r -> PlatformPaymentDto.RefundItem.builder()
                        .id(r.getId())
                        .refundRef(r.getRefundRef())
                        .gatewayRefundId(r.getGatewayRefundId())
                        .amount(r.getAmount())
                        .reason(r.getReason())
                        .status(r.getStatus())
                        .processedAtUtc(r.getProcessedAtUtc())
                        .createdAt(r.getCreatedAt())
                        .build())
                .toList();

        return PlatformPaymentDto.PaymentDetail.builder()
                .payment(toSummary(p, bizNames, branchNames, prodNames, planNames))
                .invoice(inv != null ? invoiceService.toDto(inv) : null)
                .refunds(refunds)
                .build();
    }

    private PlatformPaymentDto.PaymentSummary toSummary(
            PlatformPayment p,
            Map<Long, String> bizNames,
            Map<Long, String> branchNames,
            Map<Long, String> prodNames,
            Map<Long, String> planNames
    ) {
        return PlatformPaymentDto.PaymentSummary.builder()
                .id(p.getId())
                .paymentRef(p.getPaymentRef())
                .businessId(p.getBusinessId())
                .businessName(bizNames.getOrDefault(p.getBusinessId(), "Business #" + p.getBusinessId()))
                .branchId(p.getBranchId())
                .branchName(branchNames.getOrDefault(p.getBranchId(), "Branch #" + p.getBranchId()))
                .productId(p.getProductId())
                .productName(prodNames.getOrDefault(p.getProductId(), "Cafe Management"))
                .planId(p.getPlanId())
                .planName(planNames.getOrDefault(p.getPlanId(), "Plan #" + p.getPlanId()))
                .gateway(p.getGateway())
                .gatewayOrderId(p.getGatewayOrderId())
                .gatewayPaymentId(p.getGatewayPaymentId())
                .baseAmount(p.getBaseAmount())
                .discountAmount(p.getDiscountAmount())
                .taxableAmount(p.getTaxableAmount())
                .gstRate(p.getGstRate())
                .cgstAmount(p.getCgstAmount())
                .sgstAmount(p.getSgstAmount())
                .igstAmount(p.getIgstAmount())
                .totalAmount(p.getTotalAmount())
                .refundedAmount(p.getRefundedAmount())
                .currency(p.getCurrency())
                .status(p.getStatus())
                .failureReason(p.getFailureReason())
                .paidAtUtc(p.getPaidAtUtc())
                .createdAt(p.getCreatedAt())
                .build();
    }

    private String getSetting(String key, String fallback) {
        return settingRepository.findBySettingKey(key)
                .map(PlatformSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }

    private BigDecimal getDefaultGstRate() {
        try {
            return new BigDecimal(getSetting("gst.default_rate", "18.00"));
        } catch (Exception ex) {
            return new BigDecimal("18.00");
        }
    }
}

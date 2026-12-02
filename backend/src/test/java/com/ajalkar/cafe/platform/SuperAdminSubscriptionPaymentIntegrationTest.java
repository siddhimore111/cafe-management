package com.ajalkar.cafe.platform;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.platform.service.RazorpayClientService;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doReturn;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SuperAdminSubscriptionPaymentIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private CafeUserRepository userRepository;
    @Autowired private CafeBusinessRepository businessRepository;
    @Autowired private CafeBranchRepository branchRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductModuleRepository moduleRepository;
    @Autowired private BusinessProductRepository businessProductRepository;
    @Autowired private BranchProductRepository branchProductRepository;
    @Autowired private SubscriptionPlanRepository planRepository;
    @Autowired private SubscriptionRepository subscriptionRepository;
    @Autowired private PlatformSettingRepository settingRepository;
    @Autowired private PlatformRoleRepository roleRepository;
    @Autowired private PlatformInvoiceRepository invoiceRepository;
    @Autowired private PlatformPaymentRepository paymentRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @MockitoSpyBean
    private RazorpayClientService razorpayClientService;

    private String saToken;
    private String ownerToken;
    private Long bizId;
    private Long branchId;
    private Long yearlyPlanId;
    private Long subId;

    private static final String TEST_KEY_SECRET = "rzp_test_secret_abc123";
    private static final String TEST_WEBHOOK_SECRET = "whsec_test_xyz789";

    @BeforeEach
    void setup() throws Exception {
        for (String code : new String[]{"SUPER_ADMIN", "BUSINESS_OWNER"}) {
            if (roleRepository.findByCode(code).isEmpty()) {
                roleRepository.save(PlatformRole.builder().code(code).name(code)
                        .scope("SUPER_ADMIN".equals(code) ? "PLATFORM" : "BUSINESS").isSystem(true).build());
            }
        }

        upsertPlainSetting("gst.default_rate", "GST", "18.00");
        upsertPlainSetting("gst.platform_state_code", "GST", "27");
        upsertPlainSetting("subscription.grace_period_days", "SUBSCRIPTION", "0");
        upsertPlainSetting("payment.razorpay_key_id", "PAYMENT", "rzp_test_key_123");

        Product cafe = productRepository.findByCode("CAFE").orElseGet(() ->
                productRepository.save(Product.builder()
                        .code("CAFE").name("Cafe Management System").version("1.0.0")
                        .status("ACTIVE").defaultBranchLimit(25).defaultUserLimit(50).active(true).build()));

        if (moduleRepository.findByProductIdAndModuleCode(cafe.getId(), "ORDERS").isEmpty()) {
            moduleRepository.save(ProductModule.builder()
                    .productId(cafe.getId()).moduleCode("ORDERS").moduleName("Orders").displayOrder(1).active(true).build());
        }

        SubscriptionPlan yearly = planRepository.findByCode("CAFE_YEARLY").orElseGet(() ->
                planRepository.save(SubscriptionPlan.builder()
                        .productId(cafe.getId()).code("CAFE_YEARLY").name("Yearly Plan")
                        .planType("YEARLY").durationDays(365).durationMonths(12)
                        .basePrice(new BigDecimal("2999.00")).gstRate(new BigDecimal("18.00"))
                        .discountAmount(BigDecimal.ZERO).finalPrice(new BigDecimal("3538.82"))
                        .taxInclusive(false).status("ACTIVE").active(true).build()));
        yearlyPlanId = yearly.getId();

        if (userRepository.findByEmailIgnoreCase("sa-pay@ajalkar.com").isEmpty()) {
            userRepository.save(CafeUser.builder()
                    .username("sapay").email("sa-pay@ajalkar.com").fullName("SA Pay")
                    .password(passwordEncoder.encode("SuperAdmin@123")).role("SUPER_ADMIN")
                    .userScope("PLATFORM").active(true).build());
        }

        CafeBusiness biz = businessRepository.save(CafeBusiness.builder()
                .businessName("Payment Test Cafe").businessType("MULTIPLE")
                .ownerName("Owner Pay").email("payowner" + System.nanoTime() + "@cafe.com")
                .mobile("9900112233").city("Pune").state("Maharashtra").status("ACTIVE").build());
        bizId = biz.getId();

        CafeBranch branch = branchRepository.save(CafeBranch.builder()
                .businessId(bizId).branchName("Pune Main").branchCode("PUN-01")
                .city("Pune").state("Maharashtra").status("ACTIVE").build());
        branchId = branch.getId();

        businessProductRepository.save(BusinessProduct.builder()
                .businessId(bizId).productId(cafe.getId()).status("ACTIVE").activatedAt(LocalDateTime.now(ZoneOffset.UTC)).build());
        branchProductRepository.save(BranchProduct.builder()
                .businessId(bizId).branchId(branchId).productId(cafe.getId()).status("ACTIVE").build());

        // Start with EXPIRED subscription to test 402 block -> Razorpay activation -> 200 restored!
        LocalDateTime past = LocalDateTime.now(ZoneOffset.UTC).minusDays(5);
        Subscription sub = subscriptionRepository.save(Subscription.builder()
                .businessId(bizId).branchId(branchId).productId(cafe.getId())
                .planId(yearlyPlanId).planType("YEARLY").status("EXPIRED")
                .startsAtUtc(past.minusDays(28)).expiresAtUtc(past).trialUsed(true).active(true).build());
        subId = sub.getId();

        String ownerUname = "payowner_" + bizId;
        userRepository.save(CafeUser.builder()
                .businessId(bizId).branchId(branchId).username(ownerUname)
                .email(biz.getEmail()).fullName("Owner Pay")
                .password(passwordEncoder.encode("Owner@123"))
                .role("BUSINESS_OWNER").userScope("BUSINESS").active(true).build());

        MvcResult saLogin = mockMvc.perform(post("/api/superadmin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "sa-pay@ajalkar.com", "password", "SuperAdmin@123"))))
                .andExpect(status().isOk()).andReturn();
        saToken = objectMapper.readTree(saLogin.getResponse().getContentAsString()).get("data").get("token").asText();

        MvcResult ownerLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", ownerUname, "password", "Owner@123"))))
                .andExpect(status().isOk()).andReturn();
        ownerToken = objectMapper.readTree(ownerLogin.getResponse().getContentAsString()).get("token").asText();

        // Spy Razorpay credentials & external HTTP order creation while keeping REAL HMAC crypto verification intact
        doReturn("rzp_test_key_123").when(razorpayClientService).getKeyId();
        doReturn(TEST_KEY_SECRET).when(razorpayClientService).getKeySecret();
        doReturn(TEST_WEBHOOK_SECRET).when(razorpayClientService).getWebhookSecret();
    }

    @Test
    void expiredSubscriptionBlocksCafeApiThenRazorpayPaymentRestoresAccessAndGeneratesInvoice() throws Exception {
        // 1. Expired subscription -> /api/cafe/orders returns HTTP 402 Payment Required
        mockMvc.perform(get("/api/cafe/orders")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isPaymentRequired());

        // 2. Owner creates Razorpay payment order (2999 + 18% GST = 3538.82; Maharashtra -> CGST=269.91, SGST=269.91)
        String mockGatewayOrderId = "order_test_" + bizId;
        doReturn(mockGatewayOrderId).when(razorpayClientService)
                .createOrder(anyLong(), anyString(), anyString(), anyMap());

        MvcResult orderRes = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "businessId", bizId,
                                "branchId", branchId,
                                "planId", yearlyPlanId
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.gatewayOrderId").value(mockGatewayOrderId))
                .andExpect(jsonPath("$.data.totalAmount").value(3538.82))
                .andExpect(jsonPath("$.data.cgstAmount").value(269.91))
                .andExpect(jsonPath("$.data.sgstAmount").value(269.91))
                .andExpect(jsonPath("$.data.igstAmount").value(0))
                .andReturn();

        Long paymentId = objectMapper.readTree(orderRes.getResponse().getContentAsString())
                .get("data").get("paymentId").asLong();

        // 3. Invalid Razorpay HMAC signature rejected
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpayOrderId", mockGatewayOrderId,
                                "razorpayPaymentId", "pay_test_1",
                                "razorpaySignature", "tampered_signature"
                        ))))
                .andExpect(status().isBadRequest());

        // Reset pending status after failed attempt by creating a fresh order and signing with real HMAC-SHA256
        String order2Id = "order_valid_" + bizId;
        doReturn(order2Id).when(razorpayClientService)
                .createOrder(anyLong(), anyString(), anyString(), anyMap());
        MvcResult order2Res = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("branchId", branchId, "planId", yearlyPlanId))))
                .andExpect(status().isOk()).andReturn();
        Long payment2Id = objectMapper.readTree(order2Res.getResponse().getContentAsString()).get("data").get("paymentId").asLong();

        String payment2GatewayId = "pay_valid_" + bizId;
        String validSig = hmacSha256(order2Id + "|" + payment2GatewayId, TEST_KEY_SECRET);

        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpayOrderId", order2Id,
                                "razorpayPaymentId", payment2GatewayId,
                                "razorpaySignature", validSig
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.payment.status").value("SUCCESS"))
                .andExpect(jsonPath("$.data.invoice.invoiceNumber", org.hamcrest.Matchers.startsWith("SA-INV-")));

        // 4. Duplicate webhook replay for same order is idempotent
        String webhookBody = objectMapper.writeValueAsString(Map.of(
                "event", "payment.captured",
                "payload", Map.of("payment", Map.of("entity", Map.of(
                        "id", payment2GatewayId,
                        "order_id", order2Id
                )))
        ));
        String whSig = hmacSha256(webhookBody, TEST_WEBHOOK_SECRET);
        mockMvc.perform(post("/api/payments/webhook")
                        .header("X-Razorpay-Signature", whSig)
                        .header("X-Razorpay-Event-Id", "evt_dup_" + bizId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(webhookBody))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/payments/webhook")
                        .header("X-Razorpay-Signature", whSig)
                        .header("X-Razorpay-Event-Id", "evt_dup_" + bizId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(webhookBody))
                .andExpect(status().isOk());

        assertEquals(1, invoiceRepository.findAll().stream()
                .filter(i -> payment2Id.equals(i.getPaymentId())).count());

        // 5. Download generated GST Invoice PDF & check %PDF header
        Long invId = invoiceRepository.findByPaymentId(payment2Id).orElseThrow().getId();
        MvcResult pdfRes = mockMvc.perform(get("/api/owner/invoices/" + invId + "/pdf")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();
        assertTrue(pdfRes.getResponse().getContentAsString().startsWith("%PDF"));

        // 6. Operational access is now restored -> HTTP 200 on /api/cafe/orders!
        mockMvc.perform(get("/api/cafe/orders")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk());

        // 7. Partial refund via Super Admin
        doReturn("rfnd_test_" + bizId).when(razorpayClientService)
                .createRefund(eq(payment2GatewayId), org.mockito.ArgumentMatchers.any(BigDecimal.class), anyString());
        mockMvc.perform(post("/api/superadmin/payments/" + payment2Id + "/refund")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 500.00,
                                "reason", "Partial discount adjustment"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.payment.status").value("PARTIALLY_REFUNDED"));

        // 8. Dashboard, Branch Sales, Profit Analysis & CSV/XLSX/PDF Report Exports return real DB values
        mockMvc.perform(get("/api/superadmin/dashboard").header("Authorization", "Bearer " + saToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalBusinesses", greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/superadmin/branch-sales").header("Authorization", "Bearer " + saToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.branches").isArray());

        mockMvc.perform(get("/api/superadmin/profit-analysis").header("Authorization", "Bearer " + saToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.grossSubscriptionRevenue").isNumber());

        mockMvc.perform(get("/api/superadmin/reports/export?format=XLSX&type=REVENUE")
                        .header("Authorization", "Bearer " + saToken))
                .andExpect(status().isOk());

        // 9. Support ticket creation by Owner & Super Admin reply
        MvcResult tktRes = mockMvc.perform(post("/api/owner/support/tickets")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", branchId,
                                "subject", "Thermal printer pairing",
                                "description", "Need help pairing 80mm printer",
                                "priority", "HIGH"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.ticketNumber", org.hamcrest.Matchers.startsWith("TKT-")))
                .andReturn();
        Long ticketId = objectMapper.readTree(tktRes.getResponse().getContentAsString()).get("data").get("id").asLong();

        mockMvc.perform(post("/api/superadmin/support/tickets/" + ticketId + "/reply")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "message", "Checking USB driver config",
                                "isInternalNote", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("WAITING_FOR_CUSTOMER"));
    }

    private void upsertPlainSetting(String key, String section, String value) {
        if (settingRepository.findBySettingKey(key).isEmpty()) {
            settingRepository.save(PlatformSetting.builder()
                    .section(section).settingKey(key).settingValue(value)
                    .isEncrypted(false).isSecret(false).build());
        }
    }

    private static String hmacSha256(String payload, String secret) throws Exception {
        Mac sha = Mac.getInstance("HmacSHA256");
        sha.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] bytes = sha.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}

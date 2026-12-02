package com.ajalkar.cafe.platform;

import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SuperAdminBusinessBranchIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private CafeUserRepository userRepository;
    @Autowired private PlatformRoleRepository roleRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private SubscriptionPlanRepository planRepository;
    @Autowired private PlatformSettingRepository settingRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private String saToken;
    private Long trialPlanId;
    private Long yearlyPlanId;

    @BeforeEach
    void setup() throws Exception {
        for (String code : new String[]{"SUPER_ADMIN", "BUSINESS_OWNER", "BRANCH_ADMIN"}) {
            if (roleRepository.findByCode(code).isEmpty()) {
                roleRepository.save(PlatformRole.builder().code(code).name(code)
                        .scope("SUPER_ADMIN".equals(code) ? "PLATFORM" : "BUSINESS").isSystem(true).build());
            }
        }

        Product cafe = productRepository.findByCode("CAFE").orElseGet(() ->
                productRepository.save(Product.builder()
                        .code("CAFE").name("Cafe Management System").version("1.0.0")
                        .status("ACTIVE").defaultBranchLimit(25).defaultUserLimit(50).active(true).build()));

        SubscriptionPlan trial = planRepository.findByCode("CAFE_TRIAL_28D").orElseGet(() ->
                planRepository.save(SubscriptionPlan.builder()
                        .productId(cafe.getId()).code("CAFE_TRIAL_28D").name("28-Day Trial")
                        .planType("TRIAL").durationDays(28).basePrice(BigDecimal.ZERO)
                        .gstRate(new BigDecimal("18.00")).finalPrice(BigDecimal.ZERO)
                        .status("ACTIVE").active(true).build()));
        trialPlanId = trial.getId();

        SubscriptionPlan yearly = planRepository.findByCode("CAFE_YEARLY").orElseGet(() ->
                planRepository.save(SubscriptionPlan.builder()
                        .productId(cafe.getId()).code("CAFE_YEARLY").name("Yearly Plan")
                        .planType("YEARLY").durationDays(365).basePrice(new BigDecimal("2999.00"))
                        .gstRate(new BigDecimal("18.00")).finalPrice(new BigDecimal("3538.82"))
                        .status("ACTIVE").active(true).build()));
        yearlyPlanId = yearly.getId();

        if (settingRepository.findBySettingKey("subscription.trial_policy").isEmpty()) {
            settingRepository.save(PlatformSetting.builder()
                    .section("SUBSCRIPTION").settingKey("subscription.trial_policy")
                    .settingValue("ONE_PER_BUSINESS_PRODUCT").isEncrypted(false).isSecret(false).build());
        }

        CafeUser sa = userRepository.findByEmailIgnoreCase("sa-biz@ajalkar.com").orElse(null);
        if (sa == null) {
            sa = userRepository.save(CafeUser.builder()
                    .username("sabiz").email("sa-biz@ajalkar.com").fullName("SA Biz")
                    .password(passwordEncoder.encode("SuperAdmin@123")).role("SUPER_ADMIN")
                    .userScope("PLATFORM").active(true).build());
        }
        MvcResult res = mockMvc.perform(post("/api/superadmin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "sa-biz@ajalkar.com", "password", "SuperAdmin@123"))))
                .andExpect(status().isOk())
                .andReturn();
        saToken = objectMapper.readTree(res.getResponse().getContentAsString()).get("data").get("token").asText();
    }

    @Test
    void businessBranchLifecycleAndAntiTrialAbuse() throws Exception {
        String uniq = String.valueOf(System.nanoTime()).substring(6);

        // 1. Create Multi-Branch Business -> provisions HQ branch + initial 28-day trial
        MvcResult createBiz = mockMvc.perform(post("/api/superadmin/businesses")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "businessName", "Cafe ABC " + uniq,
                                "ownerName", "Aarav Deshmukh",
                                "email", "abc" + uniq + "@cafe.com",
                                "mobile", "98" + uniq.substring(0, 8),
                                "city", "Pune",
                                "state", "Maharashtra",
                                "businessType", "MULTIPLE"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.branches[0].branchCode").value("HQ-01"))
                .andReturn();

        Long bizId = objectMapper.readTree(createBiz.getResponse().getContentAsString())
                .get("data").get("id").asLong();

        // 2. Attempt to create 2nd branch requesting TRIAL again -> blocked by ONE_PER_BUSINESS_PRODUCT policy
        mockMvc.perform(post("/api/superadmin/branches")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "businessId", bizId,
                                "branchName", "Dhule Branch",
                                "branchCode", "DHU-02",
                                "city", "Dhule",
                                "planId", trialPlanId
                        ))))
                .andExpect(status().isBadRequest());

        // 3. Create 2nd branch without free trial -> succeeds with PENDING or YEARLY assignment
        MvcResult brRes = mockMvc.perform(post("/api/superadmin/branches")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "businessId", bizId,
                                "branchName", "Dhule Branch",
                                "branchCode", "DHU-02",
                                "city", "Dhule"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.subscriptionStatus").value("PENDING"))
                .andReturn();
        Long secondBranchId = objectMapper.readTree(brRes.getResponse().getContentAsString())
                .get("data").get("id").asLong();

        // 4. Suspend and reactivate branch + business
        mockMvc.perform(patch("/api/superadmin/branches/" + secondBranchId + "/status")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SUSPENDED", "reason", "Policy check"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUSPENDED"));

        mockMvc.perform(patch("/api/superadmin/businesses/" + bizId + "/status")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SUSPENDED", "reason", "Overdue"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/superadmin/businesses/" + bizId)
                        .header("Authorization", "Bearer " + saToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUSPENDED"))
                .andExpect(jsonPath("$.data.branches.length()").value(2));
    }

    @Test
    void singleBranchBusinessEnforcesOneBranchLimit() throws Exception {
        String uniq = String.valueOf(System.nanoTime()).substring(6);

        MvcResult createSingle = mockMvc.perform(post("/api/superadmin/businesses")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "businessName", "Single Espresso " + uniq,
                                "ownerName", "Riya Patil",
                                "email", "single" + uniq + "@cafe.com",
                                "mobile", "97" + uniq.substring(0, 8),
                                "businessType", "SINGLE"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Long bizId = objectMapper.readTree(createSingle.getResponse().getContentAsString())
                .get("data").get("id").asLong();

        mockMvc.perform(post("/api/superadmin/branches")
                        .header("Authorization", "Bearer " + saToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "businessId", bizId,
                                "branchName", "Unauthorized 2nd Branch"
                        ))))
                .andExpect(status().isBadRequest());
    }
}

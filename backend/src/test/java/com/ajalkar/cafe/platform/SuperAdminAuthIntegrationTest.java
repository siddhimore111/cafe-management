package com.ajalkar.cafe.platform;

import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.platform.entity.PlatformPermission;
import com.ajalkar.cafe.platform.entity.PlatformRole;
import com.ajalkar.cafe.platform.entity.UserRole;
import com.ajalkar.cafe.platform.repository.PlatformPermissionRepository;
import com.ajalkar.cafe.platform.repository.PlatformRoleRepository;
import com.ajalkar.cafe.platform.repository.UserRoleRepository;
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

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SuperAdminAuthIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private CafeUserRepository userRepository;
    @Autowired private PlatformRoleRepository roleRepository;
    @Autowired private PlatformPermissionRepository permissionRepository;
    @Autowired private UserRoleRepository userRoleRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private String saEmail = "sa-test@ajalkar.com";
    private String saPass = "SuperAdmin@123";

    @BeforeEach
    void setup() {
        for (String code : new String[]{"SUPER_ADMIN", "PLATFORM_ANALYST", "BUSINESS_OWNER"}) {
            if (roleRepository.findByCode(code).isEmpty()) {
                roleRepository.save(PlatformRole.builder()
                        .code(code).name(code).scope(code.startsWith("BUSINESS") ? "BUSINESS" : "PLATFORM")
                        .isSystem(true).build());
            }
        }
        for (String pCode : new String[]{"VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT", "MANAGE"}) {
            if (permissionRepository.findByCode(pCode).isEmpty()) {
                permissionRepository.save(PlatformPermission.builder().code(pCode).description(pCode).build());
            }
        }

        CafeUser sa = userRepository.findByEmailIgnoreCase(saEmail).orElse(null);
        if (sa == null) {
            sa = userRepository.save(CafeUser.builder()
                    .username("satest")
                    .email(saEmail)
                    .fullName("Test Super Admin")
                    .password(passwordEncoder.encode(saPass))
                    .role("SUPER_ADMIN")
                    .userScope("PLATFORM")
                    .active(true)
                    .failedLoginAttempts(0)
                    .lockedUntil(null)
                    .build());
            final Long saId = sa.getId();
            roleRepository.findByCode("SUPER_ADMIN").ifPresent(r ->
                    userRoleRepository.save(UserRole.builder().userId(saId).roleId(r.getId()).build()));
        } else {
            sa.setPassword(passwordEncoder.encode(saPass));
            sa.setActive(true);
            sa.setFailedLoginAttempts(0);
            sa.setLockedUntil(null);
            userRepository.save(sa);
        }

        if (userRepository.findByUsernameIgnoreCase("analyst_user").isEmpty()) {
            userRepository.save(CafeUser.builder()
                    .username("analyst_user")
                    .email("analyst@ajalkar.com")
                    .fullName("Platform Analyst")
                    .password(passwordEncoder.encode("Analyst@123"))
                    .role("PLATFORM_ANALYST")
                    .userScope("PLATFORM")
                    .active(true)
                    .build());
        }

        if (userRepository.findByUsernameIgnoreCase("tenant_owner_auth").isEmpty()) {
            userRepository.save(CafeUser.builder()
                    .businessId(1L)
                    .branchId(1L)
                    .username("tenant_owner_auth")
                    .email("tenant-auth@cafe.com")
                    .fullName("Tenant Owner")
                    .password(passwordEncoder.encode("Tenant@123"))
                    .role("BUSINESS_OWNER")
                    .userScope("BUSINESS")
                    .active(true)
                    .build());
        }
    }

    @Test
    void superAdminLoginRefreshLogoutAndSessionRevocation() throws Exception {
        MvcResult loginRes = mockMvc.perform(post("/api/superadmin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", saEmail, "password", saPass))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.userScope").value("PLATFORM"))
                .andExpect(jsonPath("$.data.user.role").value("SUPER_ADMIN"))
                .andReturn();

        JsonNode data = objectMapper.readTree(loginRes.getResponse().getContentAsString()).get("data");
        String accessToken = data.get("token").asText();
        String refreshToken = data.get("refreshToken").asText();

        mockMvc.perform(get("/api/superadmin/auth/me")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(saEmail));

        // Refresh token flow (rotates session -> old accessToken JTI is revoked, new token issued)
        MvcResult refreshRes = mockMvc.perform(post("/api/superadmin/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", refreshToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andReturn();
        String refreshedToken = objectMapper.readTree(refreshRes.getResponse().getContentAsString())
                .get("data").get("token").asText();

        // Logout revokes refreshed JTI immediately
        mockMvc.perform(post("/api/superadmin/auth/logout")
                        .header("Authorization", "Bearer " + refreshedToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/superadmin/auth/me")
                        .header("Authorization", "Bearer " + refreshedToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tenantUserRejectedFromSuperAdminLoginAndEndpoints() throws Exception {
        mockMvc.perform(post("/api/superadmin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "tenant-auth@cafe.com", "password", "Tenant@123"))))
                .andExpect(status().isForbidden());

        // Tenant token cannot access Super Admin dashboard
        MvcResult tenantLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", "tenant_owner_auth", "password", "Tenant@123"))))
                .andExpect(status().isOk())
                .andReturn();

        String tenantToken = objectMapper.readTree(tenantLogin.getResponse().getContentAsString())
                .get("token").asText();

        mockMvc.perform(get("/api/superadmin/dashboard")
                        .header("Authorization", "Bearer " + tenantToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void superAdminCanLoginViaExistingLoginEndpoint() throws Exception {
        MvcResult unifiedLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", "satest", "password", saPass))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.user.userScope").value("PLATFORM"))
                .andExpect(jsonPath("$.user.userRole").value("SUPER_ADMIN"))
                .andReturn();

        String unifiedToken = objectMapper.readTree(unifiedLogin.getResponse().getContentAsString())
                .get("token").asText();

        mockMvc.perform(get("/api/superadmin/dashboard")
                        .header("Authorization", "Bearer " + unifiedToken))
                .andExpect(status().isOk());
    }

    @Test
    void failedLoginsTriggerTemporaryLockout() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/superadmin/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("email", saEmail, "password", "WrongPass!9"))))
                    .andExpect(status().is4xxClientError());
        }

        // 6th attempt even with correct password is blocked cleanly with 423 Locked
        mockMvc.perform(post("/api/superadmin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", saEmail, "password", saPass))))
                .andExpect(status().isLocked());
    }

    @Test
    void platformAnalystCannotModifyPlatformSettings() throws Exception {
        MvcResult analystRes = mockMvc.perform(post("/api/superadmin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "analyst@ajalkar.com", "password", "Analyst@123"))))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper.readTree(analystRes.getResponse().getContentAsString()).get("data").get("token").asText();

        mockMvc.perform(get("/api/superadmin/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/superadmin/settings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"settings\":[]}"))
                .andExpect(status().isForbidden());
    }
}

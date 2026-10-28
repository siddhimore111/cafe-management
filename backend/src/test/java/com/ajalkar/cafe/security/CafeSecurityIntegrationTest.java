package com.ajalkar.cafe.security;

import com.ajalkar.cafe.dto.LoginRequestDto;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.repository.CafeUserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class CafeSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CafeUserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @BeforeEach
    void setUpUsers() {
        userRepository.deleteAll();

        // 1. Seed Admin user with BCrypt hashed password
        CafeUser adminUser = CafeUser.builder()
                .businessId(1L)
                .username("admin_sec")
                .password(passwordEncoder.encode("AdminSec@123"))
                .role("ADMIN")
                .fullName("Security Admin")
                .email("admin_sec@cafe.com")
                .active(true)
                .build();
        userRepository.save(adminUser);

        // 2. Seed Cashier user with BCrypt hashed password
        CafeUser cashierUser = CafeUser.builder()
                .businessId(1L)
                .username("cashier_sec")
                .password(passwordEncoder.encode("CashierSec@123"))
                .role("CASHIER")
                .fullName("Security Cashier")
                .email("cashier_sec@cafe.com")
                .active(true)
                .build();
        userRepository.save(cashierUser);

        // 3. Seed Legacy user with plaintext password
        CafeUser legacyUser = CafeUser.builder()
                .businessId(1L)
                .username("legacy_plain")
                .password("PlaintextSecret999")
                .role("CASHIER")
                .fullName("Legacy Staff")
                .email("legacy_plain@cafe.com")
                .active(true)
                .build();
        userRepository.save(legacyUser);
    }

    private String loginAndGetToken(String username, String password) throws Exception {
        LoginRequestDto req = new LoginRequestDto();
        req.setUsername(username);
        req.setPassword(password);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.get("token").asText();
    }

    @Test
    @DisplayName("Valid login returns genuine JWT token and user profile")
    void testValidLoginReturnsJwtAndUserInfo() throws Exception {
        LoginRequestDto req = new LoginRequestDto();
        req.setUsername("admin_sec");
        req.setPassword("AdminSec@123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.tokenType", is("Bearer")))
                .andExpect(jsonPath("$.user.username", is("admin_sec")))
                .andExpect(jsonPath("$.user.roles", hasItem("ADMIN")))
                .andExpect(jsonPath("$.business.id", notNullValue()));
    }

    @Test
    @DisplayName("Invalid login with incorrect password returns 400 Bad Request")
    void testInvalidLoginReturnsBadRequest() throws Exception {
        LoginRequestDto req = new LoginRequestDto();
        req.setUsername("admin_sec");
        req.setPassword("WrongPassword@123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Invalid username or password")));
    }

    @Test
    @DisplayName("Unauthenticated request to protected endpoint returns 401 Unauthorized")
    void testUnauthenticatedAccessReturns401() throws Exception {
        mockMvc.perform(get("/api/cafe/orders"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status", is(401)))
                .andExpect(jsonPath("$.error", is("Unauthorized")));
    }

    @Test
    @DisplayName("Request with invalid Bearer token returns 401 Unauthorized")
    void testInvalidJwtReturns401() throws Exception {
        mockMvc.perform(get("/api/cafe/orders")
                        .header("Authorization", "Bearer invalid.fake.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status", is(401)));
    }

    @Test
    @DisplayName("Cashier role is forbidden (403) from accessing admin reports")
    void testCashierForbiddenFromReports() throws Exception {
        String cashierToken = loginAndGetToken("cashier_sec", "CashierSec@123");

        mockMvc.perform(get("/api/cafe/reports/analytics")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status", is(403)))
                .andExpect(jsonPath("$.error", is("Forbidden")));
    }

    @Test
    @DisplayName("Admin role can successfully access admin reports")
    void testAdminCanAccessReports() throws Exception {
        String adminToken = loginAndGetToken("admin_sec", "AdminSec@123");

        mockMvc.perform(get("/api/cafe/reports/analytics")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Cashier role can access permitted POS billing endpoints")
    void testCashierCanAccessBills() throws Exception {
        String cashierToken = loginAndGetToken("cashier_sec", "CashierSec@123");

        mockMvc.perform(get("/api/cafe/bills")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Legacy plaintext password is automatically upgraded to BCrypt on successful login")
    void testLegacyPlaintextPasswordAutoMigration() throws Exception {
        // Assert initial password is raw plaintext
        CafeUser userBefore = userRepository.findByUsername("legacy_plain").orElseThrow();
        assertEquals("PlaintextSecret999", userBefore.getPassword());

        // Perform login with plaintext password
        String token = loginAndGetToken("legacy_plain", "PlaintextSecret999");
        assertNotNull(token);
        assertTrue(jwtTokenProvider.validateToken(token));

        // Assert database record has been upgraded to BCrypt hash
        CafeUser userAfter = userRepository.findByUsername("legacy_plain").orElseThrow();
        assertNotEquals("PlaintextSecret999", userAfter.getPassword());
        assertTrue(userAfter.getPassword().startsWith("$2a$") || userAfter.getPassword().startsWith("$2b$"));
        assertTrue(passwordEncoder.matches("PlaintextSecret999", userAfter.getPassword()));

        // Subsequent login with BCrypt hash succeeds
        String secondToken = loginAndGetToken("legacy_plain", "PlaintextSecret999");
        assertNotNull(secondToken);
    }

    @Test
    @DisplayName("CORS allows configured trusted origin and rejects unconfigured origin")
    void testCorsAllowedAndRejectedOrigins() throws Exception {
        // Trusted origin: http://localhost:5173
        mockMvc.perform(options("/api/cafe/orders")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));

        // Untrusted origin: http://malicious-site.com
        mockMvc.perform(options("/api/cafe/orders")
                        .header("Origin", "http://malicious-site.com")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}

package com.ajalkar.cafe.security;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.OrderType;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.entity.enums.TableStatus;
import com.ajalkar.cafe.repository.*;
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

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class CafeMultiBusinessIsolationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CafeUserRepository userRepository;

    @Autowired
    private CafeTableRepository tableRepository;

    @Autowired
    private CafeMenuItemRepository menuItemRepository;

    @Autowired
    private CafeOrderRepository orderRepository;

    @Autowired
    private CafeBillRepository billRepository;

    @Autowired
    private CafePaymentRepository paymentRepository;

    @Autowired
    private CafeKOTRepository kotRepository;

    @Autowired
    private CafeBranchRepository branchRepository;

    @Autowired
    private CafeBusinessRepository businessRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String tokenBusinessA;
    private String tokenBusinessB;
    private CafeTable tableA;
    private CafeTable tableB;
    private CafeMenuItem itemA;
    private CafeMenuItem itemB;

    @BeforeEach
    void setupTwoBusinesses() throws Exception {
        paymentRepository.deleteAll();
        billRepository.deleteAll();
        kotRepository.deleteAll();
        orderRepository.deleteAll();
        menuItemRepository.deleteAll();
        tableRepository.deleteAll();
        userRepository.deleteAll();

        // 1. Seed Business A user (businessId = 1)
        CafeUser userA = CafeUser.builder()
                .businessId(1L)
                .username("admin_biz_a")
                .password(passwordEncoder.encode("PasswordA@123"))
                .role("ADMIN")
                .fullName("Admin of Business A")
                .email("admin_a@business.com")
                .active(true)
                .build();
        userRepository.save(userA);

        // 2. Seed Business B user (businessId = 2)
        CafeUser userB = CafeUser.builder()
                .businessId(2L)
                .username("admin_biz_b")
                .password(passwordEncoder.encode("PasswordB@123"))
                .role("ADMIN")
                .fullName("Admin of Business B")
                .email("admin_b@business.com")
                .active(true)
                .build();
        userRepository.save(userB);

        // 3. Seed Tables
        tableA = tableRepository.save(CafeTable.builder()
                .businessId(1L)
                .tableNumber("A-T1")
                .seatingCapacity(4)
                .section("Main Hall A")
                .status(TableStatus.AVAILABLE)
                .build());

        tableB = tableRepository.save(CafeTable.builder()
                .businessId(2L)
                .tableNumber("B-T1")
                .seatingCapacity(2)
                .section("Patio B")
                .status(TableStatus.AVAILABLE)
                .build());

        // 4. Seed Menu Items
        itemA = menuItemRepository.save(CafeMenuItem.builder()
                .businessId(1L)
                .categoryName("COFFEE")
                .itemName("Espresso Alpha")
                .price(new BigDecimal("100.00"))
                .available(true)
                .build());

        itemB = menuItemRepository.save(CafeMenuItem.builder()
                .businessId(2L)
                .categoryName("TEA")
                .itemName("Matcha Beta")
                .price(new BigDecimal("80.00"))
                .available(true)
                .build());

        // 5. Obtain genuine JWT tokens
        tokenBusinessA = obtainJwt("admin_biz_a", "PasswordA@123");
        tokenBusinessB = obtainJwt("admin_biz_b", "PasswordB@123");
    }

    private String obtainJwt(String username, String password) throws Exception {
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
    @DisplayName("Table Isolation: Business A sees only its tables; accessing Business B table via ID or query parameter is rejected")
    void testTableDataIsolation() throws Exception {
        // Business A sees table A
        mockMvc.perform(get("/api/cafe/tables")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].tableNumber", is("A-T1")))
                .andExpect(jsonPath("$[0].businessId", is(1)));

        // Business B sees table B
        mockMvc.perform(get("/api/cafe/tables")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].tableNumber", is("B-T1")))
                .andExpect(jsonPath("$[0].businessId", is(2)));

        // Business A attempting to bypass via query param ?businessId=2 is rejected (403)
        mockMvc.perform(get("/api/cafe/tables?businessId=2")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status", is(403)));

        // Business A attempting to access Table B directly by ID is rejected (403)
        mockMvc.perform(get("/api/cafe/tables/" + tableB.getId())
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Menu Item Isolation: Business A cannot read, update, or delete Business B's menu items")
    void testMenuItemDataIsolation() throws Exception {
        // Business A sees only item A
        mockMvc.perform(get("/api/cafe/menu-items")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].itemName", is("Espresso Alpha")));

        // Business B sees only item B
        mockMvc.perform(get("/api/cafe/menu-items")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].itemName", is("Matcha Beta")));

        // Business A querying ?businessId=2 is rejected (403)
        mockMvc.perform(get("/api/cafe/menu-items?businessId=2")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isForbidden());

        // Business A fetching Item B by ID is rejected (403)
        mockMvc.perform(get("/api/cafe/menu-items/" + itemB.getId())
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isForbidden());

        // Business A deleting Item B by ID is rejected (403)
        mockMvc.perform(delete("/api/cafe/menu-items/" + itemB.getId())
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Cross-Tenant Validation: Sending KOT referencing another business's table or item is rejected")
    void testCrossTenantKotAndOrderValidation() throws Exception {
        // Business A attempting to order on Business B's table is rejected (403)
        SendKotRequestDto crossTableReq = SendKotRequestDto.builder()
                .tableId(tableB.getId())
                .items(List.of(SendKotItemDto.builder()
                        .menuItemId(itemA.getId())
                        .itemName("Espresso Alpha")
                        .quantity(1)
                        .unitPrice(new BigDecimal("100.00"))
                        .build()))
                .build();

        mockMvc.perform(post("/api/cafe/kots/send")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossTableReq)))
                .andExpect(status().isForbidden());

        // Business A attempting to order Business B's item is rejected (403)
        SendKotRequestDto crossItemReq = SendKotRequestDto.builder()
                .tableId(tableA.getId())
                .items(List.of(SendKotItemDto.builder()
                        .menuItemId(itemB.getId()) // Belongs to Business B
                        .itemName("Matcha Beta")
                        .quantity(1)
                        .unitPrice(new BigDecimal("80.00"))
                        .build()))
                .build();

        mockMvc.perform(post("/api/cafe/kots/send")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossItemReq)))
                .andExpect(status().isForbidden());

        // Valid KOT for Business A succeeds
        SendKotRequestDto validReq = SendKotRequestDto.builder()
                .tableId(tableA.getId())
                .items(List.of(SendKotItemDto.builder()
                        .menuItemId(itemA.getId())
                        .itemName("Espresso Alpha")
                        .quantity(2)
                        .unitPrice(new BigDecimal("100.00"))
                        .build()))
                .build();

        mockMvc.perform(post("/api/cafe/kots/send")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order.businessId", is(1)))
                .andExpect(jsonPath("$.kot.businessId", is(1)));

        // Business B checks its KOT queue: must be 0
        mockMvc.perform(get("/api/cafe/kots")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    @DisplayName("Bill and Payment Isolation: Business B cannot view or settle Business A's bills")
    void testBillAndPaymentIsolation() throws Exception {
        // 1. Business A creates an order and generates a bill
        SendKotRequestDto orderReq = SendKotRequestDto.builder()
                .tableId(tableA.getId())
                .items(List.of(SendKotItemDto.builder()
                        .menuItemId(itemA.getId())
                        .itemName("Espresso Alpha")
                        .quantity(1)
                        .unitPrice(new BigDecimal("100.00"))
                        .build()))
                .build();

        MvcResult kotRes = mockMvc.perform(post("/api/cafe/kots/send")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderReq)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode kotJson = objectMapper.readTree(kotRes.getResponse().getContentAsString());
        String billId = kotJson.get("bill").get("id").asText();
        assertNotNull(billId);

        // 2. Business B lists bills -> receives empty list
        mockMvc.perform(get("/api/cafe/bills")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // 3. Business B attempts to fetch Business A's bill by ID -> 403 Forbidden
        mockMvc.perform(get("/api/cafe/bills/" + billId)
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isForbidden());

        // 4. Business B attempts to pay Business A's bill -> 403 Forbidden
        ProcessPaymentRequestDto crossPayReq = ProcessPaymentRequestDto.builder()
                .billId(billId)
                .amount(new BigDecimal("105.00"))
                .paymentMethod(PaymentMethod.CASH)
                .tenderedAmount(new BigDecimal("105.00"))
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .header("Authorization", "Bearer " + tokenBusinessB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossPayReq)))
                .andExpect(status().isForbidden());

        // 5. Business A pays its own bill -> 200 OK
        mockMvc.perform(post("/api/cafe/payments/process")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossPayReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payment.businessId", is(1)));

        // 6. Business B lists payments -> receives 0 payments
        mockMvc.perform(get("/api/cafe/payments")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    @DisplayName("Financial Reports & Z-Report: Business B's revenue remains 0 and does not leak Business A revenue")
    void testFinancialReportingIsolation() throws Exception {
        // Business A places order and settles payment
        SendKotRequestDto orderReq = SendKotRequestDto.builder()
                .tableId(tableA.getId())
                .items(List.of(SendKotItemDto.builder()
                        .menuItemId(itemA.getId())
                        .itemName("Espresso Alpha")
                        .quantity(2)
                        .unitPrice(new BigDecimal("100.00"))
                        .build()))
                .build();

        MvcResult kotRes = mockMvc.perform(post("/api/cafe/kots/send")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderReq)))
                .andExpect(status().isOk())
                .andReturn();

        String billId = objectMapper.readTree(kotRes.getResponse().getContentAsString()).get("bill").get("id").asText();
        double grandTotal = objectMapper.readTree(kotRes.getResponse().getContentAsString()).get("bill").get("grandTotal").asDouble();

        ProcessPaymentRequestDto payReq = ProcessPaymentRequestDto.builder()
                .billId(billId)
                .amount(BigDecimal.valueOf(grandTotal))
                .paymentMethod(PaymentMethod.CASH)
                .tenderedAmount(BigDecimal.valueOf(grandTotal))
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payReq)))
                .andExpect(status().isOk());

        // Business A reports reflect the revenue
        mockMvc.perform(get("/api/cafe/reports/analytics")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenue", greaterThan(0.0)));

        // Business B reports reflect 0 revenue (no cross-tenant leakage!)
        mockMvc.perform(get("/api/cafe/reports/analytics")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenue", anyOf(is(0), is(0.0))));

        // Business B Z-Report also reflects 0 total revenue
        mockMvc.perform(get("/api/cafe/reports/z-report")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenue", anyOf(is(0), is(0.0))));

        // Business A attempting to view Business B's analytics via ?businessId=2 is rejected
        mockMvc.perform(get("/api/cafe/reports/analytics?businessId=2")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Settings and User Directory Isolation: Cross-tenant mutations and lookups are strictly blocked")
    void testSettingsAndUserDirectoryIsolation() throws Exception {
        // Business A updates its settings
        CafeSettingRequestDto updateReq = new CafeSettingRequestDto();
        updateReq.setRestaurantName("Alpha Roasters");

        mockMvc.perform(put("/api/cafe/settings")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurantName", is("Alpha Roasters")))
                .andExpect(jsonPath("$.businessId", is(1)));

        // Business B reads settings -> gets default settings, not "Alpha Roasters"
        mockMvc.perform(get("/api/cafe/settings")
                        .header("Authorization", "Bearer " + tokenBusinessB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurantName", not("Alpha Roasters")))
                .andExpect(jsonPath("$.businessId", is(2)));

        // Business A attempting to mutate Business B's settings via ?businessId=2 is rejected
        mockMvc.perform(put("/api/cafe/settings?businessId=2")
                        .header("Authorization", "Bearer " + tokenBusinessA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isForbidden());

        // User Directory: Business A sees only its own users
        mockMvc.perform(get("/api/auth/users")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].username", is("admin_biz_a")));

        // Business A querying ?businessId=2 is rejected
        mockMvc.perform(get("/api/auth/users?businessId=2")
                        .header("Authorization", "Bearer " + tokenBusinessA))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Hierarchy & Branch Isolation: Single User vs Multi-Branch Admin vs Branch User")
    void testSingleUserMultiBranchAndBranchUserIsolation() throws Exception {
        // 1. Register Multi-Branch Admin
        RegisterUserRequestDto multiReq = RegisterUserRequestDto.builder()
                .fullName("Multi Owner")
                .businessName("Chain Cafe")
                .username("chain_owner")
                .email("chain_owner@test.com")
                .password("Chain@123")
                .businessType("MULTIPLE")
                .build();

        MvcResult multiRegRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(multiReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.business.businessType", is("MULTIPLE")))
                .andExpect(jsonPath("$.user.userRole", is("ADMIN_OWNER")))
                .andReturn();

        JsonNode multiJson = objectMapper.readTree(multiRegRes.getResponse().getContentAsString());
        String ownerToken = multiJson.get("token").asText();
        long multiBizId = multiJson.get("business").get("id").asLong();
        long hqBranchId = multiJson.get("user").get("branchId").asLong();

        assertTrue(businessRepository.findById(multiBizId).isPresent());
        assertEquals("MULTIPLE", businessRepository.findById(multiBizId).get().getBusinessType());

        // 2. Owner creates Branch 2 + branch admin under SAME Business ID
        CafeBranchDto.CreateRequest br2Req = new CafeBranchDto.CreateRequest();
        br2Req.setBranchName("Chain Cafe - Kothrud");
        br2Req.setBranchCode("BR-02");
        br2Req.setAdminUsername("kothrud_mgr");
        br2Req.setAdminPassword("Branch@123");

        MvcResult br2Res = mockMvc.perform(post("/api/owner/branches")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(br2Req)))
                .andExpect(status().isOk())
                .andReturn();

        long branch2Id = objectMapper.readTree(br2Res.getResponse().getContentAsString())
                .get("data").get("id").asLong();

        // Owner sees BOTH branches
        mockMvc.perform(get("/api/owner/branches")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));

        // 3. Create table in HQ and table in Branch 2
        CafeTable tHq = tableRepository.save(CafeTable.builder()
                .businessId(multiBizId).branchId(hqBranchId).tableNumber("HQ-T1")
                .seatingCapacity(4).section("Main").status(TableStatus.AVAILABLE).build());
        CafeTable tBr2 = tableRepository.save(CafeTable.builder()
                .businessId(multiBizId).branchId(branch2Id).tableNumber("B2-T1")
                .seatingCapacity(4).section("Main").status(TableStatus.AVAILABLE).build());

        // 4. Branch User logs in -> strictly locked to Branch 2
        String br2Token = obtainJwt("kothrud_mgr", "Branch@123");

        mockMvc.perform(get("/api/owner/branches")
                        .header("Authorization", "Bearer " + br2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id", is((int) branch2Id)));

        // Branch User only sees Branch 2 tables even if attempting ?branchId=hqBranchId
        mockMvc.perform(get("/api/cafe/tables?branchId=" + hqBranchId)
                        .header("Authorization", "Bearer " + br2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].tableNumber", is("B2-T1")));

        // Branch User blocked (403) from reading HQ table directly or owner dashboard
        mockMvc.perform(get("/api/cafe/tables/" + tHq.getId())
                        .header("Authorization", "Bearer " + br2Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/owner/dashboard")
                        .header("Authorization", "Bearer " + br2Token))
                .andExpect(status().isForbidden());

        // Owner CAN read both tables and owner dashboard
        mockMvc.perform(get("/api/cafe/tables/" + tBr2.getId())
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/owner/dashboard")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalBranches", is(2)));

        // 5. Register Single Cafe User -> SINGLE business type, isolated from Chain Cafe
        RegisterUserRequestDto singleReq = RegisterUserRequestDto.builder()
                .fullName("Solo Owner")
                .businessName("Solo Roasters")
                .username("solo_user")
                .email("solo@test.com")
                .password("Solo@123")
                .businessType("SINGLE")
                .build();

        MvcResult singleRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(singleReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.business.businessType", is("SINGLE")))
                .andExpect(jsonPath("$.user.userRole", is("SINGLE_USER")))
                .andReturn();

        JsonNode singleJson = objectMapper.readTree(singleRes.getResponse().getContentAsString());
        String singleToken = singleJson.get("token").asText();

        mockMvc.perform(get("/api/cafe/tables/" + tBr2.getId())
                        .header("Authorization", "Bearer " + singleToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/owner/branches")
                        .header("Authorization", "Bearer " + singleToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(br2Req)))
                .andExpect(status().isForbidden());
    }
}

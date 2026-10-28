package com.ajalkar.cafe.billing;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.OrderType;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.entity.enums.TableStatus;
import com.ajalkar.cafe.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "admin", roles = {"ADMIN"})
class CafeBillingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CafeMenuItemRepository menuItemRepository;

    @Autowired
    private CafeTableRepository tableRepository;

    @Autowired
    private CafeBillRepository billRepository;

    @Autowired
    private CafeOrderRepository orderRepository;

    @Autowired
    private CafeSettingRepository settingRepository;

    private CafeMenuItem catalogItem;
    private CafeTable testTable;

    @BeforeEach
    void setupData() {
        // Ensure catalog item exists with known authoritative price 250.00
        catalogItem = menuItemRepository.findAll().stream()
                .filter(m -> m.getBusinessId().equals(1L))
                .findFirst()
                .orElseGet(() -> {
                    CafeMenuItem item = CafeMenuItem.builder()
                            .businessId(1L)
                            .itemName("Special Paneer Tikka")
                            .categoryName("Starters")
                            .price(new BigDecimal("250.00"))
                            .taxRate(new BigDecimal("5.00"))
                            .hsnCode("996331")
                            .available(true)
                            .vegetarian(true)
                            .build();
                    return menuItemRepository.save(item);
                });

        catalogItem.setPrice(new BigDecimal("250.00"));
        catalogItem = menuItemRepository.save(catalogItem);

        testTable = tableRepository.findAll().stream()
                .filter(t -> t.getBusinessId().equals(1L) && t.getStatus() == TableStatus.AVAILABLE)
                .findFirst()
                .orElseGet(() -> {
                    CafeTable table = CafeTable.builder()
                            .businessId(1L)
                            .tableNumber("BILL-T1")
                            .seatingCapacity(4)
                            .section("Main Hall")
                            .status(TableStatus.AVAILABLE)
                            .build();
                    return tableRepository.save(table);
                });
    }

    @Test
    @DisplayName("Server-side price enforcement: spoofed client price is overridden by catalog price")
    void testServerSidePriceTamperingPrevented() throws Exception {
        // Client attempts to send KOT claiming price is 1.00 for a 250.00 menu item
        SendKotItemDto spoofedItem = SendKotItemDto.builder()
                .menuItemId(catalogItem.getId())
                .itemName(catalogItem.getItemName())
                .quantity(2)
                .unitPrice(new BigDecimal("1.00")) // Malicious spoof attempt
                .price(new BigDecimal("1.00"))
                .build();

        SendKotRequestDto req = SendKotRequestDto.builder()
                .businessId(1L)
                .tableId(testTable.getId())
                .tableNumber(testTable.getTableNumber())
                .orderType(OrderType.DINE_IN)
                .items(List.of(spoofedItem))
                .build();

        MvcResult result = mockMvc.perform(post("/api/cafe/kots/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();

        SendKotResponseDto res = objectMapper.readValue(result.getResponse().getContentAsString(), SendKotResponseDto.class);

        // Subtotal must be 2 * 250.00 = 500.00, NOT 2.00!
        assertEquals(new BigDecimal("500.00"), res.getOrder().getSubtotal());
        assertEquals(new BigDecimal("500.00"), res.getBill().getSubtotal());
    }

    @Test
    @DisplayName("Requesting bill repeatedly returns the same invoice without creating duplicate bills or increments")
    void testRepeatedBillRequestsDoNotCreateDuplicates() throws Exception {
        SendKotItemDto item = SendKotItemDto.builder()
                .menuItemId(catalogItem.getId())
                .itemName(catalogItem.getItemName())
                .quantity(1)
                .build();

        SendKotRequestDto req = SendKotRequestDto.builder()
                .businessId(1L)
                .tableId(testTable.getId())
                .tableNumber(testTable.getTableNumber())
                .orderType(OrderType.DINE_IN)
                .items(List.of(item))
                .build();

        String kotResStr = mockMvc.perform(post("/api/cafe/kots/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        Number orderIdNum = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.orderId");
        Long orderId = orderIdNum.longValue();

        // 1. Request bill first time
        RequestBillRequestDto reqBill = RequestBillRequestDto.builder()
                .orderId(orderId)
                .build();

        MvcResult res1 = mockMvc.perform(post("/api/cafe/bills/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqBill)))
                .andExpect(status().isOk())
                .andReturn();

        CafeBillResponseDto bill1 = objectMapper.readValue(res1.getResponse().getContentAsString(), CafeBillResponseDto.class);

        // 2. Request bill second time
        MvcResult res2 = mockMvc.perform(post("/api/cafe/bills/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqBill)))
                .andExpect(status().isOk())
                .andReturn();

        CafeBillResponseDto bill2 = objectMapper.readValue(res2.getResponse().getContentAsString(), CafeBillResponseDto.class);

        // Invoices must match identically
        assertEquals(bill1.getId(), bill2.getId());
        assertEquals(bill1.getBillNumber(), bill2.getBillNumber());
        assertEquals(bill1.getGrandTotal(), bill2.getGrandTotal());

        // Count of bills for this order in the database must be exactly 1
        long billCount = billRepository.findAll().stream().filter(b -> orderId.equals(b.getOrderId())).count();
        assertEquals(1, billCount);
    }

    @Test
    @DisplayName("Prevent modifications to finalized (PAID) bills")
    void testPreventModificationsToFinalizedBill() throws Exception {
        SendKotItemDto item = SendKotItemDto.builder()
                .menuItemId(catalogItem.getId())
                .quantity(1)
                .build();

        SendKotRequestDto req = SendKotRequestDto.builder()
                .businessId(1L)
                .tableId(testTable.getId())
                .orderType(OrderType.DINE_IN)
                .items(List.of(item))
                .build();

        String kotResStr = mockMvc.perform(post("/api/cafe/kots/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        String billId = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.billId");
        Number orderIdNum = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.orderId");
        Long orderId = orderIdNum.longValue();
        Number gTotalNum = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.bill.grandTotal");
        BigDecimal grandTotal = new BigDecimal(gTotalNum.toString());

        // Settle payment
        ProcessPaymentRequestDto payReq = ProcessPaymentRequestDto.builder()
                .billId(billId)
                .amount(grandTotal)
                .tenderedAmount(grandTotal)
                .paymentMethod(PaymentMethod.CASH)
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("SUCCESS")));

        // 1. Attempting to apply discount to paid bill is rejected
        mockMvc.perform(post("/api/cafe/bills/" + billId + "/discount")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"discountAmount\": 50.00}"))
                .andExpect(status().isBadRequest());

        // 2. Attempting to re-request bill on finalized order is rejected
        RequestBillRequestDto reqBill = RequestBillRequestDto.builder().orderId(orderId).build();
        mockMvc.perform(post("/api/cafe/bills/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqBill)))
                .andExpect(status().isBadRequest());

        // 3. Attempting to cancel settled order is rejected
        mockMvc.perform(put("/api/cafe/orders/" + orderId + "/cancel"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    @DisplayName("Historical line-item tax snapshot is stored on CafeOrderItem")
    void testHistoricalTaxSnapshotStoredOnItem() throws Exception {
        SendKotItemDto item = SendKotItemDto.builder()
                .menuItemId(catalogItem.getId())
                .quantity(2)
                .build();

        SendKotRequestDto req = SendKotRequestDto.builder()
                .businessId(1L)
                .tableId(testTable.getId())
                .orderType(OrderType.DINE_IN)
                .items(List.of(item))
                .build();

        String kotResStr = mockMvc.perform(post("/api/cafe/kots/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        Number orderIdNum = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.orderId");
        Long orderId = orderIdNum.longValue();

        CafeOrder order = orderRepository.findById(orderId).orElseThrow();
        assertNotNull(order.getItems());
        assertFalse(order.getItems().isEmpty());

        CafeOrderItem orderItem = order.getItems().get(0);
        assertEquals(new BigDecimal("250.00"), orderItem.getUnitPrice());
        assertEquals(new BigDecimal("500.00"), orderItem.getTotalPrice());
        assertEquals("996331", orderItem.getHsnCode());
        assertEquals(new BigDecimal("5.00"), orderItem.getTaxRate());
        assertEquals(new BigDecimal("500.00"), orderItem.getTaxableAmount());
        assertNotNull(orderItem.getCgstAmount());
        assertNotNull(orderItem.getSgstAmount());
        assertEquals(new BigDecimal("25.00"), orderItem.getCgstAmount().add(orderItem.getSgstAmount()));
    }
}

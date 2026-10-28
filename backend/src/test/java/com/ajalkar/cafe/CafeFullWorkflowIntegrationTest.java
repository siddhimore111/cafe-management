package com.ajalkar.cafe;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.CafeTable;
import com.ajalkar.cafe.entity.enums.OrderType;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.repository.CafeTableRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "admin", roles = {"ADMIN"})
class CafeFullWorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CafeTableRepository tableRepository;

    @Test
    void testCompleteCafeWorkflow() throws Exception {
        // 1. Get or create a table
        List<CafeTable> tables = tableRepository.findAll();
        CafeTable testTable = tables.stream()
                .filter(t -> "AVAILABLE".equalsIgnoreCase(t.getStatus().name()))
                .findFirst()
                .orElseGet(() -> {
                    CafeTable t = new CafeTable();
                    t.setBusinessId(1L);
                    t.setTableNumber("T99");
                    t.setSeatingCapacity(4);
                    t.setSection("Main Hall");
                    return tableRepository.save(t);
                });

        // 2. Send KOT (Live POS action)
        SendKotItemDto item1 = SendKotItemDto.builder()
                .itemName("Artisan Cappuccino")
                .quantity(2)
                .unitPrice(new BigDecimal("160.00"))
                .notes("Extra hot")
                .build();

        SendKotRequestDto sendKotReq = SendKotRequestDto.builder()
                .tableId(testTable.getId())
                .tableNumber(testTable.getTableNumber())
                .orderType(OrderType.DINE_IN)
                .customerName("Rahul Sharma")
                .customerPhone("9876543210")
                .items(List.of(item1))
                .priority("Medium")
                .build();

        String kotResStr = mockMvc.perform(post("/api/cafe/kots/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sendKotReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId", notNullValue()))
                .andExpect(jsonPath("$.kotId", notNullValue()))
                .andExpect(jsonPath("$.billId", notNullValue()))
                .andExpect(jsonPath("$.order.status", is("OPEN")))
                .andExpect(jsonPath("$.bill.status", is("BILL_REQUESTED")))
                .andReturn().getResponse().getContentAsString();

        Number orderIdNum = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.orderId");
        Long orderId = orderIdNum.longValue();
        String kotId = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.kotId");
        String billId = com.jayway.jsonpath.JsonPath.read(kotResStr, "$.billId");

        // 3. Kitchen KOT Status update to PREPARING then READY then SERVED
        UpdateStatusRequestDto kotStatusDto = UpdateStatusRequestDto.builder()
                .status("PREPARING")
                .build();
        mockMvc.perform(put("/api/cafe/kots/" + kotId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(kotStatusDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PREPARING")));

        kotStatusDto.setStatus("SERVED");
        mockMvc.perform(put("/api/cafe/kots/" + kotId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(kotStatusDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("SERVED")));

        // 4. Request Bill
        RequestBillRequestDto reqBillDto = RequestBillRequestDto.builder()
                .orderId(orderId)
                .build();

        String billResStr = mockMvc.perform(post("/api/cafe/bills/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqBillDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("BILL_REQUESTED")))
                .andExpect(jsonPath("$.items", hasSize(greaterThanOrEqualTo(1))))
                .andReturn().getResponse().getContentAsString();

        Number grandTotalNum = com.jayway.jsonpath.JsonPath.read(billResStr, "$.grandTotal");
        BigDecimal grandTotal = new BigDecimal(grandTotalNum.toString());

        // 5. Process Payment (Payments module)
        ProcessPaymentRequestDto payReq = ProcessPaymentRequestDto.builder()
                .billId(billId)
                .amount(grandTotal)
                .tenderedAmount(grandTotal.add(new BigDecimal("100.00")))
                .paymentMethod(PaymentMethod.CASH)
                .transactionRef("CASH-TEST-001")
                .customerName("Rahul Sharma")
                .notes("Paid in cash at counter")
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("SUCCESS")))
                .andExpect(jsonPath("$.payment.status", is("SUCCESS")))
                .andExpect(jsonPath("$.bill.status", is("PAID")))
                .andExpect(jsonPath("$.order.status", is("COMPLETED")))
                .andExpect(jsonPath("$.table.status", is("CLEANING")));

        // 6. Complete Cleaning
        mockMvc.perform(put("/api/cafe/tables/" + testTable.getId() + "/clean"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("AVAILABLE")));

        // 7. Verify Reports Analytics
        mockMvc.perform(get("/api/cafe/reports/analytics?dateFilter=Today"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenue", notNullValue()))
                .andExpect(jsonPath("$.totalOrders", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.paymentMethodBreakdown", hasSize(4)));

        // 8. Verify Dashboard Metrics
        mockMvc.perform(get("/api/cafe/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTables", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.todayRevenue", notNullValue()));
    }
}

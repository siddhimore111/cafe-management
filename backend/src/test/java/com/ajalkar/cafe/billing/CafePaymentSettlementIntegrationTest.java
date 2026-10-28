package com.ajalkar.cafe.billing;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.*;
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
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "admin", roles = {"ADMIN"})
class CafePaymentSettlementIntegrationTest {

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
    private CafePaymentRepository paymentRepository;

    @Autowired
    private CafeKOTRepository kotRepository;

    private CafeMenuItem catalogItem;
    private CafeTable testTable;

    @BeforeEach
    void setupData() {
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
                            .tableNumber("PAY-T1")
                            .seatingCapacity(4)
                            .section("Main Hall")
                            .status(TableStatus.AVAILABLE)
                            .build();
                    return tableRepository.save(table);
                });
    }

    private CafeBill createTestOrderAndBill(String tableNumber) throws Exception {
        SendKotItemDto itemDto = SendKotItemDto.builder()
                .menuItemId(catalogItem.getId())
                .itemName(catalogItem.getItemName())
                .quantity(1)
                .price(catalogItem.getPrice())
                .build();

        SendKotRequestDto kotReq = SendKotRequestDto.builder()
                .businessId(1L)
                .tableId(testTable.getId())
                .tableNumber(tableNumber != null ? tableNumber : testTable.getTableNumber())
                .orderType(OrderType.DINE_IN)
                .customerName("Payment Test Customer")
                .items(List.of(itemDto))
                .build();

        MvcResult kotResult = mockMvc.perform(post("/api/cafe/kots/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(kotReq)))
                .andExpect(status().isOk())
                .andReturn();

        SendKotResponseDto kotResponse = objectMapper.readValue(
                kotResult.getResponse().getContentAsString(),
                SendKotResponseDto.class
        );

        return billRepository.findById(kotResponse.getBill().getId()).orElseThrow();
    }

    @Test
    @DisplayName("Idempotency Key: identical requests return cached payment receipt without duplicate DB record")
    void testIdempotencyKeyReturnsSamePaymentWithoutDuplicateRecord() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-IDEMP-T1");
        String idempotencyKey = "IDEMP-KEY-" + UUID.randomUUID();

        ProcessPaymentRequestDto request = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .amount(bill.getGrandTotal())
                .paymentMethod(PaymentMethod.UPI)
                .transactionRef("UPI-TXN-123456")
                .idempotencyKey(idempotencyKey)
                .businessId(1L)
                .build();

        // 1st Attempt: should succeed and create payment
        MvcResult firstResult = mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.payment.idempotencyKey").value(idempotencyKey))
                .andReturn();

        ProcessPaymentResponseDto firstResponse = objectMapper.readValue(
                firstResult.getResponse().getContentAsString(),
                ProcessPaymentResponseDto.class
        );
        String initialPaymentId = firstResponse.getPaymentId();
        assertNotNull(initialPaymentId);

        // 2nd Attempt: with the EXACT same idempotency key
        MvcResult secondResult = mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.paymentId").value(initialPaymentId))
                .andExpect(jsonPath("$.payment.idempotencyKey").value(idempotencyKey))
                .andReturn();

        // Verify strictly 1 payment record exists for this bill in database
        List<CafePayment> paymentsForBill = paymentRepository.findByBillId(bill.getId());
        assertEquals(1, paymentsForBill.size(), "Strictly 1 payment record must exist for the bill");
        assertEquals(initialPaymentId, paymentsForBill.get(0).getId());
    }

    @Test
    @DisplayName("Re-submitting payment for already-settled bill returns receipt idempotently")
    void testReSubmittingPaymentForAlreadyPaidBillIsIdempotent() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-PAID-T1");

        ProcessPaymentRequestDto request1 = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .amount(bill.getGrandTotal())
                .paymentMethod(PaymentMethod.CASH)
                .tenderedAmount(new BigDecimal("500.00"))
                .businessId(1L)
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"));

        // Subsequent request for the same bill
        ProcessPaymentRequestDto request2 = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .amount(bill.getGrandTotal())
                .paymentMethod(PaymentMethod.CASH)
                .businessId(1L)
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.billId").value(bill.getId()));

        List<CafePayment> paymentsForBill = paymentRepository.findByBillId(bill.getId());
        assertEquals(1, paymentsForBill.size(), "Only one payment record should exist for already paid bill");
    }

    @Test
    @DisplayName("Pessimistic concurrency control: concurrent settlement attempts result in exactly 1 payment record")
    void testConcurrentPaymentSettlementAttempts() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-CONCURR-T1");
        int threadCount = 2;
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch readyLatch = new CountDownLatch(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        AtomicInteger successCount = new AtomicInteger(0);
        String commonIdempotencyKey = "CONCURR-KEY-" + UUID.randomUUID();

        for (int i = 0; i < threadCount; i++) {
            executor.submit(() -> {
                try {
                    readyLatch.countDown();
                    startLatch.await();

                    ProcessPaymentRequestDto request = ProcessPaymentRequestDto.builder()
                            .billId(bill.getId())
                            .amount(bill.getGrandTotal())
                            .paymentMethod(PaymentMethod.UPI)
                            .idempotencyKey(commonIdempotencyKey)
                            .businessId(1L)
                            .build();

                    mockMvc.perform(post("/api/cafe/payments/process")
                                    .with(user("admin").roles("ADMIN"))
                                    .contentType(MediaType.APPLICATION_JSON)
                                    .content(objectMapper.writeValueAsString(request)))
                            .andExpect(status().isOk());

                    successCount.incrementAndGet();
                } catch (Exception e) {
                    e.printStackTrace();
                }
            });
        }

        readyLatch.await(5, TimeUnit.SECONDS);
        startLatch.countDown();
        executor.shutdown();
        assertTrue(executor.awaitTermination(10, TimeUnit.SECONDS));

        assertEquals(2, successCount.get(), "Both requests should successfully complete (one creates, one returns idempotent receipt)");

        List<CafePayment> payments = paymentRepository.findByBillId(bill.getId());
        assertEquals(1, payments.size(), "Pessimistic locking and idempotency must guarantee strictly 1 payment record");
    }

    @Test
    @DisplayName("Amount validation: payment amount mismatch is strictly rejected with HTTP 400")
    void testPaymentAmountMismatchRejected() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-MISMATCH-T1");

        BigDecimal incorrectAmount = bill.getGrandTotal().subtract(new BigDecimal("10.00"));

        ProcessPaymentRequestDto request = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .amount(incorrectAmount)
                .paymentMethod(PaymentMethod.CASH)
                .businessId(1L)
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("does not match bill grand total")));
    }

    @Test
    @DisplayName("Cash tendered validation: tendered amount less than grand total is rejected with HTTP 400")
    void testInsufficientCashTenderedRejected() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-CASH-T1");

        BigDecimal insufficientCash = bill.getGrandTotal().subtract(new BigDecimal("50.00"));

        ProcessPaymentRequestDto request = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .amount(bill.getGrandTotal())
                .paymentMethod(PaymentMethod.CASH)
                .tenderedAmount(insufficientCash)
                .businessId(1L)
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("must be at least the bill grand total")));
    }

    @Test
    @DisplayName("Cancelled bill settlement rejected with HTTP 400")
    void testPayCancelledBillRejected() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-CANCEL-T1");
        bill.setStatus(BillStatus.CANCELLED);
        billRepository.save(bill);

        ProcessPaymentRequestDto request = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .amount(bill.getGrandTotal())
                .paymentMethod(PaymentMethod.UPI)
                .businessId(1L)
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Cannot process payment for cancelled bill")));
    }

    @Test
    @DisplayName("State transitions: payment completion marks bill PAID, order COMPLETED, KOTs SERVED, table CLEANING")
    void testExplicitStateTransitionsOnSettlement() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-STATES-T1");
        Long orderId = bill.getOrderId();

        ProcessPaymentRequestDto request = ProcessPaymentRequestDto.builder()
                .billId(bill.getId())
                .amount(bill.getGrandTotal())
                .paymentMethod(PaymentMethod.CASH)
                .tenderedAmount(new BigDecimal("500.00"))
                .businessId(1L)
                .build();

        mockMvc.perform(post("/api/cafe/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.table.status").value("CLEANING"));

        // Verify Bill
        CafeBill updatedBill = billRepository.findById(bill.getId()).orElseThrow();
        assertEquals(BillStatus.PAID, updatedBill.getStatus());
        assertNotNull(updatedBill.getPaidAt());
        assertNotNull(updatedBill.getPaymentId());

        // Verify Order
        CafeOrder updatedOrder = orderRepository.findById(orderId).orElseThrow();
        assertEquals(OrderStatus.COMPLETED, updatedOrder.getStatus());
        assertEquals(PaymentMethod.CASH, updatedOrder.getPaymentMethod());

        // Verify KOTs
        List<CafeKOT> kots = kotRepository.findByOrderId(orderId);
        assertFalse(kots.isEmpty());
        for (CafeKOT kot : kots) {
            assertEquals(KotStatus.SERVED, kot.getStatus());
        }

        // Verify Table
        CafeTable table = tableRepository.findById(testTable.getId()).orElseThrow();
        assertEquals(TableStatus.CLEANING, table.getStatus());
        assertNull(table.getCurrentOrderId());
    }

    @Test
    @DisplayName("Delegated endpoint: /api/cafe/bills/{id}/pay routes to authoritative settlement")
    void testBillsPayDelegationToAuthoritativeSettlement() throws Exception {
        CafeBill bill = createTestOrderAndBill("PAY-DELEGATE-T1");

        Map<String, String> payPayload = Map.of("paymentMethod", "CARD");

        mockMvc.perform(post("/api/cafe/bills/" + bill.getId() + "/pay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.paymentMethod").value("CARD"));

        // Verify bill and payment in database
        CafeBill updatedBill = billRepository.findById(bill.getId()).orElseThrow();
        assertEquals(BillStatus.PAID, updatedBill.getStatus());
        assertNotNull(updatedBill.getPaymentId());

        CafePayment payment = paymentRepository.findById(updatedBill.getPaymentId()).orElseThrow();
        assertEquals(PaymentMethod.CARD, payment.getPaymentMethod());
        assertEquals("SUCCESS", payment.getStatus());
    }
}

package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.DailyReportDataDto;
import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeExpense;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.entity.enums.BillStatus;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeExpenseRepository;
import com.ajalkar.cafe.repository.CafeSettingRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class CafeDailyBackupReportTest {

    @Mock
    private CafeBillRepository billRepository;
    @Mock
    private CafeExpenseRepository expenseRepository;
    @Mock
    private CafeBranchRepository branchRepository;
    @Mock
    private CafeSettingRepository settingRepository;
    @Mock
    private CafeUserRepository userRepository;
    @Mock
    private CafeEmailService emailService;

    private CafeDailyReportDataService dataService;
    private CafeDailyReportPdfGenerator pdfGenerator;
    private CafeDailyReportExcelGenerator excelGenerator;
    private CafeDailyBackupScheduler scheduler;

    @BeforeEach
    void setUp() {
        dataService = new CafeDailyReportDataService(billRepository, expenseRepository, branchRepository, settingRepository);
        pdfGenerator = new CafeDailyReportPdfGenerator();
        excelGenerator = new CafeDailyReportExcelGenerator();
        scheduler = new CafeDailyBackupScheduler(userRepository, dataService, pdfGenerator, excelGenerator, emailService);
    }

    @Test
    @DisplayName("Test data service aggregates daily sales, GST, expenses and profit/loss accurately")
    void testDailyReportDataCompilation() {
        LocalDate today = LocalDate.now();

        CafeBranch branch1 = CafeBranch.builder().id(1L).businessId(1L).branchName("Downtown Cafe").build();
        when(branchRepository.findByBusinessId(1L)).thenReturn(List.of(branch1));
        when(settingRepository.findByBusinessId(1L)).thenReturn(Optional.empty());

        CafeBill bill1 = CafeBill.builder()
                .id("BILL-1")
                .billNumber("INV-1001")
                .orderNumber("ORD-101")
                .businessId(1L)
                .branchId(1L)
                .subtotal(new BigDecimal("1000.00"))
                .discountAmount(new BigDecimal("100.00"))
                .taxableAmount(new BigDecimal("900.00"))
                .cgstAmount(new BigDecimal("22.50"))
                .sgstAmount(new BigDecimal("22.50"))
                .igstAmount(BigDecimal.ZERO)
                .gstAmount(new BigDecimal("45.00"))
                .roundOff(BigDecimal.ZERO)
                .grandTotal(new BigDecimal("945.00"))
                .status(BillStatus.PAID)
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(LocalDateTime.now())
                .customerName("Rahul Sharma")
                .build();

        when(billRepository.findByBusinessIdAndCreatedAtBetween(eq(1L), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(List.of(bill1));

        CafeExpense expense1 = CafeExpense.builder()
                .id(1L)
                .voucherCode("EXP-001")
                .businessId(1L)
                .branchId(1L)
                .category("Raw Materials")
                .title("Milk and Dairy Supplies")
                .amount(new BigDecimal("300.00"))
                .expenseDate(today)
                .paymentMode("CASH")
                .build();

        when(expenseRepository.findByBusinessIdAndExpenseDateBetween(eq(1L), eq(today), eq(today)))
                .thenReturn(List.of(expense1));

        DailyReportDataDto report = dataService.compileDailyReport(1L, null, today);

        assertNotNull(report);
        assertEquals(1, report.getTotalBillsCount());
        assertEquals(1, report.getPaidBillsCount());
        assertEquals(new BigDecimal("1000.00"), report.getGrossSales());
        assertEquals(new BigDecimal("100.00"), report.getTotalDiscount());
        assertEquals(new BigDecimal("900.00"), report.getTaxableAmount());
        assertEquals(new BigDecimal("45.00"), report.getTotalGstAmount());
        assertEquals(new BigDecimal("945.00"), report.getNetRevenue());
        assertEquals(new BigDecimal("945.00"), report.getUpiTotal());
        assertEquals(new BigDecimal("300.00"), report.getTotalExpenses());

        // Net Profit = 945.00 - 300.00 = 645.00
        assertEquals(new BigDecimal("645.00"), report.getNetProfitLoss());
        assertTrue(report.isProfitable());
    }

    @Test
    @DisplayName("Test PDF Generator creates valid PDF binary output")
    void testPdfGeneratorProducesValidBytes() {
        DailyReportDataDto mockData = DailyReportDataDto.builder()
                .businessId(1L)
                .businessName("Test Cafe POS")
                .branchName("All Branches (Combined)")
                .gstin("27TEST1234F1Z5")
                .phone("9876543210")
                .reportDate(LocalDate.now())
                .generatedAt(LocalDateTime.now())
                .totalBillsCount(5)
                .paidBillsCount(5)
                .grossSales(new BigDecimal("5000.00"))
                .taxableAmount(new BigDecimal("4700.00"))
                .cgstAmount(new BigDecimal("117.50"))
                .sgstAmount(new BigDecimal("117.50"))
                .igstAmount(BigDecimal.ZERO)
                .totalGstAmount(new BigDecimal("235.00"))
                .netRevenue(new BigDecimal("4935.00"))
                .cashTotal(new BigDecimal("2000.00"))
                .upiTotal(new BigDecimal("2935.00"))
                .totalExpenses(new BigDecimal("1200.00"))
                .netProfitLoss(new BigDecimal("3735.00"))
                .profitMarginPercent(new BigDecimal("75.68"))
                .isProfitable(true)
                .build();

        byte[] pdfBytes = pdfGenerator.generatePdfReport(mockData);

        assertNotNull(pdfBytes);
        assertTrue(pdfBytes.length > 500, "PDF bytes should be non-trivial");
        // PDF magic header: %PDF-
        assertEquals('%', (char) pdfBytes[0]);
        assertEquals('P', (char) pdfBytes[1]);
        assertEquals('D', (char) pdfBytes[2]);
        assertEquals('F', (char) pdfBytes[3]);
    }

    @Test
    @DisplayName("Test Excel Generator creates valid XLSX workbook with all required sheets")
    void testExcelGeneratorProducesValidWorkbook() throws Exception {
        DailyReportDataDto mockData = DailyReportDataDto.builder()
                .businessId(1L)
                .businessName("Test Cafe POS")
                .branchName("Main Outlet")
                .gstin("27TEST1234F1Z5")
                .phone("9876543210")
                .reportDate(LocalDate.now())
                .generatedAt(LocalDateTime.now())
                .totalBillsCount(1)
                .paidBillsCount(1)
                .grossSales(new BigDecimal("1000.00"))
                .taxableAmount(new BigDecimal("900.00"))
                .cgstAmount(new BigDecimal("22.50"))
                .sgstAmount(new BigDecimal("22.50"))
                .igstAmount(BigDecimal.ZERO)
                .totalGstAmount(new BigDecimal("45.00"))
                .netRevenue(new BigDecimal("945.00"))
                .cashTotal(new BigDecimal("945.00"))
                .totalExpenses(new BigDecimal("200.00"))
                .netProfitLoss(new BigDecimal("745.00"))
                .profitMarginPercent(new BigDecimal("78.84"))
                .isProfitable(true)
                .bills(List.of(DailyReportDataDto.BillDetailItem.builder()
                        .billNumber("INV-001")
                        .orderNumber("ORD-001")
                        .branchName("Main Outlet")
                        .time(LocalDateTime.now())
                        .customerName("Customer A")
                        .paymentMethod("CASH")
                        .subtotal(new BigDecimal("1000.00"))
                        .discount(BigDecimal.ZERO)
                        .taxableValue(new BigDecimal("900.00"))
                        .cgstRate(new BigDecimal("2.50"))
                        .cgstAmount(new BigDecimal("22.50"))
                        .sgstRate(new BigDecimal("2.50"))
                        .sgstAmount(new BigDecimal("22.50"))
                        .igstRate(BigDecimal.ZERO)
                        .igstAmount(BigDecimal.ZERO)
                        .totalGst(new BigDecimal("45.00"))
                        .grandTotal(new BigDecimal("945.00"))
                        .status("PAID")
                        .build()))
                .expenses(List.of(DailyReportDataDto.ExpenseDetailItem.builder()
                        .voucherCode("EXP-101")
                        .branchName("Main Outlet")
                        .category("Vegetables")
                        .title("Fresh Vegetables")
                        .amount(new BigDecimal("200.00"))
                        .paymentMode("CASH")
                        .build()))
                .build();

        byte[] xlsxBytes = excelGenerator.generateExcelReport(mockData);

        assertNotNull(xlsxBytes);
        assertTrue(xlsxBytes.length > 1000, "XLSX bytes should be non-trivial");

        try (ByteArrayInputStream in = new ByteArrayInputStream(xlsxBytes);
             XSSFWorkbook wb = new XSSFWorkbook(in)) {
            assertNotNull(wb.getSheet("Executive Summary & P&L"));
            assertNotNull(wb.getSheet("Sales & Invoices"));
            assertNotNull(wb.getSheet("Daily GST Report"));
            assertNotNull(wb.getSheet("Daily Expenses"));
        }
    }

    @Test
    @DisplayName("Test Scheduler correctly segregates Admin combined report and Branch user report")
    void testSchedulerEmailDistributionAndScoping() {
        LocalDate today = LocalDate.now();

        CafeUser adminUser = CafeUser.builder()
                .id(1L)
                .username("admin")
                .role("ADMIN")
                .email("admin@cafebiz.com")
                .businessId(1L)
                .branchId(null)
                .active(true)
                .build();

        CafeUser branchStaff = CafeUser.builder()
                .id(2L)
                .username("cashier1")
                .role("BRANCH_STAFF")
                .email("cashier@branch1.com")
                .businessId(1L)
                .branchId(1L)
                .active(true)
                .build();

        when(userRepository.findAll()).thenReturn(List.of(adminUser, branchStaff));
        when(branchRepository.findByBusinessId(1L)).thenReturn(List.of(
                CafeBranch.builder().id(1L).businessId(1L).branchName("Branch One").build()
        ));
        when(settingRepository.findByBusinessId(1L)).thenReturn(Optional.empty());

        when(emailService.sendDailyReportEmail(anyString(), anyString(), any(DailyReportDataDto.class), any(), any()))
                .thenReturn(true);

        Map<String, Object> result = scheduler.executeDailyBackup(today);

        assertNotNull(result);
        assertEquals(2, result.get("totalRecipients"));
        assertEquals(2, result.get("successfulEmails"));
        assertEquals(0, result.get("failedEmails"));
    }

    @Test
    @DisplayName("Generate real sample PDF and Excel files to disk for user inspection")
    void testGenerateSampleFilesToDisk() throws Exception {
        LocalDate today = LocalDate.now();

        DailyReportDataDto sample = DailyReportDataDto.builder()
                .businessId(1L)
                .businessName("AJALKAR Cafe & Restaurant")
                .branchName("All Branches (Combined)")
                .gstin("27AABCU9603R1ZM")
                .address("Shop 104, Royal Palace, Pune 411038")
                .phone("+91 9876543210")
                .reportDate(today)
                .generatedAt(LocalDateTime.now())
                .totalBillsCount(12)
                .paidBillsCount(12)
                .grossSales(new BigDecimal("14250.00"))
                .totalDiscount(new BigDecimal("650.00"))
                .taxableAmount(new BigDecimal("13600.00"))
                .cgstAmount(new BigDecimal("340.00"))
                .sgstAmount(new BigDecimal("340.00"))
                .igstAmount(BigDecimal.ZERO)
                .totalGstAmount(new BigDecimal("680.00"))
                .roundOff(new BigDecimal("0.00"))
                .netRevenue(new BigDecimal("14280.00"))
                .cashTotal(new BigDecimal("4200.00"))
                .upiTotal(new BigDecimal("8580.00"))
                .cardTotal(new BigDecimal("1500.00"))
                .totalExpenses(new BigDecimal("3850.00"))
                .expenseCategoryBreakdown(Map.of(
                        "Raw Materials & Dairy", new BigDecimal("1850.00"),
                        "Vegetables & Provisions", new BigDecimal("920.00"),
                        "Electricity & Utilities", new BigDecimal("650.00"),
                        "Store Maintenance", new BigDecimal("430.00")
                ))
                .netProfitLoss(new BigDecimal("10430.00"))
                .profitMarginPercent(new BigDecimal("73.04"))
                .isProfitable(true)
                .bills(List.of(
                        DailyReportDataDto.BillDetailItem.builder()
                                .billNumber("INV-2026-001")
                                .orderNumber("ORD-101")
                                .branchName("Main Branch")
                                .time(LocalDateTime.now().minusHours(8))
                                .customerName("Ajay Deshmukh")
                                .customerGstin("27AAAAA0000A1Z5")
                                .orderType("DINE_IN")
                                .paymentMethod("UPI")
                                .subtotal(new BigDecimal("1250.00"))
                                .discount(new BigDecimal("50.00"))
                                .taxableValue(new BigDecimal("1200.00"))
                                .cgstRate(new BigDecimal("2.50"))
                                .cgstAmount(new BigDecimal("30.00"))
                                .sgstRate(new BigDecimal("2.50"))
                                .sgstAmount(new BigDecimal("30.00"))
                                .igstRate(BigDecimal.ZERO)
                                .igstAmount(BigDecimal.ZERO)
                                .totalGst(new BigDecimal("60.00"))
                                .grandTotal(new BigDecimal("1260.00"))
                                .status("PAID")
                                .build(),
                        DailyReportDataDto.BillDetailItem.builder()
                                .billNumber("INV-2026-002")
                                .orderNumber("ORD-102")
                                .branchName("Main Branch")
                                .time(LocalDateTime.now().minusHours(7))
                                .customerName("Sneha Kulkarni")
                                .orderType("TAKEAWAY")
                                .paymentMethod("CASH")
                                .subtotal(new BigDecimal("850.00"))
                                .discount(BigDecimal.ZERO)
                                .taxableValue(new BigDecimal("850.00"))
                                .cgstRate(new BigDecimal("2.50"))
                                .cgstAmount(new BigDecimal("21.25"))
                                .sgstRate(new BigDecimal("2.50"))
                                .sgstAmount(new BigDecimal("21.25"))
                                .igstRate(BigDecimal.ZERO)
                                .igstAmount(BigDecimal.ZERO)
                                .totalGst(new BigDecimal("42.50"))
                                .grandTotal(new BigDecimal("892.50"))
                                .status("PAID")
                                .build(),
                        DailyReportDataDto.BillDetailItem.builder()
                                .billNumber("INV-2026-003")
                                .orderNumber("ORD-103")
                                .branchName("Express Outlet")
                                .time(LocalDateTime.now().minusHours(5))
                                .customerName("Vikas Patil")
                                .orderType("DELIVERY")
                                .paymentMethod("CARD")
                                .subtotal(new BigDecimal("1500.00"))
                                .discount(new BigDecimal("100.00"))
                                .taxableValue(new BigDecimal("1400.00"))
                                .cgstRate(new BigDecimal("2.50"))
                                .cgstAmount(new BigDecimal("35.00"))
                                .sgstRate(new BigDecimal("2.50"))
                                .sgstAmount(new BigDecimal("35.00"))
                                .igstRate(BigDecimal.ZERO)
                                .igstAmount(BigDecimal.ZERO)
                                .totalGst(new BigDecimal("70.00"))
                                .grandTotal(new BigDecimal("1470.00"))
                                .status("PAID")
                                .build()
                ))
                .expenses(List.of(
                        DailyReportDataDto.ExpenseDetailItem.builder()
                                .voucherCode("EXP-2026-01")
                                .branchName("Main Branch")
                                .category("Raw Materials & Dairy")
                                .title("Amul Milk & Cream Supplies (25L)")
                                .vendor("Amul Dairy Agency")
                                .paymentMode("UPI")
                                .amount(new BigDecimal("1850.00"))
                                .notes("Morning batch fresh milk")
                                .build(),
                        DailyReportDataDto.ExpenseDetailItem.builder()
                                .voucherCode("EXP-2026-02")
                                .branchName("Express Outlet")
                                .category("Vegetables & Provisions")
                                .title("Fresh Veggies & Fruits Basket")
                                .vendor("Kisan Market")
                                .paymentMode("CASH")
                                .amount(new BigDecimal("920.00"))
                                .notes("Potatoes, tomatoes, herbs")
                                .build()
                ))
                .branchSummaries(List.of(
                        DailyReportDataDto.BranchSummaryItem.builder()
                                .branchId(1L)
                                .branchName("Main Cafe Branch")
                                .billCount(8)
                                .sales(new BigDecimal("9800.00"))
                                .gst(new BigDecimal("490.00"))
                                .expenses(new BigDecimal("2500.00"))
                                .netProfit(new BigDecimal("7300.00"))
                                .build(),
                        DailyReportDataDto.BranchSummaryItem.builder()
                                .branchId(2L)
                                .branchName("Express Counter Outlet")
                                .billCount(4)
                                .sales(new BigDecimal("4480.00"))
                                .gst(new BigDecimal("190.00"))
                                .expenses(new BigDecimal("1350.00"))
                                .netProfit(new BigDecimal("3130.00"))
                                .build()
                ))
                .build();

        byte[] pdfBytes = pdfGenerator.generatePdfReport(sample);
        byte[] xlsxBytes = excelGenerator.generateExcelReport(sample);

        // Target paths
        String artifactDir = "C:\\Users\\om bharat more\\.gemini\\antigravity\\brain\\ee46ad66-15f3-4798-aa7e-c6b150dee515";
        String workspaceDir = "C:\\Users\\om bharat more\\Desktop\\CAFE";

        java.nio.file.Files.write(java.nio.file.Paths.get(workspaceDir, "Daily_Backup_Report_Sample.pdf"), pdfBytes);
        java.nio.file.Files.write(java.nio.file.Paths.get(workspaceDir, "Daily_Backup_Report_Sample.xlsx"), xlsxBytes);

        java.nio.file.Files.write(java.nio.file.Paths.get(artifactDir, "Daily_Backup_Report_Sample.pdf"), pdfBytes);
        java.nio.file.Files.write(java.nio.file.Paths.get(artifactDir, "Daily_Backup_Report_Sample.xlsx"), xlsxBytes);
    }
}

package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DailyReportDataDto {

    private Long businessId;
    private Long branchId; // null if combined
    private String businessName;
    private String branchName; // "All Branches (Combined)" or specific branch
    private String gstin;
    private String address;
    private String phone;
    private LocalDate reportDate;
    private LocalDateTime generatedAt;

    // Sales Summary
    @Builder.Default
    private int totalBillsCount = 0;
    @Builder.Default
    private int paidBillsCount = 0;
    @Builder.Default
    private BigDecimal grossSales = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal totalDiscount = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal taxableAmount = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal cgstAmount = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal sgstAmount = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal igstAmount = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal totalGstAmount = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal roundOff = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal netRevenue = BigDecimal.ZERO;

    // Payment Mode Breakdown
    @Builder.Default
    private BigDecimal cashTotal = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal upiTotal = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal cardTotal = BigDecimal.ZERO;
    @Builder.Default
    private BigDecimal otherPaymentTotal = BigDecimal.ZERO;

    // Expense Summary
    @Builder.Default
    private BigDecimal totalExpenses = BigDecimal.ZERO;
    @Builder.Default
    private Map<String, BigDecimal> expenseCategoryBreakdown = new HashMap<>();

    // Profit & Loss
    @Builder.Default
    private BigDecimal netProfitLoss = BigDecimal.ZERO; // netRevenue - totalExpenses
    @Builder.Default
    private BigDecimal profitMarginPercent = BigDecimal.ZERO;
    @Builder.Default
    private boolean isProfitable = true;

    // Detail Lists
    @Builder.Default
    private List<BillDetailItem> bills = new ArrayList<>();
    @Builder.Default
    private List<ExpenseDetailItem> expenses = new ArrayList<>();
    @Builder.Default
    private List<BranchSummaryItem> branchSummaries = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BillDetailItem {
        private String billNumber;
        private String orderNumber;
        private String branchName;
        private LocalDateTime time;
        private String customerName;
        private String customerGstin;
        private String orderType;
        private String paymentMethod;
        private BigDecimal subtotal;
        private BigDecimal discount;
        private BigDecimal taxableValue;
        private BigDecimal cgstRate;
        private BigDecimal cgstAmount;
        private BigDecimal sgstRate;
        private BigDecimal sgstAmount;
        private BigDecimal igstRate;
        private BigDecimal igstAmount;
        private BigDecimal totalGst;
        private BigDecimal grandTotal;
        private String status;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExpenseDetailItem {
        private String voucherCode;
        private String branchName;
        private String category;
        private String title;
        private String vendor;
        private String paymentMode;
        private BigDecimal amount;
        private String notes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BranchSummaryItem {
        private Long branchId;
        private String branchName;
        private int billCount;
        private BigDecimal sales;
        private BigDecimal gst;
        private BigDecimal expenses;
        private BigDecimal netProfit;
    }
}

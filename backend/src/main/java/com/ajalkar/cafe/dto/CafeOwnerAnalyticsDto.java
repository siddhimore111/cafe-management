package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class CafeOwnerAnalyticsDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DashboardOverview {
        private long totalBranches;
        private long activeBranches;
        private BigDecimal todayTotalSales;
        private long todayTotalOrders;
        private BigDecimal monthlyTotalSales;
        private BigDecimal collectedPayments;
        private BigDecimal totalPurchases;
        private BigDecimal estimatedGrossProfit;
        private List<BranchSalesSummary> branchRankings;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BranchSalesSummary {
        private Long branchId;
        private String branchName;
        private String city;
        private String status;
        private BigDecimal totalSales;
        private long totalOrders;
        private double salesSharePercent;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProfitAnalysisResponse {
        private BigDecimal totalRevenue;
        private BigDecimal totalPurchases;
        private BigDecimal estimatedGrossProfit;
        private double grossMarginPercent;
        private List<BranchProfitDetail> branchBreakdown;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BranchProfitDetail {
        private Long branchId;
        private String branchName;
        private BigDecimal sales;
        private BigDecimal purchaseCost;
        private BigDecimal estimatedProfit;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StaffMemberResponse {
        private Long id;
        private String username;
        private String fullName;
        private String role;
        private Boolean active;
        private Long branchId;
        private String branchName;
        private String phone;
        private String email;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PerformanceMetrics {
        private double avgBillValue;
        private long completedOrders;
        private long totalBills;
        private long activeTables;
        private List<BranchPerformanceItem> branchPerformance;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BranchPerformanceItem {
        private Long branchId;
        private String branchName;
        private long ordersCount;
        private BigDecimal revenue;
        private double avgTicketSize;
    }

    // --- Added for Multi-Branch Owner Reports & Analytics & Expenses ---

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class OwnerReportsResponse {
        private BigDecimal totalGrossSales;
        private BigDecimal netTaxableSales;
        private long totalOrders;
        private BigDecimal averageTicket;
        private BigDecimal taxCollected;
        private BigDecimal cgst;
        private BigDecimal sgst;
        private BigDecimal discounts;
        private long totalItemsDispensed;
        private BigDecimal operatingExpenses;
        private BigDecimal netSurplus;
        private double salesGrowth;
        private String timeframe;
        private String selectedBranchId;
        private String selectedBranchName;
        private List<HourlyRushItem> hourlyDistribution;
        private List<ChannelDistributionItem> channelDistribution;
        private List<PaymentTenderItem> paymentTenders;
        private List<StarMenuItem> starMenuItems;
        private List<BranchComparisonItem> branchComparisons;
        private List<ExpenseVoucherItem> expenses;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class HourlyRushItem {
        private String timeRange;
        private String label;
        private BigDecimal sales;
        private long orders;
        private double percentage;
        private boolean isPeak;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChannelDistributionItem {
        private String channel;
        private long orders;
        private BigDecimal sales;
        private double percentage;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PaymentTenderItem {
        private String name;
        private String code;
        private BigDecimal amount;
        private double share;
        private String color;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StarMenuItem {
        private Long id;
        private String name;
        private long qty;
        private BigDecimal revenue;
        private String category;
        private String trend;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BranchComparisonItem {
        private Long branchId;
        private String branchName;
        private String city;
        private BigDecimal todaySales;
        private long orders;
        private BigDecimal aov;
        private double sharePercent;
        private String status;
        private String growth;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ExpenseVoucherItem {
        private Long id;
        private String voucherCode;
        private Long branchId;
        private String branchName;
        private LocalDate expenseDate;
        private String category;
        private String title;
        private String vendor;
        private String paymentMode;
        private BigDecimal amount;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ExpenseCreateRequest {
        private Long branchId;
        private String voucherCode;
        private LocalDate expenseDate;
        private String category;
        private String title;
        private String vendor;
        private String paymentMode;
        private BigDecimal amount;
        private String notes;
    }
}

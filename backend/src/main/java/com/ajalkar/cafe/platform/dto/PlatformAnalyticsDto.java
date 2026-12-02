package com.ajalkar.cafe.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class PlatformAnalyticsDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DashboardResponse {
        private String range;
        private LocalDate startDate;
        private LocalDate endDate;

        // 15+ KPI Cards
        private long totalBusinesses;
        private long activeBusinesses;
        private long suspendedBusinesses;
        private long totalBranches;
        private long activeBranches;
        private long activePaidSubscriptions;
        private long activeTrials;
        private long expiringSoon7Days;
        private long expiredSubscriptions;
        private long yearlyPlanCount;
        private long threeYearPlanCount;
        private long lifetimePlanCount;
        private BigDecimal todayRevenue;
        private BigDecimal monthlyRevenue;
        private BigDecimal totalRevenue;
        private long pendingPaymentsCount;
        private BigDecimal totalRefundsAmount;

        // 8 Charts
        private List<LabelValuePoint> dailyRevenueTrend;
        private List<MonthMetricPoint> monthlyRevenueTrend;
        private List<LabelValuePoint> planDistribution;
        private List<LabelValuePoint> branchGrowthTrend;
        private List<LabelValuePoint> businessSignupTrend;
        private List<LabelValuePoint> subscriptionStatusBreakdown;
        private List<StatusAmountPoint> paymentSuccessVsFailure;
        private List<TopBusinessSalesPoint> topBusinessesBySales;

        // 6 Live Tables
        private List<Map<String, Object>> recentBusinesses;
        private List<Map<String, Object>> recentBranches;
        private List<Map<String, Object>> recentPayments;
        private List<Map<String, Object>> expiringSubscriptions;
        private List<Map<String, Object>> recentOpenTickets;
        private List<Map<String, Object>> recentAuditEvents;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LabelValuePoint {
        private String label;
        private BigDecimal value;
        private long count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthMetricPoint {
        private String month;
        private BigDecimal revenue;
        private long count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusAmountPoint {
        private String status;
        private long count;
        private BigDecimal amount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TopBusinessSalesPoint {
        private Long businessId;
        private String businessName;
        private BigDecimal salesAmount;
        private long branchesCount;
        private long ordersCount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BranchSalesRow {
        private Long branchId;
        private String branchName;
        private String branchCode;
        private String city;
        private Long businessId;
        private String businessName;
        private String branchStatus;
        private String subscriptionStatus;
        private String planType;
        private long ordersCount;
        private long paidBillsCount;
        private BigDecimal grossSales;
        private BigDecimal gstCollected;
        private BigDecimal discountsGiven;
        private BigDecimal netSales;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BranchSalesResponse {
        private BigDecimal totalGrossSales;
        private BigDecimal totalNetSales;
        private BigDecimal totalGstCollected;
        private long totalOrders;
        private long totalPaidBills;
        private List<BranchSalesRow> branches;
        private List<TopBusinessSalesPoint> businessRollup;
        private List<LabelValuePoint> cityBreakdown;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProfitAnalysisResponse {
        private BigDecimal grossSubscriptionRevenue;
        private BigDecimal discountsGiven;
        private BigDecimal gstCollected;
        private BigDecimal refundsDeducted;
        private BigDecimal netRevenueAfterRefunds;
        private BigDecimal totalExpenses;
        private BigDecimal netOperatingProfit;
        private BigDecimal profitMarginPercent;
        private List<MonthlyProfitPoint> monthlyTrend;
        private List<LabelValuePoint> expensesByCategory;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyProfitPoint {
        private String month;
        private BigDecimal revenue;
        private BigDecimal refunds;
        private BigDecimal expenses;
        private BigDecimal profit;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlatformExpenseItem {
        private Long id;
        private String expenseCode;
        private String category;
        private String title;
        private String vendor;
        private BigDecimal amount;
        private LocalDate expenseDate;
        private String notes;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateExpenseRequest {
        @NotBlank(message = "Category is required")
        private String category;
        @NotBlank(message = "Title is required")
        private String title;
        private String vendor;
        @NotNull(message = "Amount is required")
        private BigDecimal amount;
        @NotNull(message = "Expense date is required")
        private LocalDate expenseDate;
        private String notes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReportTableResponse {
        private String reportType;
        private List<String> columns;
        private List<List<String>> rows;
        private Map<String, Object> summary;
    }
}

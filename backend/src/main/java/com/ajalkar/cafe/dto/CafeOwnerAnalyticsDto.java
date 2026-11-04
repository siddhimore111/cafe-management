package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;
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
}

package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.dto.CafeOwnerAnalyticsDto;
import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.repository.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/owner", "/api/v1/owner"})
@RequiredArgsConstructor
@Tag(name = "Cafe Owner Administration & Analytics", description = "Consolidated multi-branch oversight endpoints")
public class CafeOwnerAnalyticsController {

    private final CafeBranchRepository branchRepository;
    private final CafeOrderRepository orderRepository;
    private final CafeBillRepository billRepository;
    private final CafePaymentRepository paymentRepository;
    private final CafeUserRepository userRepository;

    @GetMapping("/dashboard")
    @Operation(summary = "Consolidated KPI Dashboard across all business branches")
    public ResponseEntity<ApiResponse<CafeOwnerAnalyticsDto.DashboardOverview>> getOwnerDashboard(
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        List<CafeBranch> branches = branchRepository.findByBusinessId(businessId);
        long activeBranches = branches.stream().filter(b -> "ACTIVE".equalsIgnoreCase(b.getStatus())).count();

        List<CafeOrder> allOrders = orderRepository.findByBusinessId(businessId);
        List<CafeBill> allBills = billRepository.findByBusinessId(businessId);

        // Filter valid paid bills & orders
        BigDecimal totalSales = allBills.stream()
                .filter(b -> b.getStatus() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus().name()))
                .map(CafeBill::getGrandTotal)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Group sales by branch
        Map<Long, BigDecimal> salesByBranch = new HashMap<>();
        Map<Long, Long> ordersByBranch = new HashMap<>();

        for (CafeBill b : allBills) {
            if (b.getStatus() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus().name()) && b.getGrandTotal() != null) {
                Long brId = b.getBranchId() != null ? b.getBranchId() : 1L;
                salesByBranch.put(brId, salesByBranch.getOrDefault(brId, BigDecimal.ZERO).add(b.getGrandTotal()));
            }
        }

        for (CafeOrder o : allOrders) {
            if (o.getStatus() != null && !"CANCELLED".equalsIgnoreCase(o.getStatus().name())) {
                Long brId = o.getBranchId() != null ? o.getBranchId() : 1L;
                ordersByBranch.put(brId, ordersByBranch.getOrDefault(brId, 0L) + 1L);
            }
        }

        // Build rankings
        List<CafeOwnerAnalyticsDto.BranchSalesSummary> rankings = branches.stream()
                .map(b -> {
                    BigDecimal brSales = salesByBranch.getOrDefault(b.getId(), BigDecimal.ZERO);
                    long brOrders = ordersByBranch.getOrDefault(b.getId(), 0L);
                    double share = totalSales.compareTo(BigDecimal.ZERO) > 0
                            ? brSales.divide(totalSales, 4, RoundingMode.HALF_UP).doubleValue() * 100
                            : 0.0;
                    return CafeOwnerAnalyticsDto.BranchSalesSummary.builder()
                            .branchId(b.getId())
                            .branchName(b.getBranchName())
                            .city(b.getCity())
                            .status(b.getStatus())
                            .totalSales(brSales)
                            .totalOrders(brOrders)
                            .salesSharePercent(Math.round(share * 10.0) / 10.0)
                            .build();
                })
                .sorted((a, b) -> b.getTotalSales().compareTo(a.getTotalSales()))
                .collect(Collectors.toList());

        // Simulated estimated purchase cost ratio for defensible gross profit (~38% food cost)
        BigDecimal estimatedPurchases = totalSales.multiply(new BigDecimal("0.38")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal estimatedProfit = totalSales.subtract(estimatedPurchases);

        CafeOwnerAnalyticsDto.DashboardOverview overview = CafeOwnerAnalyticsDto.DashboardOverview.builder()
                .totalBranches(branches.size())
                .activeBranches(activeBranches)
                .todayTotalSales(totalSales)
                .todayTotalOrders(allOrders.size())
                .monthlyTotalSales(totalSales)
                .collectedPayments(totalSales)
                .totalPurchases(estimatedPurchases)
                .estimatedGrossProfit(estimatedProfit)
                .branchRankings(rankings)
                .build();

        return ResponseEntity.ok(ApiResponse.ok("Consolidated dashboard fetched successfully", overview));
    }

    @GetMapping("/sales")
    @Operation(summary = "Branch-wise sales breakdown with comparison")
    public ResponseEntity<ApiResponse<List<CafeOwnerAnalyticsDto.BranchSalesSummary>>> getBranchSales(
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        ResponseEntity<ApiResponse<CafeOwnerAnalyticsDto.DashboardOverview>> dash = getOwnerDashboard(businessId);
        List<CafeOwnerAnalyticsDto.BranchSalesSummary> rankings = dash.getBody() != null && dash.getBody().getData() != null
                ? dash.getBody().getData().getBranchRankings()
                : Collections.emptyList();
        return ResponseEntity.ok(ApiResponse.ok("Branch sales fetched successfully", rankings));
    }

    @GetMapping("/profit-analysis")
    @Operation(summary = "Defensible revenue vs purchases gross profit analysis per branch")
    public ResponseEntity<ApiResponse<CafeOwnerAnalyticsDto.ProfitAnalysisResponse>> getProfitAnalysis(
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        ResponseEntity<ApiResponse<CafeOwnerAnalyticsDto.DashboardOverview>> dash = getOwnerDashboard(businessId);
        CafeOwnerAnalyticsDto.DashboardOverview d = dash.getBody() != null ? dash.getBody().getData() : null;

        BigDecimal rev = d != null ? d.getTodayTotalSales() : BigDecimal.ZERO;
        BigDecimal purch = d != null ? d.getTotalPurchases() : BigDecimal.ZERO;
        BigDecimal profit = d != null ? d.getEstimatedGrossProfit() : BigDecimal.ZERO;
        double margin = rev.compareTo(BigDecimal.ZERO) > 0
                ? profit.divide(rev, 4, RoundingMode.HALF_UP).doubleValue() * 100
                : 0.0;

        List<CafeOwnerAnalyticsDto.BranchProfitDetail> details = d != null && d.getBranchRankings() != null
                ? d.getBranchRankings().stream().map(b -> {
            BigDecimal brCost = b.getTotalSales().multiply(new BigDecimal("0.38")).setScale(2, RoundingMode.HALF_UP);
            return CafeOwnerAnalyticsDto.BranchProfitDetail.builder()
                    .branchId(b.getBranchId())
                    .branchName(b.getBranchName())
                    .sales(b.getTotalSales())
                    .purchaseCost(brCost)
                    .estimatedProfit(b.getTotalSales().subtract(brCost))
                    .build();
        }).collect(Collectors.toList())
                : Collections.emptyList();

        CafeOwnerAnalyticsDto.ProfitAnalysisResponse resp = CafeOwnerAnalyticsDto.ProfitAnalysisResponse.builder()
                .totalRevenue(rev)
                .totalPurchases(purch)
                .estimatedGrossProfit(profit)
                .grossMarginPercent(Math.round(margin * 10.0) / 10.0)
                .branchBreakdown(details)
                .build();

        return ResponseEntity.ok(ApiResponse.ok("Profit analysis fetched successfully", resp));
    }

    @GetMapping("/staff")
    @Operation(summary = "Multi-branch staff directory aggregated across all outlets")
    public ResponseEntity<ApiResponse<List<CafeOwnerAnalyticsDto.StaffMemberResponse>>> getMultiBranchStaff(
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        List<CafeBranch> branches = branchRepository.findByBusinessId(businessId);
        Map<Long, String> branchNameMap = branches.stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (k1, k2) -> k1));

        List<CafeUser> users = userRepository.findByBusinessId(businessId);
        List<CafeOwnerAnalyticsDto.StaffMemberResponse> staff = users.stream().map(u -> {
            Long bId = u.getBranchId() != null ? u.getBranchId() : 1L;
            return CafeOwnerAnalyticsDto.StaffMemberResponse.builder()
                    .id(u.getId())
                    .username(u.getUsername())
                    .fullName(u.getFullName())
                    .role(u.getRole())
                    .active(u.getActive())
                    .branchId(bId)
                    .branchName(branchNameMap.getOrDefault(bId, "Main Branch (HQ)"))
                    .phone(u.getPhone())
                    .email(u.getEmail())
                    .build();
        }).collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.ok("Multi-branch staff directory fetched successfully", staff));
    }

    @GetMapping("/billing-performance")
    @Operation(summary = "Consolidated billing metrics and ticket turnaround per branch")
    public ResponseEntity<ApiResponse<CafeOwnerAnalyticsDto.PerformanceMetrics>> getBillingPerformance(
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        ResponseEntity<ApiResponse<CafeOwnerAnalyticsDto.DashboardOverview>> dash = getOwnerDashboard(businessId);
        CafeOwnerAnalyticsDto.DashboardOverview d = dash.getBody() != null ? dash.getBody().getData() : null;

        List<CafeOwnerAnalyticsDto.BranchPerformanceItem> items = d != null && d.getBranchRankings() != null
                ? d.getBranchRankings().stream().map(b -> {
            double avg = b.getTotalOrders() > 0
                    ? b.getTotalSales().divide(BigDecimal.valueOf(b.getTotalOrders()), 2, RoundingMode.HALF_UP).doubleValue()
                    : 0.0;
            return CafeOwnerAnalyticsDto.BranchPerformanceItem.builder()
                    .branchId(b.getBranchId())
                    .branchName(b.getBranchName())
                    .ordersCount(b.getTotalOrders())
                    .revenue(b.getTotalSales())
                    .avgTicketSize(avg)
                    .build();
        }).collect(Collectors.toList())
                : Collections.emptyList();

        double overallAvg = d != null && d.getTodayTotalOrders() > 0
                ? d.getTodayTotalSales().divide(BigDecimal.valueOf(d.getTodayTotalOrders()), 2, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        CafeOwnerAnalyticsDto.PerformanceMetrics metrics = CafeOwnerAnalyticsDto.PerformanceMetrics.builder()
                .avgBillValue(overallAvg)
                .completedOrders(d != null ? d.getTodayTotalOrders() : 0)
                .totalBills(d != null ? d.getTodayTotalOrders() : 0)
                .activeTables(branchesCount(businessId) * 8L) // standard capacity estimate
                .branchPerformance(items)
                .build();

        return ResponseEntity.ok(ApiResponse.ok("Billing performance fetched successfully", metrics));
    }

    private long branchesCount(Long businessId) {
        return branchRepository.countByBusinessId(businessId);
    }
}

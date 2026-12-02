package com.ajalkar.cafe.platform.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.platform.dto.PlatformAnalyticsDto;
import com.ajalkar.cafe.platform.service.PlatformAnalyticsService;
import com.ajalkar.cafe.security.SecurityUtils;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Super Admin - Dashboard, Sales, Profit & Reports", description = "Real-time platform KPIs, branch operational sales, profit & loss, expenses, and CSV/Excel/PDF exports")
public class PlatformAnalyticsController {

    private final PlatformAnalyticsService analyticsService;

    @GetMapping("/api/superadmin/dashboard")
    public ResponseEntity<ApiResponse<PlatformAnalyticsDto.DashboardResponse>> getDashboard(
            @RequestParam(defaultValue = "THIS_MONTH") String range,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Dashboard data fetched",
                analyticsService.getDashboard(range, startDate, endDate)));
    }

    @GetMapping("/api/superadmin/branch-sales")
    public ResponseEntity<ApiResponse<PlatformAnalyticsDto.BranchSalesResponse>> getBranchSales(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Branch sales fetched",
                analyticsService.getBranchSales(businessId, branchId, city, status, startDate, endDate)));
    }

    @GetMapping("/api/superadmin/profit-analysis")
    public ResponseEntity<ApiResponse<PlatformAnalyticsDto.ProfitAnalysisResponse>> getProfitAnalysis(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Profit analysis fetched",
                analyticsService.getProfitAnalysis(startDate, endDate)));
    }

    @GetMapping("/api/superadmin/platform-expenses")
    public ResponseEntity<ApiResponse<List<PlatformAnalyticsDto.PlatformExpenseItem>>> listExpenses() {
        return ResponseEntity.ok(ApiResponse.ok("Expenses fetched", analyticsService.listExpenses()));
    }

    @PostMapping("/api/superadmin/platform-expenses")
    public ResponseEntity<ApiResponse<PlatformAnalyticsDto.PlatformExpenseItem>> createExpense(
            @Valid @RequestBody PlatformAnalyticsDto.CreateExpenseRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_FINANCE");
        return ResponseEntity.ok(ApiResponse.ok("Expense recorded", analyticsService.createExpense(req)));
    }

    @DeleteMapping("/api/superadmin/platform-expenses/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteExpense(@PathVariable Long id) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_FINANCE");
        analyticsService.deleteExpense(id);
        return ResponseEntity.ok(ApiResponse.ok("Expense removed", null));
    }

    @GetMapping("/api/superadmin/reports")
    public ResponseEntity<ApiResponse<PlatformAnalyticsDto.ReportTableResponse>> getReport(
            @RequestParam(defaultValue = "REVENUE") String type,
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) String planType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Report built",
                analyticsService.buildReport(type, businessId, planType, status, startDate, endDate)));
    }

    @GetMapping("/api/superadmin/reports/export")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam(defaultValue = "CSV") String format,
            @RequestParam(defaultValue = "REVENUE") String type,
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) String planType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        byte[] bytes = analyticsService.exportReport(format, type, businessId, planType, status, startDate, endDate);
        String fmt = format.trim().toUpperCase();
        MediaType mediaType;
        String ext;
        if ("XLSX".equals(fmt) || "EXCEL".equals(fmt)) {
            mediaType = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            ext = "xlsx";
        } else if ("PDF".equals(fmt)) {
            mediaType = MediaType.APPLICATION_PDF;
            ext = "pdf";
        } else {
            mediaType = MediaType.TEXT_PLAIN;
            ext = "csv";
        }
        String fileName = "ajalkar-" + type.toLowerCase() + "-report." + ext;
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(mediaType)
                .body(bytes);
    }
}

package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafeAnalyticsResponseDto;
import com.ajalkar.cafe.dto.ZReportDto;
import com.ajalkar.cafe.service.CafeReportsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cafe/reports")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER')")
public class CafeReportsController {

    private final CafeReportsService reportsService;
    private final com.ajalkar.cafe.config.CafeDataInitializer dataInitializer;

    @PostMapping("/seed-history")
    public ResponseEntity<java.util.Map<String, Object>> seedHistoricalData() {
        int count = dataInitializer.seedHistoricalOrdersIfMissing();
        return ResponseEntity.ok(java.util.Map.of("success", true, "seededOrders", count));
    }

    @GetMapping("/analytics")
    public ResponseEntity<CafeAnalyticsResponseDto> getAnalytics(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getAnalytics(businessId, branchId, dateFilter, startDate, endDate));
    }

    @GetMapping("/summary")
    public ResponseEntity<CafeAnalyticsResponseDto> getSummary(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getAnalytics(businessId, branchId, dateFilter, startDate, endDate));
    }

    @GetMapping("/z-report")
    public ResponseEntity<ZReportDto> getZReport(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) String date) {
        return ResponseEntity.ok(reportsService.generateZReport(businessId, date));
    }

    @GetMapping("/gst/sales")
    public ResponseEntity<com.ajalkar.cafe.dto.SalesGstReportDto> getSalesGstReport(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getSalesGstReport(businessId, dateFilter, startDate, endDate));
    }

    @GetMapping("/gst/purchases")
    public ResponseEntity<com.ajalkar.cafe.dto.PurchaseGstReportDto> getPurchaseGstReport(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getPurchaseGstReport(businessId, dateFilter, startDate, endDate));
    }

    @GetMapping("/gst/hsn-summary")
    public ResponseEntity<com.ajalkar.cafe.dto.HsnSummaryReportDto> getHsnSummaryReport(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getHsnSummaryReport(businessId, dateFilter, startDate, endDate));
    }

    @GetMapping("/gst/gstr1")
    public ResponseEntity<com.ajalkar.cafe.dto.Gstr1PreparationDto> getGstr1PreparationReport(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getGstr1PreparationReport(businessId, dateFilter, startDate, endDate));
    }

    @GetMapping("/gst/gstr2b-reconciliation")
    public ResponseEntity<com.ajalkar.cafe.dto.Gstr2bReconciliationDto> getGstr2bReconciliation(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getGstr2bReconciliation(businessId, dateFilter, startDate, endDate));
    }

    @GetMapping("/gst/gstr3b")
    public ResponseEntity<com.ajalkar.cafe.dto.Gstr3bSummaryDto> getGstr3bSummary(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false, defaultValue = "Today") String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return ResponseEntity.ok(reportsService.getGstr3bSummary(businessId, dateFilter, startDate, endDate));
    }
}

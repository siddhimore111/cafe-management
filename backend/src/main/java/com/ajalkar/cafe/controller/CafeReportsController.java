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
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER', 'USER')")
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

    private final com.ajalkar.cafe.service.CafeDailyBackupScheduler backupScheduler;
    private final com.ajalkar.cafe.service.CafeDailyReportDataService dailyReportDataService;
    private final com.ajalkar.cafe.service.CafeDailyReportPdfGenerator dailyReportPdfGenerator;
    private final com.ajalkar.cafe.service.CafeDailyReportExcelGenerator dailyReportExcelGenerator;

    /**
     * Manual trigger endpoint for testing or immediate daily backup & report email dispatch.
     * Accessible by Admins and Branch Managers.
     */
    @PostMapping("/daily-backup/trigger")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    public ResponseEntity<java.util.Map<String, Object>> triggerDailyBackup(
            @RequestParam(required = false) String date) {
        java.time.LocalDate targetDate = (date != null && !date.isBlank()) ? java.time.LocalDate.parse(date) : java.time.LocalDate.now();
        java.util.Map<String, Object> result = backupScheduler.executeDailyBackup(targetDate);
        return ResponseEntity.ok(result);
    }

    /**
     * Preview/download the compiled Daily PDF report directly in browser.
     */
    @GetMapping(value = "/daily-backup/preview/pdf", produces = "application/pdf")
    public ResponseEntity<byte[]> previewDailyReportPdf(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String date) {
        java.time.LocalDate targetDate = (date != null && !date.isBlank()) ? java.time.LocalDate.parse(date) : java.time.LocalDate.now();
        com.ajalkar.cafe.dto.DailyReportDataDto data = dailyReportDataService.compileDailyReport(businessId, branchId, targetDate);
        byte[] pdfBytes = dailyReportPdfGenerator.generatePdfReport(data);

        String filename = "Daily_Report_" + targetDate + "_" + data.getBranchName().replaceAll("[^a-zA-Z0-9_-]", "_") + ".pdf";
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .body(pdfBytes);
    }

    /**
     * Preview/download the compiled Daily Excel (XLSX) report directly in browser.
     */
    @GetMapping(value = "/daily-backup/preview/excel", produces = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    public ResponseEntity<byte[]> previewDailyReportExcel(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String date) {
        java.time.LocalDate targetDate = (date != null && !date.isBlank()) ? java.time.LocalDate.parse(date) : java.time.LocalDate.now();
        com.ajalkar.cafe.dto.DailyReportDataDto data = dailyReportDataService.compileDailyReport(businessId, branchId, targetDate);
        byte[] excelBytes = dailyReportExcelGenerator.generateExcelReport(data);

        String filename = "Daily_Report_" + targetDate + "_" + data.getBranchName().replaceAll("[^a-zA-Z0-9_-]", "_") + ".xlsx";
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(excelBytes);
    }
}

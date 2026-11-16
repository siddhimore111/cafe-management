package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafeAnalyticsResponseDto;
import com.ajalkar.cafe.dto.ZReportDto;

public interface CafeReportsService {
    ZReportDto generateZReport(Long businessId, String date);
    CafeAnalyticsResponseDto getAnalytics(Long businessId, String dateFilter, String startDate, String endDate);
    CafeAnalyticsResponseDto getAnalytics(Long businessId, Long branchId, String dateFilter, String startDate, String endDate);
    com.ajalkar.cafe.dto.SalesGstReportDto getSalesGstReport(Long businessId, String dateFilter, String startDate, String endDate);
    com.ajalkar.cafe.dto.PurchaseGstReportDto getPurchaseGstReport(Long businessId, String dateFilter, String startDate, String endDate);
    com.ajalkar.cafe.dto.HsnSummaryReportDto getHsnSummaryReport(Long businessId, String dateFilter, String startDate, String endDate);
    com.ajalkar.cafe.dto.Gstr1PreparationDto getGstr1PreparationReport(Long businessId, String dateFilter, String startDate, String endDate);
    com.ajalkar.cafe.dto.Gstr2bReconciliationDto getGstr2bReconciliation(Long businessId, String dateFilter, String startDate, String endDate);
    com.ajalkar.cafe.dto.Gstr3bSummaryDto getGstr3bSummary(Long businessId, String dateFilter, String startDate, String endDate);
}

package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.DailyReportDataDto;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.repository.CafeUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class CafeDailyBackupScheduler {

    private final CafeUserRepository userRepository;
    private final CafeDailyReportDataService reportDataService;
    private final CafeDailyReportPdfGenerator pdfGenerator;
    private final CafeDailyReportExcelGenerator excelGenerator;
    private final CafeEmailService emailService;

    private static final int MAX_RETRIES = 3;
    private static final long RETRY_DELAY_MS = 4000L; // 4 seconds

    /**
     * Executes automatically every day at 11:00 PM (23:00) IST (Indian Standard Time).
     * Server runs this cron independently of whether client applications or browsers are open.
     */
    @Scheduled(cron = "0 0 23 * * ?", zone = "Asia/Kolkata")
    public void scheduledDailyBackupJob() {
        LocalDate todayIst = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        log.info("==========================================================================================");
        log.info("⏰ [SCHEDULED JOB TRIGGERED] Executing 11:00 PM (IST) Automatic Daily Backup & Report Email Job for {}", todayIst);
        log.info("==========================================================================================");

        try {
            Map<String, Object> result = executeDailyBackup(todayIst);
            log.info("✅ [SCHEDULED JOB COMPLETED] Result summary: {}", result);
        } catch (Exception ex) {
            log.error("❌ [SCHEDULED JOB ERROR] Critical error during daily backup job execution: {}", ex.getMessage(), ex);
        }
    }

    /**
     * Core backup & report email dispatch logic.
     * Can be invoked by the scheduled cron at 11 PM or triggered on demand by an Admin API.
     */
    public Map<String, Object> executeDailyBackup(LocalDate targetDate) {
        LocalDate date = (targetDate != null) ? targetDate : LocalDate.now(ZoneId.of("Asia/Kolkata"));

        List<CafeUser> allUsers = userRepository.findAll();
        List<CafeUser> activeUsers = allUsers.stream()
                .filter(u -> u.getActive() == null || u.getActive())
                .filter(u -> u.getEmail() != null && !u.getEmail().isBlank() && u.getEmail().contains("@"))
                .toList();

        log.info("[DAILY BACKUP] Found {} active users with registered email addresses for report dispatch.", activeUsers.size());

        // Cache generated artifacts per (businessId, branchId) to avoid duplicate PDF/Excel generation
        Map<String, ReportArtifacts> artifactCache = new HashMap<>();

        int successCount = 0;
        int failureCount = 0;
        int skippedCount = 0;
        List<Map<String, Object>> userAuditLogs = new ArrayList<>();

        // Group by normalized email to prevent sending duplicate reports to the same inbox
        Map<String, CafeUser> uniqueEmailMap = new LinkedHashMap<>();
        for (CafeUser user : activeUsers) {
            String email = user.getEmail().trim().toLowerCase();
            if (!uniqueEmailMap.containsKey(email)) {
                uniqueEmailMap.put(email, user);
            } else {
                // If we already have a user for this email, prioritize the ADMIN/OWNER role
                CafeUser existing = uniqueEmailMap.get(email);
                if (!isAdminRole(existing.getRole()) && isAdminRole(user.getRole())) {
                    uniqueEmailMap.put(email, user);
                }
            }
        }

        for (CafeUser user : uniqueEmailMap.values()) {
            String recipientEmail = user.getEmail().trim();
            String recipientName = user.getFullName() != null && !user.getFullName().isBlank() ? user.getFullName() : user.getUsername();
            Long businessId = user.getBusinessId() != null ? user.getBusinessId() : 1L;

            boolean isAdmin = isAdminRole(user.getRole());
            // Admin receives combined report (branchId = null). Branch user receives their branch report.
            Long targetBranchId = isAdmin ? null : user.getBranchId();

            String cacheKey = businessId + "_" + (targetBranchId != null ? targetBranchId : "COMBINED");

            try {
                // 1. Get or Generate Report Data & Attachments
                ReportArtifacts artifacts = artifactCache.computeIfAbsent(cacheKey, k -> {
                    log.info("[DAILY BACKUP] Compiling daily dataset & generating PDF/Excel for scope: businessId={}, branchId={}, date={}",
                            businessId, targetBranchId, date);
                    DailyReportDataDto reportData = reportDataService.compileDailyReport(businessId, targetBranchId, date);
                    byte[] pdfBytes = pdfGenerator.generatePdfReport(reportData);
                    byte[] excelBytes = excelGenerator.generateExcelReport(reportData);
                    return new ReportArtifacts(reportData, pdfBytes, excelBytes);
                });

                // 2. Dispatch Email with Automatic Retry
                boolean sent = sendWithRetry(recipientEmail, recipientName, artifacts.data, artifacts.pdfBytes, artifacts.excelBytes);

                if (sent) {
                    successCount++;
                    userAuditLogs.add(Map.of(
                            "email", recipientEmail,
                            "user", user.getUsername(),
                            "role", user.getRole(),
                            "scope", artifacts.data.getBranchName(),
                            "status", "DELIVERED",
                            "netRevenue", artifacts.data.getNetRevenue(),
                            "totalBills", artifacts.data.getTotalBillsCount()
                    ));
                } else {
                    failureCount++;
                    userAuditLogs.add(Map.of(
                            "email", recipientEmail,
                            "user", user.getUsername(),
                            "role", user.getRole(),
                            "status", "FAILED_AFTER_RETRIES"
                    ));
                }

            } catch (Exception ex) {
                failureCount++;
                log.error("[DAILY BACKUP] Failed to process daily report for user '{}' ({}) : {}",
                        user.getUsername(), recipientEmail, ex.getMessage(), ex);

                userAuditLogs.add(Map.of(
                        "email", recipientEmail,
                        "user", user.getUsername(),
                        "status", "ERROR",
                        "error", ex.getMessage() != null ? ex.getMessage() : "Unknown error"
                ));
            }
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("reportDate", date.toString());
        summary.put("totalRecipients", uniqueEmailMap.size());
        summary.put("successfulEmails", successCount);
        summary.put("failedEmails", failureCount);
        summary.put("skippedUsers", skippedCount);
        summary.put("auditDetails", userAuditLogs);

        log.info("[DAILY BACKUP FINISHED] Summary for {}: {} succeeded, {} failed out of {} total recipients.",
                date, successCount, failureCount, uniqueEmailMap.size());

        return summary;
    }

    /**
     * Dispatches report email with up to MAX_RETRIES attempts upon network or SMTP exceptions.
     */
    private boolean sendWithRetry(String toEmail, String recipientName, DailyReportDataDto data, byte[] pdf, byte[] xlsx) {
        int attempt = 0;
        while (attempt < MAX_RETRIES) {
            attempt++;
            try {
                return emailService.sendDailyReportEmail(toEmail, recipientName, data, pdf, xlsx);
            } catch (Exception ex) {
                log.warn("[DAILY BACKUP RETRY] Attempt {}/{} failed for {}: {}.", attempt, MAX_RETRIES, toEmail, ex.getMessage());
                if (attempt < MAX_RETRIES) {
                    try {
                        Thread.sleep(RETRY_DELAY_MS * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        }
        log.error("[DAILY BACKUP FAILED] Exhausted all {} retry attempts for {}.", MAX_RETRIES, toEmail);
        return false;
    }

    private boolean isAdminRole(String role) {
        if (role == null) return false;
        String r = role.trim().toUpperCase();
        return r.contains("ADMIN") || r.contains("OWNER") || r.equals("SUPER_ADMIN") || r.equals("ROLE_OWNER");
    }

    private static class ReportArtifacts {
        final DailyReportDataDto data;
        final byte[] pdfBytes;
        final byte[] excelBytes;

        ReportArtifacts(DailyReportDataDto data, byte[] pdfBytes, byte[] excelBytes) {
            this.data = data;
            this.pdfBytes = pdfBytes;
            this.excelBytes = excelBytes;
        }
    }
}

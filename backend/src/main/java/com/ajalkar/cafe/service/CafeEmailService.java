package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.DailyReportDataDto;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.text.DecimalFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class CafeEmailService {

    private static final DecimalFormat CURRENCY_FMT = new DecimalFormat("#,##0.00");

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:noreply@ajalkarcafe.com}")
    private String fromEmail;

    /**
     * Sends an HTML-formatted OTP email to the recipient.
     * If mailSender is unconfigured or encounters connection errors, logs the OTP clearly and returns false gracefully.
     */
    public boolean sendOtpEmail(String toEmail, String otp, String fullName) {
        String recipient = toEmail != null ? toEmail.trim() : "";
        if (recipient.isBlank()) {
            log.warn("[EMAIL SERVICE] Cannot send OTP email: recipient address is empty.");
            return false;
        }

        String displayName = fullName != null && !fullName.isBlank() ? fullName.trim() : "Valued User";

        log.info("===============================================================================");
        log.info(" [PASSWORD RESET OTP] Target: {} | User: {} | OTP CODE: {}", recipient, displayName, otp);
        log.info("===============================================================================");

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            log.error("[EMAIL SERVICE] JavaMailSender is not configured in application properties. Cannot send OTP email to {}", recipient);
            throw new IllegalStateException("Email service (SMTP) is not configured on the server.");
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail.isBlank() ? "noreply@ajalkarcafe.com" : fromEmail, "AJALKAR Cafe POS");
            helper.setTo(recipient);
            helper.setSubject("Your Password Reset OTP - " + otp);

            String htmlBody = "<!DOCTYPE html>"
                    + "<html><head><meta charset='UTF-8'></head>"
                    + "<body style='font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px;'>"
                    + "<div style='max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);'>"
                    + "  <div style='text-align: center; margin-bottom: 24px;'>"
                    + "    <h2 style='color: #1E293B; margin: 0; font-size: 22px; font-weight: 800;'>AJALKAR Cafe & POS</h2>"
                    + "    <p style='color: #64748B; font-size: 13px; margin-top: 4px;'>Password Reset Request</p>"
                    + "  </div>"
                    + "  <p style='color: #334155; font-size: 15px; line-height: 1.5;'>Hello <strong>" + displayName + "</strong>,</p>"
                    + "  <p style='color: #475569; font-size: 14px; line-height: 1.5;'>We received a request to reset your account password. Please use the following One-Time Password (OTP) to complete your password reset:</p>"
                    + "  <div style='background: #EFF6FF; border: 1.5px dashed #3B82F6; border-radius: 8px; text-align: center; padding: 18px; margin: 24px 0;'>"
                    + "    <span style='font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #1D4ED8; font-family: monospace;'>" + otp + "</span>"
                    + "  </div>"
                    + "  <p style='color: #64748B; font-size: 12.5px; line-height: 1.5;'>This verification OTP is valid for <strong>10 minutes</strong>. Never share this code with anyone.</p>"
                    + "  <p style='color: #94A3B8; font-size: 12px; margin-top: 24px; border-top: 1px solid #F1F5F9; padding-top: 16px;'>If you did not initiate this request, you can safely ignore this email; your account remains secure.</p>"
                    + "</div>"
                    + "</body></html>";

            helper.setText(htmlBody, true);
            mailSender.send(message);
            log.info("[EMAIL SERVICE] Password reset email successfully dispatched to {}", recipient);
            return true;
        } catch (Exception ex) {
            log.error("[EMAIL SERVICE] Failed to dispatch OTP email to {}: {}", recipient, ex.getMessage(), ex);
            throw new IllegalStateException("Failed to send OTP email to " + recipient + ". Please verify SMTP credentials/network: " + ex.getMessage(), ex);
        }
    }

    /**
     * Sends the comprehensive Daily Backup & Business Report email with both PDF and Excel (XLSX) attachments.
     */
    public boolean sendDailyReportEmail(String toEmail, String recipientName, DailyReportDataDto reportData, byte[] pdfBytes, byte[] excelBytes) {
        String recipient = toEmail != null ? toEmail.trim() : "";
        if (recipient.isBlank() || !recipient.contains("@")) {
            log.warn("[EMAIL SERVICE] Cannot send daily report: invalid recipient address '{}'", recipient);
            return false;
        }

        String displayName = recipientName != null && !recipientName.isBlank() ? recipientName.trim() : "Valued Member";
        String businessName = reportData.getBusinessName();
        String branchName = reportData.getBranchName();
        LocalDate reportDate = reportData.getReportDate();
        String dateStr = reportDate.format(DateTimeFormatter.ofPattern("dd-MMM-yyyy"));
        String fileDateStr = reportDate.format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        String cleanBranch = branchName.replaceAll("[^a-zA-Z0-9_-]", "_");

        String subject = String.format("📊 Daily Backup & Business Report [%s] - %s (%s)",
                dateStr, businessName, branchName);

        log.info("[EMAIL SERVICE] Preparing daily report email for '{}' ({}) with PDF ({} bytes) and Excel ({} bytes)...",
                recipient, displayName, pdfBytes != null ? pdfBytes.length : 0, excelBytes != null ? excelBytes.length : 0);

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            log.warn("[EMAIL SERVICE] JavaMailSender is not configured in Spring application context. Report was generated successfully but cannot be dispatched over SMTP.");
            return false;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail.isBlank() ? "noreply@ajalkarcafe.com" : fromEmail, businessName + " POS Backup");
            helper.setTo(recipient);
            helper.setSubject(subject);

            String profitColor = reportData.isProfitable() ? "#059669" : "#DC2626";
            String profitStatus = reportData.isProfitable() ? "PROFIT" : "NET LOSS";

            String htmlBody = "<!DOCTYPE html>"
                    + "<html><head><meta charset='UTF-8'></head>"
                    + "<body style='font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px; color: #1E293B;'>"
                    + "<div style='max-width: 620px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);'>"
                    // Header Banner
                    + "  <div style='background: linear-gradient(135deg, #1E40AF 0%, #1D4ED8 100%); padding: 28px 24px; text-align: center; color: #FFFFFF;'>"
                    + "    <h1 style='margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.02em;'>" + businessName + "</h1>"
                    + "    <p style='margin: 6px 0 0; font-size: 13.5px; color: #DBEAFE; font-weight: 500;'>Daily Automated Business Backup & Comprehensive Financial Report</p>"
                    + "    <div style='display: inline-block; background: rgba(255,255,255,0.18); padding: 4px 14px; border-radius: 999px; margin-top: 12px; font-size: 12px; font-weight: 700;'>"
                    + "      Scope: " + branchName + " | Date: " + dateStr
                    + "    </div>"
                    + "  </div>"
                    // Content
                    + "  <div style='padding: 28px 24px;'>"
                    + "    <p style='font-size: 15px; margin: 0 0 16px;'>Hello <strong>" + displayName + "</strong>,</p>"
                    + "    <p style='font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 22px;'>"
                    + "      Here is your official automated daily report for <strong>" + dateStr + "</strong>. Complete transaction backups, GST liability breakdown, and financial statements have been compiled and attached in both <strong>PDF</strong> and <strong>Excel (XLSX)</strong> formats below."
                    + "    </p>"
                    // KPI Cards Grid
                    + "    <table style='width: 100%; border-collapse: separate; border-spacing: 8px; margin-bottom: 22px;'>"
                    + "      <tr>"
                    + "        <td style='background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 10px; padding: 14px; text-align: center; width: 50%;'>"
                    + "          <div style='font-size: 11px; font-weight: 700; color: #1E40AF; text-transform: uppercase;'>Net Sales Revenue</div>"
                    + "          <div style='font-size: 20px; font-weight: 800; color: #1E3A8A; margin-top: 4px;'>₹ " + CURRENCY_FMT.format(reportData.getNetRevenue()) + "</div>"
                    + "          <div style='font-size: 11px; color: #64748B; margin-top: 2px;'>" + reportData.getPaidBillsCount() + " Paid Invoices</div>"
                    + "        </td>"
                    + "        <td style='background: #F1F5F9; border: 1px solid #CBD5E1; border-radius: 10px; padding: 14px; text-align: center; width: 50%;'>"
                    + "          <div style='font-size: 11px; font-weight: 700; color: #475569; text-transform: uppercase;'>Total GST Tax</div>"
                    + "          <div style='font-size: 20px; font-weight: 800; color: #334155; margin-top: 4px;'>₹ " + CURRENCY_FMT.format(reportData.getTotalGstAmount()) + "</div>"
                    + "          <div style='font-size: 11px; color: #64748B; margin-top: 2px;'>CGST + SGST + IGST</div>"
                    + "        </td>"
                    + "      </tr>"
                    + "      <tr>"
                    + "        <td style='background: #FEF2F2; border: 1px solid #FECACA; border-radius: 10px; padding: 14px; text-align: center; width: 50%;'>"
                    + "          <div style='font-size: 11px; font-weight: 700; color: #991B1B; text-transform: uppercase;'>Daily Expenses</div>"
                    + "          <div style='font-size: 20px; font-weight: 800; color: #B91C1C; margin-top: 4px;'>₹ " + CURRENCY_FMT.format(reportData.getTotalExpenses()) + "</div>"
                    + "          <div style='font-size: 11px; color: #64748B; margin-top: 2px;'>" + reportData.getExpenses().size() + " Entries</div>"
                    + "        </td>"
                    + "        <td style='background: " + (reportData.isProfitable() ? "#ECFDF5" : "#FEF2F2") + "; border: 1px solid " + (reportData.isProfitable() ? "#A7F3D0" : "#FECACA") + "; border-radius: 10px; padding: 14px; text-align: center; width: 50%;'>"
                    + "          <div style='font-size: 11px; font-weight: 700; color: " + profitColor + "; text-transform: uppercase;'>Net " + profitStatus + "</div>"
                    + "          <div style='font-size: 20px; font-weight: 800; color: " + profitColor + "; margin-top: 4px;'>₹ " + CURRENCY_FMT.format(reportData.getNetProfitLoss()) + "</div>"
                    + "          <div style='font-size: 11px; color: #64748B; margin-top: 2px;'>" + reportData.getProfitMarginPercent() + "% Margin</div>"
                    + "        </td>"
                    + "      </tr>"
                    + "    </table>"
                    // Detailed Breakup Summary Table
                    + "    <table style='width: 100%; font-size: 13px; border-collapse: collapse; margin-bottom: 22px; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden;'>"
                    + "      <tr style='background: #F8FAFC;'><td style='padding: 9px 12px; font-weight: 600; color: #475569;'>Gross Orders Total (Subtotal):</td><td style='padding: 9px 12px; text-align: right; font-weight: 700;'>₹ " + CURRENCY_FMT.format(reportData.getGrossSales()) + "</td></tr>"
                    + "      <tr><td style='padding: 9px 12px; font-weight: 600; color: #475569; border-top: 1px solid #E2E8F0;'>Total Discounts Given:</td><td style='padding: 9px 12px; text-align: right; font-weight: 700; color: #DC2626; border-top: 1px solid #E2E8F0;'>- ₹ " + CURRENCY_FMT.format(reportData.getTotalDiscount()) + "</td></tr>"
                    + "      <tr style='background: #F8FAFC;'><td style='padding: 9px 12px; font-weight: 600; color: #475569; border-top: 1px solid #E2E8F0;'>Taxable Base Turnover:</td><td style='padding: 9px 12px; text-align: right; font-weight: 700; border-top: 1px solid #E2E8F0;'>₹ " + CURRENCY_FMT.format(reportData.getTaxableAmount()) + "</td></tr>"
                    + "      <tr><td style='padding: 9px 12px; font-weight: 600; color: #475569; border-top: 1px solid #E2E8F0;'>Cash Collections:</td><td style='padding: 9px 12px; text-align: right; font-weight: 700; border-top: 1px solid #E2E8F0;'>₹ " + CURRENCY_FMT.format(reportData.getCashTotal()) + "</td></tr>"
                    + "      <tr style='background: #F8FAFC;'><td style='padding: 9px 12px; font-weight: 600; color: #475569; border-top: 1px solid #E2E8F0;'>UPI / Online Payments:</td><td style='padding: 9px 12px; text-align: right; font-weight: 700; border-top: 1px solid #E2E8F0;'>₹ " + CURRENCY_FMT.format(reportData.getUpiTotal()) + "</td></tr>"
                    + "      <tr><td style='padding: 9px 12px; font-weight: 600; color: #475569; border-top: 1px solid #E2E8F0;'>Card Payments:</td><td style='padding: 9px 12px; text-align: right; font-weight: 700; border-top: 1px solid #E2E8F0;'>₹ " + CURRENCY_FMT.format(reportData.getCardTotal()) + "</td></tr>"
                    + "    </table>"
                    // Attachments Info Box
                    + "    <div style='background: #F8FAFC; border: 1.5px dashed #CBD5E1; border-radius: 8px; padding: 14px 18px; margin-bottom: 20px;'>"
                    + "      <div style='font-size: 13px; font-weight: 700; color: #1E293B; margin-bottom: 6px;'>📎 Attached Files (2):</div>"
                    + "      <div style='font-size: 12.5px; color: #475569; line-height: 1.5;'>"
                    + "        • <strong>" + fileDateStr + "_" + cleanBranch + ".pdf</strong> (Print-ready, audit-compliant document)<br/>"
                    + "        • <strong>" + fileDateStr + "_" + cleanBranch + ".xlsx</strong> (Full Excel dataset with Itemized Sales, GSTR Details & Expenses)"
                    + "      </div>"
                    + "    </div>"
                    + "    <p style='font-size: 12.5px; color: #64748B; line-height: 1.5; margin: 0;'>"
                    + "      This is an automated 11:00 PM (IST) scheduled backup report from your AJALKAR Cloud ERP server. Please keep these attachments for your accounts, tax filing, and auditing purposes."
                    + "    </p>"
                    + "  </div>"
                    // Footer
                    + "  <div style='background: #F1F5F9; border-top: 1px solid #E2E8F0; padding: 14px 24px; text-align: center; font-size: 11.5px; color: #94A3B8;'>"
                    + "    © " + LocalDate.now().getYear() + " " + businessName + " | Powered by AJALKAR Cafe & Restaurant POS System"
                    + "  </div>"
                    + "</div>"
                    + "</body></html>";

            helper.setText(htmlBody, true);

            // Attach PDF
            if (pdfBytes != null && pdfBytes.length > 0) {
                String pdfFilename = "Daily_Report_" + fileDateStr + "_" + cleanBranch + ".pdf";
                helper.addAttachment(pdfFilename, new ByteArrayResource(pdfBytes), "application/pdf");
            }

            // Attach Excel (XLSX)
            if (excelBytes != null && excelBytes.length > 0) {
                String xlsxFilename = "Daily_Report_" + fileDateStr + "_" + cleanBranch + ".xlsx";
                helper.addAttachment(xlsxFilename, new ByteArrayResource(excelBytes),
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            }

            mailSender.send(message);
            log.info("[EMAIL SERVICE] Daily Report Email successfully sent to {} with PDF and XLSX attachments.", recipient);
            return true;
        } catch (Exception ex) {
            log.error("[EMAIL SERVICE] Failed to dispatch Daily Report Email to {}: {}", recipient, ex.getMessage(), ex);
            throw new RuntimeException("Email dispatch failed: " + ex.getMessage(), ex);
        }
    }
}


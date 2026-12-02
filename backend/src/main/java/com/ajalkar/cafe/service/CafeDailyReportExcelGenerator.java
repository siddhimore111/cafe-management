package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.DailyReportDataDto;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.*;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@Slf4j
@Service
public class CafeDailyReportExcelGenerator {

    private static final DateTimeFormatter DATE_TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public byte[] generateExcelReport(DailyReportDataDto data) {
        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            // Common Styles
            CellStyle titleStyle = createTitleStyle(workbook);
            CellStyle subTitleStyle = createSubTitleStyle(workbook);
            CellStyle headerStyle = createHeaderStyle(workbook);
            CellStyle subHeaderStyle = createSubHeaderStyle(workbook);
            CellStyle boldStyle = createBoldStyle(workbook);
            CellStyle regularStyle = createRegularStyle(workbook);
            CellStyle currencyStyle = createCurrencyStyle(workbook, false);
            CellStyle boldCurrencyStyle = createCurrencyStyle(workbook, true);
            CellStyle profitStyle = createStatusStyle(workbook, new byte[]{(byte) 16, (byte) 185, (byte) 129}); // Green
            CellStyle lossStyle = createStatusStyle(workbook, new byte[]{(byte) 239, (byte) 68, (byte) 68});   // Red

            // -------------------------------------------------------------
            // SHEET 1: EXECUTIVE SUMMARY & PROFIT / LOSS
            // -------------------------------------------------------------
            XSSFSheet sheetSummary = workbook.createSheet("Executive Summary & P&L");
            sheetSummary.setDisplayGridlines(true);

            int rIdx = 0;
            // Banner
            Row r0 = sheetSummary.createRow(rIdx++);
            Cell c0 = r0.createCell(0);
            c0.setCellValue(data.getBusinessName());
            c0.setCellStyle(titleStyle);
            sheetSummary.addMergedRegion(new CellRangeAddress(0, 0, 0, 4));

            Row r1 = sheetSummary.createRow(rIdx++);
            Cell c1 = r1.createCell(0);
            c1.setCellValue("DAILY BUSINESS BACKUP & FINANCIAL SUMMARY - " + data.getReportDate());
            c1.setCellStyle(subTitleStyle);
            sheetSummary.addMergedRegion(new CellRangeAddress(1, 1, 0, 4));

            Row r2 = sheetSummary.createRow(rIdx++);
            r2.createCell(0).setCellValue("Branch / Scope: " + data.getBranchName() + " | GSTIN: " + data.getGstin() + " | Contact: " + data.getPhone());
            rIdx++; // blank row

            // KPI Summary Section
            Row kpiHdr = sheetSummary.createRow(rIdx++);
            kpiHdr.createCell(0).setCellValue("Financial KPI Metric");
            kpiHdr.getCell(0).setCellStyle(headerStyle);
            kpiHdr.createCell(1).setCellValue("Amount / Value");
            kpiHdr.getCell(1).setCellStyle(headerStyle);
            kpiHdr.createCell(2).setCellValue("Notes");
            kpiHdr.getCell(2).setCellStyle(headerStyle);

            addMetricRow(sheetSummary, rIdx++, "Total Bills Issued", String.valueOf(data.getTotalBillsCount()), "All customer orders", boldStyle, regularStyle);
            addMetricRow(sheetSummary, rIdx++, "Paid Bills Count", String.valueOf(data.getPaidBillsCount()), "Completed & paid orders", boldStyle, regularStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Gross Sales (Subtotal)", data.getGrossSales(), "Before discounts & taxes", boldStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Total Discounts", data.getTotalDiscount(), "Promotional discounts given", boldStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Taxable Turnover", data.getTaxableAmount(), "Base value subject to GST", boldStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Central GST (CGST)", data.getCgstAmount(), "Intra-state central tax", boldStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "State GST (SGST)", data.getSgstAmount(), "Intra-state state tax", boldStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Integrated GST (IGST)", data.getIgstAmount(), "Inter-state tax", boldStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Total GST Collected", data.getTotalGstAmount(), "Combined GST output liability", boldStyle, boldCurrencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Round Off Adjustment", data.getRoundOff(), "Fractional rounding difference", boldStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "NET SALES REVENUE", data.getNetRevenue(), "Total cash & digital inflow", boldStyle, boldCurrencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "TOTAL DAILY EXPENSES", data.getTotalExpenses(), "Operational & procurement expenses", boldStyle, boldCurrencyStyle);

            // Net Profit/Loss
            Row pnlRow = sheetSummary.createRow(rIdx++);
            pnlRow.createCell(0).setCellValue("NET PROFIT / LOSS (P&L)");
            pnlRow.getCell(0).setCellStyle(boldStyle);
            pnlRow.createCell(1).setCellValue(data.getNetProfitLoss().doubleValue());
            pnlRow.getCell(1).setCellStyle(data.isProfitable() ? profitStyle : lossStyle);
            pnlRow.createCell(2).setCellValue(data.isProfitable() ? "PROFIT (" + data.getProfitMarginPercent() + "% margin)" : "NET LOSS (" + data.getProfitMarginPercent() + "%)");
            pnlRow.getCell(2).setCellStyle(regularStyle);

            rIdx++; // blank row

            // Payment Mode Breakdown
            Row pmHdr = sheetSummary.createRow(rIdx++);
            pmHdr.createCell(0).setCellValue("Payment Mode");
            pmHdr.getCell(0).setCellStyle(subHeaderStyle);
            pmHdr.createCell(1).setCellValue("Amount Collected (₹)");
            pmHdr.getCell(1).setCellStyle(subHeaderStyle);

            addCurrencyRow(sheetSummary, rIdx++, "Cash", data.getCashTotal(), "", regularStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "UPI / QR / Online", data.getUpiTotal(), "", regularStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Credit / Debit Card", data.getCardTotal(), "", regularStyle, currencyStyle);
            addCurrencyRow(sheetSummary, rIdx++, "Other / Wallet", data.getOtherPaymentTotal(), "", regularStyle, currencyStyle);

            rIdx++; // blank row

            // Expense Categories Breakdown
            if (!data.getExpenseCategoryBreakdown().isEmpty()) {
                Row expHdr = sheetSummary.createRow(rIdx++);
                expHdr.createCell(0).setCellValue("Expense Category");
                expHdr.getCell(0).setCellStyle(subHeaderStyle);
                expHdr.createCell(1).setCellValue("Total Amount (₹)");
                expHdr.getCell(1).setCellStyle(subHeaderStyle);

                for (Map.Entry<String, BigDecimal> entry : data.getExpenseCategoryBreakdown().entrySet()) {
                    addCurrencyRow(sheetSummary, rIdx++, entry.getKey(), entry.getValue(), "", regularStyle, currencyStyle);
                }
            }

            // Multi-branch summary if available
            if (!data.getBranchSummaries().isEmpty()) {
                rIdx++;
                Row brHdr = sheetSummary.createRow(rIdx++);
                brHdr.createCell(0).setCellValue("Branch Name");
                brHdr.getCell(0).setCellStyle(headerStyle);
                brHdr.createCell(1).setCellValue("Bills Count");
                brHdr.getCell(1).setCellStyle(headerStyle);
                brHdr.createCell(2).setCellValue("Sales Revenue (₹)");
                brHdr.getCell(2).setCellStyle(headerStyle);
                brHdr.createCell(3).setCellValue("GST (₹)");
                brHdr.getCell(3).setCellStyle(headerStyle);
                brHdr.createCell(4).setCellValue("Expenses (₹)");
                brHdr.getCell(4).setCellStyle(headerStyle);
                brHdr.createCell(5).setCellValue("Net Profit (₹)");
                brHdr.getCell(5).setCellStyle(headerStyle);

                for (DailyReportDataDto.BranchSummaryItem bs : data.getBranchSummaries()) {
                    Row brRow = sheetSummary.createRow(rIdx++);
                    brRow.createCell(0).setCellValue(bs.getBranchName());
                    brRow.getCell(0).setCellStyle(regularStyle);
                    brRow.createCell(1).setCellValue(bs.getBillCount());
                    brRow.getCell(1).setCellStyle(regularStyle);
                    brRow.createCell(2).setCellValue(bs.getSales().doubleValue());
                    brRow.getCell(2).setCellStyle(currencyStyle);
                    brRow.createCell(3).setCellValue(bs.getGst().doubleValue());
                    brRow.getCell(3).setCellStyle(currencyStyle);
                    brRow.createCell(4).setCellValue(bs.getExpenses().doubleValue());
                    brRow.getCell(4).setCellStyle(currencyStyle);
                    brRow.createCell(5).setCellValue(bs.getNetProfit().doubleValue());
                    brRow.getCell(5).setCellStyle(boldCurrencyStyle);
                }
            }

            // -------------------------------------------------------------
            // SHEET 2: SALES & INVOICES
            // -------------------------------------------------------------
            XSSFSheet sheetBills = workbook.createSheet("Sales & Invoices");
            sheetBills.setDisplayGridlines(true);

            int bRowIdx = 0;
            Row bHdr = sheetBills.createRow(bRowIdx++);
            String[] billHeaders = {
                    "Bill Number", "Order Number", "Branch", "Date & Time", "Customer Name",
                    "Customer GSTIN", "Order Type", "Payment Mode", "Subtotal (₹)", "Discount (₹)",
                    "Taxable Value (₹)", "GST Tax (₹)", "Grand Total (₹)", "Status"
            };
            for (int i = 0; i < billHeaders.length; i++) {
                Cell cell = bHdr.createCell(i);
                cell.setCellValue(billHeaders[i]);
                cell.setCellStyle(headerStyle);
            }

            for (DailyReportDataDto.BillDetailItem b : data.getBills()) {
                Row row = sheetBills.createRow(bRowIdx++);
                row.createCell(0).setCellValue(b.getBillNumber());
                row.createCell(1).setCellValue(b.getOrderNumber());
                row.createCell(2).setCellValue(b.getBranchName());
                row.createCell(3).setCellValue(b.getTime() != null ? b.getTime().format(DATE_TIME_FMT) : "-");
                row.createCell(4).setCellValue(b.getCustomerName());
                row.createCell(5).setCellValue(b.getCustomerGstin());
                row.createCell(6).setCellValue(b.getOrderType());
                row.createCell(7).setCellValue(b.getPaymentMethod());

                createNumericCell(row, 8, b.getSubtotal(), currencyStyle);
                createNumericCell(row, 9, b.getDiscount(), currencyStyle);
                createNumericCell(row, 10, b.getTaxableValue(), currencyStyle);
                createNumericCell(row, 11, b.getTotalGst(), currencyStyle);
                createNumericCell(row, 12, b.getGrandTotal(), boldCurrencyStyle);

                row.createCell(13).setCellValue(b.getStatus());
            }

            // Total Row
            Row bTot = sheetBills.createRow(bRowIdx);
            bTot.createCell(0).setCellValue("TOTAL");
            bTot.getCell(0).setCellStyle(boldStyle);
            for (int i = 1; i <= 7; i++) bTot.createCell(i).setCellValue("");
            createNumericCell(bTot, 8, data.getGrossSales(), boldCurrencyStyle);
            createNumericCell(bTot, 9, data.getTotalDiscount(), boldCurrencyStyle);
            createNumericCell(bTot, 10, data.getTaxableAmount(), boldCurrencyStyle);
            createNumericCell(bTot, 11, data.getTotalGstAmount(), boldCurrencyStyle);
            createNumericCell(bTot, 12, data.getNetRevenue(), boldCurrencyStyle);

            // -------------------------------------------------------------
            // SHEET 3: GST DETAILS (GSTR BREAKUP)
            // -------------------------------------------------------------
            XSSFSheet sheetGst = workbook.createSheet("Daily GST Report");
            sheetGst.setDisplayGridlines(true);

            int gRowIdx = 0;
            Row gHdr = sheetGst.createRow(gRowIdx++);
            String[] gstHeaders = {
                    "Invoice No", "Date & Time", "Customer Name", "Customer GSTIN",
                    "Taxable Value (₹)", "CGST Rate %", "CGST Amount (₹)", "SGST Rate %",
                    "SGST Amount (₹)", "IGST Rate %", "IGST Amount (₹)", "Total Tax (₹)", "Invoice Total (₹)"
            };
            for (int i = 0; i < gstHeaders.length; i++) {
                Cell cell = gHdr.createCell(i);
                cell.setCellValue(gstHeaders[i]);
                cell.setCellStyle(headerStyle);
            }

            for (DailyReportDataDto.BillDetailItem b : data.getBills()) {
                Row row = sheetGst.createRow(gRowIdx++);
                row.createCell(0).setCellValue(b.getBillNumber());
                row.createCell(1).setCellValue(b.getTime() != null ? b.getTime().format(DATE_TIME_FMT) : "-");
                row.createCell(2).setCellValue(b.getCustomerName());
                row.createCell(3).setCellValue(b.getCustomerGstin());

                createNumericCell(row, 4, b.getTaxableValue(), currencyStyle);
                createNumericCell(row, 5, b.getCgstRate(), regularStyle);
                createNumericCell(row, 6, b.getCgstAmount(), currencyStyle);
                createNumericCell(row, 7, b.getSgstRate(), regularStyle);
                createNumericCell(row, 8, b.getSgstAmount(), currencyStyle);
                createNumericCell(row, 9, b.getIgstRate(), regularStyle);
                createNumericCell(row, 10, b.getIgstAmount(), currencyStyle);
                createNumericCell(row, 11, b.getTotalGst(), boldCurrencyStyle);
                createNumericCell(row, 12, b.getGrandTotal(), boldCurrencyStyle);
            }

            Row gTot = sheetGst.createRow(gRowIdx);
            gTot.createCell(0).setCellValue("TOTAL");
            gTot.getCell(0).setCellStyle(boldStyle);
            createNumericCell(gTot, 4, data.getTaxableAmount(), boldCurrencyStyle);
            createNumericCell(gTot, 6, data.getCgstAmount(), boldCurrencyStyle);
            createNumericCell(gTot, 8, data.getSgstAmount(), boldCurrencyStyle);
            createNumericCell(gTot, 10, data.getIgstAmount(), boldCurrencyStyle);
            createNumericCell(gTot, 11, data.getTotalGstAmount(), boldCurrencyStyle);
            createNumericCell(gTot, 12, data.getNetRevenue(), boldCurrencyStyle);

            // -------------------------------------------------------------
            // SHEET 4: DAILY EXPENSES
            // -------------------------------------------------------------
            XSSFSheet sheetExp = workbook.createSheet("Daily Expenses");
            sheetExp.setDisplayGridlines(true);

            int eRowIdx = 0;
            Row eHdr = sheetExp.createRow(eRowIdx++);
            String[] expHeaders = {
                    "Voucher Code", "Branch", "Category", "Title / Item", "Vendor", "Payment Mode", "Amount (₹)", "Notes"
            };
            for (int i = 0; i < expHeaders.length; i++) {
                Cell cell = eHdr.createCell(i);
                cell.setCellValue(expHeaders[i]);
                cell.setCellStyle(headerStyle);
            }

            for (DailyReportDataDto.ExpenseDetailItem exp : data.getExpenses()) {
                Row row = sheetExp.createRow(eRowIdx++);
                row.createCell(0).setCellValue(exp.getVoucherCode());
                row.createCell(1).setCellValue(exp.getBranchName());
                row.createCell(2).setCellValue(exp.getCategory());
                row.createCell(3).setCellValue(exp.getTitle());
                row.createCell(4).setCellValue(exp.getVendor());
                row.createCell(5).setCellValue(exp.getPaymentMode());
                createNumericCell(row, 6, exp.getAmount(), currencyStyle);
                row.createCell(7).setCellValue(exp.getNotes());
            }

            Row eTot = sheetExp.createRow(eRowIdx);
            eTot.createCell(0).setCellValue("TOTAL EXPENSES");
            eTot.getCell(0).setCellStyle(boldStyle);
            createNumericCell(eTot, 6, data.getTotalExpenses(), boldCurrencyStyle);

            // Auto-size columns across sheets (first 10 columns)
            for (XSSFSheet s : new XSSFSheet[]{sheetSummary, sheetBills, sheetGst, sheetExp}) {
                for (int col = 0; col < 12; col++) {
                    s.autoSizeColumn(col);
                    int currentWidth = s.getColumnWidth(col);
                    s.setColumnWidth(col, Math.min(Math.max(currentWidth + 1000, 3500), 12000));
                }
            }

            workbook.write(out);
            return out.toByteArray();
        } catch (Exception ex) {
            log.error("[EXCEL GENERATOR] Error generating Daily Report Excel: {}", ex.getMessage(), ex);
            throw new RuntimeException("Failed to generate Daily Report Excel: " + ex.getMessage(), ex);
        }
    }

    private void addMetricRow(Sheet sheet, int rowIdx, String label, String value, String notes, CellStyle lStyle, CellStyle vStyle) {
        Row row = sheet.createRow(rowIdx);
        Cell c0 = row.createCell(0);
        c0.setCellValue(label);
        c0.setCellStyle(lStyle);

        Cell c1 = row.createCell(1);
        c1.setCellValue(value);
        c1.setCellStyle(vStyle);

        Cell c2 = row.createCell(2);
        c2.setCellValue(notes);
        c2.setCellStyle(vStyle);
    }

    private void addCurrencyRow(Sheet sheet, int rowIdx, String label, BigDecimal amount, String notes, CellStyle lStyle, CellStyle vStyle) {
        Row row = sheet.createRow(rowIdx);
        Cell c0 = row.createCell(0);
        c0.setCellValue(label);
        c0.setCellStyle(lStyle);

        Cell c1 = row.createCell(1);
        c1.setCellValue(amount != null ? amount.doubleValue() : 0.0);
        c1.setCellStyle(vStyle);

        Cell c2 = row.createCell(2);
        c2.setCellValue(notes);
        c2.setCellStyle(lStyle);
    }

    private void createNumericCell(Row row, int colIdx, BigDecimal value, CellStyle style) {
        Cell cell = row.createCell(colIdx);
        cell.setCellValue(value != null ? value.doubleValue() : 0.0);
        cell.setCellStyle(style);
    }

    private CellStyle createTitleStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setFontHeightInPoints((short) 16);
        font.setBold(true);
        font.setColor(new XSSFColor(new byte[]{(byte) 30, (byte) 64, (byte) 175}, null));
        style.setFont(font);
        return style;
    }

    private CellStyle createSubTitleStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setFontHeightInPoints((short) 11);
        font.setBold(true);
        font.setColor(new XSSFColor(new byte[]{(byte) 71, (byte) 85, (byte) 105}, null));
        style.setFont(font);
        return style;
    }

    private CellStyle createHeaderStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        style.setFillForegroundColor(new XSSFColor(new byte[]{(byte) 30, (byte) 64, (byte) 175}, null)); // Navy Blue
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        font.setFontHeightInPoints((short) 10);
        style.setFont(font);
        style.setAlignment(HorizontalAlignment.CENTER);
        style.setVerticalAlignment(VerticalAlignment.CENTER);
        return style;
    }

    private CellStyle createSubHeaderStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        style.setFillForegroundColor(new XSSFColor(new byte[]{(byte) 241, (byte) 245, (byte) 249}, null)); // Light Slate
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setColor(new XSSFColor(new byte[]{(byte) 30, (byte) 41, (byte) 59}, null));
        font.setFontHeightInPoints((short) 9.5);
        style.setFont(font);
        return style;
    }

    private CellStyle createBoldStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setFontHeightInPoints((short) 9.5);
        style.setFont(font);
        return style;
    }

    private CellStyle createRegularStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setFontHeightInPoints((short) 9.5);
        style.setFont(font);
        return style;
    }

    private CellStyle createCurrencyStyle(XSSFWorkbook wb, boolean bold) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setBold(bold);
        font.setFontHeightInPoints((short) 9.5);
        style.setFont(font);
        DataFormat format = wb.createDataFormat();
        style.setDataFormat(format.getFormat("₹ #,##0.00"));
        style.setAlignment(HorizontalAlignment.RIGHT);
        return style;
    }

    private CellStyle createStatusStyle(XSSFWorkbook wb, byte[] rgbColor) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setFontHeightInPoints((short) 10);
        font.setColor(new XSSFColor(rgbColor, null));
        style.setFont(font);
        DataFormat format = wb.createDataFormat();
        style.setDataFormat(format.getFormat("₹ #,##0.00"));
        style.setAlignment(HorizontalAlignment.RIGHT);
        return style;
    }
}

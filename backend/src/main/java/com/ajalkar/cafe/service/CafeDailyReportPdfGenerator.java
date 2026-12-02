package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.DailyReportDataDto;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@Slf4j
@Service
public class CafeDailyReportPdfGenerator {

    private static final DecimalFormat CURRENCY_FMT = new DecimalFormat("#,##0.00");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm:ss");

    private static final Color PRIMARY_COLOR = new Color(30, 64, 175); // Deep Blue
    private static final Color HEADER_BG = new Color(241, 245, 249);   // Light Gray Slate
    private static final Color SUCCESS_COLOR = new Color(16, 185, 129); // Green
    private static final Color DANGER_COLOR = new Color(239, 68, 68);   // Red
    private static final Color TEXT_DARK = new Color(15, 23, 42);

    public byte[] generatePdfReport(DailyReportDataDto data) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4, 28, 28, 30, 30);
            PdfWriter writer = PdfWriter.getInstance(document, out);
            document.open();

            // Fonts
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 17, PRIMARY_COLOR);
            Font subTitleFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(71, 85, 105));
            Font sectionTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, PRIMARY_COLOR);
            Font headerCellFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, TEXT_DARK);
            Font regularFont = FontFactory.getFont(FontFactory.HELVETICA, 8.5f, TEXT_DARK);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, TEXT_DARK);
            Font profitFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, data.isProfitable() ? SUCCESS_COLOR : DANGER_COLOR);

            // 1. Header Banner
            Paragraph titlePara = new Paragraph(data.getBusinessName(), titleFont);
            titlePara.setAlignment(Element.ALIGN_CENTER);
            document.add(titlePara);

            Paragraph subTitle = new Paragraph("DAILY BUSINESS BACKUP & COMPREHENSIVE REPORT", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, TEXT_DARK));
            subTitle.setAlignment(Element.ALIGN_CENTER);
            subTitle.setSpacingBefore(2);
            document.add(subTitle);

            String metaLine = "Scope: " + data.getBranchName() + " | Date: " + data.getReportDate() + " | GSTIN: " + data.getGstin() + " | Contact: " + data.getPhone();
            Paragraph metaPara = new Paragraph(metaLine, subTitleFont);
            metaPara.setAlignment(Element.ALIGN_CENTER);
            metaPara.setSpacingAfter(14);
            document.add(metaPara);

            // 2. Executive KPI Cards Table (4 columns)
            PdfPTable kpiTable = new PdfPTable(4);
            kpiTable.setWidthPercentage(100);
            kpiTable.setSpacingAfter(14);

            addKpiCell(kpiTable, "TOTAL SALES (NET)", "Rs. " + CURRENCY_FMT.format(data.getNetRevenue()), new Color(239, 246, 255), PRIMARY_COLOR);
            addKpiCell(kpiTable, "TOTAL GST TAX", "Rs. " + CURRENCY_FMT.format(data.getTotalGstAmount()), new Color(243, 244, 246), new Color(107, 114, 128));
            addKpiCell(kpiTable, "TOTAL EXPENSES", "Rs. " + CURRENCY_FMT.format(data.getTotalExpenses()), new Color(254, 242, 242), DANGER_COLOR);
            addKpiCell(kpiTable, "NET PROFIT / LOSS", "Rs. " + CURRENCY_FMT.format(data.getNetProfitLoss()), data.isProfitable() ? new Color(236, 253, 245) : new Color(254, 242, 242), data.isProfitable() ? SUCCESS_COLOR : DANGER_COLOR);
            document.add(kpiTable);

            // 3. Section 1 & 2: Sales Overview + Profit & Loss in 2 Columns
            PdfPTable sideBySideTable = new PdfPTable(2);
            sideBySideTable.setWidthPercentage(100);
            sideBySideTable.setSpacingAfter(14);
            sideBySideTable.setWidths(new float[]{1f, 1f});

            // Left Cell: Sales & Payments
            PdfPCell leftCell = new PdfPCell();
            leftCell.setBorder(Rectangle.BOX);
            leftCell.setBorderColor(new Color(226, 232, 240));
            leftCell.setPadding(8);

            Paragraph s1Title = new Paragraph("1. Daily Sales & Collections", sectionTitleFont);
            s1Title.setSpacingAfter(6);
            leftCell.addElement(s1Title);

            PdfPTable salesTable = new PdfPTable(2);
            salesTable.setWidthPercentage(100);
            addKeyValueRow(salesTable, "Total Bills Issued", String.valueOf(data.getTotalBillsCount()), regularFont, boldFont);
            addKeyValueRow(salesTable, "Paid Invoices", String.valueOf(data.getPaidBillsCount()), regularFont, boldFont);
            addKeyValueRow(salesTable, "Gross Sales (Subtotal)", "Rs. " + CURRENCY_FMT.format(data.getGrossSales()), regularFont, boldFont);
            addKeyValueRow(salesTable, "Total Discounts", "Rs. " + CURRENCY_FMT.format(data.getTotalDiscount()), regularFont, boldFont);
            addKeyValueRow(salesTable, "Taxable Turnover", "Rs. " + CURRENCY_FMT.format(data.getTaxableAmount()), regularFont, boldFont);
            addKeyValueRow(salesTable, "Round Off", "Rs. " + CURRENCY_FMT.format(data.getRoundOff()), regularFont, boldFont);
            addKeyValueRow(salesTable, "Cash Collections", "Rs. " + CURRENCY_FMT.format(data.getCashTotal()), regularFont, boldFont);
            addKeyValueRow(salesTable, "UPI / Digital", "Rs. " + CURRENCY_FMT.format(data.getUpiTotal()), regularFont, boldFont);
            addKeyValueRow(salesTable, "Card Payments", "Rs. " + CURRENCY_FMT.format(data.getCardTotal()), regularFont, boldFont);
            leftCell.addElement(salesTable);
            sideBySideTable.addCell(leftCell);

            // Right Cell: P&L Statement
            PdfPCell rightCell = new PdfPCell();
            rightCell.setBorder(Rectangle.BOX);
            rightCell.setBorderColor(new Color(226, 232, 240));
            rightCell.setPadding(8);

            Paragraph pnlTitle = new Paragraph("2. Daily Profit & Loss Summary", sectionTitleFont);
            pnlTitle.setSpacingAfter(6);
            rightCell.addElement(pnlTitle);

            PdfPTable pnlTable = new PdfPTable(2);
            pnlTable.setWidthPercentage(100);
            addKeyValueRow(pnlTable, "Total Revenue (Sales)", "Rs. " + CURRENCY_FMT.format(data.getNetRevenue()), regularFont, boldFont);
            addKeyValueRow(pnlTable, "Total Expenses", "Rs. " + CURRENCY_FMT.format(data.getTotalExpenses()), regularFont, boldFont);
            addKeyValueRow(pnlTable, "Net Result", data.isProfitable() ? "PROFIT" : "NET LOSS", regularFont, profitFont);
            addKeyValueRow(pnlTable, "Net Amount", "Rs. " + CURRENCY_FMT.format(data.getNetProfitLoss()), regularFont, profitFont);
            addKeyValueRow(pnlTable, "Profit Margin %", data.getProfitMarginPercent() + "%", regularFont, profitFont);
            rightCell.addElement(pnlTable);

            // Add Expense Category Sub-table inside Right Cell
            Paragraph expCatTitle = new Paragraph("Expense Categories:", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, TEXT_DARK));
            expCatTitle.setSpacingBefore(6);
            expCatTitle.setSpacingAfter(3);
            rightCell.addElement(expCatTitle);

            if (data.getExpenseCategoryBreakdown().isEmpty()) {
                rightCell.addElement(new Paragraph("No expenses recorded for today.", regularFont));
            } else {
                PdfPTable expCatTable = new PdfPTable(2);
                expCatTable.setWidthPercentage(100);
                for (Map.Entry<String, BigDecimal> entry : data.getExpenseCategoryBreakdown().entrySet()) {
                    addKeyValueRow(expCatTable, entry.getKey(), "Rs. " + CURRENCY_FMT.format(entry.getValue()), regularFont, regularFont);
                }
                rightCell.addElement(expCatTable);
            }

            sideBySideTable.addCell(rightCell);
            document.add(sideBySideTable);

            // 4. Section 3: GST Details Table (CGST, SGST, IGST)
            Paragraph gstTitle = new Paragraph("3. Daily GST Tax Report (CGST, SGST & IGST)", sectionTitleFont);
            gstTitle.setSpacingAfter(4);
            document.add(gstTitle);

            PdfPTable gstTable = new PdfPTable(5);
            gstTable.setWidthPercentage(100);
            gstTable.setSpacingAfter(14);
            gstTable.setWidths(new float[]{2f, 1.5f, 1.5f, 1.5f, 1.5f});

            addHeaderCell(gstTable, "Tax Component", headerCellFont);
            addHeaderCell(gstTable, "Taxable Value (Rs.)", headerCellFont);
            addHeaderCell(gstTable, "CGST (Rs.)", headerCellFont);
            addHeaderCell(gstTable, "SGST (Rs.)", headerCellFont);
            addHeaderCell(gstTable, "Total Tax (Rs.)", headerCellFont);

            addTableRow(gstTable, "Intra-State (CGST + SGST)", "Rs. " + CURRENCY_FMT.format(data.getTaxableAmount()), "Rs. " + CURRENCY_FMT.format(data.getCgstAmount()), "Rs. " + CURRENCY_FMT.format(data.getSgstAmount()), "Rs. " + CURRENCY_FMT.format(data.getCgstAmount().add(data.getSgstAmount())), regularFont);
            addTableRow(gstTable, "Inter-State (IGST)", "Rs. 0.00", "-", "-", "Rs. " + CURRENCY_FMT.format(data.getIgstAmount()), regularFont);
            addTotalRow(gstTable, "Combined GST Tax", "Rs. " + CURRENCY_FMT.format(data.getTaxableAmount()), "Rs. " + CURRENCY_FMT.format(data.getCgstAmount()), "Rs. " + CURRENCY_FMT.format(data.getSgstAmount()), "Rs. " + CURRENCY_FMT.format(data.getTotalGstAmount()), boldFont);
            document.add(gstTable);

            // 5. Section 4: Daily Invoices / Bills Transaction Summary (Top 25 bills)
            Paragraph billsTitle = new Paragraph("4. Daily Invoices / Transactions List", sectionTitleFont);
            billsTitle.setSpacingAfter(4);
            document.add(billsTitle);

            if (data.getBills().isEmpty()) {
                document.add(new Paragraph("No bills or orders recorded for this date.", regularFont));
            } else {
                PdfPTable invoicesTable = new PdfPTable(7);
                invoicesTable.setWidthPercentage(100);
                invoicesTable.setSpacingAfter(14);
                invoicesTable.setWidths(new float[]{1.6f, 1.2f, 2f, 1.2f, 1.3f, 1.2f, 1.3f});

                addHeaderCell(invoicesTable, "Bill No", headerCellFont);
                addHeaderCell(invoicesTable, "Time", headerCellFont);
                addHeaderCell(invoicesTable, "Customer", headerCellFont);
                addHeaderCell(invoicesTable, "Mode", headerCellFont);
                addHeaderCell(invoicesTable, "Subtotal (Rs.)", headerCellFont);
                addHeaderCell(invoicesTable, "GST (Rs.)", headerCellFont);
                addHeaderCell(invoicesTable, "Total (Rs.)", headerCellFont);

                int limit = Math.min(data.getBills().size(), 30);
                for (int i = 0; i < limit; i++) {
                    DailyReportDataDto.BillDetailItem b = data.getBills().get(i);
                    String timeStr = b.getTime() != null ? b.getTime().format(TIME_FMT) : "-";
                    String cust = b.getCustomerName() != null ? b.getCustomerName() : "Walk-in";
                    if (cust.length() > 18) cust = cust.substring(0, 16) + "..";

                    addTableRow(invoicesTable,
                            b.getBillNumber(),
                            timeStr,
                            cust,
                            b.getPaymentMethod(),
                            CURRENCY_FMT.format(b.getSubtotal()),
                            CURRENCY_FMT.format(b.getTotalGst()),
                            CURRENCY_FMT.format(b.getGrandTotal()),
                            regularFont);
                }

                if (data.getBills().size() > limit) {
                    PdfPCell noteCell = new PdfPCell(new Phrase("Showing first " + limit + " of " + data.getBills().size() + " total bills. Refer to the attached Excel file for the complete invoice list.", FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 8, new Color(100, 116, 139))));
                    noteCell.setColspan(7);
                    noteCell.setPadding(5);
                    noteCell.setHorizontalAlignment(Element.ALIGN_CENTER);
                    noteCell.setBackgroundColor(new Color(248, 250, 252));
                    invoicesTable.addCell(noteCell);
                }
                document.add(invoicesTable);
            }

            // 6. Footer Disclaimer
            Paragraph footer = new Paragraph("Confidential Automated Business Backup | Generated on " + data.getGeneratedAt().format(DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm:ss")) + " IST | AJALKAR Cloud ERP", FontFactory.getFont(FontFactory.HELVETICA, 7.5f, new Color(148, 163, 184)));
            footer.setAlignment(Element.ALIGN_CENTER);
            footer.setSpacingBefore(10);
            document.add(footer);

            document.close();
            return out.toByteArray();
        } catch (Exception ex) {
            log.error("[PDF GENERATOR] Error generating Daily Report PDF: {}", ex.getMessage(), ex);
            throw new RuntimeException("Failed to generate Daily Report PDF: " + ex.getMessage(), ex);
        }
    }

    private void addKpiCell(PdfPTable table, String label, String value, Color bgColor, Color textColor) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(bgColor);
        cell.setPadding(8);
        cell.setBorder(Rectangle.BOX);
        cell.setBorderColor(new Color(226, 232, 240));

        Paragraph lbl = new Paragraph(label, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 7.5f, new Color(100, 116, 139)));
        Paragraph val = new Paragraph(value, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, textColor));
        val.setSpacingBefore(2);

        cell.addElement(lbl);
        cell.addElement(val);
        table.addCell(cell);
    }

    private void addKeyValueRow(PdfPTable table, String key, String value, Font kFont, Font vFont) {
        PdfPCell kCell = new PdfPCell(new Phrase(key, kFont));
        kCell.setBorder(Rectangle.NO_BORDER);
        kCell.setPadding(2.5f);

        PdfPCell vCell = new PdfPCell(new Phrase(value, vFont));
        vCell.setBorder(Rectangle.NO_BORDER);
        vCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        vCell.setPadding(2.5f);

        table.addCell(kCell);
        table.addCell(vCell);
    }

    private void addHeaderCell(PdfPTable table, String title, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(title, font));
        cell.setBackgroundColor(HEADER_BG);
        cell.setPadding(5);
        cell.setBorderColor(new Color(203, 213, 225));
        table.addCell(cell);
    }

    private void addTableRow(PdfPTable table, String c1, String c2, String c3, String c4, String c5, Font font) {
        table.addCell(createCell(c1, font, Element.ALIGN_LEFT));
        table.addCell(createCell(c2, font, Element.ALIGN_RIGHT));
        table.addCell(createCell(c3, font, Element.ALIGN_RIGHT));
        table.addCell(createCell(c4, font, Element.ALIGN_RIGHT));
        table.addCell(createCell(c5, font, Element.ALIGN_RIGHT));
    }

    private void addTableRow(PdfPTable table, String c1, String c2, String c3, String c4, String c5, String c6, String c7, Font font) {
        table.addCell(createCell(c1, font, Element.ALIGN_LEFT));
        table.addCell(createCell(c2, font, Element.ALIGN_CENTER));
        table.addCell(createCell(c3, font, Element.ALIGN_LEFT));
        table.addCell(createCell(c4, font, Element.ALIGN_CENTER));
        table.addCell(createCell(c5, font, Element.ALIGN_RIGHT));
        table.addCell(createCell(c6, font, Element.ALIGN_RIGHT));
        table.addCell(createCell(c7, font, Element.ALIGN_RIGHT));
    }

    private void addTotalRow(PdfPTable table, String c1, String c2, String c3, String c4, String c5, Font font) {
        PdfPCell cell1 = createCell(c1, font, Element.ALIGN_LEFT);
        cell1.setBackgroundColor(new Color(241, 245, 249));
        table.addCell(cell1);

        PdfPCell cell2 = createCell(c2, font, Element.ALIGN_RIGHT);
        cell2.setBackgroundColor(new Color(241, 245, 249));
        table.addCell(cell2);

        PdfPCell cell3 = createCell(c3, font, Element.ALIGN_RIGHT);
        cell3.setBackgroundColor(new Color(241, 245, 249));
        table.addCell(cell3);

        PdfPCell cell4 = createCell(c4, font, Element.ALIGN_RIGHT);
        cell4.setBackgroundColor(new Color(241, 245, 249));
        table.addCell(cell4);

        PdfPCell cell5 = createCell(c5, font, Element.ALIGN_RIGHT);
        cell5.setBackgroundColor(new Color(241, 245, 249));
        table.addCell(cell5);
    }

    private PdfPCell createCell(String text, Font font, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text != null ? text : "", font));
        cell.setPadding(4);
        cell.setHorizontalAlignment(align);
        cell.setBorderColor(new Color(226, 232, 240));
        return cell;
    }
}

/**
 * Centralized Universal Export & Direct Download Service
 * 
 * Supports:
 * - Direct PDF Generation & Download (via jsPDF & autoTable) - NEVER opens print dialogs!
 * - Direct CSV/Excel Export (with UTF-8 BOM for Excel compatibility)
 * - Complete reporting with full datasets, headers, KPI metrics, and summary footers
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CafeSettingsConfig, CafePayment, CafeBill, Invoice } from '../types';

/**
 * Trigger immediate browser download of any Blob
 */
export function triggerDirectDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    if (document.body.contains(anchor)) {
      document.body.removeChild(anchor);
    }
    URL.revokeObjectURL(url);
  }, 2500);
}

/**
 * Direct CSV download with UTF-8 BOM (so Excel displays ₹, accented characters, and formatting properly)
 */
export function downloadCsvFile(filename: string, rows: (string | number | null | undefined)[][]): void {
  const cleanFilename = filename.toLowerCase().endsWith('.csv') ? filename : `${filename}.csv`;
  const csvContent =
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDirectDownload(blob, cleanFilename);
}

/**
 * Direct PDF download from jsPDF instance without triggering window.print() or opening print preview
 */
export function downloadPdfDoc(doc: jsPDF, filename: string): void {
  const cleanFilename = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
  const blob = doc.output('blob');
  triggerDirectDownload(blob, cleanFilename);
}

// -----------------------------------------------------------------------------
// 1. PAYMENTS MODULE REPORT (PDF & CSV)
// -----------------------------------------------------------------------------

export interface PaymentsReportParams {
  payments: CafePayment[];
  pendingBills?: CafeBill[];
  settings?: CafeSettingsConfig | null;
  totalCollected: number;
  todaySuccessfulPayments: CafePayment[];
  pendingAmount: number;
  pendingBillsCount: number;
  cashPayments: CafePayment[];
  upiPayments: CafePayment[];
  cardPayments: CafePayment[];
  dateFilterLabel?: string;
}

export function exportPaymentsReportPdf(params: PaymentsReportParams): string {
  const {
    payments,
    pendingBills = [],
    settings,
    totalCollected,
    todaySuccessfulPayments,
    pendingAmount,
    pendingBillsCount,
    cashPayments,
    upiPayments,
    cardPayments,
    dateFilterLabel = 'All Time / Today',
  } = params;

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const timestamp = new Date().toLocaleString('en-IN');
  const cleanScope = (dateFilterLabel || 'All_Time').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Payments_Report_${cleanScope}_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;

  // Header Bar
  doc.setFillColor(193, 133, 83); // Brand warm amber
  doc.rect(0, 0, 210, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(brandName.toUpperCase(), 14, 11);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Official Payment Collections & Settlement Audit`, 210 - 14, 11, { align: 'right' });

  // Organization info
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Reconciliation & Transactions Ledger', 14, 26);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  const addressLine = [
    settings?.address || 'Cafe Premises',
    settings?.phone ? `Phone: ${settings.phone}` : '',
    (settings?.gst || settings?.gstNumber) ? `GSTIN: ${settings?.gst || settings?.gstNumber}` : '',
  ].filter(Boolean).join(' | ');
  doc.text(addressLine, 14, 32);
  const allRecordsCount = payments.length + pendingBills.length;
  doc.text(`Scope / Filter: ${dateFilterLabel}  |  Generated: ${timestamp}  |  Total Entries: ${allRecordsCount}`, 14, 37);

  // Executive KPI summary table
  const cashTotal = cashPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const upiTotal = upiPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const cardTotal = cardPayments.reduce((s, p) => s + (p.amount || 0), 0);

  autoTable(doc, {
    startY: 42,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42] },
    head: [['Total Collections (INR)', 'Settled Txns', 'Outstanding Due (INR)', 'Unsettled Bills', 'UPI Share', 'Cash Share']],
    body: [
      [
        `Rs. ${totalCollected.toFixed(2)}`,
        `${todaySuccessfulPayments.length} of ${allRecordsCount}`,
        `Rs. ${pendingAmount.toFixed(2)}`,
        `${pendingBillsCount} Bills`,
        `Rs. ${upiTotal.toFixed(2)} (${totalCollected > 0 ? ((upiTotal / totalCollected) * 100).toFixed(1) : 0}%)`,
        `Rs. ${cashTotal.toFixed(2)} (${totalCollected > 0 ? ((cashTotal / totalCollected) * 100).toFixed(1) : 0}%)`,
      ],
    ],
  });

  // Payment Tenders Breakdown
  const startTenderY = (doc as any).lastAutoTable.finalY + 6;
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Payment Tenders Breakdown', 14, startTenderY);

  autoTable(doc, {
    startY: startTenderY + 2,
    theme: 'striped',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    head: [['Tender Mode', 'Txns Count', 'Total Collected (INR)', 'Tender Share %']],
    body: [
      ['Cash', String(cashPayments.length), `Rs. ${cashTotal.toFixed(2)}`, `${totalCollected > 0 ? ((cashTotal / totalCollected) * 100).toFixed(1) : 0}%`],
      ['UPI / QR Code', String(upiPayments.length), `Rs. ${upiTotal.toFixed(2)}`, `${totalCollected > 0 ? ((upiTotal / totalCollected) * 100).toFixed(1) : 0}%`],
      ['Credit / Debit Card', String(cardPayments.length), `Rs. ${cardTotal.toFixed(2)}`, `${totalCollected > 0 ? ((cardTotal / totalCollected) * 100).toFixed(1) : 0}%`],
    ],
  });

  // Detailed Transactions Table (Settled Payments + Pending Bills)
  const startTransactionsY = (doc as any).lastAutoTable.finalY + 6;
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(`Transactions Ledger (${allRecordsCount} Records)`, 14, startTransactionsY);

  const settledRows = payments.map((p, idx) => [
    String(idx + 1),
    p.paymentId || p.billId || p.id || '-',
    p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-',
    p.orderNumber ? `#${p.orderNumber}` : '-',
    p.tableNumber ? `Table ${p.tableNumber}` : p.customerName || 'Counter',
    p.paymentMethod || 'UPI',
    `Rs. ${(p.amount || 0).toFixed(2)}`,
    p.status || 'PAID',
    p.transactionRef || p.notes || '-',
  ]);

  const pendingRows = pendingBills.map((b, idx) => [
    String(payments.length + idx + 1),
    b.billNumber || b.id || '-',
    b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-',
    b.orderNumber ? `#${b.orderNumber}` : (b.orderId ? `#${b.orderId}` : '-'),
    b.tableNumber ? `Table ${b.tableNumber}` : (b.customerName || 'Counter'),
    b.paymentMethod || 'PENDING',
    `Rs. ${(b.grandTotal || 0).toFixed(2)}`,
    'PENDING',
    b.notes || 'Unsettled / Pending Bill',
  ]);

  const tableBody = [...settledRows, ...pendingRows];

  autoTable(doc, {
    startY: startTransactionsY + 2,
    theme: 'grid',
    headStyles: { fillColor: [193, 133, 83], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 8 },
      6: { halign: 'right', fontStyle: 'bold' },
      7: { halign: 'center' },
    },
    head: [['#', 'Receipt / Bill ID', 'Date & Time', 'Order #', 'Table / Customer', 'Mode', 'Amount (INR)', 'Status', 'Ref / Notes']],
    body: tableBody.length > 0 ? tableBody : [['-', 'No billing or payment records found for this period', '', '', '', '', '', '', '']],
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 7) {
        const text = String(data.cell.raw || '');
        if (text.toUpperCase().includes('PENDING')) {
          data.cell.styles.textColor = [185, 28, 28]; // Red
          data.cell.styles.fontStyle = 'bold';
        } else if (text.toUpperCase().includes('SUCCESS') || text.toUpperCase().includes('PAID')) {
          data.cell.styles.textColor = [22, 101, 52]; // Green
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    didDrawPage: (data) => {
      // Footer on every page
      const pageCount = (doc as any).internal.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Ajalkar POS System • Confidential Accounting Document • Page ${data.pageNumber} of ${pageCount}`,
        14,
        290
      );
    },
  });

  downloadPdfDoc(doc, filename);
  return filename;
}

// -----------------------------------------------------------------------------
// 2. CAFE SALES & PERFORMANCE AUDIT REPORT (PDF & CSV)
// -----------------------------------------------------------------------------

export interface CafeAuditReportParams {
  settings?: CafeSettingsConfig | null;
  periodLabel: string;
  totalRevenue: number;
  totalOrdersCount: number;
  completedOrdersCount: number;
  averageOrderValue: number;
  totalTaxCollected: number;
  totalItemsSold: number;
  totalPeriodExpenses: number;
  netOperatingSurplus: number;
  paymentBreakdown: { list: { label: string; count: number; amount: number; percentage: number }[]; totalCollected: number };
  starItems: { name: string; category: string; quantity: number; revenue: number }[];
  expenses: { id: string; date: string; category: string; title: string; mode: string; amount: number }[];
  orders: any[];
}

export function exportCafeAuditReportPdf(params: CafeAuditReportParams): string {
  const {
    settings,
    periodLabel,
    totalRevenue,
    totalOrdersCount,
    completedOrdersCount,
    averageOrderValue,
    totalTaxCollected,
    totalItemsSold,
    totalPeriodExpenses,
    netOperatingSurplus,
    paymentBreakdown,
    starItems,
    expenses,
    orders,
  } = params;

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const timestamp = new Date().toLocaleString('en-IN');
  const filename = `Cafe_Audit_Report_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;

  // Header
  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, 210, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(brandName.toUpperCase(), 14, 11);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Comprehensive Cafe Sales & Performance Audit', 210 - 14, 11, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('Cafe Sales & Operations Audit Report', 14, 25);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Period Scope: ${periodLabel}  |  Generated At: ${timestamp}  |  GSTIN: ${settings?.gstNumber || settings?.gst || 'N/A'}`, 14, 31);

  // Financial summary
  autoTable(doc, {
    startY: 35,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [15, 23, 42] },
    head: [['Net Revenue', 'Total Orders', 'Settled Orders', 'AOV', 'GST Tax Collected', 'Operating Expenses', 'Net Balance']],
    body: [
      [
        `Rs. ${totalRevenue.toFixed(2)}`,
        String(totalOrdersCount),
        String(completedOrdersCount),
        `Rs. ${averageOrderValue.toFixed(2)}`,
        `Rs. ${totalTaxCollected.toFixed(2)}`,
        `Rs. ${totalPeriodExpenses.toFixed(2)}`,
        `Rs. ${netOperatingSurplus.toFixed(2)}`,
      ],
    ],
  });

  // Payment Breakdown & Top Items (Side-by-side or stacked)
  let curY = (doc as any).lastAutoTable.finalY + 6;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Payment Tender Breakdown', 14, curY);

  autoTable(doc, {
    startY: curY + 2,
    theme: 'striped',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5 },
    head: [['Method', 'Transactions Count', 'Amount (INR)', 'Share %']],
    body: paymentBreakdown.list.map((p) => [p.label, String(p.count), `Rs. ${p.amount.toFixed(2)}`, `${p.percentage}%`]),
  });

  curY = (doc as any).lastAutoTable.finalY + 6;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Top Selling Menu Items', 14, curY);

  autoTable(doc, {
    startY: curY + 2,
    theme: 'grid',
    headStyles: { fillColor: [193, 133, 83], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5 },
    columnStyles: {
      2: { halign: 'center' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Menu Item', 'Category', 'Units Dispensed', 'Revenue (INR)']],
    body: starItems.length > 0
      ? starItems.slice(0, 15).map((item) => [item.name, item.category, String(item.quantity), `Rs. ${item.revenue.toFixed(2)}`])
      : [['No items sold during this period', '', '', '']],
  });

  if (expenses.length > 0) {
    curY = (doc as any).lastAutoTable.finalY + 6;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(`Operating Expenses (${expenses.length} Records, Rs. ${totalPeriodExpenses.toFixed(2)})`, 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      theme: 'grid',
      headStyles: { fillColor: [220, 38, 38], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 5: { halign: 'right', fontStyle: 'bold' } },
      head: [['Voucher #', 'Date', 'Category', 'Description / Payee', 'Payment Mode', 'Amount (INR)']],
      body: expenses.map((e) => [e.id, e.date, e.category, e.title || '-', e.mode || 'Cash', `Rs. ${e.amount.toFixed(2)}`]),
    });
  }

  // Transactions ledger
  if (orders.length > 0) {
    curY = (doc as any).lastAutoTable.finalY + 6;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(`Order Transactions Ledger (${orders.length} Records)`, 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
      bodyStyles: { fontSize: 6.5 },
      columnStyles: { 5: { halign: 'right', fontStyle: 'bold' } },
      head: [['Order #', 'Date & Time', 'Table / Customer', 'Type', 'Items Count', 'Total (INR)', 'Payment Mode', 'Status']],
      body: orders.map((o) => [
        o.orderNumber || String(o.id || '-'),
        o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-',
        o.tableNumber ? `Table ${o.tableNumber}` : o.customerName || 'Takeaway',
        o.orderType || 'DINE_IN',
        String(Array.isArray(o.items) ? o.items.length : 1),
        `Rs. ${Number(o.totalAmount || o.grandTotal || 0).toFixed(2)}`,
        o.paymentMethod || 'UPI',
        o.status || 'COMPLETED',
      ]),
      didDrawPage: (data) => {
        const pageCount = (doc as any).internal.getNumberOfPages();
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Ajalkar POS Billing System • Confidential Audit • Page ${data.pageNumber} of ${pageCount}`,
          14,
          290
        );
      },
    });
  }

  downloadPdfDoc(doc, filename);
  return filename;
}

// -----------------------------------------------------------------------------
// 3. GST TAX COMPLIANCE REPORTS (PDF & CSV)
// -----------------------------------------------------------------------------

export type GstReportSectionId = 'sales' | 'purchases' | 'hsn' | 'gstr1' | 'gstr2b' | 'gstr3b';

export interface GstReportParams {
  tab: GstReportSectionId;
  data: any;
  settings?: CafeSettingsConfig | null;
  periodLabel: string;
}

export interface AllGstReportsParams {
  reports: Partial<Record<GstReportSectionId, any>>;
  settings?: CafeSettingsConfig | null;
  periodLabel: string;
}

const GST_SECTION_TITLES: Record<GstReportSectionId, string> = {
  sales: '1. Sales GST (Outward Supplies)',
  purchases: '2. Purchase GST (Inward / ITC)',
  hsn: '3. Table 12: HSN / SAC Summary',
  gstr1: '4. GSTR-1 Return Preparation',
  gstr2b: '5. GSTR-2B / ITC Reconciliation',
  gstr3b: '6. GSTR-3B Monthly Return Summary',
};

const drawGstPdfBanner = (
  doc: jsPDF,
  title: string,
  subtitle: string,
  settings: CafeSettingsConfig | null | undefined,
  periodLabel: string
): number => {
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const gstin = settings?.gstNumber || settings?.gst || '27ABCDE1234F1Z5';
  const timestamp = new Date().toLocaleString('en-IN');

  doc.setFillColor(51, 34, 24);
  doc.rect(0, 0, 210, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(brandName.toUpperCase(), 14, 11);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(subtitle, 210 - 14, 11, { align: 'right' });

  doc.setTextColor(51, 34, 24);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 25);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(123, 98, 82);
  doc.text(`GSTIN: ${gstin}  |  Period: ${periodLabel}  |  Generated: ${timestamp}`, 14, 31);

  return 37;
};

const appendGstSectionToPdf = (
  doc: jsPDF,
  tab: GstReportSectionId,
  data: any,
  startY: number,
  includeSectionHeading: boolean
): number => {
  let curY = startY;
  if (curY > 245) {
    doc.addPage();
    curY = 16;
  }

  if (includeSectionHeading) {
    doc.setFontSize(11.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(140, 91, 61);
    doc.text(GST_SECTION_TITLES[tab], 14, curY);
    curY += 4;
  }

  if (!data) {
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      bodyStyles: { fontSize: 8, textColor: [100, 116, 139] },
      body: [[`No data available for ${GST_SECTION_TITLES[tab]}.`]],
    });
    return ((doc as any).lastAutoTable?.finalY || curY + 10) + 8;
  }

  const headStyle = { fillColor: [250, 240, 228] as [number, number, number], textColor: [51, 34, 24] as [number, number, number], fontStyle: 'bold' as const, fontSize: 8 };
  const darkHeadStyle = { fillColor: [140, 91, 61] as [number, number, number], textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' as const, fontSize: 7 };

  if (tab === 'sales') {
    const taxable = Number(data.totalTaxableValue ?? data.totalTaxableAmount ?? 0);
    const totalGst = Number(data.totalGst ?? data.totalTaxAmount ?? 0);
    const invCount = Number(data.totalInvoices ?? data.invoiceCount ?? 0);
    const invTotal = Number(data.totalInvoiceValue ?? data.totalInvoiceAmount ?? 0);

    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: headStyle,
      bodyStyles: { fontSize: 8 },
      head: [['Taxable Sales', 'CGST', 'SGST', 'IGST', 'Total GST', 'Invoices', 'Invoice Total']],
      body: [[
        `Rs. ${taxable.toFixed(2)}`,
        `Rs. ${Number(data.totalCgst || 0).toFixed(2)}`,
        `Rs. ${Number(data.totalSgst || 0).toFixed(2)}`,
        `Rs. ${Number(data.totalIgst || 0).toFixed(2)}`,
        `Rs. ${totalGst.toFixed(2)}`,
        String(invCount),
        `Rs. ${invTotal.toFixed(2)}`,
      ]],
    });

    const invoices = Array.isArray(data.invoices) ? data.invoices : [];
    if (invoices.length > 0) {
      curY = (doc as any).lastAutoTable.finalY + 4;
      autoTable(doc, {
        startY: curY,
        theme: 'grid',
        headStyles: darkHeadStyle,
        bodyStyles: { fontSize: 6.5 },
        columnStyles: { 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right', fontStyle: 'bold' } },
        head: [['Invoice #', 'Date', 'Customer', 'GSTIN', 'Taxable (INR)', 'CGST+SGST', 'Invoice Total']],
        body: invoices.map((inv: any) => [
          inv.invoiceNumber || '-',
          inv.invoiceDate || '-',
          inv.customerName || 'Walk-in Guest',
          inv.customerGstin || '-',
          `Rs. ${Number(inv.taxableValue ?? inv.taxableAmount ?? 0).toFixed(2)}`,
          `Rs. ${(Number(inv.cgst || 0) + Number(inv.sgst || 0)).toFixed(2)}`,
          `Rs. ${Number(inv.invoiceTotal ?? inv.grandTotal ?? 0).toFixed(2)}`,
        ]),
      });
    }
  } else if (tab === 'purchases') {
    const taxable = Number(data.totalTaxableValue ?? data.totalTaxableAmount ?? 0);
    const totalGst = Number(data.totalGst ?? data.totalTax ?? 0);
    const invCount = Number(data.totalInvoices ?? 0);

    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: headStyle,
      bodyStyles: { fontSize: 8 },
      head: [['Taxable Purchases', 'Total GST', 'Eligible ITC', 'Ineligible ITC', 'Bills']],
      body: [[
        `Rs. ${taxable.toFixed(2)}`,
        `Rs. ${totalGst.toFixed(2)}`,
        `Rs. ${Number(data.totalEligibleItc || 0).toFixed(2)}`,
        `Rs. ${Number(data.totalIneligibleItc || 0).toFixed(2)}`,
        String(invCount),
      ]],
    });

    const invoices = Array.isArray(data.invoices) ? data.invoices : [];
    if (invoices.length > 0) {
      curY = (doc as any).lastAutoTable.finalY + 4;
      autoTable(doc, {
        startY: curY,
        theme: 'grid',
        headStyles: darkHeadStyle,
        bodyStyles: { fontSize: 6.5 },
        head: [['Invoice #', 'Date', 'Supplier', 'GSTIN', 'Taxable', 'Total Tax', 'ITC', '2B Status']],
        body: invoices.map((inv: any) => [
          inv.invoiceNumber || '-',
          inv.invoiceDate || '-',
          inv.supplierName || '-',
          inv.supplierGstin || '-',
          `Rs. ${Number(inv.taxableValue || 0).toFixed(2)}`,
          `Rs. ${Number(inv.totalGst || 0).toFixed(2)}`,
          inv.itcEligibility || '-',
          inv.gstr2bMatchStatus || '-',
        ]),
      });
    }
  } else if (tab === 'hsn') {
    const list = Array.isArray(data.rows) ? data.rows : (Array.isArray(data.items) ? data.items : []);
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: darkHeadStyle,
      bodyStyles: { fontSize: 7 },
      columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right', fontStyle: 'bold' } },
      head: [['HSN/SAC', 'Description', 'Qty', 'Taxable Val', 'CGST', 'SGST', 'Total Tax']],
      body: list.length > 0
        ? list.map((h: any) => [
            h.hsnCode || '996331',
            h.description || 'Restaurant Service',
            String(h.totalQuantity ?? h.quantity ?? 0),
            `Rs. ${Number(h.taxableValue || 0).toFixed(2)}`,
            `Rs. ${Number(h.cgstAmount ?? h.cgst ?? 0).toFixed(2)}`,
            `Rs. ${Number(h.sgstAmount ?? h.sgst ?? 0).toFixed(2)}`,
            `Rs. ${Number(h.totalTaxAmount ?? h.totalTax ?? 0).toFixed(2)}`,
          ])
        : [[
            '996331',
            'Restaurant Service',
            String(data.totalQuantity || 0),
            `Rs. ${Number(data.totalTaxableValue || 0).toFixed(2)}`,
            `Rs. ${Number(data.totalCgst || 0).toFixed(2)}`,
            `Rs. ${Number(data.totalSgst || 0).toFixed(2)}`,
            `Rs. ${Number(data.totalTax || 0).toFixed(2)}`,
          ]],
    });
  } else if (tab === 'gstr1') {
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: headStyle,
      bodyStyles: { fontSize: 7.5 },
      head: [['GSTR-1 Table', 'Metric / Count', 'Taxable Value', 'CGST', 'SGST', 'Total Tax']],
      body: [
        [
          'Table 4: B2B Invoices',
          `${data.b2bInvoiceCount || 0} Invoices`,
          `Rs. ${Number(data.b2bTaxableValue || 0).toFixed(2)}`,
          `Rs. ${Number(data.b2bCgst || 0).toFixed(2)}`,
          `Rs. ${Number(data.b2bSgst || 0).toFixed(2)}`,
          `Rs. ${Number(data.b2bTotalTax || 0).toFixed(2)}`,
        ],
        [
          'Table 7: B2C (Others)',
          `${data.b2csInvoiceCount || 0} Bills`,
          `Rs. ${Number(data.b2csTaxableValue || 0).toFixed(2)}`,
          `Rs. ${Number(data.b2csCgst || 0).toFixed(2)}`,
          `Rs. ${Number(data.b2csSgst || 0).toFixed(2)}`,
          `Rs. ${Number(data.b2csTotalTax || 0).toFixed(2)}`,
        ],
      ],
    });
    curY = (doc as any).lastAutoTable.finalY + 4;
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: darkHeadStyle,
      bodyStyles: { fontSize: 7.5 },
      head: [['Table 13: Prefix', 'From Serial', 'To Serial', 'Total Issued', 'Cancelled', 'Net Active']],
      body: [[
        data.documentPrefix || 'INV',
        data.fromSerial || '-',
        data.toSerial || '-',
        String(data.totalIssued ?? 0),
        String(data.cancelledCount ?? 0),
        String(data.netIssued ?? 0),
      ]],
    });
  } else if (tab === 'gstr2b') {
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: headStyle,
      bodyStyles: { fontSize: 7.5 },
      head: [['Matched', 'Mismatch', 'Missing in 2B', 'Books ITC', 'GSTR-2B ITC', 'Reconciled ITC', 'Variance']],
      body: [[
        String(data.matchedCount || 0),
        String(data.mismatchCount || 0),
        String(data.missingIn2bCount || 0),
        `Rs. ${Number(data.itcAvailableInBooks || 0).toFixed(2)}`,
        `Rs. ${Number(data.itcAvailableIn2B || 0).toFixed(2)}`,
        `Rs. ${Number(data.reconciledItcAmount || 0).toFixed(2)}`,
        `Rs. ${Number(data.differenceAmount || 0).toFixed(2)}`,
      ]],
    });
    const rows = Array.isArray(data.rows) ? data.rows : [];
    if (rows.length > 0) {
      curY = (doc as any).lastAutoTable.finalY + 4;
      autoTable(doc, {
        startY: curY,
        theme: 'grid',
        headStyles: darkHeadStyle,
        bodyStyles: { fontSize: 6.5 },
        head: [['Invoice #', 'Supplier', 'GSTIN', 'Books Taxable', 'Books ITC', '2B ITC', 'Status', 'ITC Action']],
        body: rows.map((row: any) => [
          row.invoiceNumber || '-',
          row.supplierName || '-',
          row.supplierGstin || '-',
          `Rs. ${Number(row.booksTaxable || 0).toFixed(2)}`,
          `Rs. ${Number(row.booksTotalTax || 0).toFixed(2)}`,
          `Rs. ${Number(row.gstr2bTotalTax || 0).toFixed(2)}`,
          row.matchStatus || '-',
          row.itcAction || '-',
        ]),
      });
    }
  } else if (tab === 'gstr3b') {
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: headStyle,
      bodyStyles: { fontSize: 8 },
      head: [['GSTR-3B Section', 'Particulars', 'Amount (INR)']],
      body: [
        ['Summary', 'Net Cash Tax Payable', `Rs. ${Number(data.netPayableTotal || 0).toFixed(2)}`],
        ['Summary', 'CGST Payable / SGST Payable', `Rs. ${Number(data.netPayableCgst || 0).toFixed(2)} / Rs. ${Number(data.netPayableSgst || 0).toFixed(2)}`],
        ['Table 3.1', 'Outward Taxable Value', `Rs. ${Number(data.outwardTaxableValue || 0).toFixed(2)}`],
        ['Table 3.1', 'Central Tax (CGST)', `Rs. ${Number(data.outwardCgst || 0).toFixed(2)}`],
        ['Table 3.1', 'State Tax (SGST)', `Rs. ${Number(data.outwardSgst || 0).toFixed(2)}`],
        ['Table 3.1', 'Integrated Tax (IGST)', `Rs. ${Number(data.outwardIgst || 0).toFixed(2)}`],
        ['Table 3.1', 'Total Outward Tax Liability', `Rs. ${Number(data.outwardTotalTax || 0).toFixed(2)}`],
        ['Table 4', 'Total ITC Available', `Rs. ${Number(data.itcAvailableTotal || 0).toFixed(2)}`],
        ['Table 4', 'Ineligible ITC (Sec 17(5))', `Rs. ${Number(data.itcIneligibleTotal || 0).toFixed(2)}`],
        ['Table 4', 'Net Eligible CGST / SGST', `Rs. ${Number(data.netItcCgst || 0).toFixed(2)} / Rs. ${Number(data.netItcSgst || 0).toFixed(2)}`],
        ['Table 4', 'Net ITC Available for Set-off', `Rs. ${Number(data.netItcTotal || 0).toFixed(2)}`],
      ],
    });
  }

  return ((doc as any).lastAutoTable?.finalY || curY + 20) + 10;
};

export function exportGstReportPdf(params: GstReportParams): string {
  const { tab, data, settings, periodLabel } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const filename = `GST_${tab.toUpperCase()}_Report_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
  const curY = drawGstPdfBanner(
    doc,
    GST_SECTION_TITLES[tab],
    `GST Compliance: ${tab.toUpperCase()}`,
    settings,
    periodLabel
  );
  appendGstSectionToPdf(doc, tab, data, curY, false);
  downloadPdfDoc(doc, filename);
  return filename;
}

export function exportAllGstReportsPdf(params: AllGstReportsParams): string {
  const { reports, settings, periodLabel } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const filename = `GST_ALL_OVER_Report_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
  let curY = drawGstPdfBanner(
    doc,
    'Complete GST Compliance & Reconciliation Report',
    'All GST Sections (Sales, Purchases, HSN, GSTR-1/2B/3B)',
    settings,
    periodLabel
  );

  const orderedSections: GstReportSectionId[] = ['sales', 'purchases', 'hsn', 'gstr1', 'gstr2b', 'gstr3b'];
  orderedSections.forEach((sec) => {
    curY = appendGstSectionToPdf(doc, sec, reports[sec], curY, true);
  });

  downloadPdfDoc(doc, filename);
  return filename;
}

// -----------------------------------------------------------------------------
// 4. DAY-END SHIFT CLOSE & Z-REPORT (PDF)
// -----------------------------------------------------------------------------

export interface ZReportParams {
  settings?: CafeSettingsConfig | null;
  shiftData: {
    shiftId?: string;
    register?: string;
    openedAt?: string;
    closedAt?: string;
    cashier?: string;
    openingCash?: number;
    closingCashActual?: number;
    cashSales?: number;
    upiSales?: number;
    cardSales?: number;
    totalGrossSales?: number;
    totalTax?: number;
    totalDiscount?: number;
    ordersCount?: number;
    dineInCount?: number;
    takeawayCount?: number;
    cancelledCount?: number;
  };
}

export function exportZReportPdf(params: ZReportParams): string {
  const { settings, shiftData } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const filename = `Z-Report_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;

  // Header
  doc.setFillColor(51, 65, 85);
  doc.rect(0, 0, 210, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(brandName.toUpperCase(), 14, 11);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('OFFICIAL DAY-END SHIFT CLOSE / Z-REPORT', 210 - 14, 11, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Daily Shift Close & Z-Report Settlement', 14, 26);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Register: ${shiftData.register || 'Main POS Register'} | Cashier: ${shiftData.cashier || 'Admin'} | Generated: ${new Date().toLocaleString('en-IN')}`,
    14,
    32
  );

  autoTable(doc, {
    startY: 38,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    head: [['Total Gross Sales', 'Net Sales', 'Tax Collected (5%)', 'Total Discounts', 'Total Orders Settled']],
    body: [[
      `Rs. ${(shiftData.totalGrossSales || 0).toFixed(2)}`,
      `Rs. ${((shiftData.totalGrossSales || 0) - (shiftData.totalTax || 0)).toFixed(2)}`,
      `Rs. ${(shiftData.totalTax || 0).toFixed(2)}`,
      `Rs. ${(shiftData.totalDiscount || 0).toFixed(2)}`,
      String(shiftData.ordersCount || 0),
    ]],
  });

  const curY = (doc as any).lastAutoTable.finalY + 6;
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Cash Drawer & Tender Reconciliation', 14, curY);

  autoTable(doc, {
    startY: curY + 2,
    theme: 'striped',
    headStyles: { fillColor: [193, 133, 83], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    head: [['Tender / Source', 'Expected Amount (INR)', 'Actual Amount (INR)', 'Variance']],
    body: [
      ['Opening Floating Cash', `Rs. ${(shiftData.openingCash || 0).toFixed(2)}`, `Rs. ${(shiftData.openingCash || 0).toFixed(2)}`, 'Rs. 0.00'],
      ['Cash Sales Collected', `Rs. ${(shiftData.cashSales || 0).toFixed(2)}`, `Rs. ${(shiftData.cashSales || 0).toFixed(2)}`, 'Rs. 0.00'],
      ['Total Cash in Drawer', `Rs. ${((shiftData.openingCash || 0) + (shiftData.cashSales || 0)).toFixed(2)}`, `Rs. ${(shiftData.closingCashActual || ((shiftData.openingCash || 0) + (shiftData.cashSales || 0))).toFixed(2)}`, 'Rs. 0.00'],
      ['UPI / QR Code Settlements', `Rs. ${(shiftData.upiSales || 0).toFixed(2)}`, `Rs. ${(shiftData.upiSales || 0).toFixed(2)}`, 'Rs. 0.00'],
      ['Credit / Debit Card Settlements', `Rs. ${(shiftData.cardSales || 0).toFixed(2)}`, `Rs. ${(shiftData.cardSales || 0).toFixed(2)}`, 'Rs. 0.00'],
    ],
  });

  downloadPdfDoc(doc, filename);
  return filename;
}

// -----------------------------------------------------------------------------
// 5. GENERIC TABLE PDF & CSV (FOR ANY MODULE)
// -----------------------------------------------------------------------------

export interface GenericTablePdfParams {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
  settings?: CafeSettingsConfig | null;
  orientation?: 'portrait' | 'landscape';
}

export function exportGenericTablePdf(params: GenericTablePdfParams): string {
  const { title, subtitle, headers, rows, filename, settings, orientation = 'portrait' } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation });
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const cleanFilename = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
  const pageWidth = orientation === 'landscape' ? 297 : 210;

  // Header Bar
  doc.setFillColor(193, 133, 83);
  doc.rect(0, 0, pageWidth, 15, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text(brandName.toUpperCase(), 14, 10.5);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Official Audit Document`, pageWidth - 14, 10.5, { align: 'right' });

  // Title & Subtitle
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 25);

  if (subtitle) {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`${subtitle}  |  Generated: ${new Date().toLocaleString('en-IN')}`, 14, 31);
  }

  const startY = subtitle ? 36 : 30;

  autoTable(doc, {
    startY,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: [15, 23, 42] },
    head: [headers],
    body: rows.length > 0 ? rows : [['No records available', ...Array(headers.length - 1).fill('')]],
    didDrawPage: (data) => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Ajalkar POS Billing • Page ${data.pageNumber} of ${pageCount}`,
        14,
        orientation === 'landscape' ? 200 : 290
      );
    },
  });

  downloadPdfDoc(doc, cleanFilename);
  return cleanFilename;
}

// -----------------------------------------------------------------------------
// 6. MULTI-BRANCH OWNER REPORTS (PDF)
// -----------------------------------------------------------------------------

export interface OwnerReportPdfParams {
  scopeLabel: string;
  periodLabel: string;
  reportData: any;
  branchName?: string;
  branchInfo?: any;
  branchExpenseBreakdown?: Array<{ branchId?: number | string; branchName: string; city?: string; total: number; count: number }>;
}

export function exportOwnerReportPdf(params: OwnerReportPdfParams): string {
  const { scopeLabel, periodLabel, reportData, branchName, branchInfo, branchExpenseBreakdown } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const filename = `${(branchName || 'All_Branches').replace(/[^a-zA-Z0-9]/g, '_')}_Consolidated_Report_${Date.now()}.pdf`;

  const fmtRs = (v: any) => `Rs. ${Math.round(Number(v) || 0).toLocaleString('en-IN')}`;
  const getLastY = () => Number((doc as any).lastAutoTable?.finalY || 36);
  const ensureSpace = (curY: number, neededMm = 28): number => {
    if (curY + neededMm > 276) {
      doc.addPage();
      return 16;
    }
    return curY;
  };
  const drawSectionHeading = (title: string, afterPrevY: number, neededMm = 28): number => {
    const startY = ensureSpace(afterPrevY + 6, neededMm);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(title, 14, startY);
    return startY + 2;
  };

  // Header Bar
  doc.setFillColor(217, 119, 6); // Brand amber/copper
  doc.rect(0, 0, 210, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('AJALKAR SPECIALTY CAFE & ROASTERY', 14, 11);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Central Command Multi-Branch Audit', 210 - 14, 11, { align: 'right' });

  // Title
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`Multi-Branch Complete Report - ${scopeLabel}`, 14, 24);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Period Scope: ${periodLabel}  |  Generated: ${new Date().toLocaleString('en-IN')}`, 14, 30);

  let nextTableY = 34;

  // Outlet Metadata Banner when scoped to a single branch
  if (branchInfo) {
    autoTable(doc, {
      startY: nextTableY,
      theme: 'grid',
      headStyles: { fillColor: [248, 250, 252], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7.5 },
      head: [['Outlet Name', 'Code', 'Location', 'Manager', 'Phone', 'Status']],
      body: [[
        branchInfo.branchName || branchName || '-',
        branchInfo.branchCode || 'N/A',
        `${branchInfo.city || 'Pune'}, ${branchInfo.state || 'Maharashtra'}`,
        branchInfo.managerName || 'General Manager',
        branchInfo.phone || 'N/A',
        branchInfo.status || 'ACTIVE',
      ]],
    });
    nextTableY = getLastY() + 4;
  }

  const totalGrossSales = Number(reportData.totalGrossSales || 0);
  const totalOrders = Number(reportData.totalOrders || 0);
  const totalItems = Number(reportData.totalItemsDispensed || 0);
  const aov = Number(reportData.avgOrderValue ?? reportData.aov ?? 0);
  const totalDiscounts = Number(reportData.totalDiscounts || 0);
  const taxableTurnover = Number(reportData.taxableTurnover ?? Math.max(0, totalGrossSales - totalDiscounts));
  const totalTax = Number(reportData.totalTax || 0);
  const cgst = Number(reportData.cgst ?? totalTax / 2);
  const sgst = Number(reportData.sgst ?? totalTax / 2);
  const netRevenue = Number(reportData.netRevenue ?? totalGrossSales);
  const totalOperatingExpenses = Number(reportData.totalOperatingExpenses || 0);
  const netSurplus = Number(reportData.netOperatingSurplus ?? reportData.netSurplus ?? Math.max(0, totalGrossSales - totalOperatingExpenses));
  const expenseRatio = totalGrossSales > 0 ? ((totalOperatingExpenses / totalGrossSales) * 100).toFixed(1) : '0.0';

  // 1. Executive KPI Summary
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('1. Executive Financial & Operational Summary', 14, nextTableY);

  autoTable(doc, {
    startY: nextTableY + 2,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5, fontStyle: 'bold' },
    head: [['Gross Sales', 'Bills / Orders', 'Items Sold', 'Avg Ticket (AOV)', 'Discounts', 'GST Tax (5%)', 'Expenses', 'Net Surplus']],
    body: [[
      fmtRs(totalGrossSales),
      String(totalOrders),
      String(totalItems),
      fmtRs(aov),
      fmtRs(totalDiscounts),
      fmtRs(totalTax),
      fmtRs(totalOperatingExpenses),
      fmtRs(netSurplus),
    ]],
  });

  // 2. Consolidated Revenue Register
  let startY = drawSectionHeading('2. Consolidated Revenue & Surplus Register', getLastY(), 36);
  autoTable(doc, {
    startY,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    head: [['Particulars', 'Amount / Value']],
    body: [
      ['Gross Sales Turnover', fmtRs(totalGrossSales)],
      ['Less: Promo Discounts & Coupons', `- ${fmtRs(totalDiscounts)}`],
      ['Net Taxable Turnover', fmtRs(taxableTurnover)],
      ['Central GST (CGST @ 2.5%)', `+ ${fmtRs(cgst)}`],
      ['State GST (SGST @ 2.5%)', `+ ${fmtRs(sgst)}`],
      ['Net Total Billed to Customers', fmtRs(netRevenue)],
      ['Less: Total Operating Expenses', `- ${fmtRs(totalOperatingExpenses)}`],
      ['Net Operating Surplus', fmtRs(netSurplus)],
      ['Operating Expense Ratio', `${expenseRatio}%`],
    ],
  });

  // 3. GST & Tax Liability Register
  startY = drawSectionHeading('3. Consolidated GST & Tax Liability Register (SAC: 996331)', getLastY(), 30);
  autoTable(doc, {
    startY,
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5 },
    columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right' }, 3: { halign: 'right', fontStyle: 'bold' } },
    head: [['Tax Component', 'Applicable Rate', 'Taxable Base Turnover', 'Tax Liability (INR)']],
    body: [
      ['Central GST (CGST)', '2.50%', fmtRs(taxableTurnover), fmtRs(cgst)],
      ['State GST (SGST)', '2.50%', fmtRs(taxableTurnover), fmtRs(sgst)],
      ['Total Tax Liability (CGST + SGST)', '5.00% Combined', fmtRs(taxableTurnover), fmtRs(totalTax)],
    ],
  });

  // 4. Branch-wise Performance Ranking & Comparison
  const branchRows = Array.isArray(reportData.branchComparison)
    ? reportData.branchComparison
    : Array.isArray(reportData.branches)
      ? reportData.branches
      : [];
  if (branchRows.length > 0) {
    startY = drawSectionHeading('4. Multi-Branch Comparative Performance', getLastY(), 30);
    autoTable(doc, {
      startY,
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 3: { halign: 'center' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'center' } },
      head: [['Branch Outlet', 'Code', 'City', 'Orders', 'Gross Sales (INR)', 'AOV (INR)', 'Share %', 'Status']],
      body: branchRows.map((b: any) => [
        b.name || b.branchName || '-',
        b.code || b.branchCode || '-',
        b.city || 'Pune',
        String(b.orders ?? b.count ?? 0),
        fmtRs(b.sales ?? b.total ?? 0),
        fmtRs(b.aov ?? 0),
        `${b.share ?? 0}%`,
        b.status || 'ACTIVE',
      ]),
    });
  }

  // 5. Order Channels Distribution
  const channelRows = Array.isArray(reportData.channels) ? reportData.channels : [];
  if (channelRows.length > 0) {
    startY = drawSectionHeading('5. Order Channels Velocity Distribution', getLastY(), 28);
    autoTable(doc, {
      startY,
      theme: 'grid',
      headStyles: { fillColor: [107, 62, 38], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7.5 },
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right' }, 3: { halign: 'center' } },
      head: [['Order Channel', 'Orders Count', 'Turnover (INR)', 'Share %']],
      body: channelRows.map((ch: any) => [
        ch.channel || '-',
        String(ch.orders ?? 0),
        fmtRs(ch.amount ?? 0),
        `${ch.share ?? 0}%`,
      ]),
    });
  }

  // 6. Payment Tender Reconciliation
  const paymentRows = Array.isArray(reportData.payments) ? reportData.payments : [];
  startY = drawSectionHeading('6. Consolidated Payment Tender & Reconciliation', getLastY(), 28);
  autoTable(doc, {
    startY,
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5 },
    columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right', fontStyle: 'bold' }, 3: { halign: 'center' } },
    head: [['Payment Mode / Tender', 'Transactions', 'Settled Volume (INR)', 'Share %']],
    body: paymentRows.length > 0
      ? paymentRows.map((p: any) => [
          p.mode || p.name || '-',
          String(p.count ?? 0),
          fmtRs(p.amount ?? 0),
          `${p.share ?? 0}%`,
        ])
      : [['No payment transactions recorded in selected period', '-', '-', '-']],
  });

  // 7. Hourly Sales Velocity & Rush Distribution
  const hourlyRows = Array.isArray(reportData.hourly) && reportData.hourly.length > 0
    ? reportData.hourly
    : [
        { label: '08:00 - 11:00', slotTitle: 'Breakfast Rush', amount: 0, orders: 0, peak: false },
        { label: '11:00 - 14:00', slotTitle: 'Lunch Peak', amount: totalGrossSales, orders: totalOrders, peak: totalOrders > 0 },
        { label: '14:00 - 17:00', slotTitle: 'Afternoon Tea', amount: 0, orders: 0, peak: false },
        { label: '17:00 - 20:00', slotTitle: 'Evening Bistro', amount: 0, orders: 0, peak: false },
        { label: '20:00 - 23:00', slotTitle: 'Dinner / Late', amount: 0, orders: 0, peak: false },
      ];
  startY = drawSectionHeading('7. Hourly Sales Velocity & Peak Rush Distribution', getLastY(), 30);
  autoTable(doc, {
    startY,
    theme: 'grid',
    headStyles: { fillColor: [184, 111, 67], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5 },
    columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right', fontStyle: 'bold' }, 4: { halign: 'center' } },
    head: [['Time Window', 'Dining Shift', 'Orders', 'Sales Volume (INR)', 'Peak Status']],
    body: hourlyRows.map((h: any) => [
      h.label || '-',
      h.slotTitle || '-',
      String(h.orders ?? 0),
      fmtRs(h.amount ?? 0),
      h.peak ? 'PEAK' : '-',
    ]),
  });

  // 8. Top Selling Star Menu Items
  const starItems = Array.isArray(reportData.starItems) ? reportData.starItems : [];
  startY = drawSectionHeading('8. Top Selling Menu Items Across Chain', getLastY(), 28);
  autoTable(doc, {
    startY,
    theme: 'grid',
    headStyles: { fillColor: [217, 119, 6], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    bodyStyles: { fontSize: 7 },
    columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' }, 4: { halign: 'right', fontStyle: 'bold' } },
    head: [['Menu Item', 'Category', 'Units Sold', 'Avg Price (INR)', 'Total Revenue (INR)']],
    body: starItems.length > 0
      ? starItems.map((item: any) => [
          item.name || '-',
          item.category || '-',
          String(item.units ?? 0),
          fmtRs(item.price ?? 0),
          fmtRs(item.revenue ?? 0),
        ])
      : [['No menu items sold in selected period', '-', '0', 'Rs. 0', 'Rs. 0']],
  });

  // 9. Branch-wise Operating Expense Breakdown
  if (Array.isArray(branchExpenseBreakdown) && branchExpenseBreakdown.length > 0) {
    startY = drawSectionHeading('9. Branch-wise Operating Expense Breakdown', getLastY(), 28);
    autoTable(doc, {
      startY,
      theme: 'grid',
      headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right', fontStyle: 'bold' } },
      head: [['Outlet Name', 'Location', 'Vouchers Logged', 'Total Expenses (INR)']],
      body: branchExpenseBreakdown.map((b) => [
        b.branchName || '-',
        b.city || 'Pune',
        String(b.count ?? 0),
        fmtRs(b.total ?? 0),
      ]),
    });
  }

  // 10. Complete Operating Expenses Ledger (all records, untruncated)
  const expensesList = Array.isArray(reportData.expensesList) ? reportData.expensesList : [];
  startY = drawSectionHeading(`Operating Expenses Voucher Ledger (${expensesList.length} records)`, getLastY(), 28);
  autoTable(doc, {
    startY,
    theme: 'grid',
    headStyles: { fillColor: [220, 38, 38], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
    bodyStyles: { fontSize: 6.5 },
    columnStyles: { 6: { halign: 'right', fontStyle: 'bold' } },
    head: [['Voucher #', 'Date', 'Branch', 'Category', 'Description / Payee', 'Mode', 'Amount (INR)']],
    body: expensesList.length > 0
      ? expensesList.map((e: any) => [
          e.id || '-',
          e.date || '-',
          e.branch || 'Outlet',
          e.cat || e.category || 'General',
          e.title || e.vendor || '-',
          e.mode || 'Cash',
          fmtRs(e.amt ?? 0),
        ])
      : [['-', '-', '-', '-', 'No operating expense vouchers recorded in this period', '-', 'Rs. 0']],
  });

  // Stamp footer on every page
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `AJALKAR Central Command Multi-Branch Audit  |  ${scopeLabel}  |  Page ${p} of ${pageCount}`,
      14,
      290
    );
  }

  downloadPdfDoc(doc, filename);
  return filename;
}

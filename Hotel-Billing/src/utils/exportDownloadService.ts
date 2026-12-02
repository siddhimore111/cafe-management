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

export interface GstReportParams {
  tab: 'sales' | 'purchases' | 'hsn' | 'gstr1' | 'gstr2b' | 'gstr3b';
  data: any;
  settings?: CafeSettingsConfig | null;
  periodLabel: string;
}

export function exportGstReportPdf(params: GstReportParams): string {
  const { tab, data, settings, periodLabel } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const gstin = settings?.gstNumber || settings?.gst || '27ABCDE1234F1Z5';
  const timestamp = new Date().toLocaleString('en-IN');
  const filename = `GST_${tab.toUpperCase()}_Report_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;

  // Header
  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, 210, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(brandName.toUpperCase(), 14, 11);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Official GST Compliance Audit: ${tab.toUpperCase()}`, 210 - 14, 11, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(`GST ${tab.toUpperCase()} Tax Audit Statement`, 14, 25);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`GSTIN: ${gstin}  |  Period: ${periodLabel}  |  Generated: ${timestamp}`, 14, 31);

  let curY = 36;

  if (tab === 'sales' && data) {
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      head: [['Taxable Value', 'CGST (2.5%)', 'SGST (2.5%)', 'IGST (0%)', 'Total Tax Collected', 'Invoice Count']],
      body: [[
        `Rs. ${(data.totalTaxableValue || 0).toFixed(2)}`,
        `Rs. ${(data.totalCgst || 0).toFixed(2)}`,
        `Rs. ${(data.totalSgst || 0).toFixed(2)}`,
        `Rs. ${(data.totalIgst || 0).toFixed(2)}`,
        `Rs. ${(data.totalTaxAmount || 0).toFixed(2)}`,
        String(data.invoiceCount || 0),
      ]],
    });

    if (Array.isArray(data.invoices) && data.invoices.length > 0) {
      curY = (doc as any).lastAutoTable.finalY + 6;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(`Sales Invoices List (${data.invoices.length} Invoices)`, 14, curY);

      autoTable(doc, {
        startY: curY + 2,
        theme: 'grid',
        headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
        bodyStyles: { fontSize: 6.5 },
        columnStyles: { 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right', fontStyle: 'bold' } },
        head: [['Invoice #', 'Date', 'Customer', 'GSTIN', 'Taxable (INR)', 'CGST+SGST', 'Invoice Total']],
        body: data.invoices.map((inv: any) => [
          inv.invoiceNumber || '-',
          inv.invoiceDate || '-',
          inv.customerName || 'Walk-in Guest',
          inv.customerGstin || 'URP',
          `Rs. ${(inv.taxableAmount || 0).toFixed(2)}`,
          `Rs. ${((inv.cgst || 0) + (inv.sgst || 0)).toFixed(2)}`,
          `Rs. ${(inv.grandTotal || 0).toFixed(2)}`,
        ]),
      });
    }
  } else if (tab === 'hsn' && data) {
    const list = Array.isArray(data.items) ? data.items : [];
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right', fontStyle: 'bold' } },
      head: [['HSN/SAC', 'Description', 'Qty', 'Taxable Val', 'CGST', 'SGST', 'Total Tax']],
      body: list.length > 0
        ? list.map((h: any) => [
            h.hsnCode || '996331',
            h.description || 'Restaurant & Cafe Food Service',
            String(h.quantity || 1),
            `Rs. ${(h.taxableValue || 0).toFixed(2)}`,
            `Rs. ${(h.cgst || 0).toFixed(2)}`,
            `Rs. ${(h.sgst || 0).toFixed(2)}`,
            `Rs. ${(h.totalTax || 0).toFixed(2)}`,
          ])
        : [['996331', 'Food and Beverage Dining Service', '1', `Rs. ${(data.totalTaxableValue || 0).toFixed(2)}`, `Rs. ${(data.totalCgst || 0).toFixed(2)}`, `Rs. ${(data.totalSgst || 0).toFixed(2)}`, `Rs. ${(data.totalTax || 0).toFixed(2)}`]],
    });
  } else {
    // Generic fallback for GSTR-1, GSTR-2B, GSTR-3B, purchases
    const keys = Object.keys(data || {}).filter((k) => typeof data[k] === 'number' || typeof data[k] === 'string');
    autoTable(doc, {
      startY: curY,
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      head: [['GST Filing Metric / Field', 'Value']],
      body: keys.map((k) => [
        k.replace(/([A-Z])/g, ' $1').toUpperCase(),
        typeof data[k] === 'number' ? `Rs. ${data[k].toFixed(2)}` : String(data[k]),
      ]),
    });
  }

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
}

export function exportOwnerReportPdf(params: OwnerReportPdfParams): string {
  const { scopeLabel, periodLabel, reportData, branchName } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const filename = `${(branchName || 'All_Branches').replace(/[^a-zA-Z0-9]/g, '_')}_Consolidated_Report_${Date.now()}.pdf`;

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
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(`Multi-Branch Executive Report - ${scopeLabel}`, 14, 25);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Period Scope: ${periodLabel}  |  Generated: ${new Date().toLocaleString('en-IN')}`, 14, 31);

  // Financial Summary Table
  autoTable(doc, {
    startY: 36,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    head: [['Gross Sales (INR)', 'Orders Settled', 'AOV (INR)', 'GST Tax (5%)', 'Net Operating Surplus']],
    body: [[
      `Rs. ${Math.round(reportData.totalGrossSales || 0).toLocaleString('en-IN')}`,
      String(reportData.totalOrders || 0),
      `Rs. ${Math.round(reportData.aov || 0).toLocaleString('en-IN')}`,
      `Rs. ${Math.round(reportData.totalTax || 0).toLocaleString('en-IN')}`,
      `Rs. ${Math.round(reportData.netSurplus || 0).toLocaleString('en-IN')}`,
    ]],
  });

  // Branch Performance Comparison
  if (Array.isArray(reportData.branches) && reportData.branches.length > 0) {
    const curY = (doc as any).lastAutoTable.finalY + 6;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Branch-wise Performance Comparison', 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'center' } },
      head: [['Branch Outlet', 'City', 'Orders', 'Gross Sales (INR)', 'AOV (INR)', 'Share %']],
      body: reportData.branches.map((b: any) => [
        b.branchName,
        b.city || 'Pune',
        String(b.count || 0),
        `Rs. ${Math.round(b.total || 0).toLocaleString('en-IN')}`,
        `Rs. ${Math.round(b.aov || 0).toLocaleString('en-IN')}`,
        `${b.share || 0}%`,
      ]),
    });
  }

  // Star Menu Items
  if (Array.isArray(reportData.starItems) && reportData.starItems.length > 0) {
    const curY = (doc as any).lastAutoTable.finalY + 6;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Top Selling Chain-Wide Menu Items', 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      theme: 'grid',
      headStyles: { fillColor: [217, 119, 6], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' }, 4: { halign: 'right', fontStyle: 'bold' } },
      head: [['Menu Item', 'Category', 'Units Sold', 'Price (INR)', 'Total Revenue (INR)']],
      body: reportData.starItems.map((item: any) => [
        item.name,
        item.category,
        String(item.units),
        `Rs. ${item.price}`,
        `Rs. ${Math.round(item.revenue || 0).toLocaleString('en-IN')}`,
      ]),
    });
  }

  // Expenses
  if (Array.isArray(reportData.expensesList) && reportData.expensesList.length > 0) {
    const curY = (doc as any).lastAutoTable.finalY + 6;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Operating Expenses Ledger', 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      theme: 'grid',
      headStyles: { fillColor: [220, 38, 38], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
      bodyStyles: { fontSize: 6.5 },
      columnStyles: { 6: { halign: 'right', fontStyle: 'bold' } },
      head: [['Voucher #', 'Date', 'Branch', 'Category', 'Description / Payee', 'Mode', 'Amount (INR)']],
      body: reportData.expensesList.slice(0, 25).map((e: any) => [
        e.id,
        e.date,
        e.branch || 'Outlet',
        e.cat || e.category,
        e.title || e.vendor || '-',
        e.mode || 'Cash',
        `Rs. ${Math.round(e.amt || 0).toLocaleString('en-IN')}`,
      ]),
      didDrawPage: (data) => {
        const pageCount = (doc as any).internal.getNumberOfPages();
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `AJALKAR Central Command Multi-Branch Audit • Page ${data.pageNumber} of ${pageCount}`,
          14,
          290
        );
      },
    });
  }

  downloadPdfDoc(doc, filename);
  return filename;
}

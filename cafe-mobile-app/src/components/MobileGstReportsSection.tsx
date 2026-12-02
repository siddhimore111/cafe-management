import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Print from 'expo-print';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import {
  Gstr1PreparationReport,
  Gstr2bReconciliationReport,
  Gstr3bSummaryReport,
  HsnSummaryReport,
  PurchaseGstReport,
  SalesGstReport,
} from '../types';
import { reportsService } from '../services/cafeApi';
import { toast } from '../services/cafeToastService';
import { downloadOrShareCsv } from '../utils/fileExportUtils';
import { useCafeLanguage } from '../utils/useCafeLanguage';

export type GstReportSectionKey =
  | 'sales'
  | 'purchases'
  | 'hsn'
  | 'gstr1'
  | 'gstr2b'
  | 'gstr3b';

export type GstDateFilter =
  | 'Today'
  | 'Yesterday'
  | 'Last 7 Days'
  | 'This Month'
  | 'Custom Range';

interface GstSectionOption {
  key: GstReportSectionKey;
  label: string;
  subtitle: string;
  icon: keyof typeof Feather.glyphMap;
}

const GST_SECTION_OPTIONS: GstSectionOption[] = [
  {
    key: 'sales',
    label: '1. Sales GST (Outward)',
    subtitle: 'Taxable sales & tax invoices',
    icon: 'trending-up',
  },
  {
    key: 'purchases',
    label: '2. Purchase GST (Inward / ITC)',
    subtitle: 'Inward supplies & ITC eligibility',
    icon: 'shopping-bag',
  },
  {
    key: 'hsn',
    label: '3. HSN/SAC Summary',
    subtitle: 'Table 12 outward HSN breakdown',
    icon: 'layers',
  },
  {
    key: 'gstr1',
    label: '4. GSTR-1 Preparation',
    subtitle: 'Table 4 B2B, Table 7 B2C & docs',
    icon: 'file-text',
  },
  {
    key: 'gstr2b',
    label: '5. GSTR-2B / ITC Reconciliation',
    subtitle: 'Books vs GSTR-2B audit',
    icon: 'check-square',
  },
  {
    key: 'gstr3b',
    label: '6. GSTR-3B Summary',
    subtitle: 'Outward tax, ITC & net payable',
    icon: 'pie-chart',
  },
];

export interface MobileGstReportsSectionProps {
  businessId: number;
  dateFilter: GstDateFilter;
  periodLabel: string;
  customStartDate?: string;
  customEndDate?: string;
  refreshSignal?: number;
}

const formatLocalIsoDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getEffectiveDateRange = (
  filter: GstDateFilter,
  customStartDate?: string,
  customEndDate?: string
): { startDate: string; endDate: string } => {
  const now = new Date();
  const todayIso = formatLocalIsoDate(now);

  if (filter === 'Yesterday') {
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const yIso = formatLocalIsoDate(yest);
    return { startDate: yIso, endDate: yIso };
  }
  if (filter === 'Last 7 Days') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return { startDate: formatLocalIsoDate(start), endDate: todayIso };
  }
  if (filter === 'This Month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: formatLocalIsoDate(first), endDate: todayIso };
  }
  if (filter === 'Custom Range') {
    const isIso = (val?: string) => Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
    return {
      startDate: isIso(customStartDate) ? (customStartDate as string) : todayIso,
      endDate: isIso(customEndDate) ? (customEndDate as string) : todayIso,
    };
  }
  return { startDate: todayIso, endDate: todayIso };
};

const formatRupee = (val?: number | null): string => `₹${Number(val || 0).toFixed(2)}`;

const getBadgeTone = (status: string) => {
  const s = (status || '').toUpperCase();
  if (s === 'MATCHED' || s === 'ELIGIBLE' || s === 'PAID') {
    return { bg: '#EDF5EE', border: '#CCE6D1', text: '#218653' };
  }
  if (s === 'MISMATCH' || s === 'PENDING') {
    return { bg: '#FEF3C7', border: '#FDE68A', text: '#B45309' };
  }
  if (s.includes('MISSING') || s.includes('NOT_IN') || s.includes('INELIGIBLE') || s === 'CANCELLED') {
    return { bg: '#FDF0EE', border: '#F8CAC4', text: '#C74646' };
  }
  return { bg: COLORS.subtle, border: COLORS.border, text: COLORS.secondary };
};

const escapeHtml = (val: any): string =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const buildGstCsvSectionBody = (
  section: GstReportSectionKey,
  periodLabel: string,
  payload: any
): string => {
  let csv = '';
  if (section === 'sales' && payload) {
    csv += 'Invoice Number,Invoice Date,Customer,GSTIN,Order Type,Taxable Value,GST Rate,CGST,SGST,IGST,Total GST,Total Invoice\n';
    (payload.invoices || []).forEach((inv: any) => {
      csv += `"${inv.invoiceNumber || ''}","${inv.invoiceDate || ''}","${inv.customerName || 'Walk-in'}","${inv.customerGstin || '-'}","${inv.orderType || ''}",${inv.taxableValue || 0},${inv.gstRate || 0}%,${inv.cgst || 0},${inv.sgst || 0},${inv.igst || 0},${inv.totalGst || 0},${inv.invoiceTotal || 0}\n`;
    });
  } else if (section === 'purchases' && payload) {
    csv += 'Invoice Number,Invoice Date,Supplier,Supplier GSTIN,Taxable Value,Tax Rate,CGST,SGST,IGST,Total GST,Invoice Total,ITC Eligibility,2B Match Status\n';
    (payload.invoices || []).forEach((inv: any) => {
      csv += `"${inv.invoiceNumber || ''}","${inv.invoiceDate || ''}","${inv.supplierName || ''}","${inv.supplierGstin || '-'}",${inv.taxableValue || 0},${inv.taxRate || 0}%,${inv.cgst || 0},${inv.sgst || 0},${inv.igst || 0},${inv.totalGst || 0},${inv.invoiceTotal || 0},"${inv.itcEligibility || ''}","${inv.gstr2bMatchStatus || ''}"\n`;
    });
  } else if (section === 'hsn' && payload) {
    csv += 'HSN/SAC Code,Description,UQC,Total Qty,Total Value,Taxable Value,Tax Rate,CGST,SGST,IGST,Total Tax\n';
    (payload.rows || payload.items || []).forEach((row: any) => {
      csv += `"${row.hsnCode || ''}","${row.description || ''}","${row.uqc || 'NOS'}",${row.totalQuantity || 0},${row.totalValue || 0},${row.taxableValue || 0},${row.taxRate || 0}%,${row.cgstAmount || 0},${row.sgstAmount || 0},${row.igstAmount || 0},${row.totalTaxAmount || 0}\n`;
    });
  } else if (section === 'gstr1' && payload) {
    csv += 'GSTR-1 Section,Metric,Value\n';
    csv += `"Return Period","Period","${payload.returnPeriod || periodLabel}"\n`;
    csv += `"Table 4: B2B Invoices","Invoice Count",${payload.b2bInvoiceCount || 0}\n`;
    csv += `"Table 4: B2B Invoices","Taxable Value",${payload.b2bTaxableValue || 0}\n`;
    csv += `"Table 4: B2B Invoices","CGST",${payload.b2bCgst || 0}\n`;
    csv += `"Table 4: B2B Invoices","SGST",${payload.b2bSgst || 0}\n`;
    csv += `"Table 4: B2B Invoices","Total Tax",${payload.b2bTotalTax || 0}\n`;
    csv += `"Table 7: B2C Small","Invoice Count",${payload.b2csInvoiceCount || 0}\n`;
    csv += `"Table 7: B2C Small","Taxable Value",${payload.b2csTaxableValue || 0}\n`;
    csv += `"Table 7: B2C Small","CGST",${payload.b2csCgst || 0}\n`;
    csv += `"Table 7: B2C Small","SGST",${payload.b2csSgst || 0}\n`;
    csv += `"Table 7: B2C Small","Total Tax",${payload.b2csTotalTax || 0}\n`;
    csv += `"Table 13: Documents","Document Prefix","${payload.documentPrefix || 'INV'}"\n`;
    csv += `"Table 13: Documents","From Serial","${payload.fromSerial || '-'}"\n`;
    csv += `"Table 13: Documents","To Serial","${payload.toSerial || '-'}"\n`;
    csv += `"Table 13: Documents","Total Issued",${payload.totalIssued || 0}\n`;
    csv += `"Table 13: Documents","Cancelled Count",${payload.cancelledCount || 0}\n`;
    csv += `"Table 13: Documents","Net Issued",${payload.netIssued || 0}\n`;
  } else if (section === 'gstr2b' && payload) {
    csv += 'Invoice Number,Supplier,Supplier GSTIN,Books Taxable,Books Total Tax,GSTR-2B Total Tax,Match Status,ITC Action,Remarks\n';
    (payload.rows || []).forEach((row: any) => {
      csv += `"${row.invoiceNumber || ''}","${row.supplierName || ''}","${row.supplierGstin || '-'}",${row.booksTaxable || 0},${row.booksTotalTax || 0},${row.gstr2bTotalTax || 0},"${row.matchStatus || ''}","${row.itcAction || ''}","${row.remarks || '-'}"\n`;
    });
  } else if (section === 'gstr3b' && payload) {
    csv += 'GSTR-3B Section,Field,Amount\n';
    csv += `"Summary","Return Period","${payload.period || periodLabel}"\n`;
    csv += `"Summary","Net Cash Tax Payable",${payload.netPayableTotal || 0}\n`;
    csv += `"Summary","CGST Payable",${payload.netPayableCgst || 0}\n`;
    csv += `"Summary","SGST Payable",${payload.netPayableSgst || 0}\n`;
    csv += `"Table 3.1","Outward Taxable Value",${payload.outwardTaxableValue || 0}\n`;
    csv += `"Table 3.1","Central Tax (CGST)",${payload.outwardCgst || 0}\n`;
    csv += `"Table 3.1","State Tax (SGST)",${payload.outwardSgst || 0}\n`;
    csv += `"Table 3.1","Integrated Tax (IGST)",${payload.outwardIgst || 0}\n`;
    csv += `"Table 3.1","Total Outward Tax Liability",${payload.outwardTotalTax || 0}\n`;
    csv += `"Table 4","Total ITC Available",${payload.itcAvailableTotal || 0}\n`;
    csv += `"Table 4","Ineligible ITC (Sec 17(5))",${payload.itcIneligibleTotal || 0}\n`;
    csv += `"Table 4","Net Eligible CGST",${payload.netItcCgst || 0}\n`;
    csv += `"Table 4","Net Eligible SGST",${payload.netItcSgst || 0}\n`;
    csv += `"Table 4","Net ITC Available for Set-off",${payload.netItcTotal || 0}\n`;
  } else {
    csv += 'Status,Message\n"No Data","No records available"\n';
  }
  return csv;
};

const buildAllGstPdfHtml = (
  periodLabel: string,
  reports: Partial<Record<GstReportSectionKey, any>>
): string => {
  const s = reports.sales || {};
  const p = reports.purchases || {};
  const h = reports.hsn || {};
  const g1 = reports.gstr1 || {};
  const g2b = reports.gstr2b || {};
  const g3b = reports.gstr3b || {};

  const salesRows = (s.invoices || [])
    .map(
      (inv: any) =>
        `<tr><td>${escapeHtml(inv.invoiceNumber || '-')}</td><td>${escapeHtml(inv.invoiceDate || '-')}</td><td>${escapeHtml(inv.customerName || 'Walk-in')}</td><td class="num">${formatRupee(inv.taxableValue)}</td><td class="num">${formatRupee(inv.cgst)}</td><td class="num">${formatRupee(inv.sgst)}</td><td class="num"><b>${formatRupee(inv.invoiceTotal)}</b></td></tr>`
    )
    .join('');

  const purchaseRows = (p.invoices || [])
    .map(
      (inv: any) =>
        `<tr><td>${escapeHtml(inv.invoiceNumber || '-')}</td><td>${escapeHtml(inv.invoiceDate || '-')}</td><td>${escapeHtml(inv.supplierName || '-')}</td><td class="num">${formatRupee(inv.taxableValue)}</td><td class="num">${formatRupee(inv.totalGst)}</td><td>${escapeHtml(inv.itcEligibility || '-')}</td><td>${escapeHtml(inv.gstr2bMatchStatus || '-')}</td></tr>`
    )
    .join('');

  const hsnRows = (h.rows || h.items || [])
    .map(
      (row: any) =>
        `<tr><td>${escapeHtml(row.hsnCode || '-')}</td><td>${escapeHtml(row.description || '-')}</td><td class="num">${row.totalQuantity || 0}</td><td class="num">${row.taxRate || 0}%</td><td class="num">${formatRupee(row.taxableValue)}</td><td class="num">${formatRupee(row.totalTaxAmount)}</td></tr>`
    )
    .join('');

  const g2bRows = (g2b.rows || [])
    .map(
      (row: any) =>
        `<tr><td>${escapeHtml(row.invoiceNumber || '-')}</td><td>${escapeHtml(row.supplierName || '-')}</td><td class="num">${formatRupee(row.booksTotalTax)}</td><td class="num">${formatRupee(row.gstr2bTotalTax)}</td><td>${escapeHtml(row.matchStatus || '-')}</td><td>${escapeHtml(row.itcAction || '-')}</td></tr>`
    )
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Helvetica, Arial, sans-serif; color: #332218; margin: 20px; font-size: 11px; }
          .header { background: #332218; color: #fff; padding: 12px 16px; border-radius: 6px; margin-bottom: 14px; }
          .header h1 { margin: 0; font-size: 16px; }
          .header p { margin: 4px 0 0; font-size: 11px; opacity: 0.9; }
          h2 { color: #8C5B3D; font-size: 13px; margin: 14px 0 6px; border-bottom: 1px solid #EEDFCF; padding-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
          th, td { border: 1px solid #EEDFCF; padding: 5px 6px; text-align: left; }
          th { background: #FAF0E4; font-weight: bold; }
          .num { text-align: right; }
          .empty { color: #7B6252; font-style: italic; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Complete All-Over GST Compliance Report</h1>
          <p>Period: ${escapeHtml(periodLabel)} | Generated: ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>
        </div>

        <h2>1. Sales GST (Outward Supplies)</h2>
        <table>
          <tr><th>Taxable Sales</th><th>CGST</th><th>SGST</th><th>Total GST</th><th>Invoices</th><th>Total Value</th></tr>
          <tr><td class="num">${formatRupee(s.totalTaxableValue ?? s.totalTaxableAmount)}</td><td class="num">${formatRupee(s.totalCgst)}</td><td class="num">${formatRupee(s.totalSgst)}</td><td class="num">${formatRupee(s.totalGst)}</td><td class="num">${s.totalInvoices || 0}</td><td class="num"><b>${formatRupee(s.totalInvoiceValue ?? s.totalInvoiceAmount)}</b></td></tr>
        </table>
        <table>
          <tr><th>Invoice #</th><th>Date</th><th>Customer</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>Total</th></tr>
          ${salesRows || '<tr><td colspan="7" class="empty">No sales invoices for this period.</td></tr>'}
        </table>

        <h2>2. Purchase GST (Inward / ITC)</h2>
        <table>
          <tr><th>Taxable Purchases</th><th>Total Purchase GST</th><th>Eligible ITC</th><th>Ineligible ITC</th><th>Bills</th></tr>
          <tr><td class="num">${formatRupee(p.totalTaxableValue ?? p.totalTaxableAmount)}</td><td class="num">${formatRupee(p.totalGst ?? p.totalTax)}</td><td class="num">${formatRupee(p.totalEligibleItc)}</td><td class="num">${formatRupee(p.totalIneligibleItc)}</td><td class="num">${p.totalInvoices || 0}</td></tr>
        </table>
        <table>
          <tr><th>Invoice #</th><th>Date</th><th>Supplier</th><th>Taxable</th><th>Total Tax</th><th>ITC</th><th>2B Status</th></tr>
          ${purchaseRows || '<tr><td colspan="7" class="empty">No purchase invoices for this period.</td></tr>'}
        </table>

        <h2>3. HSN / SAC Summary (Table 12)</h2>
        <table>
          <tr><th>HSN/SAC</th><th>Description</th><th>Qty</th><th>Rate</th><th>Taxable</th><th>Total Tax</th></tr>
          ${hsnRows || '<tr><td colspan="6" class="empty">No HSN records found.</td></tr>'}
        </table>

        <h2>4. GSTR-1 Preparation</h2>
        <table>
          <tr><th>Section</th><th>Count</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>Total Tax</th></tr>
          <tr><td>Table 4: B2B</td><td class="num">${g1.b2bInvoiceCount || 0}</td><td class="num">${formatRupee(g1.b2bTaxableValue)}</td><td class="num">${formatRupee(g1.b2bCgst)}</td><td class="num">${formatRupee(g1.b2bSgst)}</td><td class="num">${formatRupee(g1.b2bTotalTax)}</td></tr>
          <tr><td>Table 7: B2C</td><td class="num">${g1.b2csInvoiceCount || 0}</td><td class="num">${formatRupee(g1.b2csTaxableValue)}</td><td class="num">${formatRupee(g1.b2csCgst)}</td><td class="num">${formatRupee(g1.b2csSgst)}</td><td class="num">${formatRupee(g1.b2csTotalTax)}</td></tr>
        </table>
        <table>
          <tr><th>Table 13: Prefix</th><th>From</th><th>To</th><th>Issued</th><th>Cancelled</th><th>Net Active</th></tr>
          <tr><td>${escapeHtml(g1.documentPrefix || 'INV')}</td><td>${escapeHtml(g1.fromSerial || '-')}</td><td>${escapeHtml(g1.toSerial || '-')}</td><td class="num">${g1.totalIssued ?? 0}</td><td class="num">${g1.cancelledCount ?? 0}</td><td class="num">${g1.netIssued ?? 0}</td></tr>
        </table>

        <h2>5. GSTR-2B / ITC Reconciliation</h2>
        <table>
          <tr><th>Matched</th><th>Mismatch</th><th>Missing 2B</th><th>Books ITC</th><th>2B ITC</th><th>Reconciled ITC</th><th>Variance</th></tr>
          <tr><td class="num">${g2b.matchedCount || 0}</td><td class="num">${g2b.mismatchCount || 0}</td><td class="num">${g2b.missingIn2bCount || 0}</td><td class="num">${formatRupee(g2b.itcAvailableInBooks)}</td><td class="num">${formatRupee(g2b.itcAvailableIn2B)}</td><td class="num">${formatRupee(g2b.reconciledItcAmount)}</td><td class="num">${formatRupee(g2b.differenceAmount)}</td></tr>
        </table>
        <table>
          <tr><th>Invoice #</th><th>Supplier</th><th>Books ITC</th><th>2B ITC</th><th>Status</th><th>Action</th></tr>
          ${g2bRows || '<tr><td colspan="6" class="empty">No reconciliation rows for this period.</td></tr>'}
        </table>

        <h2>6. GSTR-3B Summary</h2>
        <table>
          <tr><th>Section</th><th>Particulars</th><th>Amount</th></tr>
          <tr><td>Summary</td><td>Net Cash Tax Payable</td><td class="num"><b>${formatRupee(g3b.netPayableTotal)}</b></td></tr>
          <tr><td>Summary</td><td>CGST Payable / SGST Payable</td><td class="num">${formatRupee(g3b.netPayableCgst)} / ${formatRupee(g3b.netPayableSgst)}</td></tr>
          <tr><td>Table 3.1</td><td>Outward Taxable / Total Outward Tax</td><td class="num">${formatRupee(g3b.outwardTaxableValue)} / ${formatRupee(g3b.outwardTotalTax)}</td></tr>
          <tr><td>Table 4</td><td>Available ITC / Ineligible (17(5)) / Net ITC</td><td class="num">${formatRupee(g3b.itcAvailableTotal)} / ${formatRupee(g3b.itcIneligibleTotal)} / <b>${formatRupee(g3b.netItcTotal)}</b></td></tr>
        </table>
      </body>
    </html>
  `;
};

export const MobileGstReportsSection: React.FC<MobileGstReportsSectionProps> = ({
  businessId,
  dateFilter,
  periodLabel,
  customStartDate,
  customEndDate,
  refreshSignal = 0,
}) => {
  const { tr } = useCafeLanguage();
  const [activeSection, setActiveSection] = useState<GstReportSectionKey>('sales');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(20);

  const [salesReport, setSalesReport] = useState<SalesGstReport | null>(null);
  const [purchaseReport, setPurchaseReport] = useState<PurchaseGstReport | null>(null);
  const [hsnReport, setHsnReport] = useState<HsnSummaryReport | null>(null);
  const [gstr1Report, setGstr1Report] = useState<Gstr1PreparationReport | null>(null);
  const [gstr2bReport, setGstr2bReport] = useState<Gstr2bReconciliationReport | null>(null);
  const [gstr3bReport, setGstr3bReport] = useState<Gstr3bSummaryReport | null>(null);

  const requestCounterRef = useRef(0);

  const fetchRawSection = useCallback(
    async (targetSection: GstReportSectionKey) => {
      const { startDate, endDate } = getEffectiveDateRange(
        dateFilter,
        customStartDate,
        customEndDate
      );
      if (targetSection === 'sales') {
        return reportsService.getSalesGstReport(businessId, dateFilter, startDate, endDate);
      }
      if (targetSection === 'purchases') {
        return reportsService.getPurchaseGstReport(businessId, dateFilter, startDate, endDate);
      }
      if (targetSection === 'hsn') {
        return reportsService.getHsnSummary(businessId, dateFilter, startDate, endDate);
      }
      if (targetSection === 'gstr1') {
        return reportsService.getGstr1(businessId, dateFilter, startDate, endDate);
      }
      if (targetSection === 'gstr2b') {
        return reportsService.getGstr2bReconciliation(businessId, dateFilter, startDate, endDate);
      }
      return reportsService.getGstr3b(businessId, dateFilter, startDate, endDate);
    },
    [businessId, dateFilter, customStartDate, customEndDate]
  );

  const setReportStateForSection = useCallback(
    (targetSection: GstReportSectionKey, result: any) => {
      if (targetSection === 'sales') setSalesReport(result);
      else if (targetSection === 'purchases') setPurchaseReport(result);
      else if (targetSection === 'hsn') setHsnReport(result);
      else if (targetSection === 'gstr1') setGstr1Report(result);
      else if (targetSection === 'gstr2b') setGstr2bReport(result);
      else if (targetSection === 'gstr3b') setGstr3bReport(result);
    },
    []
  );

  const fetchSectionReport = useCallback(
    async (targetSection: GstReportSectionKey) => {
      const reqId = ++requestCounterRef.current;
      setLoading(true);
      setError(null);
      try {
        const result = await fetchRawSection(targetSection);
        if (reqId === requestCounterRef.current) {
          setReportStateForSection(targetSection, result);
        }
        return result;
      } catch (err: any) {
        if (reqId === requestCounterRef.current) {
          const msg =
            err?.response?.data?.message ||
            err?.message ||
            'Failed to load GST report data';
          setError(msg);
        }
        return null;
      } finally {
        if (reqId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    [fetchRawSection, setReportStateForSection]
  );

  const fetchAllGstReports = useCallback(async () => {
    const cachedBySection: Record<GstReportSectionKey, any> = {
      sales: salesReport,
      purchases: purchaseReport,
      hsn: hsnReport,
      gstr1: gstr1Report,
      gstr2b: gstr2bReport,
      gstr3b: gstr3bReport,
    };

    const entries = await Promise.all(
      GST_SECTION_OPTIONS.map(async (opt) => {
        if (cachedBySection[opt.key]) {
          return [opt.key, cachedBySection[opt.key]] as const;
        }
        try {
          const res = await fetchRawSection(opt.key);
          if (res) setReportStateForSection(opt.key, res);
          return [opt.key, res] as const;
        } catch {
          return [opt.key, null] as const;
        }
      })
    );
    return Object.fromEntries(entries) as Partial<Record<GstReportSectionKey, any>>;
  }, [
    salesReport,
    purchaseReport,
    hsnReport,
    gstr1Report,
    gstr2bReport,
    gstr3bReport,
    fetchRawSection,
    setReportStateForSection,
  ]);

  useEffect(() => {
    setVisibleLimit(20);
    setSearchQuery('');
    fetchSectionReport(activeSection);
  }, [activeSection, fetchSectionReport, refreshSignal]);

  const activeMeta = useMemo(
    () =>
      GST_SECTION_OPTIONS.find((opt) => opt.key === activeSection) ||
      GST_SECTION_OPTIONS[0],
    [activeSection]
  );

  const filteredSalesInvoices = useMemo(() => {
    const list = salesReport?.invoices || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (inv) =>
        (inv.invoiceNumber || '').toLowerCase().includes(q) ||
        (inv.customerName || '').toLowerCase().includes(q) ||
        (inv.customerGstin || '').toLowerCase().includes(q)
    );
  }, [salesReport, searchQuery]);

  const filteredPurchaseInvoices = useMemo(() => {
    const list = purchaseReport?.invoices || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (inv) =>
        (inv.invoiceNumber || '').toLowerCase().includes(q) ||
        (inv.supplierName || '').toLowerCase().includes(q) ||
        (inv.supplierGstin || '').toLowerCase().includes(q)
    );
  }, [purchaseReport, searchQuery]);

  const filteredHsnRows = useMemo(() => {
    const list = hsnReport?.rows || hsnReport?.items || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        (r.hsnCode || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
    );
  }, [hsnReport, searchQuery]);

  const filteredGstr2bRows = useMemo(() => {
    const list = gstr2bReport?.rows || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        (r.invoiceNumber || '').toLowerCase().includes(q) ||
        (r.supplierName || '').toLowerCase().includes(q) ||
        (r.supplierGstin || '').toLowerCase().includes(q)
    );
  }, [gstr2bReport, searchQuery]);

  const handleExportAllCsv = async () => {
    setExportModalOpen(false);
    setExportingAll(true);
    try {
      const allReports = await fetchAllGstReports();
      let csv = `\uFEFF"COMPLETE ALL-OVER GST REPORT","Period: ${periodLabel}"\n\n`;
      GST_SECTION_OPTIONS.forEach((opt) => {
        csv += `"=== ${opt.label.toUpperCase()} ==="\n`;
        csv += buildGstCsvSectionBody(opt.key, periodLabel, allReports[opt.key]);
        csv += '\n';
      });
      const filename = `GST_ALL_OVER_Report_${dateFilter.replace(/\s+/g, '_')}.csv`;

      const res = await downloadOrShareCsv(
        filename,
        csv,
        `Export All GST Reports (${periodLabel})`
      );
      if (res.success) {
        toast.success(
          Platform.OS === 'ios'
            ? 'All GST Reports ready — Select "Save to Files"'
            : `${filename} downloaded`
        );
      } else {
        Alert.alert('Export Error', res.error || 'Failed to export GST CSV.');
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Could not export GST CSV.');
    } finally {
      setExportingAll(false);
    }
  };

  const handleExportAllPdf = async () => {
    setExportModalOpen(false);
    setExportingAll(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, Platform.OS === 'ios' ? 400 : 150));
      const allReports = await fetchAllGstReports();
      const html = buildAllGstPdfHtml(periodLabel, allReports);
      if (Platform.OS === 'web') {
        const win = typeof window !== 'undefined' ? window.open('', '_blank') : null;
        if (win) {
          win.document.open();
          win.document.write(html);
          win.document.close();
          win.focus();
          setTimeout(() => win.print(), 300);
          toast.success('Print window opened — Select "Save as PDF"');
        }
      } else {
        await Print.printAsync({ html });
        toast.info('Select "Save as PDF" in print preview');
      }
    } catch (err: any) {
      const msg = err?.message || '';
      if (!msg.includes('cancel') && !msg.includes('dismissed')) {
        Alert.alert('PDF Notice', msg || 'Could not generate GST PDF.');
      }
    } finally {
      setExportingAll(false);
    }
  };

  const renderStatTile = (
    label: string,
    value: string,
    accent?: 'default' | 'primary' | 'success' | 'danger',
    badge?: string
  ) => {
    const toneStyle =
      accent === 'primary'
        ? { backgroundColor: COLORS.subtle, borderColor: '#E8CFB8' }
        : accent === 'success'
        ? { backgroundColor: '#EDF5EE', borderColor: '#CCE6D1' }
        : accent === 'danger'
        ? { backgroundColor: COLORS.errorBg, borderColor: '#F8CAC4' }
        : { backgroundColor: COLORS.surface, borderColor: COLORS.borderSubtle };

    const valueColor =
      accent === 'primary'
        ? COLORS.secondary
        : accent === 'success'
        ? COLORS.success
        : accent === 'danger'
        ? COLORS.error
        : COLORS.textPrimary;

    return (
      <View style={[styles.kpiTile, SHADOWS.card, toneStyle]}>
        <View style={styles.kpiTileTop}>
          <Text style={styles.kpiTileLabel} numberOfLines={1}>
            {label}
          </Text>
          {badge ? (
            <View style={styles.kpiTileBadge}>
              <Text style={styles.kpiTileBadgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.kpiTileValue, { color: valueColor }]} numberOfLines={1}>
          {value}
        </Text>
      </View>
    );
  };

  const renderSummaryRow = (
    label: string,
    value: string,
    valueColor: string = COLORS.textPrimary,
    bold: boolean = false,
    withTopBorder: boolean = false
  ) => (
    <View style={[styles.summaryRow, withTopBorder && styles.summaryRowTotal]}>
      <Text style={[styles.summaryRowLabel, bold && { fontWeight: '800', color: COLORS.textPrimary }]}>
        {label}
      </Text>
      <Text style={[styles.summaryRowValue, { color: valueColor }, bold && { fontWeight: '800', fontSize: 15 }]}>
        {value}
      </Text>
    </View>
  );

  const renderStatusPill = (text: string, statusKey?: string) => {
    const tone = getBadgeTone(statusKey || text);
    return (
      <View style={[styles.statusPill, { backgroundColor: tone.bg, borderColor: tone.border }]}>
        <Text style={[styles.statusPillText, { color: tone.text }]}>{text}</Text>
      </View>
    );
  };

  const renderSearchBar = (placeholder: string) => (
    <View style={styles.searchBarBox}>
      <Feather name="search" size={14} color={COLORS.textSecondary} />
      <TextInput
        style={styles.searchInput}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textPlaceholder}
        value={searchQuery}
        onChangeText={(txt) => {
          setSearchQuery(txt);
          setVisibleLimit(20);
        }}
        autoCapitalize="none"
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity onPress={() => setSearchQuery('')}>
          <Feather name="x" size={14} color={COLORS.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );

  const renderShowMoreFooter = (totalCount: number) => {
    if (totalCount <= visibleLimit) return null;
    const remaining = totalCount - visibleLimit;
    return (
      <TouchableOpacity
        style={styles.loadMoreBtn}
        onPress={() => setVisibleLimit((prev) => prev + 25)}
        activeOpacity={0.75}
      >
        <Text style={styles.loadMoreText}>
          Show {Math.min(25, remaining)} More ({remaining} remaining)
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* GST Section Dropdown Selector + Quick Actions */}
      <View style={styles.selectorRow}>
        <TouchableOpacity
          style={[styles.gstDropdownTrigger, SHADOWS.card]}
          onPress={() => setDropdownOpen(true)}
          activeOpacity={0.8}
        >
          <View style={styles.dropdownTriggerLeft}>
            <View style={styles.dropdownIconBadge}>
              <Feather name={activeMeta.icon} size={14} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.dropdownLabel}>{tr('GST Section')}</Text>
              <Text style={styles.dropdownValue} numberOfLines={1}>
                {activeMeta.label}
              </Text>
            </View>
          </View>
          <Feather name="chevron-down" size={16} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.iconActionBtn, SHADOWS.card]}
          onPress={() => fetchSectionReport(activeSection)}
          disabled={loading}
          activeOpacity={0.75}
          accessibilityLabel="Refresh GST report"
        >
          <Feather name="refresh-cw" size={15} color={COLORS.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.iconActionBtn, styles.csvActionBtn, SHADOWS.card]}
          onPress={() => setExportModalOpen(true)}
          disabled={exportingAll}
          activeOpacity={0.75}
          accessibilityLabel="Download GST Report"
        >
          {exportingAll ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather name="download" size={15} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      {/* Error State */}
      {error ? (
        <View style={styles.errorBanner}>
          <Feather name="alert-circle" size={16} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => fetchSectionReport(activeSection)}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Loading Indicator */}
      {loading ? (
        <View style={[styles.loadingBox, SHADOWS.card]}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading {activeMeta.label}...</Text>
        </View>
      ) : null}

      {/* SECTION 1: SALES GST (OUTWARD) */}
      {!loading && activeSection === 'sales' && salesReport && (
        <View style={styles.sectionStack}>
          <View style={styles.kpiGrid}>
            {renderStatTile(
              'Taxable Sales',
              formatRupee(salesReport.totalTaxableValue ?? salesReport.totalTaxableAmount),
              'default',
              `${salesReport.totalInvoices || 0} Inv`
            )}
            {renderStatTile('CGST', formatRupee(salesReport.totalCgst), 'primary')}
            {renderStatTile('SGST', formatRupee(salesReport.totalSgst), 'success')}
            {renderStatTile(
              'Total Tax',
              formatRupee(salesReport.totalGst),
              'default',
              `Val ${formatRupee(salesReport.totalInvoiceValue ?? salesReport.totalInvoiceAmount)}`
            )}
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>Outward Sales Invoices</Text>
              <Text style={styles.listCountText}>{filteredSalesInvoices.length} Records</Text>
            </View>
            {renderSearchBar('Search invoice #, customer, or GSTIN...')}

            {filteredSalesInvoices.length === 0 ? (
              <Text style={styles.emptyText}>No sales invoices recorded for this period.</Text>
            ) : (
              filteredSalesInvoices.slice(0, visibleLimit).map((inv, idx) => (
                <View key={`${inv.invoiceNumber}-${idx}`} style={styles.recordCard}>
                  <View style={styles.recordTopRow}>
                    <Text style={styles.recordCode}>{inv.invoiceNumber}</Text>
                    <View style={styles.recordBadgesRow}>
                      {inv.orderType ? renderStatusPill(inv.orderType) : null}
                      <Text style={styles.recordDate}>{inv.invoiceDate}</Text>
                    </View>
                  </View>
                  <Text style={styles.recordParty}>
                    {inv.customerName || 'Walk-in Guest'}
                  </Text>
                  {inv.customerGstin ? (
                    <Text style={styles.recordGstin}>GSTIN: {inv.customerGstin}</Text>
                  ) : null}
                  <View style={styles.metricsStrip}>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Taxable</Text>
                      <Text style={styles.metricVal}>{formatRupee(inv.taxableValue)}</Text>
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Rate</Text>
                      <Text style={styles.metricVal}>{inv.gstRate || 0}%</Text>
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>CGST/SGST</Text>
                      <Text style={styles.metricVal}>
                        {formatRupee(inv.cgst)} / {formatRupee(inv.sgst)}
                      </Text>
                    </View>
                    <View style={[styles.metricCol, { alignItems: 'flex-end' }]}>
                      <Text style={styles.metricLabel}>Total</Text>
                      <Text style={[styles.metricVal, { color: COLORS.primary, fontWeight: '800' }]}>
                        {formatRupee(inv.invoiceTotal)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
            {renderShowMoreFooter(filteredSalesInvoices.length)}
          </View>
        </View>
      )}

      {/* SECTION 2: PURCHASE GST (INWARD / ITC) */}
      {!loading && activeSection === 'purchases' && purchaseReport && (
        <View style={styles.sectionStack}>
          <View style={styles.kpiGrid}>
            {renderStatTile(
              'Taxable Purchases',
              formatRupee(purchaseReport.totalTaxableValue ?? purchaseReport.totalTaxableAmount),
              'default',
              `${purchaseReport.totalInvoices || 0} Bills`
            )}
            {renderStatTile(
              'Total Purchase GST',
              formatRupee(purchaseReport.totalGst ?? purchaseReport.totalTax),
              'primary'
            )}
            {renderStatTile('Eligible ITC', formatRupee(purchaseReport.totalEligibleItc), 'success')}
            {renderStatTile('Ineligible ITC', formatRupee(purchaseReport.totalIneligibleItc), 'danger')}
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>Inward Purchase Register</Text>
              <Text style={styles.listCountText}>{filteredPurchaseInvoices.length} Records</Text>
            </View>
            {renderSearchBar('Search invoice #, supplier, or GSTIN...')}

            {filteredPurchaseInvoices.length === 0 ? (
              <Text style={styles.emptyText}>No inward purchase invoices recorded for this period.</Text>
            ) : (
              filteredPurchaseInvoices.slice(0, visibleLimit).map((inv, idx) => (
                <View key={`${inv.invoiceNumber}-${idx}`} style={styles.recordCard}>
                  <View style={styles.recordTopRow}>
                    <Text style={styles.recordCode}>{inv.invoiceNumber}</Text>
                    <Text style={styles.recordDate}>{inv.invoiceDate}</Text>
                  </View>
                  <Text style={styles.recordParty}>{inv.supplierName}</Text>
                  {inv.supplierGstin ? (
                    <Text style={styles.recordGstin}>GSTIN: {inv.supplierGstin}</Text>
                  ) : null}
                  <View style={styles.pillRow}>
                    {renderStatusPill(`ITC: ${inv.itcEligibility}`, inv.itcEligibility)}
                    {renderStatusPill(`2B: ${inv.gstr2bMatchStatus}`, inv.gstr2bMatchStatus)}
                  </View>
                  <View style={styles.metricsStrip}>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Taxable</Text>
                      <Text style={styles.metricVal}>{formatRupee(inv.taxableValue)}</Text>
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Rate</Text>
                      <Text style={styles.metricVal}>{inv.taxRate}%</Text>
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>CGST/SGST</Text>
                      <Text style={styles.metricVal}>
                        {formatRupee(inv.cgst)} / {formatRupee(inv.sgst)}
                      </Text>
                    </View>
                    <View style={[styles.metricCol, { alignItems: 'flex-end' }]}>
                      <Text style={styles.metricLabel}>Total Tax</Text>
                      <Text style={[styles.metricVal, { color: COLORS.secondary, fontWeight: '800' }]}>
                        {formatRupee(inv.totalGst)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
            {renderShowMoreFooter(filteredPurchaseInvoices.length)}
          </View>
        </View>
      )}

      {/* SECTION 3: HSN/SAC SUMMARY */}
      {!loading && activeSection === 'hsn' && hsnReport && (
        <View style={styles.sectionStack}>
          <View style={styles.kpiGrid}>
            {renderStatTile('Items Dispatched', `${hsnReport.totalQuantity || 0} Units`)}
            {renderStatTile(
              'Taxable Turnover',
              formatRupee(hsnReport.totalTaxableValue ?? hsnReport.totalTaxableAmount)
            )}
            {renderStatTile('Total CGST', formatRupee(hsnReport.totalCgst), 'primary')}
            {renderStatTile('Total SGST', formatRupee(hsnReport.totalSgst), 'success')}
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>Table 12: HSN/SAC Summary</Text>
              <Text style={styles.listCountText}>{filteredHsnRows.length} Codes</Text>
            </View>
            {renderSearchBar('Search HSN/SAC code or description...')}

            {filteredHsnRows.length === 0 ? (
              <Text style={styles.emptyText}>No HSN/SAC categorized records found.</Text>
            ) : (
              filteredHsnRows.slice(0, visibleLimit).map((row, idx) => (
                <View key={`${row.hsnCode}-${idx}`} style={styles.recordCard}>
                  <View style={styles.recordTopRow}>
                    <Text style={[styles.recordCode, { color: COLORS.primary }]}>
                      HSN/SAC {row.hsnCode}
                    </Text>
                    {renderStatusPill(row.uqc || 'NOS')}
                  </View>
                  <Text style={styles.recordParty}>{row.description}</Text>
                  <View style={styles.metricsStrip}>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Qty</Text>
                      <Text style={styles.metricVal}>{row.totalQuantity}</Text>
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Rate</Text>
                      <Text style={styles.metricVal}>{row.taxRate}%</Text>
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Taxable</Text>
                      <Text style={styles.metricVal}>{formatRupee(row.taxableValue)}</Text>
                    </View>
                    <View style={[styles.metricCol, { alignItems: 'flex-end' }]}>
                      <Text style={styles.metricLabel}>Total Tax</Text>
                      <Text style={[styles.metricVal, { color: COLORS.secondary, fontWeight: '800' }]}>
                        {formatRupee(row.totalTaxAmount)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.hsnSubTaxRow}>
                    <Text style={styles.hsnSubTaxText}>CGST: {formatRupee(row.cgstAmount)}</Text>
                    <Text style={styles.hsnSubTaxText}>SGST: {formatRupee(row.sgstAmount)}</Text>
                    <Text style={styles.hsnSubTaxText}>Total Val: {formatRupee(row.totalValue)}</Text>
                  </View>
                </View>
              ))
            )}
            {renderShowMoreFooter(filteredHsnRows.length)}
          </View>
        </View>
      )}

      {/* SECTION 4: GSTR-1 PREPARATION */}
      {!loading && activeSection === 'gstr1' && gstr1Report && (
        <View style={styles.sectionStack}>
          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>Table 4: B2B Tax Invoices</Text>
              {renderStatusPill(`${gstr1Report.b2bInvoiceCount || 0} Invoices`)}
            </View>
            {renderSummaryRow('Taxable Value', formatRupee(gstr1Report.b2bTaxableValue))}
            {renderSummaryRow('Central GST (CGST)', formatRupee(gstr1Report.b2bCgst), COLORS.secondary)}
            {renderSummaryRow('State GST (SGST)', formatRupee(gstr1Report.b2bSgst), COLORS.success)}
            {renderSummaryRow('Total B2B Tax', formatRupee(gstr1Report.b2bTotalTax), COLORS.primary, true, true)}
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>Table 7: B2C (Consumer)</Text>
              {renderStatusPill(`${gstr1Report.b2csInvoiceCount || 0} Bills`, 'MATCHED')}
            </View>
            {renderSummaryRow('Taxable Value', formatRupee(gstr1Report.b2csTaxableValue))}
            {renderSummaryRow('Central GST (CGST)', formatRupee(gstr1Report.b2csCgst), COLORS.secondary)}
            {renderSummaryRow('State GST (SGST)', formatRupee(gstr1Report.b2csSgst), COLORS.success)}
            {renderSummaryRow('Total B2C Tax', formatRupee(gstr1Report.b2csTotalTax), COLORS.primary, true, true)}
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>Table 13: Documents Issued</Text>
              <Text style={styles.listCountText}>{gstr1Report.returnPeriod || periodLabel}</Text>
            </View>
            <View style={styles.docGrid}>
              <View style={styles.docCell}>
                <Text style={styles.docLabel}>Prefix</Text>
                <Text style={styles.docVal}>{gstr1Report.documentPrefix || 'INV'}</Text>
              </View>
              <View style={styles.docCell}>
                <Text style={styles.docLabel}>From Serial</Text>
                <Text style={styles.docVal}>{gstr1Report.fromSerial || '-'}</Text>
              </View>
              <View style={styles.docCell}>
                <Text style={styles.docLabel}>To Serial</Text>
                <Text style={styles.docVal}>{gstr1Report.toSerial || '-'}</Text>
              </View>
              <View style={styles.docCell}>
                <Text style={styles.docLabel}>Total Issued</Text>
                <Text style={styles.docVal}>{gstr1Report.totalIssued ?? 0}</Text>
              </View>
              <View style={styles.docCell}>
                <Text style={styles.docLabel}>Cancelled</Text>
                <Text style={[styles.docVal, { color: COLORS.error }]}>{gstr1Report.cancelledCount ?? 0}</Text>
              </View>
              <View style={[styles.docCell, { backgroundColor: '#EDF5EE' }]}>
                <Text style={[styles.docLabel, { color: COLORS.success }]}>Net Active</Text>
                <Text style={[styles.docVal, { color: COLORS.success }]}>{gstr1Report.netIssued ?? 0}</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* SECTION 5: GSTR-2B / ITC RECONCILIATION */}
      {!loading && activeSection === 'gstr2b' && gstr2bReport && (
        <View style={styles.sectionStack}>
          <View style={styles.pillRow}>
            {renderStatusPill(`${gstr2bReport.matchedCount || 0} Matched`, 'MATCHED')}
            {renderStatusPill(`${gstr2bReport.mismatchCount || 0} Mismatch`, 'MISMATCH')}
            {renderStatusPill(`${gstr2bReport.missingIn2bCount || 0} Missing in 2B`, 'MISSING')}
          </View>

          <View style={styles.kpiGrid}>
            {renderStatTile('ITC Per Books', formatRupee(gstr2bReport.itcAvailableInBooks))}
            {renderStatTile('ITC Per GSTR-2B', formatRupee(gstr2bReport.itcAvailableIn2B))}
            {renderStatTile('Reconciled ITC', formatRupee(gstr2bReport.reconciledItcAmount), 'primary')}
            {renderStatTile('Variance', formatRupee(gstr2bReport.differenceAmount), 'danger')}
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>Invoice ITC Audit</Text>
              <Text style={styles.listCountText}>{filteredGstr2bRows.length} Records</Text>
            </View>
            {renderSearchBar('Search invoice #, supplier, or GSTIN...')}

            {filteredGstr2bRows.length === 0 ? (
              <Text style={styles.emptyText}>No invoices required reconciliation for this period.</Text>
            ) : (
              filteredGstr2bRows.slice(0, visibleLimit).map((row, idx) => (
                <View key={`${row.invoiceNumber}-${idx}`} style={styles.recordCard}>
                  <View style={styles.recordTopRow}>
                    <Text style={styles.recordCode}>{row.invoiceNumber}</Text>
                    {renderStatusPill(row.matchStatus, row.matchStatus)}
                  </View>
                  <Text style={styles.recordParty}>{row.supplierName}</Text>
                  <Text style={styles.recordGstin}>{row.supplierGstin || '-'} • {row.itcAction}</Text>
                  <View style={styles.metricsStrip}>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Books Taxable</Text>
                      <Text style={styles.metricVal}>{formatRupee(row.booksTaxable)}</Text>
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.metricLabel}>Books ITC</Text>
                      <Text style={[styles.metricVal, { color: COLORS.primary }]}>
                        {formatRupee(row.booksTotalTax)}
                      </Text>
                    </View>
                    <View style={[styles.metricCol, { alignItems: 'flex-end' }]}>
                      <Text style={styles.metricLabel}>2B ITC</Text>
                      <Text style={[styles.metricVal, { color: COLORS.secondary, fontWeight: '800' }]}>
                        {formatRupee(row.gstr2bTotalTax)}
                      </Text>
                    </View>
                  </View>
                  {row.remarks ? (
                    <Text style={styles.reconRemarks}>{row.remarks}</Text>
                  ) : null}
                </View>
              ))
            )}
            {renderShowMoreFooter(filteredGstr2bRows.length)}
          </View>
        </View>
      )}

      {/* SECTION 6: GSTR-3B SUMMARY */}
      {!loading && activeSection === 'gstr3b' && gstr3bReport && (
        <View style={styles.sectionStack}>
          {/* Net Payable Hero Card */}
          <View style={[styles.netPayableBanner, SHADOWS.card]}>
            <View style={styles.netPayableHeader}>
              <Text style={styles.netPayableLabel}>Net Cash Tax Payable</Text>
              <Text style={styles.netPayablePeriod}>{gstr3bReport.period || periodLabel}</Text>
            </View>
            <Text style={styles.netPayableTotal}>{formatRupee(gstr3bReport.netPayableTotal)}</Text>
            <View style={styles.netPayableSplit}>
              <View style={styles.netSplitChip}>
                <Text style={styles.netSplitLabel}>CGST Payable</Text>
                <Text style={styles.netSplitVal}>{formatRupee(gstr3bReport.netPayableCgst)}</Text>
              </View>
              <View style={styles.netSplitChip}>
                <Text style={styles.netSplitLabel}>SGST Payable</Text>
                <Text style={styles.netSplitVal}>{formatRupee(gstr3bReport.netPayableSgst)}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>3.1 Outward Supplies & Liabilities</Text>
            </View>
            {renderSummaryRow('Total Taxable Value', formatRupee(gstr3bReport.outwardTaxableValue))}
            {renderSummaryRow('Central Tax (CGST)', formatRupee(gstr3bReport.outwardCgst), COLORS.secondary)}
            {renderSummaryRow('State Tax (SGST)', formatRupee(gstr3bReport.outwardSgst), COLORS.success)}
            {renderSummaryRow('Integrated Tax (IGST)', formatRupee(gstr3bReport.outwardIgst), '#6B21A8')}
            {renderSummaryRow('Total Outward Tax Liability', formatRupee(gstr3bReport.outwardTotalTax), COLORS.primary, true, true)}
          </View>

          <View style={[styles.listContainer, SHADOWS.card]}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.listHeaderTitle}>4. Eligible Input Tax Credit (ITC)</Text>
            </View>
            {renderSummaryRow('Total ITC Available', formatRupee(gstr3bReport.itcAvailableTotal), COLORS.success)}
            {renderSummaryRow('Ineligible ITC (Sec 17(5))', `- ${formatRupee(gstr3bReport.itcIneligibleTotal)}`, COLORS.error)}
            {renderSummaryRow('Net Eligible CGST', formatRupee(gstr3bReport.netItcCgst), COLORS.secondary)}
            {renderSummaryRow('Net Eligible SGST', formatRupee(gstr3bReport.netItcSgst), COLORS.success)}
            {renderSummaryRow('Net ITC Available for Set-off', formatRupee(gstr3bReport.netItcTotal), COLORS.success, true, true)}
          </View>
        </View>
      )}

      {/* GST Sections Dropdown Modal */}
      <Modal
        visible={dropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setDropdownOpen(false)}
        >
          <View style={[styles.dropdownCard, SHADOWS.modal]} onStartShouldSetResponder={() => true}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>Select GST Section</Text>
              <TouchableOpacity onPress={() => setDropdownOpen(false)}>
                <Feather name="x" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {GST_SECTION_OPTIONS.map((opt) => {
              const isSelected = activeSection === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.dropdownOption, isSelected && styles.dropdownOptionActive]}
                  onPress={() => {
                    setActiveSection(opt.key);
                    setDropdownOpen(false);
                  }}
                  activeOpacity={0.75}
                >
                  <View style={styles.dropdownOptionLeft}>
                    <View
                      style={[
                        styles.dropdownOptionIcon,
                        isSelected && { backgroundColor: COLORS.primary },
                      ]}
                    >
                      <Feather
                        name={opt.icon}
                        size={14}
                        color={isSelected ? '#FFFFFF' : COLORS.textSecondary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.dropdownOptionTitle,
                          isSelected && styles.dropdownOptionTitleActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                      <Text style={styles.dropdownOptionSub}>{opt.subtitle}</Text>
                    </View>
                  </View>
                  {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Download GST Reports Format Modal (CSV / PDF - All Sections) */}
      <Modal
        visible={exportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExportModalOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setExportModalOpen(false)}
        >
          <View style={[styles.dropdownCard, SHADOWS.modal]} onStartShouldSetResponder={() => true}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>Download GST Report</Text>
              <TouchableOpacity onPress={() => setExportModalOpen(false)}>
                <Feather name="x" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.dropdownOption}
              onPress={handleExportAllCsv}
              activeOpacity={0.75}
            >
              <View style={styles.dropdownOptionLeft}>
                <View style={[styles.dropdownOptionIcon, { backgroundColor: '#EDF5EE' }]}>
                  <Feather name="file-text" size={14} color={COLORS.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownOptionTitle}>Download CSV</Text>
                  <Text style={styles.dropdownOptionSub}>All GST Sections (.csv)</Text>
                </View>
              </View>
              <Feather name="download" size={15} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dropdownOption}
              onPress={handleExportAllPdf}
              activeOpacity={0.75}
            >
              <View style={styles.dropdownOptionLeft}>
                <View style={[styles.dropdownOptionIcon, { backgroundColor: COLORS.errorBg }]}>
                  <Feather name="printer" size={14} color={COLORS.error} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownOptionTitle}>Download PDF</Text>
                  <Text style={styles.dropdownOptionSub}>All GST Sections (.pdf)</Text>
                </View>
              </View>
              <Feather name="download" size={15} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gstDropdownTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  dropdownTriggerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dropdownValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  iconActionBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  csvActionBtn: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  errorBanner: {
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: '#F8CAC4',
    borderRadius: RADIUS.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.error,
    fontWeight: '600',
  },
  retryBtn: {
    backgroundColor: COLORS.error,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  loadingBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sectionStack: {
    gap: SPACING.md,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiTile: {
    width: '48%',
    flexGrow: 1,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
  },
  kpiTileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  kpiTileLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  kpiTileBadge: {
    backgroundColor: 'rgba(193,133,83,0.14)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  kpiTileBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  kpiTileValue: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 6,
  },
  listContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 10,
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  listHeaderTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
    flex: 1,
  },
  listCountText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 9 : 6,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    paddingVertical: 2,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: 18,
  },
  recordCard: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 4,
  },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  recordCode: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  recordBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recordDate: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  recordParty: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  recordGstin: {
    fontSize: 11.5,
    color: COLORS.secondary,
    fontWeight: '600',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  metricsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    gap: 6,
  },
  metricCol: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  hsnSubTaxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  hsnSubTaxText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  reconRemarks: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  loadMoreBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadMoreText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  summaryRowTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    marginTop: 4,
  },
  summaryRowLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8,
  },
  summaryRowValue: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  docGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  docCell: {
    width: '31%',
    flexGrow: 1,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  docLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  docVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  netPayableBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 8,
  },
  netPayableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  netPayableLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  netPayablePeriod: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  netPayableTotal: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  netPayableSplit: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  netSplitChip: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  netSplitLabel: {
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  netSplitVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 24, 17, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  dropdownCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 10,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    marginBottom: 6,
  },
  dropdownHeaderTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
  },
  dropdownOptionActive: {
    backgroundColor: COLORS.subtle,
  },
  dropdownOptionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownOptionIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownOptionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dropdownOptionTitleActive: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  dropdownOptionSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
});

export default MobileGstReportsSection;

import React, { useState, useEffect, useRef } from 'react';
import './CafeReports.css';
import { CafeTable, CafeBadge } from './components';
import { cafeService } from '../services/cafeService';
import { useToast } from '../context/ToastContext';
import { exportAllGstReportsPdf } from '../utils/exportDownloadService';
import {
  SalesGstReport,
  PurchaseGstReport,
  HsnSummaryReport,
  Gstr1PreparationReport,
  Gstr2bReconciliationReport,
  Gstr3bSummaryReport,
  CafeSettingsConfig,
} from '../types';
import {
  FileText,
  FileSpreadsheet,
  TrendingUp,
  ShoppingBag,
  Layers,
  FileCheck,
  GitCompare,
  PieChart,
  Calendar,
  Download,
  Printer,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  ChevronRight,
  Search,
  ChevronDown,
  Check,
} from 'lucide-react';

export type GstReportTab = 'sales' | 'purchases' | 'hsn' | 'gstr1' | 'gstr2b' | 'gstr3b';

export const DATE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'Financial Year' },
];

export const getDateFilterLabel = (val: string): string => {
  return DATE_OPTIONS.find((o) => o.value === val)?.label || 'This Month';
};

export const getEffectiveDateRange = (filter: string): { startDate: string; endDate: string } | undefined => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  if (filter === 'today') {
    const todayStr = fmt(now);
    return { startDate: todayStr, endDate: todayStr };
  } else if (filter === 'week') {
    const day = now.getDay();
    const diffToMonday = (day + 6) % 7;
    const start = new Date(now);
    start.setDate(now.getDate() - diffToMonday);
    return { startDate: fmt(start), endDate: fmt(now) };
  } else if (filter === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { startDate: fmt(start), endDate: fmt(end) };
  } else if (filter === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { startDate: fmt(start), endDate: fmt(end) };
  } else if (filter === 'quarter') {
    const qMonth = Math.floor(now.getMonth() / 3) * 3;
    const start = new Date(now.getFullYear(), qMonth, 1);
    const end = new Date(now.getFullYear(), qMonth + 3, 0);
    return { startDate: fmt(start), endDate: fmt(end) };
  } else if (filter === 'year') {
    const curYear = now.getFullYear();
    const fyStartYear = now.getMonth() >= 3 ? curYear : curYear - 1;
    const start = new Date(fyStartYear, 3, 1);
    const end = new Date(fyStartYear + 1, 2, 31);
    return { startDate: fmt(start), endDate: fmt(end) };
  }
  return undefined;
};

interface CafeGstReportsSectionProps {
  businessId?: number;
  settings?: CafeSettingsConfig;
  onNavigateToSettings?: () => void;
  readOnly?: boolean;
}

export const CafeGstReportsSection: React.FC<CafeGstReportsSectionProps> = ({
  businessId = 1,
  settings,
  readOnly = false,
}) => {
  const { showToast } = useToast();
  const [activeReportTab, setActiveReportTab] = useState<GstReportTab>('sales');
  const [dateFilter, setDateFilter] = useState<string>('month');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Custom date dropdown & export menu state
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState<boolean>(false);
  const [showExportMenu, setShowExportMenu] = useState<boolean>(false);
  const [isExportingAll, setIsExportingAll] = useState<boolean>(false);
  const dateDropdownRef = useRef<HTMLDivElement>(null);
  const exportDropdownRef = useRef<HTMLDivElement>(null);
  const isRefreshingRef = useRef<boolean>(false);

  // Report states
  const [salesReport, setSalesReport] = useState<SalesGstReport | null>(null);
  const [purchaseReport, setPurchaseReport] = useState<PurchaseGstReport | null>(null);
  const [hsnReport, setHsnReport] = useState<HsnSummaryReport | null>(null);
  const [gstr1Report, setGstr1Report] = useState<Gstr1PreparationReport | null>(null);
  const [gstr2bReport, setGstr2bReport] = useState<Gstr2bReconciliationReport | null>(null);
  const [gstr3bReport, setGstr3bReport] = useState<Gstr3bSummaryReport | null>(null);

  // Close custom dropdowns on click outside or Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(target)) {
        setIsDateDropdownOpen(false);
      }
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(target)) {
        setShowExportMenu(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDateDropdownOpen(false);
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const fetchReportByTab = async (tab: GstReportTab): Promise<any> => {
    const dateRange = getEffectiveDateRange(dateFilter);
    const params = { businessId, dateFilter, ...dateRange };
    if (tab === 'sales') {
      const data = await cafeService.getSalesGstReport(params);
      setSalesReport(data);
      return data;
    }
    if (tab === 'purchases') {
      const data = await cafeService.getPurchaseGstReport(params);
      setPurchaseReport(data);
      return data;
    }
    if (tab === 'hsn') {
      const data = await cafeService.getHsnSummaryReport(params);
      setHsnReport(data);
      return data;
    }
    if (tab === 'gstr1') {
      const data = await cafeService.getGstr1PreparationReport(params);
      setGstr1Report(data);
      return data;
    }
    if (tab === 'gstr2b') {
      const data = await cafeService.getGstr2bReconciliation(params);
      setGstr2bReport(data);
      return data;
    }
    const data = await cafeService.getGstr3bSummary(params);
    setGstr3bReport(data);
    return data;
  };

  const getOrFetchReportByTab = async (tab: GstReportTab): Promise<any> => {
    const existingByTab: Record<GstReportTab, any> = {
      sales: salesReport,
      purchases: purchaseReport,
      hsn: hsnReport,
      gstr1: gstr1Report,
      gstr2b: gstr2bReport,
      gstr3b: gstr3bReport,
    };
    return existingByTab[tab] || (await fetchReportByTab(tab));
  };

  const fetchAllGstReports = async (): Promise<Partial<Record<GstReportTab, any>>> => {
    const allTabs: GstReportTab[] = ['sales', 'purchases', 'hsn', 'gstr1', 'gstr2b', 'gstr3b'];
    const settled = await Promise.all(
      allTabs.map(async (tab) => {
        try {
          return [tab, await getOrFetchReportByTab(tab)] as const;
        } catch (err) {
          console.error(`Failed to load ${tab} GST section:`, err);
          return [tab, null] as const;
        }
      })
    );
    return Object.fromEntries(settled) as Partial<Record<GstReportTab, any>>;
  };

  const loadCurrentReport = async (): Promise<boolean> => {
    if (isRefreshingRef.current) return false;
    isRefreshingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      await fetchReportByTab(activeReportTab);
      return true;
    } catch (err: any) {
      console.error('Failed to load GST report:', err);
      setError(err?.message || 'Failed to load GST report data');
      return false;
    } finally {
      setLoading(false);
      isRefreshingRef.current = false;
    }
  };

  const handleManualRefresh = async () => {
    if (loading || isRefreshingRef.current) return;
    const ok = await loadCurrentReport();
    if (!ok) {
      showToast('error', error || 'Failed to refresh GST report');
    }
  };

  useEffect(() => {
    loadCurrentReport();
  }, [activeReportTab, dateFilter, businessId]);

  // Listen to refresh events dispatched from Settings top bar
  useEffect(() => {
    const handleSettingsRefresh = () => {
      loadCurrentReport();
    };
    window.addEventListener('cafe_gst_reports_refresh', handleSettingsRefresh);
    return () => {
      window.removeEventListener('cafe_gst_reports_refresh', handleSettingsRefresh);
    };
  }, [activeReportTab, dateFilter, businessId]);

  const buildCsvSectionBody = (target: GstReportTab, targetData: any): string => {
    let body = '';
    if (target === 'sales' && targetData) {
      body += 'Invoice Number,Invoice Date,Customer,GSTIN,Order Type,Taxable Value,GST Rate,CGST,SGST,IGST,Total GST,Total Invoice\n';
      targetData.invoices?.forEach((inv: any) => {
        body += `"${inv.invoiceNumber}","${inv.invoiceDate}","${inv.customerName || 'Walk-in'}","${inv.customerGstin || '-'}","${inv.orderType}",${inv.taxableValue},${inv.gstRate}%,${inv.cgst},${inv.sgst},${inv.igst},${inv.totalGst},${inv.invoiceTotal}\n`;
      });
    } else if (target === 'purchases' && targetData) {
      body += 'Invoice Number,Invoice Date,Supplier,Supplier GSTIN,Taxable Value,Tax Rate,CGST,SGST,IGST,Total GST,Invoice Total,ITC Eligibility,2B Match Status\n';
      targetData.invoices?.forEach((inv: any) => {
        body += `"${inv.invoiceNumber}","${inv.invoiceDate}","${inv.supplierName}","${inv.supplierGstin || '-'}",${inv.taxableValue},${inv.taxRate}%,${inv.cgst},${inv.sgst},${inv.igst},${inv.totalGst},${inv.invoiceTotal},"${inv.itcEligibility}","${inv.gstr2bMatchStatus}"\n`;
      });
    } else if (target === 'hsn' && targetData) {
      body += 'HSN/SAC Code,Description,UQC,Total Qty,Total Value,Taxable Value,Tax Rate,CGST,SGST,IGST,Total Tax\n';
      (targetData.rows || targetData.items || []).forEach((row: any) => {
        body += `"${row.hsnCode}","${row.description}","${row.uqc || 'NOS'}",${row.totalQuantity},${row.totalValue},${row.taxableValue},${row.taxRate}%,${row.cgstAmount},${row.sgstAmount},${row.igstAmount},${row.totalTaxAmount}\n`;
      });
    } else if (target === 'gstr1' && targetData) {
      body += 'GSTR-1 Section,Metric,Value\n';
      body += `"Return Period","Period","${targetData.returnPeriod || dateFilter}"\n`;
      body += `"Table 4: B2B Invoices","Invoice Count",${targetData.b2bInvoiceCount || 0}\n`;
      body += `"Table 4: B2B Invoices","Taxable Value",${targetData.b2bTaxableValue || 0}\n`;
      body += `"Table 4: B2B Invoices","CGST",${targetData.b2bCgst || 0}\n`;
      body += `"Table 4: B2B Invoices","SGST",${targetData.b2bSgst || 0}\n`;
      body += `"Table 4: B2B Invoices","Total Tax",${targetData.b2bTotalTax || 0}\n`;
      body += `"Table 7: B2C Small","Invoice Count",${targetData.b2csInvoiceCount || 0}\n`;
      body += `"Table 7: B2C Small","Taxable Value",${targetData.b2csTaxableValue || 0}\n`;
      body += `"Table 7: B2C Small","CGST",${targetData.b2csCgst || 0}\n`;
      body += `"Table 7: B2C Small","SGST",${targetData.b2csSgst || 0}\n`;
      body += `"Table 7: B2C Small","Total Tax",${targetData.b2csTotalTax || 0}\n`;
      body += `"Table 13: Documents","Document Prefix","${targetData.documentPrefix || 'INV'}"\n`;
      body += `"Table 13: Documents","From Serial","${targetData.fromSerial || '-'}"\n`;
      body += `"Table 13: Documents","To Serial","${targetData.toSerial || '-'}"\n`;
      body += `"Table 13: Documents","Total Issued",${targetData.totalIssued || 0}\n`;
      body += `"Table 13: Documents","Cancelled Count",${targetData.cancelledCount || 0}\n`;
      body += `"Table 13: Documents","Net Issued",${targetData.netIssued || 0}\n`;
    } else if (target === 'gstr2b' && targetData) {
      body += 'Invoice Number,Supplier,Supplier GSTIN,Books Taxable,Books Total Tax,GSTR-2B Total Tax,Match Status,ITC Action,Remarks\n';
      targetData.rows?.forEach((row: any) => {
        body += `"${row.invoiceNumber}","${row.supplierName}","${row.supplierGstin || '-'}",${row.booksTaxable},${row.booksTotalTax},${row.gstr2bTotalTax},"${row.matchStatus}","${row.itcAction}","${row.remarks || '-'}"\n`;
      });
    } else if (target === 'gstr3b' && targetData) {
      body += 'GSTR-3B Section,Field,Amount\n';
      body += `"Summary","Return Period","${targetData.period || dateFilter}"\n`;
      body += `"Summary","Net Cash Tax Payable",${targetData.netPayableTotal || 0}\n`;
      body += `"Summary","CGST Payable",${targetData.netPayableCgst || 0}\n`;
      body += `"Summary","SGST Payable",${targetData.netPayableSgst || 0}\n`;
      body += `"Table 3.1","Outward Taxable Value",${targetData.outwardTaxableValue || 0}\n`;
      body += `"Table 3.1","Central Tax (CGST)",${targetData.outwardCgst || 0}\n`;
      body += `"Table 3.1","State Tax (SGST)",${targetData.outwardSgst || 0}\n`;
      body += `"Table 3.1","Integrated Tax (IGST)",${targetData.outwardIgst || 0}\n`;
      body += `"Table 3.1","Total Outward Tax Liability",${targetData.outwardTotalTax || 0}\n`;
      body += `"Table 4","Total ITC Available",${targetData.itcAvailableTotal || 0}\n`;
      body += `"Table 4","Ineligible ITC (Sec 17(5))",${targetData.itcIneligibleTotal || 0}\n`;
      body += `"Table 4","Net Eligible CGST",${targetData.netItcCgst || 0}\n`;
      body += `"Table 4","Net Eligible SGST",${targetData.netItcSgst || 0}\n`;
      body += `"Table 4","Net ITC Available for Set-off",${targetData.netItcTotal || 0}\n`;
    } else {
      body += 'Report,Status,Generated\n';
      body += `"${target}","No Data","${new Date().toISOString()}"\n`;
    }
    return body;
  };

  const triggerCsvDownload = (filename: string, csvContent: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportAllCsv = async () => {
    if (isExportingAll) return;
    setIsExportingAll(true);
    try {
      const allReports = await fetchAllGstReports();
      const sectionOrder: { tab: GstReportTab; heading: string }[] = [
        { tab: 'sales', heading: '1. SALES GST (OUTWARD)' },
        { tab: 'purchases', heading: '2. PURCHASE GST (INWARD / ITC)' },
        { tab: 'hsn', heading: '3. HSN/SAC SUMMARY (TABLE 12)' },
        { tab: 'gstr1', heading: '4. GSTR-1 PREPARATION' },
        { tab: 'gstr2b', heading: '5. GSTR-2B / ITC RECONCILIATION' },
        { tab: 'gstr3b', heading: '6. GSTR-3B SUMMARY' },
      ];
      let csvContent = `\uFEFF"COMPLETE ALL-OVER GST REPORT","Period: ${getDateFilterLabel(dateFilter)}","GSTIN: ${settings?.gstNumber || settings?.gst || '27ABCDE1234F1Z5'}"\n\n`;
      sectionOrder.forEach(({ tab, heading }) => {
        csvContent += `"=== ${heading} ==="\n`;
        csvContent += buildCsvSectionBody(tab, allReports[tab]);
        csvContent += '\n';
      });
      const filename = `GST_ALL_OVER_Report_${dateFilter}.csv`;
      triggerCsvDownload(filename, csvContent);
      showToast('success', `All-Over GST CSV downloaded (${filename})`);
    } catch (err: any) {
      showToast('error', `Failed to export All-Over GST CSV: ${err?.message || 'Error'}`);
    } finally {
      setIsExportingAll(false);
    }
  };

  const handleExportAllPdf = async () => {
    if (isExportingAll) return;
    setIsExportingAll(true);
    try {
      const allReports = await fetchAllGstReports();
      const filename = exportAllGstReportsPdf({
        reports: allReports,
        settings,
        periodLabel: getDateFilterLabel(dateFilter),
      });
      showToast('success', `All-Over GST PDF downloaded (${filename})`);
    } catch (err: any) {
      console.error('Error generating All-Over GST PDF:', err);
      showToast('error', `Failed to generate All-Over GST PDF: ${err?.message || 'Error'}`);
    } finally {
      setIsExportingAll(false);
    }
  };

  const gstinDisplay = settings?.gstNumber || settings?.gst || '27ABCDE1234F1Z5';
  const tradeNameDisplay = settings?.tradeName || settings?.restaurantName || 'AJALKAR Cafe & Bistro';
  const legalNameDisplay = settings?.legalName || tradeNameDisplay;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      {/* Header Banner */}
      <div
        style={{
          position: 'relative',
          zIndex: 50,
          overflow: 'visible',
          background: 'var(--primary, #C18553)',
          borderRadius: '16px',
          padding: '20px 24px',
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          boxShadow: '0 4px 20px rgba(9, 51, 29, 0.2)',
          border: '1px solid rgba(197, 155, 39, 0.25)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.15)',
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
              }}
            >
              Statutory Tax Filing Suite
            </span>
            <span
              style={{
                fontSize: '0.78rem',
                color: 'rgba(255, 255, 255, 0.8)',
              }}
            >
              Indian Goods & Services Tax (GST)
            </span>
          </div>
          <h2
            style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              margin: '8px 0 4px 0',
              letterSpacing: '-0.3px',
              color: '#FFFFFF',
              textShadow: '0 1px 2px rgba(0, 0, 0, 0.4)',
            }}
          >
            GST Compliance &amp; Reconciliation Reports
          </h2>
          <div style={{ fontSize: '0.84rem', color: 'rgba(255, 255, 255, 0.85)', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <span><strong>GSTIN:</strong> {gstinDisplay}</span>
            <span>&bull;</span>
            <span><strong>Legal:</strong> {legalNameDisplay}</span>
            <span>&bull;</span>
            <span><strong>Trade:</strong> {tradeNameDisplay}</span>
          </div>
        </div>

        {/* Global Action Buttons */}
        {!readOnly && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Custom Date Filter Dropdown */}
            <div ref={dateDropdownRef} style={{ position: 'relative', zIndex: 60 }}>
              <button
                type="button"
                onClick={() => setIsDateDropdownOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={isDateDropdownOpen}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(255, 255, 255, 0.16)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  color: '#FFFFFF',
                  padding: '7px 12px',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  outline: 'none',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.24)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.16)')}
              >
                <Calendar size={14} color="#FFFFFF" />
                <span>{getDateFilterLabel(dateFilter)}</span>
                <ChevronDown
                  size={14}
                  color="#FFFFFF"
                  style={{
                    transform: isDateDropdownOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                />
              </button>

              {isDateDropdownOpen && (
                <div
                  role="listbox"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    zIndex: 1000,
                    minWidth: '180px',
                    background: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                    padding: '6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  {DATE_OPTIONS.map((opt) => {
                    const isSelected = dateFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setDateFilter(opt.value);
                          setIsDateDropdownOpen(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: isSelected ? 'var(--primary, #C18553)' : 'transparent',
                          color: isSelected ? '#FFFFFF' : '#1C1917',
                          fontSize: '0.82rem',
                          fontWeight: isSelected ? 700 : 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                          width: '100%',
                          transition: 'background 0.12s ease',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.background = '#F5EFE6';
                            e.currentTarget.style.color = 'var(--primary, #C18553)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.background = 'transparent';
                            e.currentTarget.style.color = '#1C1917';
                          }
                        }}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check size={14} color="#FFFFFF" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loading}
              className="cafe-btn cafe-btn--icon"
              style={{
                background: 'rgba(255, 255, 255, 0.15)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                width: '36px',
                height: '36px',
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.6 : 1,
              }}
              title={loading ? 'Refreshing...' : 'Refresh Report Data'}
              aria-label="Refresh Report Data"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>

            <div style={{ position: 'relative', zIndex: 70 }} ref={exportDropdownRef}>
              <button
                type="button"
                onClick={() => setShowExportMenu((prev) => !prev)}
                disabled={isExportingAll}
                className="cafe-btn cafe-btn--icon"
                style={{
                  background: '#FFFFFF',
                  color: 'var(--primary, #C18553)',
                  border: 'none',
                  width: '36px',
                  height: '36px',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '8px',
                  cursor: isExportingAll ? 'not-allowed' : 'pointer',
                  opacity: isExportingAll ? 0.7 : 1,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                }}
                title="Download All GST Reports (CSV / PDF)"
                aria-label="Download All GST Reports"
              >
                <Download size={16} />
              </button>

              {showExportMenu && (
                <div className="reports-export-dropdown-menu">
                  <button
                    type="button"
                    onClick={() => {
                      setShowExportMenu(false);
                      handleExportAllCsv();
                    }}
                    className="reports-export-dropdown-item"
                  >
                    <FileSpreadsheet size={16} color="#16A34A" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Download CSV</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary, #78716C)' }}>
                        All GST Sections (.csv)
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowExportMenu(false);
                      handleExportAllPdf();
                    }}
                    className="reports-export-dropdown-item"
                  >
                    <FileText size={16} color="#DC2626" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Download PDF</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary, #78716C)' }}>
                        All GST Sections (.pdf)
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Report Sub-Tabs Navigation */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '4px',
          borderBottom: '1px solid var(--border-subtle, #E2E8F0)',
          scrollbarWidth: 'none',
        }}
      >
        {[
          { id: 'sales', label: '1. Sales GST (Outward)', icon: <TrendingUp size={15} /> },
          { id: 'purchases', label: '2. Purchase GST (Inward / ITC)', icon: <ShoppingBag size={15} /> },
          { id: 'hsn', label: '3. HSN/SAC Summary', icon: <Layers size={15} /> },
          { id: 'gstr1', label: '4. GSTR-1 Preparation', icon: <FileCheck size={15} /> },
          { id: 'gstr2b', label: '5. GSTR-2B / ITC Reconciliation', icon: <GitCompare size={15} /> },
          { id: 'gstr3b', label: '6. GSTR-3B Summary', icon: <PieChart size={15} /> },
        ].map((tab) => {
          const isAct = activeReportTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveReportTab(tab.id as GstReportTab)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '10px 10px 0 0',
                border: isAct ? 'none' : '1px solid #E8E5DF',
                borderBottom: 'none',
                background: isAct ? 'var(--primary, #C18553)' : 'var(--bg-secondary, #F7F7F5)',
                color: isAct ? '#FFFFFF' : '#171044',
                fontWeight: isAct ? 800 : 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {error && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '10px',
            padding: '12px 16px',
            color: '#991B1B',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '0.85rem',
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: SALES GST REPORT */}
      {activeReportTab === 'sales' && salesReport && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Summary Metric Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
            }}
          >
            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Taxable Sales</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(salesReport.totalTaxableValue || 0).toFixed(2)}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>{salesReport.totalInvoices} Invoices Issued</div>
            </div>

            <div style={{ background: '#FAF0E4', padding: '14px', borderRadius: '12px', border: '1px solid #E8CFB8' }}>
              <div style={{ fontSize: '0.74rem', color: '#8C5B3D', fontWeight: 700, textTransform: 'uppercase' }}>Central GST (CGST)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#8C5B3D', marginTop: '4px' }}>
                ₹{Number(salesReport.totalCgst || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ background: '#ECFDF5', padding: '14px', borderRadius: '12px', border: '1px solid #BBF7D0' }}>
              <div style={{ fontSize: '0.74rem', color: '#15803D', fontWeight: 700, textTransform: 'uppercase' }}>State GST (SGST)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803D', marginTop: '4px' }}>
                ₹{Number(salesReport.totalSgst || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ background: '#FAF5FF', padding: '14px', borderRadius: '12px', border: '1px solid #E9D5FF' }}>
              <div style={{ fontSize: '0.74rem', color: '#6B21A8', fontWeight: 700, textTransform: 'uppercase' }}>Integrated GST (IGST)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#6B21A8', marginTop: '4px' }}>
                ₹{Number(salesReport.totalIgst || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ background: '#FFF7ED', padding: '14px', borderRadius: '12px', border: '1px solid #FFEDD5' }}>
              <div style={{ fontSize: '0.74rem', color: '#C2410C', fontWeight: 700, textTransform: 'uppercase' }}>Total GST Collected</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#C2410C', marginTop: '4px' }}>
                ₹{Number(salesReport.totalGst || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#334155', fontWeight: 700, textTransform: 'uppercase' }}>Total Invoiced Value</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(salesReport.totalInvoiceValue || 0).toFixed(2)}
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle, #E2E8F0)',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
            }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800 }}>Outward Invoices Register</h4>
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Showing {salesReport.invoices.length} transactions</span>
              </div>
            </div>

            <CafeTable
              data={salesReport.invoices}
              minWidth="980px"
              keyExtractor={(inv, idx) => inv.invoiceNumber || idx}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage="No sales invoices recorded for this period."
              columns={[
                {
                  key: 'invoiceNumber',
                  header: 'Invoice No',
                  width: '130px',
                  render: (inv) => <span className="cafe-table-ref-code">{inv.invoiceNumber}</span>,
                },
                {
                  key: 'invoiceDate',
                  header: 'Date',
                  width: '120px',
                  render: (inv) => <span className="cafe-table-date-cell">{inv.invoiceDate}</span>,
                },
                {
                  key: 'customer',
                  header: 'Customer / GSTIN',
                  width: '200px',
                  render: (inv) => (
                    <div>
                      <div className="cafe-table-entity-name">{inv.customerName || 'Walk-in'}</div>
                      {inv.customerGstin && (
                        <div style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 700, marginTop: '2px' }}>
                          GSTIN: {inv.customerGstin}
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'orderType',
                  header: 'Type',
                  width: '110px',
                  render: (inv) => <CafeBadge variant="neutral" size="sm">{inv.orderType}</CafeBadge>,
                },
                {
                  key: 'taxableValue',
                  header: 'Taxable Val',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#1E293B', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.taxableValue).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'gstRate',
                  header: 'Rate',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 650, color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                      {inv.gstRate}%
                    </span>
                  ),
                },
                {
                  key: 'cgst',
                  header: 'CGST',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#8C5B3D', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.cgst).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'sgst',
                  header: 'SGST',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#15803D', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.sgst).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'totalGst',
                  header: 'Total Tax',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#C2410C', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.totalGst).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'invoiceTotal',
                  header: 'Total Amount',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 700, color: 'var(--primary, #C18553)', fontSize: '1.05rem', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.invoiceTotal).toFixed(2)}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 2: PURCHASE GST REPORT */}
      {activeReportTab === 'purchases' && purchaseReport && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
            }}
          >
            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Taxable Purchases</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(purchaseReport.totalTaxableValue || 0).toFixed(2)}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>{purchaseReport.totalInvoices} Invoices</div>
            </div>

            <div style={{ background: '#ECFDF5', padding: '14px', borderRadius: '12px', border: '1px solid #BBF7D0' }}>
              <div style={{ fontSize: '0.74rem', color: '#15803D', fontWeight: 700, textTransform: 'uppercase' }}>Eligible ITC Available</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803D', marginTop: '4px' }}>
                ₹{Number(purchaseReport.totalEligibleItc || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ background: '#FEF2F2', padding: '14px', borderRadius: '12px', border: '1px solid #FECACA' }}>
              <div style={{ fontSize: '0.74rem', color: '#991B1B', fontWeight: 700, textTransform: 'uppercase' }}>Ineligible ITC (Sec 17(5))</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#991B1B', marginTop: '4px' }}>
                ₹{Number(purchaseReport.totalIneligibleItc || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ background: '#FFF7ED', padding: '14px', borderRadius: '12px', border: '1px solid #FFEDD5' }}>
              <div style={{ fontSize: '0.74rem', color: '#C2410C', fontWeight: 700, textTransform: 'uppercase' }}>Total Inward Tax Paid</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#C2410C', marginTop: '4px' }}>
                ₹{Number(purchaseReport.totalGst || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#334155', fontWeight: 700, textTransform: 'uppercase' }}>Gross Purchase Value</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(purchaseReport.totalPurchaseValue || 0).toFixed(2)}
              </div>
            </div>
          </div>

          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle, #E2E8F0)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800 }}>Inward Supplier Invoices &amp; ITC Register</h4>
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Showing {purchaseReport.invoices.length} invoices</span>
              </div>
            </div>

            <CafeTable
              data={purchaseReport.invoices}
              minWidth="980px"
              keyExtractor={(inv, idx) => inv.invoiceNumber || idx}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage="No supplier purchase invoices found for this period."
              columns={[
                {
                  key: 'invoiceNumber',
                  header: 'Invoice No',
                  width: '130px',
                  render: (inv) => <span className="cafe-table-ref-code">{inv.invoiceNumber}</span>,
                },
                {
                  key: 'invoiceDate',
                  header: 'Date',
                  width: '120px',
                  render: (inv) => <span className="cafe-table-date-cell">{inv.invoiceDate}</span>,
                },
                {
                  key: 'supplier',
                  header: 'Supplier / GSTIN',
                  width: '200px',
                  render: (inv) => (
                    <div>
                      <div className="cafe-table-entity-name">{inv.supplierName}</div>
                      {inv.supplierGstin && (
                        <div style={{ fontSize: '0.82rem', color: '#C18553', fontWeight: 700, marginTop: '2px' }}>
                          GSTIN: {inv.supplierGstin}
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'taxableValue',
                  header: 'Taxable Val',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#1E293B', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.taxableValue).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'taxRate',
                  header: 'Rate',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 650, color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                      {inv.taxRate}%
                    </span>
                  ),
                },
                {
                  key: 'cgst',
                  header: 'CGST',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#8C5B3D', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.cgst).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'sgst',
                  header: 'SGST',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#15803D', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.sgst).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'totalGst',
                  header: 'Total Tax',
                  align: 'right',
                  render: (inv) => (
                    <span style={{ fontWeight: 600, color: '#C2410C', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(inv.totalGst).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'itcEligibility',
                  header: 'ITC Eligibility',
                  align: 'center',
                  render: (inv) => (
                    <CafeBadge
                      variant={inv.itcEligibility === 'ELIGIBLE' ? 'success' : 'error'}
                      size="sm"
                    >
                      {inv.itcEligibility}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'gstr2bMatchStatus',
                  header: 'GSTR-2B Status',
                  align: 'center',
                  render: (inv) => (
                    <CafeBadge
                      variant={inv.gstr2bMatchStatus === 'MATCHED' ? 'info' : 'warning'}
                      size="sm"
                    >
                      {inv.gstr2bMatchStatus}
                    </CafeBadge>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 3: HSN/SAC SUMMARY */}
      {activeReportTab === 'hsn' && hsnReport && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
            }}
          >
            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Total Items Dispatched</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                {hsnReport.totalQuantity} Units
              </div>
            </div>
            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Taxable Turnover</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(hsnReport.totalTaxableValue || 0).toFixed(2)}
              </div>
            </div>
            <div style={{ background: '#FAF0E4', padding: '14px', borderRadius: '12px', border: '1px solid #E8CFB8' }}>
              <div style={{ fontSize: '0.74rem', color: '#8C5B3D', fontWeight: 700, textTransform: 'uppercase' }}>Total CGST</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#8C5B3D', marginTop: '4px' }}>
                ₹{Number(hsnReport.totalCgst || 0).toFixed(2)}
              </div>
            </div>
            <div style={{ background: '#ECFDF5', padding: '14px', borderRadius: '12px', border: '1px solid #BBF7D0' }}>
              <div style={{ fontSize: '0.74rem', color: '#15803D', fontWeight: 700, textTransform: 'uppercase' }}>Total SGST</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803D', marginTop: '4px' }}>
                ₹{Number(hsnReport.totalSgst || 0).toFixed(2)}
              </div>
            </div>
            <div style={{ background: '#FFF7ED', padding: '14px', borderRadius: '12px', border: '1px solid #FFEDD5' }}>
              <div style={{ fontSize: '0.74rem', color: '#C2410C', fontWeight: 700, textTransform: 'uppercase' }}>Total Tax Amount</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#C2410C', marginTop: '4px' }}>
                ₹{Number(hsnReport.totalTax || 0).toFixed(2)}
              </div>
            </div>
          </div>

          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle, #E2E8F0)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800 }}>Table 12: HSN/SAC Summary of Outward Supplies</h4>
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Showing {hsnReport.rows.length} HSN categories</span>
              </div>
            </div>

            <CafeTable
              data={hsnReport.rows}
              minWidth="950px"
              keyExtractor={(row, idx) => row.hsnCode || idx}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage="No HSN/SAC categorized records found."
              columns={[
                {
                  key: 'hsnCode',
                  header: 'HSN / SAC',
                  width: '120px',
                  render: (row) => (
                    <span className="cafe-table-ref-code" style={{ color: 'var(--primary, #C18553)' }}>
                      {row.hsnCode}
                    </span>
                  ),
                },
                {
                  key: 'description',
                  header: 'Description of Service/Goods',
                  width: '240px',
                  render: (row) => <span className="cafe-table-entity-name">{row.description}</span>,
                },
                {
                  key: 'uqc',
                  header: 'UQC',
                  width: '80px',
                  render: (row) => (
                    <CafeBadge variant="neutral" size="sm">
                      {row.uqc}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'totalQuantity',
                  header: 'Total Qty',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 700, color: '#1E293B', fontVariantNumeric: 'tabular-nums' }}>
                      {row.totalQuantity}
                    </span>
                  ),
                },
                {
                  key: 'totalValue',
                  header: 'Total Value',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 600, color: '#1E293B', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.totalValue).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'taxableValue',
                  header: 'Taxable Value',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 600, color: 'var(--primary, #C18553)', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.taxableValue).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'taxRate',
                  header: 'Rate',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 650, color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                      {row.taxRate}%
                    </span>
                  ),
                },
                {
                  key: 'cgstAmount',
                  header: 'CGST',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 600, color: '#8C5B3D', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.cgstAmount).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'sgstAmount',
                  header: 'SGST',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 600, color: '#15803D', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.sgstAmount).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'totalTaxAmount',
                  header: 'Total Tax',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 700, color: '#C2410C', fontSize: '1.05rem', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.totalTaxAmount).toFixed(2)}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 4: GSTR-1 PREPARATION REPORT */}
      {activeReportTab === 'gstr1' && gstr1Report && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Statutory Notice & Section Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', padding: '12px 16px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem', color: '#92400E', flex: '1 1 300px' }}>
              <Info size={16} />
              <span>
                <strong>GSTR-1 Preparation View:</strong> Prepared from real order records for return period <strong>{gstr1Report.returnPeriod}</strong>. Ready for offline GST tool JSON generation or return upload.
              </span>
            </div>
          </div>

          {/* Section 4 & 7 Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            {/* Table 4: B2B Invoices */}
            <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
                  Table 4: B2B Tax Invoices
                </h4>
                <span style={{ fontSize: '0.72rem', background: '#E8CFB8', color: '#8C5B3D', padding: '3px 8px', borderRadius: '12px', fontWeight: 700 }}>
                  {gstr1Report.b2bInvoiceCount} Invoices
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Taxable Value:</span>
                  <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{Number(gstr1Report.b2bTaxableValue || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Central GST (CGST):</span>
                  <span style={{ fontWeight: 700, color: '#8C5B3D' }}>₹{Number(gstr1Report.b2bCgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>State GST (SGST):</span>
                  <span style={{ fontWeight: 700, color: '#15803D' }}>₹{Number(gstr1Report.b2bSgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', borderTop: '1px solid #F1F5F9', paddingTop: '6px' }}>
                  <span style={{ fontWeight: 750 }}>Total Tax:</span>
                  <span style={{ fontWeight: 800, color: '#C2410C' }}>₹{Number(gstr1Report.b2bTotalTax || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Table 7: B2C Small Invoices */}
            <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
                  Table 7: B2C (Others / Consumer)
                </h4>
                <span style={{ fontSize: '0.72rem', background: '#DCFCE7', color: '#15803D', padding: '3px 8px', borderRadius: '12px', fontWeight: 700 }}>
                  {gstr1Report.b2csInvoiceCount} Dine-in/Takeaway Bills
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Taxable Value:</span>
                  <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{Number(gstr1Report.b2csTaxableValue || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>Central GST (CGST):</span>
                  <span style={{ fontWeight: 700, color: '#8C5B3D' }}>₹{Number(gstr1Report.b2csCgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>State GST (SGST):</span>
                  <span style={{ fontWeight: 700, color: '#15803D' }}>₹{Number(gstr1Report.b2csSgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', borderTop: '1px solid #F1F5F9', paddingTop: '6px' }}>
                  <span style={{ fontWeight: 750 }}>Total Tax:</span>
                  <span style={{ fontWeight: 800, color: '#C2410C' }}>₹{Number(gstr1Report.b2csTotalTax || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Table 13: Documents Summary */}
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '18px' }}>
            <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
              Table 13: Documents Issued During Period
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', fontSize: '0.82rem' }}>
              <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '8px' }}>
                <span style={{ color: '#64748B' }}>Prefix:</span>
                <div style={{ fontWeight: 800, marginTop: '2px' }}>{gstr1Report.documentPrefix || 'INV'}</div>
              </div>
              <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '8px' }}>
                <span style={{ color: '#64748B' }}>From Serial:</span>
                <div style={{ fontWeight: 800, marginTop: '2px' }}>{gstr1Report.fromSerial || '-'}</div>
              </div>
              <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '8px' }}>
                <span style={{ color: '#64748B' }}>To Serial:</span>
                <div style={{ fontWeight: 800, marginTop: '2px' }}>{gstr1Report.toSerial || '-'}</div>
              </div>
              <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '8px' }}>
                <span style={{ color: '#64748B' }}>Total Issued:</span>
                <div style={{ fontWeight: 800, marginTop: '2px' }}>{gstr1Report.totalIssued}</div>
              </div>
              <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '8px' }}>
                <span style={{ color: '#64748B' }}>Cancelled / Void:</span>
                <div style={{ fontWeight: 800, color: '#DC2626', marginTop: '2px' }}>{gstr1Report.cancelledCount}</div>
              </div>
              <div style={{ padding: '10px', background: '#ECFDF5', borderRadius: '8px' }}>
                <span style={{ color: '#166534' }}>Net Active Invoices:</span>
                <div style={{ fontWeight: 800, color: '#15803D', marginTop: '2px' }}>{gstr1Report.netIssued}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: GSTR-2B / ITC RECONCILIATION */}
      {activeReportTab === 'gstr2b' && gstr2bReport && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '14px 18px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <div style={{ fontWeight: 800, color: '#166534', fontSize: '0.95rem' }}>
                Automated 2-Way GSTR-2B ITC Reconciliation
              </div>
              <div style={{ fontSize: '0.8rem', color: '#15803D', marginTop: '2px' }}>
                Matches internal Purchase Invoices against supplier filings in GSTR-2B to avoid fraudulent or ineligible ITC claims.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <span style={{ background: '#DCFCE7', color: '#15803D', fontWeight: 800, fontSize: '0.78rem', padding: '4px 10px', borderRadius: '999px' }}>
                {gstr2bReport.matchedCount} Fully Matched
              </span>
              <span style={{ background: '#FEF3C7', color: '#B45309', fontWeight: 800, fontSize: '0.78rem', padding: '4px 10px', borderRadius: '999px' }}>
                {gstr2bReport.mismatchCount} Mismatch
              </span>
              <span style={{ background: '#FEE2E2', color: '#991B1B', fontWeight: 800, fontSize: '0.78rem', padding: '4px 10px', borderRadius: '999px' }}>
                {gstr2bReport.missingIn2bCount} Missing in 2B
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
            }}
          >
            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>ITC As Per Books</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(gstr2bReport.itcAvailableInBooks || 0).toFixed(2)}
              </div>
            </div>
            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>ITC As Per GSTR-2B</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(gstr2bReport.itcAvailableIn2B || 0).toFixed(2)}
              </div>
            </div>
            <div style={{ background: '#FAF0E4', padding: '14px', borderRadius: '12px', border: '1px solid #E8CFB8' }}>
              <div style={{ fontSize: '0.74rem', color: '#8C5B3D', fontWeight: 700, textTransform: 'uppercase' }}>Reconciled Claimable ITC</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#8C5B3D', marginTop: '4px' }}>
                ₹{Number(gstr2bReport.reconciledItcAmount || 0).toFixed(2)}
              </div>
            </div>
            <div style={{ background: '#FEF2F2', padding: '14px', borderRadius: '12px', border: '1px solid #FECACA' }}>
              <div style={{ fontSize: '0.74rem', color: '#991B1B', fontWeight: 700, textTransform: 'uppercase' }}>Variance / Difference</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#991B1B', marginTop: '4px' }}>
                ₹{Number(gstr2bReport.differenceAmount || 0).toFixed(2)}
              </div>
            </div>
          </div>

          {/* Reconciliation Table */}
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle, #E2E8F0)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800 }}>Invoice-by-Invoice ITC Audit</h4>
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Showing {gstr2bReport.rows.length} reconciliation records</span>
              </div>
            </div>

            <CafeTable
              data={gstr2bReport.rows}
              minWidth="950px"
              keyExtractor={(row, idx) => row.invoiceNumber || idx}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage="No invoices required reconciliation for this period."
              columns={[
                {
                  key: 'invoiceNumber',
                  header: 'Invoice No',
                  width: '130px',
                  render: (row) => <span className="cafe-table-ref-code">{row.invoiceNumber}</span>,
                },
                {
                  key: 'supplier',
                  header: 'Supplier / GSTIN',
                  width: '200px',
                  render: (row) => (
                    <div>
                      <div className="cafe-table-entity-name">{row.supplierName}</div>
                      <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '2px' }}>
                        {row.supplierGstin || '-'}
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'booksTaxable',
                  header: 'Books Taxable',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 600, color: '#1E293B', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.booksTaxable).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'booksTotalTax',
                  header: 'Books ITC',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 600, color: 'var(--primary, #C18553)', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.booksTotalTax).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'gstr2bTotalTax',
                  header: '2B ITC',
                  align: 'right',
                  render: (row) => (
                    <span style={{ fontWeight: 600, color: '#8C5B3D', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{Number(row.gstr2bTotalTax).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: 'matchStatus',
                  header: 'Recon Status',
                  align: 'center',
                  render: (row) => (
                    <CafeBadge
                      variant={
                        row.matchStatus === 'MATCHED'
                          ? 'success'
                          : row.matchStatus === 'MISMATCH'
                          ? 'warning'
                          : 'error'
                      }
                      size="sm"
                    >
                      {row.matchStatus}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'itcAction',
                  header: 'ITC Action',
                  render: (row) => (
                    <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#334155' }}>
                      {row.itcAction}
                    </span>
                  ),
                },
                {
                  key: 'remarks',
                  header: 'Remarks',
                  render: (row) => <span style={{ fontSize: '0.85rem', color: '#64748B' }}>{row.remarks || '-'}</span>,
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 6: GSTR-3B SUMMARY REPORT */}
      {activeReportTab === 'gstr3b' && gstr3bReport && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Statutory Liability Banner */}
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '14px',
              border: '1.5px solid #E2E8F0',
              padding: '20px 24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#C2410C', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Net Cash Tax Payable (After ITC Offset)
              </span>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0F172A', marginTop: '4px' }}>
                ₹{Number(gstr3bReport.netPayableTotal || 0).toFixed(2)}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                Period: <strong>{gstr3bReport.period}</strong> &bull; Total Tax: ₹{Number(gstr3bReport.outwardTotalTax || 0).toFixed(2)} &minus; Eligible ITC: ₹{Number(gstr3bReport.netItcTotal || 0).toFixed(2)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ background: '#FAF0E4', padding: '10px 16px', borderRadius: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: '#8C5B3D', fontWeight: 700 }}>CGST Payable</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 850, color: '#8C5B3D' }}>₹{Number(gstr3bReport.netPayableCgst || 0).toFixed(2)}</div>
              </div>
              <div style={{ background: '#ECFDF5', padding: '10px 16px', borderRadius: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: '#15803D', fontWeight: 700 }}>SGST Payable</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 850, color: '#15803D' }}>₹{Number(gstr3bReport.netPayableSgst || 0).toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* Form 3.1 & Form 4 side-by-side or stacked */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '16px' }}>
            {/* Table 3.1 Outward Supplies */}
            <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '18px' }}>
              <h4 style={{ margin: '0 0 14px 0', fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
                3.1 Details of Outward Supplies &amp; Liabilities
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                  <span style={{ color: '#475569' }}>Total Taxable Value (Food &amp; Services):</span>
                  <span style={{ fontWeight: 750 }}>₹{Number(gstr3bReport.outwardTaxableValue || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8C5B3D' }}>
                  <span>Central Tax (CGST):</span>
                  <span style={{ fontWeight: 750 }}>₹{Number(gstr3bReport.outwardCgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803D' }}>
                  <span>State Tax (SGST):</span>
                  <span style={{ fontWeight: 750 }}>₹{Number(gstr3bReport.outwardSgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6B21A8' }}>
                  <span>Integrated Tax (IGST):</span>
                  <span style={{ fontWeight: 750 }}>₹{Number(gstr3bReport.outwardIgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E2E8F0', paddingTop: '8px' }}>
                  <span style={{ fontWeight: 800 }}>Total Outward Tax Liability:</span>
                  <span style={{ fontWeight: 850, color: '#C2410C' }}>₹{Number(gstr3bReport.outwardTotalTax || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Table 4 Eligible ITC */}
            <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '18px' }}>
              <h4 style={{ margin: '0 0 14px 0', fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
                4. Eligible Input Tax Credit (ITC)
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                  <span style={{ color: '#475569' }}>Total ITC Available on Inward Supplies:</span>
                  <span style={{ fontWeight: 750, color: '#059669' }}>₹{Number(gstr3bReport.itcAvailableTotal || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#991B1B' }}>
                  <span>Less: Ineligible ITC / Blocked (Sec 17(5)):</span>
                  <span style={{ fontWeight: 750 }}>&minus; ₹{Number(gstr3bReport.itcIneligibleTotal || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8C5B3D' }}>
                  <span>Net Eligible CGST:</span>
                  <span style={{ fontWeight: 750 }}>₹{Number(gstr3bReport.netItcCgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803D' }}>
                  <span>Net Eligible SGST:</span>
                  <span style={{ fontWeight: 750 }}>₹{Number(gstr3bReport.netItcSgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E2E8F0', paddingTop: '8px' }}>
                  <span style={{ fontWeight: 800 }}>Net ITC Available for Set-off:</span>
                  <span style={{ fontWeight: 850, color: '#15803D' }}>₹{Number(gstr3bReport.netItcTotal || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* Dedicated Clean Printable Report Container                    */}
      {/* Uses .printable-content and .gst-printable-report classes     */}
      {/* ============================================================ */}
      <div id="gst-report-print-root" className="printable-content gst-printable-report" style={{ color: '#000000', background: '#FFFFFF', padding: '16px' }}>
        {/* Printable Business Header */}
        <div style={{ borderBottom: '2px solid #000000', paddingBottom: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h1 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 4px 0', color: '#000000' }}>
                {legalNameDisplay}
              </h1>
              {tradeNameDisplay && tradeNameDisplay !== legalNameDisplay && (
                <div style={{ fontSize: '13px', color: '#333333', marginBottom: '2px' }}>
                  Trade Name: <strong>{tradeNameDisplay}</strong>
                </div>
              )}
              <div style={{ fontSize: '12px', color: '#333333' }}>
                GSTIN: <strong>{gstinDisplay}</strong>
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '12px', color: '#333333' }}>
              <div style={{ fontWeight: 700 }}>GST Statutory Filing &amp; Reconciliation</div>
              <div>Date Period: <strong>{getDateFilterLabel(dateFilter)}</strong></div>
              <div>Printed: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
            </div>
          </div>
          <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px dashed #666666', fontSize: '15px', fontWeight: 800, color: '#000000' }}>
            {activeReportTab === 'sales' && '1. Sales GST (Outward Supplies) Register'}
            {activeReportTab === 'purchases' && '2. Purchase GST (Inward Supplies / ITC) Register'}
            {activeReportTab === 'hsn' && '3. Table 12: HSN / SAC Summary of Outward Supplies'}
            {activeReportTab === 'gstr1' && `4. GSTR-1 Return Preparation Statement (Period: ${gstr1Report?.returnPeriod || getDateFilterLabel(dateFilter)})`}
            {activeReportTab === 'gstr2b' && '5. GSTR-2B / ITC Reconciliation Audit Report'}
            {activeReportTab === 'gstr3b' && `6. GSTR-3B Monthly Return Summary (Period: ${gstr3bReport?.period || getDateFilterLabel(dateFilter)})`}
          </div>
        </div>

        {/* Section 1 Print: Sales */}
        {activeReportTab === 'sales' && salesReport && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Taxable Sales</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(salesReport.totalTaxableValue || 0).toFixed(2)}</div>
                <div style={{ fontSize: '10px', color: '#666666' }}>{salesReport.totalInvoices} Invoices</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Central GST (CGST)</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(salesReport.totalCgst || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>State GST (SGST)</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(salesReport.totalSgst || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Total Tax Liability</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(salesReport.totalGst || 0).toFixed(2)}</div>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '16px' }}>
              <thead>
                <tr style={{ background: '#F1F1F1', borderBottom: '1.5px solid #000000' }}>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Invoice #</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Date</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Customer / GSTIN</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Type</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Taxable Val</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Rate</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>CGST</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>SGST</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Total Tax</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Total Amount</th>
                </tr>
              </thead>
              <tbody>
                {salesReport.invoices.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: '16px', textAlign: 'center', border: '1px solid #DDDDDD' }}>No sales invoices for this period.</td>
                  </tr>
                ) : (
                  salesReport.invoices.map((inv, idx) => (
                    <tr key={idx} style={{ pageBreakInside: 'avoid' }}>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', fontWeight: 700 }}>{inv.invoiceNumber}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{inv.invoiceDate}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{inv.customerName || 'Walk-in'}{inv.customerGstin ? ` (${inv.customerGstin})` : ''}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{inv.orderType}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(inv.taxableValue).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>{inv.gstRate}%</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(inv.cgst).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(inv.sgst).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right', fontWeight: 700 }}>₹{Number(inv.totalGst).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right', fontWeight: 700 }}>₹{Number(inv.invoiceTotal).toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 2 Print: Purchases */}
        {activeReportTab === 'purchases' && purchaseReport && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Taxable Purchases</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(purchaseReport.totalTaxableValue || 0).toFixed(2)}</div>
                <div style={{ fontSize: '10px', color: '#666666' }}>{purchaseReport.totalInvoices} Invoices</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Eligible ITC</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(purchaseReport.totalEligibleItc || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Ineligible ITC (Sec 17(5))</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(purchaseReport.totalIneligibleItc || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Total Inward Tax</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(purchaseReport.totalGst || 0).toFixed(2)}</div>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '16px' }}>
              <thead>
                <tr style={{ background: '#F1F1F1', borderBottom: '1.5px solid #000000' }}>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Invoice #</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Date</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Supplier / GSTIN</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Taxable Val</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Rate</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>CGST</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>SGST</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Total Tax</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>ITC Eligibility</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>GSTR-2B Status</th>
                </tr>
              </thead>
              <tbody>
                {purchaseReport.invoices.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: '16px', textAlign: 'center', border: '1px solid #DDDDDD' }}>No purchase invoices for this period.</td>
                  </tr>
                ) : (
                  purchaseReport.invoices.map((inv, idx) => (
                    <tr key={idx} style={{ pageBreakInside: 'avoid' }}>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', fontWeight: 700 }}>{inv.invoiceNumber}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{inv.invoiceDate}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{inv.supplierName}{inv.supplierGstin ? ` (${inv.supplierGstin})` : ''}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(inv.taxableValue).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>{inv.taxRate}%</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(inv.cgst).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(inv.sgst).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right', fontWeight: 700 }}>₹{Number(inv.totalGst).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{inv.itcEligibility}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{inv.gstr2bMatchStatus}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 3 Print: HSN Summary */}
        {activeReportTab === 'hsn' && hsnReport && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Total Qty Dispatched</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>{hsnReport.totalQuantity} Units</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Taxable Turnover</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(hsnReport.totalTaxableValue || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Total CGST</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(hsnReport.totalCgst || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase' }}>Total Tax Amount</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(hsnReport.totalTax || 0).toFixed(2)}</div>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '16px' }}>
              <thead>
                <tr style={{ background: '#F1F1F1', borderBottom: '1.5px solid #000000' }}>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>HSN / SAC</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Description of Service/Goods</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>UQC</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Qty</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Total Value</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Taxable Val</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Rate</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>CGST</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>SGST</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Total Tax</th>
                </tr>
              </thead>
              <tbody>
                {hsnReport.rows.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: '16px', textAlign: 'center', border: '1px solid #DDDDDD' }}>No HSN/SAC records for this period.</td>
                  </tr>
                ) : (
                  hsnReport.rows.map((row, idx) => (
                    <tr key={idx} style={{ pageBreakInside: 'avoid' }}>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', fontWeight: 700 }}>{row.hsnCode}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{row.description}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{row.uqc}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>{row.totalQuantity}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(row.totalValue).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(row.taxableValue).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>{row.taxRate}%</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(row.cgstAmount).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(row.sgstAmount).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right', fontWeight: 700 }}>₹{Number(row.totalTaxAmount).toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 4 Print: GSTR-1 */}
        {activeReportTab === 'gstr1' && gstr1Report && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', marginBottom: '16px' }}>
              <div style={{ border: '1px solid #000000', padding: '12px', borderRadius: '4px' }}>
                <div style={{ fontWeight: 800, fontSize: '13px', borderBottom: '1px solid #DDDDDD', paddingBottom: '4px', marginBottom: '8px' }}>
                  Table 4: B2B Invoices ({gstr1Report.b2bInvoiceCount} Invoices)
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Taxable Value:</span>
                  <strong>₹{Number(gstr1Report.b2bTaxableValue || 0).toFixed(2)}</strong>
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>CGST:</span>
                  <span>₹{Number(gstr1Report.b2bCgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>SGST:</span>
                  <span>₹{Number(gstr1Report.b2bSgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #DDDDDD', paddingTop: '4px' }}>
                  <strong>Total Tax:</strong>
                  <strong>₹{Number(gstr1Report.b2bTotalTax || 0).toFixed(2)}</strong>
                </div>
              </div>

              <div style={{ border: '1px solid #000000', padding: '12px', borderRadius: '4px' }}>
                <div style={{ fontWeight: 800, fontSize: '13px', borderBottom: '1px solid #DDDDDD', paddingBottom: '4px', marginBottom: '8px' }}>
                  Table 7: B2C Small ({gstr1Report.b2csInvoiceCount} Bills)
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Taxable Value:</span>
                  <strong>₹{Number(gstr1Report.b2csTaxableValue || 0).toFixed(2)}</strong>
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>CGST:</span>
                  <span>₹{Number(gstr1Report.b2csCgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>SGST:</span>
                  <span>₹{Number(gstr1Report.b2csSgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #DDDDDD', paddingTop: '4px' }}>
                  <strong>Total Tax:</strong>
                  <strong>₹{Number(gstr1Report.b2csTotalTax || 0).toFixed(2)}</strong>
                </div>
              </div>
            </div>

            <div style={{ border: '1px solid #CCCCCC', padding: '10px', borderRadius: '4px', fontSize: '11px' }}>
              <div style={{ fontWeight: 800, marginBottom: '6px' }}>Table 13: Documents Summary</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
                <div>Prefix: <strong>{gstr1Report.documentPrefix || 'INV'}</strong></div>
                <div>From: <strong>{gstr1Report.fromSerial || '-'}</strong></div>
                <div>To: <strong>{gstr1Report.toSerial || '-'}</strong></div>
                <div>Total: <strong>{gstr1Report.totalIssued}</strong></div>
                <div>Cancelled: <strong>{gstr1Report.cancelledCount}</strong></div>
                <div>Net Active: <strong>{gstr1Report.netIssued}</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* Section 5 Print: GSTR-2B Recon */}
        {activeReportTab === 'gstr2b' && gstr2bReport && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666' }}>ITC AS PER BOOKS</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(gstr2bReport.itcAvailableInBooks || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666' }}>ITC AS PER GSTR-2B</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(gstr2bReport.itcAvailableIn2B || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666' }}>RECONCILED CLAIMABLE</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(gstr2bReport.reconciledItcAmount || 0).toFixed(2)}</div>
              </div>
              <div style={{ border: '1px solid #CCCCCC', padding: '8px', borderRadius: '4px' }}>
                <div style={{ fontSize: '10px', color: '#666666' }}>VARIANCE / DIFFERENCE</div>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>₹{Number(gstr2bReport.differenceAmount || 0).toFixed(2)}</div>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '16px' }}>
              <thead>
                <tr style={{ background: '#F1F1F1', borderBottom: '1.5px solid #000000' }}>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Invoice #</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Supplier / GSTIN</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Books Taxable</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>Books ITC</th>
                  <th style={{ padding: '6px', textAlign: 'right', border: '1px solid #DDDDDD' }}>2B ITC</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>Status</th>
                  <th style={{ padding: '6px', textAlign: 'left', border: '1px solid #DDDDDD' }}>ITC Action</th>
                </tr>
              </thead>
              <tbody>
                {gstr2bReport.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '16px', textAlign: 'center', border: '1px solid #DDDDDD' }}>No reconciliation records for this period.</td>
                  </tr>
                ) : (
                  gstr2bReport.rows.map((row, idx) => (
                    <tr key={idx} style={{ pageBreakInside: 'avoid' }}>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', fontWeight: 700 }}>{row.invoiceNumber}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{row.supplierName}{row.supplierGstin ? ` (${row.supplierGstin})` : ''}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(row.booksTaxable).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(row.booksTotalTax).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', textAlign: 'right' }}>₹{Number(row.gstr2bTotalTax).toFixed(2)}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD', fontWeight: 700 }}>{row.matchStatus}</td>
                      <td style={{ padding: '5px 6px', border: '1px solid #DDDDDD' }}>{row.itcAction}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 6 Print: GSTR-3B */}
        {activeReportTab === 'gstr3b' && gstr3bReport && (
          <div>
            <div style={{ border: '2px solid #000000', padding: '12px', borderRadius: '4px', marginBottom: '16px' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#666666' }}>Net Cash Tax Payable (After ITC Offset)</div>
              <div style={{ fontSize: '18px', fontWeight: 900, marginTop: '2px' }}>₹{Number(gstr3bReport.netPayableTotal || 0).toFixed(2)}</div>
              <div style={{ fontSize: '11px', marginTop: '4px', display: 'flex', gap: '20px' }}>
                <span>CGST Payable: <strong>₹{Number(gstr3bReport.netPayableCgst || 0).toFixed(2)}</strong></span>
                <span>SGST Payable: <strong>₹{Number(gstr3bReport.netPayableSgst || 0).toFixed(2)}</strong></span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px' }}>
              <div style={{ border: '1px solid #CCCCCC', padding: '10px', borderRadius: '4px', fontSize: '11px' }}>
                <div style={{ fontWeight: 800, fontSize: '12px', borderBottom: '1px solid #DDDDDD', paddingBottom: '4px', marginBottom: '6px' }}>
                  3.1 Outward Supplies &amp; Liabilities
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                  <span>Taxable Value:</span>
                  <strong>₹{Number(gstr3bReport.outwardTaxableValue || 0).toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                  <span>CGST:</span>
                  <span>₹{Number(gstr3bReport.outwardCgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                  <span>SGST:</span>
                  <span>₹{Number(gstr3bReport.outwardSgst || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #DDDDDD', paddingTop: '4px' }}>
                  <strong>Total Outward Liability:</strong>
                  <strong>₹{Number(gstr3bReport.outwardTotalTax || 0).toFixed(2)}</strong>
                </div>
              </div>

              <div style={{ border: '1px solid #CCCCCC', padding: '10px', borderRadius: '4px', fontSize: '11px' }}>
                <div style={{ fontWeight: 800, fontSize: '12px', borderBottom: '1px solid #DDDDDD', paddingBottom: '4px', marginBottom: '6px' }}>
                  4. Eligible Input Tax Credit (ITC)
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                  <span>Total ITC Available:</span>
                  <strong>₹{Number(gstr3bReport.itcAvailableTotal || 0).toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                  <span>Less: Ineligible (Sec 17(5)):</span>
                  <span>&minus; ₹{Number(gstr3bReport.itcIneligibleTotal || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #DDDDDD', paddingTop: '4px' }}>
                  <strong>Net ITC for Set-off:</strong>
                  <strong>₹{Number(gstr3bReport.netItcTotal || 0).toFixed(2)}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
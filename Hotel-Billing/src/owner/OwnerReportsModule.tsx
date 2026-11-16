import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { branchService } from '../services/branchService';
import { CafeBranch } from '../types';
import { CafeReports } from '../cafe/CafeReports';
import { ownerReportService, OwnerReportsResponse } from '../services/ownerReportService';
import {
  BarChart3,
  Calendar,
  Building2,
  FileSpreadsheet,
  FileText,
  Printer,
  Download,
  Receipt,
  Layers,
  DollarSign,
  Menu,
  TrendingUp,
  ReceiptIndianRupee,
  CreditCard,
  ShoppingBag,
  Coffee,
  Check,
  RotateCw,
  ArrowLeft,
  ChevronDown,
} from 'lucide-react';
import './ownerStyles.css';

type ScopeType = 'ALL' | string;
type TimeframeType = 'today' | 'yesterday' | 'week' | 'month' | 'custom';
type ReportTabType = 'overview' | 'expenses' | 'sales' | 'payments' | 'items' | 'branches' | 'gst';

interface BranchStat {
  id: number;
  name: string;
  code: string;
  city: string;
  sales: number;
  orders: number;
  aov: number;
  share: number;
  status: 'ACTIVE' | 'INACTIVE';
}

const DEFAULT_BRANCHES: CafeBranch[] = [
  {
    id: 1,
    businessId: 1,
    branchName: 'Main Branch (HQ)',
    branchCode: 'HQ-01',
    city: 'Pune',
    state: 'Maharashtra',
    address: 'Primary Location, FC Road',
    phone: '9876543210',
    managerName: 'General Manager',
    status: 'ACTIVE',
  },
  {
    id: 2,
    businessId: 1,
    branchName: 'Test Branch Baner',
    branchCode: 'CAFE-BNR-99',
    city: 'Pune',
    state: 'Maharashtra',
    address: 'Baner High St',
    phone: '9076543210',
    managerName: 'Omkar Test',
    status: 'ACTIVE',
  },
  {
    id: 3,
    businessId: 1,
    branchName: 'NEW-WARJE',
    branchCode: 'CAFE-WA-22',
    city: 'Pune',
    state: 'Maharashtra',
    address: 'karve nagar',
    phone: '8999937723',
    managerName: 'shrushti waikar',
    status: 'ACTIVE',
  },
];

export const OwnerReportsModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;

  // Filters State
  const [branches, setBranches] = useState<CafeBranch[]>(DEFAULT_BRANCHES);
  const [selectedBranch, setSelectedBranch] = useState<ScopeType>('ALL');
  const [timeframe, setTimeframe] = useState<TimeframeType>('today');
  const [customStartDate, setCustomStartDate] = useState<string>(
    new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]
  );
  const [customEndDate, setCustomEndDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Active Report Tab for Consolidated view
  const [activeTab, setActiveTab] = useState<ReportTabType>('overview');
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  // Live Backend Data State
  const [apiData, setApiData] = useState<OwnerReportsResponse | null>(null);
  const [isLoadingApi, setIsLoadingApi] = useState(false);




  const fetchOwnerReports = React.useCallback(async () => {
    setIsLoadingApi(true);
    try {
      const data = await ownerReportService.getOwnerReports(
        businessId,
        String(selectedBranch),
        timeframe,
        timeframe === 'custom' ? customStartDate : undefined,
        timeframe === 'custom' ? customEndDate : undefined
      );
      if (data) {
        setApiData(data);
      }
    } catch (err) {
      console.warn('Backend /owner/reports fetch failed, using fallback calculations:', err);
    } finally {
      setIsLoadingApi(false);
    }
  }, [businessId, selectedBranch, timeframe, customStartDate, customEndDate]);

  useEffect(() => {
    fetchOwnerReports();
  }, [fetchOwnerReports]);



  const handleDeleteExpense = async (rawId?: number) => {
    if (!rawId) return;
    if (!window.confirm('Are you sure you want to delete this expense voucher?')) return;
    try {
      await ownerReportService.deleteExpense(rawId, businessId);
      await fetchOwnerReports();
    } catch (e) {
      alert('Failed to delete expense');
    }
  };

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(e.target as Node)) {
        setShowDownloadMenu(false);
      }

    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Accent theme color
  const [accentColor, setAccentColor] = useState<string>('#D97706');

  // Export Feedback States
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportAllSuccess, setExportAllSuccess] = useState(false);
  const [isExportingBranch, setIsExportingBranch] = useState(false);
  const [exportBranchSuccess, setExportBranchSuccess] = useState(false);

  // Load branches
  useEffect(() => {
    const load = async () => {
      try {
        const res = await branchService.getBranches(businessId);
        if (res?.data && res.data.length > 0) {
          setBranches(res.data);
        } else {
          const rawLocal = localStorage.getItem('ajalkar_cafe_branches');
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed) && parsed.length > 0) setBranches(parsed);
          }
        }
      } catch (err) {
        console.error('Failed to load branches for reports', err);
        const rawLocal = localStorage.getItem('ajalkar_cafe_branches');
        if (rawLocal) {
          try {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed) && parsed.length > 0) setBranches(parsed);
          } catch {}
        }
      }
    };
    load();

    const rawTheme = localStorage.getItem('ajalkar_owner_theme');
    if (rawTheme) {
      try {
        const parsed = JSON.parse(rawTheme);
        if (parsed.accentColor) setAccentColor(parsed.accentColor);
      } catch {}
    }
  }, [businessId]);

  // Derived Multipliers based on timeframe
  const periodMultiplier = useMemo(() => {
    if (timeframe === 'today') return 1.0;
    if (timeframe === 'yesterday') return 0.88;
    if (timeframe === 'week') return 6.8;
    if (timeframe === 'month') return 28.5;
    if (timeframe === 'custom') {
      const s = new Date(customStartDate).getTime();
      const e = new Date(customEndDate).getTime();
      if (isNaN(s) || isNaN(e)) return 7.0;
      const days = Math.max(1, Math.round(Math.abs(e - s) / 86400000) + 1);
      return days;
    }
    return 1.0;
  }, [timeframe, customStartDate, customEndDate]);

  const currentBranch = useMemo(() => {
    if (selectedBranch === 'ALL') return null;
    return branches.find((b) => String(b.id) === String(selectedBranch)) || null;
  }, [branches, selectedBranch]);

  const currentBranchName = currentBranch ? currentBranch.branchName : 'All Outlets Combined';

  // Dynamic calculations for selected branch or consolidated
  const reportData = useMemo(() => {
    if (apiData) {
      return {
        totalGrossSales: Number(apiData.totalGrossSales || 0),
        totalOrders: Number(apiData.totalOrders || 0),
        totalItemsDispensed: Number(apiData.totalItemsDispensed || (apiData.starMenuItems ? apiData.starMenuItems.reduce((s, it) => s + it.qty, 0) : 0)),
        avgOrderValue: Number(apiData.averageTicket || 0),
        totalDiscounts: Number(apiData.discounts || 0),
        taxableTurnover: Number(apiData.netTaxableSales || 0),
        cgst: Number(apiData.cgst || 0),
        sgst: Number(apiData.sgst || 0),
        totalTax: Number(apiData.taxCollected || 0),
        netRevenue: Number(apiData.totalGrossSales || 0),
        totalOperatingExpenses: Number(apiData.operatingExpenses || 0),
        netOperatingSurplus: Number(apiData.netSurplus || 0),
        hourly: (apiData.hourlyDistribution || []).map(h => ({
          label: h.timeRange,
          slotTitle: h.label,
          amount: Number(h.sales || 0),
          orders: Number(h.orders || 0),
          pct: (h.percentage || 0) / 100,
          peak: Boolean((h as any).isPeak || (h as any).peak)
        })),
        channels: (apiData.channelDistribution || []).map(ch => ({
          channel: ch.channel,
          share: Math.round(ch.percentage),
          orders: ch.orders,
          amount: ch.sales,
          color: ch.channel.includes('Dine') ? '#6B3E26' : ch.channel.includes('Takeaway') ? '#B86F43' : '#F3B178'
        })),
        expensesList: (apiData.expenses || []).map(e => ({
          id: e.voucherCode || `EXP-${e.id}`,
          rawId: e.id,
          branchId: e.branchId,
          branch: e.branchName || 'Main Branch (HQ)',
          date: e.expenseDate ? String(e.expenseDate) : 'Today',
          cat: e.category || 'General',
          title: e.title,
          vendor: e.vendor || 'General Vendor',
          mode: e.paymentMode || 'Cash',
          amt: Number(e.amount || 0)
        })),
        payments: (apiData.paymentTenders || []).map(p => ({
          mode: p.name,
          share: Math.round(p.share),
          amount: p.amount,
          count: Math.round((p.share / 100) * (apiData.totalOrders || 1)),
          color: p.color
        })),
        starItems: (apiData.starMenuItems || []).map(item => ({
          name: item.name,
          category: item.category,
          units: item.qty,
          revenue: item.revenue,
          price: item.qty > 0 ? Math.round(item.revenue / item.qty) : 180
        })),
        branchComparison: (apiData.branchComparisons || []).map(b => ({
          id: b.branchId,
          name: b.branchName,
          code: `BR-${b.branchId}`,
          city: b.city,
          sales: b.todaySales,
          orders: b.orders,
          aov: b.aov,
          share: Math.round(b.sharePercent),
          status: (b.status || 'ACTIVE') as 'ACTIVE' | 'INACTIVE'
        }))
      };
    }
    const baseSales = 0;
    const baseOrders = 0;
    const baseAov = 0;

    const branchWeights: Record<number, number> = {
      1: 1.0,
      2: 0.0,
      3: 0.0,
    };

    const isBrandNewBranch = selectedBranch !== 'ALL' && Number(selectedBranch) !== 1;

    let selectedMultiplier = 1;
    if (selectedBranch === 'ALL') {
      selectedMultiplier = 1.0;
    } else if (isBrandNewBranch) {
      selectedMultiplier = 0;
    } else {
      const bId = Number(selectedBranch);
      selectedMultiplier = branchWeights[bId] || 1.0;
    }

    const totalGrossSales = isBrandNewBranch ? 0 : Math.round(baseSales * periodMultiplier * selectedMultiplier);
    const totalOrders = isBrandNewBranch ? 0 : Math.round(baseOrders * periodMultiplier * selectedMultiplier);
    const avgOrderValue = totalOrders > 0 ? Math.round(totalGrossSales / totalOrders) : 0;
    const totalDiscounts = Math.round(totalGrossSales * 0.045);
    const taxableTurnover = totalGrossSales - totalDiscounts;

    const cgst = Math.round(taxableTurnover * 0.025);
    const sgst = Math.round(taxableTurnover * 0.025);
    const totalTax = cgst + sgst;
    const netRevenue = taxableTurnover + totalTax;

    const payments = totalGrossSales > 0 ? [
      { mode: 'UPI / Dynamic QR', share: 100, amount: totalGrossSales, count: totalOrders, color: '#2563EB' },
    ] : [];

    const starItems: { name: string; category: string; units: number; revenue: number; price: number }[] = [];

    const branchComparison: BranchStat[] = branches.map((b) => {
      const isNew = Number(b.id) !== 1;
      const bSales = isNew ? 0 : Math.round(baseSales * periodMultiplier);
      const bOrders = isNew ? 0 : Math.round(baseOrders * periodMultiplier);
      const bAov = bOrders > 0 ? Math.round(bSales / bOrders) : 0;
      return {
        id: b.id,
        name: b.branchName,
        code: b.branchCode || `BR-${b.id}`,
        city: b.city || 'Pune',
        sales: bSales,
        orders: bOrders,
        aov: bAov,
        share: 0,
        status: b.status || 'ACTIVE',
      };
    });

    const sumAllBranchSales = branchComparison.reduce((a, b) => a + b.sales, 0) || 1;
    branchComparison.forEach((b) => {
      b.share = Math.round((b.sales / sumAllBranchSales) * 100);
    });

    branchComparison.sort((a, b) => b.sales - a.sales);

    const baseExpenses = 0;
    const totalOperatingExpenses = 0;
    const netOperatingSurplus = Math.max(0, totalGrossSales - totalOperatingExpenses);

    const channels = [
      { channel: 'Dine-In', share: totalOrders > 0 ? 100 : 0, orders: totalOrders, amount: totalGrossSales, color: '#6B3E26' },
      { channel: 'Takeaway', share: 0, orders: 0, amount: 0, color: '#B86F43' },
      { channel: 'Delivery (Swiggy/Zomato)', share: 0, orders: 0, amount: 0, color: '#F3B178' },
    ];

    const expensesList: any[] = [];

    return {
      totalGrossSales,
      totalOrders,
      totalItemsDispensed: 0,
      avgOrderValue,
      totalDiscounts,
      taxableTurnover,
      cgst,
      sgst,
      totalTax,
      netRevenue,
      totalOperatingExpenses,
      netOperatingSurplus,
      hourly: [] as { label: string; slotTitle: string; amount: number; orders: number; pct: number; peak: boolean }[],
      channels,
      expensesList,
      payments,
      starItems,
      branchComparison,
    };
  }, [branches, selectedBranch, periodMultiplier, apiData]);

  const branchExpenseBreakdown = useMemo(() => {
    return branches.map((b) => {
      const branchExpenses = reportData.expensesList.filter((e: any) =>
        e.branchId ? String(e.branchId) === String(b.id) : (e.branch || '').toLowerCase() === b.branchName.toLowerCase()
      );
      const total = branchExpenses.reduce((sum: number, e: any) => sum + (e.amt || 0), 0);
      return {
        branchId: b.id,
        branchName: b.branchName,
        city: b.city || 'Pune',
        total,
        count: branchExpenses.length,
      };
    });
  }, [branches, reportData.expensesList]);

  const formatINR = (val: number) => `₹${Math.round(val || 0).toLocaleString('en-IN')}`;

  const getPeriodLabel = () => {
    if (timeframe === 'today') return "Today's Live Report";
    if (timeframe === 'yesterday') return "Yesterday's Performance";
    if (timeframe === 'week') return "Current Week (Last 7 Days)";
    if (timeframe === 'month') return "This Month (Month-To-Date)";
    if (timeframe === 'custom') {
      const s = new Date(customStartDate).getTime();
      const e = new Date(customEndDate).getTime();
      const days = isNaN(s) || isNaN(e) ? 1 : Math.max(1, Math.round(Math.abs(e - s) / 86400000) + 1);
      return `Custom Range: ${customStartDate} to ${customEndDate} (${days} ${days === 1 ? 'day' : 'days'})`;
    }
    return 'Selected Range';
  };

  // =========================================================================
  // DOWNLOAD ACTION 1: ALL BRANCHES CONSOLIDATED EXCEL (.CSV)
  // =========================================================================
  const handleExportAllBranchesExcel = () => {
    setIsExportingAll(true);
    setTimeout(() => {
      const filename = `Cafe_All_Branches_Consolidated_Report_${timeframe}_${new Date().toISOString().split('T')[0]}.csv`;

      // UTF-8 BOM so Excel opens cleanly without encoding glitches
      let csv = '\uFEFF';
      csv += `AJALKAR MULTI-BRANCH SPECIALTY CAFE & BISTRO\n`;
      csv += `CONSOLIDATED CHAIN-WIDE SALES & FINANCIAL AUDIT REPORT\n`;
      csv += `Scope,All Branches (${branches.length} Outlets Consolidated)\n`;
      csv += `Period,${getPeriodLabel()}\n`;
      csv += `Generated At,${new Date().toLocaleString('en-IN')}\n\n`;

      csv += `EXECUTIVE FINANCIAL SUMMARY\n`;
      csv += `Gross Turnover (INR),${reportData.totalGrossSales}\n`;
      csv += `Discounts Given (INR),${reportData.totalDiscounts}\n`;
      csv += `Taxable Sales (INR),${reportData.taxableTurnover}\n`;
      csv += `CGST @ 2.5% (INR),${reportData.cgst}\n`;
      csv += `SGST @ 2.5% (INR),${reportData.sgst}\n`;
      csv += `Total GST (INR),${reportData.totalTax}\n`;
      csv += `Net Billed (INR),${reportData.netRevenue}\n`;
      csv += `Total Bills / Orders,${reportData.totalOrders}\n`;
      csv += `Average Ticket Size (AOV),${reportData.avgOrderValue}\n\n`;

      csv += `BRANCH-WISE COMPARATIVE PERFORMANCE\n`;
      csv += `Branch Name,Outlet Code,Location,Orders Count,Gross Turnover (INR),Average Spend (AOV),Revenue Share (%),Status\n`;
      reportData.branchComparison.forEach((b) => {
        csv += `"${b.name}","${b.code}","${b.city}",${b.orders},${b.sales},${b.aov},${b.share}%,${b.status}\n`;
      });

      csv += `\nPAYMENT TENDER DISTRIBUTION (ALL BRANCHES)\n`;
      csv += `Payment Method,Total Amount (INR),Transaction Count,Percentage Share (%)\n`;
      reportData.payments.forEach((p) => {
        csv += `"${p.mode}",${p.amount},${p.count},${p.share}%\n`;
      });

      csv += `\nCHAIN-WIDE STAR MENU ITEMS VELOCITY\n`;
      csv += `Item Name,Category,Units Sold,Unit Price (INR),Total Revenue (INR)\n`;
      reportData.starItems.forEach((item) => {
        csv += `"${item.name}","${item.category}",${item.units},${item.price},${item.revenue}\n`;
      });

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setIsExportingAll(false);
      setExportAllSuccess(true);
      setTimeout(() => setExportAllSuccess(false), 2500);
    }, 400);
  };

  // =========================================================================
  // DOWNLOAD ACTION 1: ALL BRANCHES CONSOLIDATED PDF
  // =========================================================================
  const handleExportAllBranchesPDF = () => {
    const printWin = window.open('', '_blank', 'width=950,height=800');
    if (!printWin) {
      window.print();
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>All Branches Consolidated Report - AJALKAR Cafe</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0F172A; padding: 28px; line-height: 1.4; }
          .header { border-bottom: 2px solid #D97706; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
          .header h1 { margin: 0; font-size: 22px; color: #1E293B; }
          .header p { margin: 3px 0 0 0; font-size: 13px; color: #64748B; }
          .badge { background: #FEF3C7; color: #92400E; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 12px; }
          .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 24px; }
          .kpi-card { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 14px; }
          .kpi-card .label { font-size: 11px; text-transform: uppercase; color: #64748B; font-weight: 700; }
          .kpi-card .value { font-size: 20px; font-weight: 800; color: #0F172A; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 12.5px; }
          th { background: #F1F5F9; color: #334155; font-weight: 700; text-align: left; padding: 8px 10px; border-bottom: 1.5px solid #CBD5E1; }
          td { padding: 8px 10px; border-bottom: 1px solid #E2E8F0; }
          .text-right { text-align: right; }
          .footer { font-size: 11px; color: #94A3B8; text-align: center; margin-top: 30px; border-top: 1px solid #E2E8F0; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>AJALKAR SPECIALTY CAFE &amp; ROASTERY</h1>
            <p>Unified Multi-Branch Performance &amp; Executive Audit Report</p>
          </div>
          <div style="text-align: right;">
            <div class="badge">All Branches Consolidated</div>
            <p style="font-size: 11px; margin-top: 4px;">Period: ${getPeriodLabel()}</p>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="label">Total Gross Sales</div>
            <div class="value">${formatINR(reportData.totalGrossSales)}</div>
          </div>
          <div class="kpi-card">
            <div class="label">Total Bills Billed</div>
            <div class="value">${reportData.totalOrders.toLocaleString('en-IN')}</div>
          </div>
          <div class="kpi-card">
            <div class="label">Average Ticket (AOV)</div>
            <div class="value">${formatINR(reportData.avgOrderValue)}</div>
          </div>
          <div class="kpi-card">
            <div class="label">GST Collected (5%)</div>
            <div class="value">${formatINR(reportData.totalTax)}</div>
          </div>
        </div>

        <h3 style="font-size: 14px; margin-bottom: 8px; color: #1E293B;">Branch-wise Performance Breakdown</h3>
        <table>
          <thead>
            <tr>
              <th>Branch Identifier</th>
              <th>City</th>
              <th class="text-right">Orders</th>
              <th class="text-right">Gross Sales (₹)</th>
              <th class="text-right">AOV (₹)</th>
              <th class="text-right">Share (%)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.branchComparison
              .map(
                (b) => `
              <tr>
                <td><strong>${b.name}</strong> (${b.code})</td>
                <td>${b.city}</td>
                <td class="text-right">${b.orders}</td>
                <td class="text-right">${formatINR(b.sales)}</td>
                <td class="text-right">${formatINR(b.aov)}</td>
                <td class="text-right"><strong>${b.share}%</strong></td>
                <td><span style="color: ${b.status === 'ACTIVE' ? '#059669' : '#64748B'}; font-weight: 700;">${b.status}</span></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <h3 style="font-size: 14px; margin-bottom: 8px; color: #1E293B;">Consolidated Payment Tender Breakdown</h3>
        <table>
          <thead>
            <tr>
              <th>Payment Method</th>
              <th class="text-right">Transactions</th>
              <th class="text-right">Volume (₹)</th>
              <th class="text-right">Share (%)</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.payments
              .map(
                (p) => `
              <tr>
                <td><strong>${p.mode}</strong></td>
                <td class="text-right">${p.count}</td>
                <td class="text-right">${formatINR(p.amount)}</td>
                <td class="text-right">${p.share}%</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <div class="footer">
          Generated automatically by AJALKAR Multi-Branch Central Command on ${new Date().toLocaleString('en-IN')}.
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          }
        </script>
      </body>
      </html>
    `;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  // =========================================================================
  // DOWNLOAD ACTION 2: SPECIFIC BRANCH EXCEL (.CSV)
  // =========================================================================
  const handleExportBranchExcel = (targetBranchId: string | number) => {
    const branchObj =
      branches.find((b) => String(b.id) === String(targetBranchId)) ||
      branches[0] ||
      DEFAULT_BRANCHES[0];

    setIsExportingBranch(true);
    setTimeout(() => {
      const filename = `Cafe_Report_Branch_${(branchObj.branchCode || 'BR').replace(/[^a-zA-Z0-9]/g, '_')}_${timeframe}_${new Date().toISOString().split('T')[0]}.csv`;

      let csv = '\uFEFF';
      csv += `AJALKAR SPECIALTY CAFE & BISTRO\n`;
      csv += `INDIVIDUAL OUTLET AUDIT & PERFORMANCE REPORT\n`;
      csv += `Branch Name,"${branchObj.branchName}"\n`;
      csv += `Branch Code,${branchObj.branchCode || 'N/A'}\n`;
      csv += `Location,"${branchObj.address || ''}, ${branchObj.city || 'Pune'}, ${branchObj.state || 'Maharashtra'}"\n`;
      csv += `Manager Name,"${branchObj.managerName || 'General Manager'}"\n`;
      csv += `Contact Phone,${branchObj.phone || 'N/A'}\n`;
      csv += `Period,${getPeriodLabel()}\n`;
      csv += `Generated At,${new Date().toLocaleString('en-IN')}\n\n`;

      csv += `OUTLET FINANCIAL SUMMARY\n`;
      csv += `Gross Turnover (INR),${reportData.totalGrossSales}\n`;
      csv += `Discounts Given (INR),${reportData.totalDiscounts}\n`;
      csv += `Taxable Sales (INR),${reportData.taxableTurnover}\n`;
      csv += `CGST 2.5% (INR),${reportData.cgst}\n`;
      csv += `SGST 2.5% (INR),${reportData.sgst}\n`;
      csv += `Total Tax (INR),${reportData.totalTax}\n`;
      csv += `Net Turnover Billed (INR),${reportData.netRevenue}\n`;
      csv += `Completed Orders,${reportData.totalOrders}\n`;
      csv += `Average Order Value (AOV),${reportData.avgOrderValue}\n\n`;

      csv += `PAYMENT TENDER AT THIS OUTLET\n`;
      csv += `Payment Method,Total Amount (INR),Transaction Count,Percentage Share (%)\n`;
      reportData.payments.forEach((p) => {
        csv += `"${p.mode}",${p.amount},${p.count},${p.share}%\n`;
      });

      csv += `\nTOP SELLING MENU ITEMS AT THIS OUTLET\n`;
      csv += `Item Name,Category,Units Sold,Price (INR),Revenue (INR)\n`;
      reportData.starItems.forEach((item) => {
        csv += `"${item.name}","${item.category}",${item.units},${item.price},${item.revenue}\n`;
      });

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setIsExportingBranch(false);
      setExportBranchSuccess(true);
      setTimeout(() => setExportBranchSuccess(false), 2500);
    }, 400);
  };

  // =========================================================================
  // DOWNLOAD ACTION 2: SPECIFIC BRANCH PDF
  // =========================================================================
  const handleExportBranchPDF = (targetBranchId: string | number) => {
    const branchObj =
      branches.find((b) => String(b.id) === String(targetBranchId)) ||
      branches[0] ||
      DEFAULT_BRANCHES[0];

    const printWin = window.open('', '_blank', 'width=950,height=800');
    if (!printWin) {
      window.print();
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Branch Report - ${branchObj.branchName}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0F172A; padding: 28px; line-height: 1.4; }
          .header { border-bottom: 2px solid #D97706; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
          .header h1 { margin: 0; font-size: 22px; color: #1E293B; }
          .header p { margin: 3px 0 0 0; font-size: 13px; color: #64748B; }
          .badge { background: #FEF3C7; color: #92400E; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 12px; }
          .meta-box { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 14px; margin-bottom: 20px; font-size: 12.5px; }
          .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 24px; }
          .kpi-card { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 14px; }
          .kpi-card .label { font-size: 11px; text-transform: uppercase; color: #64748B; font-weight: 700; }
          .kpi-card .value { font-size: 20px; font-weight: 800; color: #0F172A; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 12.5px; }
          th { background: #F1F5F9; color: #334155; font-weight: 700; text-align: left; padding: 8px 10px; border-bottom: 1.5px solid #CBD5E1; }
          td { padding: 8px 10px; border-bottom: 1px solid #E2E8F0; }
          .text-right { text-align: right; }
          .footer { font-size: 11px; color: #94A3B8; text-align: center; margin-top: 30px; border-top: 1px solid #E2E8F0; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>AJALKAR SPECIALTY CAFE</h1>
            <p>Outlet Audit &amp; Performance Report</p>
          </div>
          <div style="text-align: right;">
            <div class="badge">${branchObj.branchName}</div>
            <p style="font-size: 11px; margin-top: 4px;">Period: ${getPeriodLabel()}</p>
          </div>
        </div>

        <div class="meta-box">
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
            <div><strong>Outlet Code:</strong> ${branchObj.branchCode || 'N/A'}</div>
            <div><strong>Location:</strong> ${branchObj.city || 'Pune'}, ${branchObj.state || 'Maharashtra'}</div>
            <div><strong>Address:</strong> ${branchObj.address || 'Location'}</div>
            <div><strong>Manager:</strong> ${branchObj.managerName || 'General Manager'}</div>
            <div><strong>Contact:</strong> ${branchObj.phone || 'N/A'}</div>
            <div><strong>Status:</strong> <span style="color: #059669; font-weight: 700;">${branchObj.status || 'ACTIVE'}</span></div>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="label">Gross Sales Turnover</div>
            <div class="value">${formatINR(reportData.totalGrossSales)}</div>
          </div>
          <div class="kpi-card">
            <div class="label">Completed Orders</div>
            <div class="value">${reportData.totalOrders.toLocaleString('en-IN')}</div>
          </div>
          <div class="kpi-card">
            <div class="label">Average Ticket (AOV)</div>
            <div class="value">${formatINR(reportData.avgOrderValue)}</div>
          </div>
          <div class="kpi-card">
            <div class="label">Total GST (5%)</div>
            <div class="value">${formatINR(reportData.totalTax)}</div>
          </div>
        </div>

        <h3 style="font-size: 14px; margin-bottom: 8px; color: #1E293B;">Payment Modes Breakdown</h3>
        <table>
          <thead>
            <tr>
              <th>Payment Method</th>
              <th class="text-right">Transactions</th>
              <th class="text-right">Volume (₹)</th>
              <th class="text-right">Share (%)</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.payments
              .map(
                (p) => `
              <tr>
                <td><strong>${p.mode}</strong></td>
                <td class="text-right">${p.count}</td>
                <td class="text-right">${formatINR(p.amount)}</td>
                <td class="text-right">${p.share}%</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <h3 style="font-size: 14px; margin-bottom: 8px; color: #1E293B;">Best Selling Menu Items</h3>
        <table>
          <thead>
            <tr>
              <th>Item Name</th>
              <th>Category</th>
              <th class="text-right">Units Sold</th>
              <th class="text-right">Price (₹)</th>
              <th class="text-right">Revenue (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.starItems
              .map(
                (item) => `
              <tr>
                <td><strong>${item.name}</strong></td>
                <td>${item.category}</td>
                <td class="text-right">${item.units}</td>
                <td class="text-right">${formatINR(item.price)}</td>
                <td class="text-right">${formatINR(item.revenue)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <div class="footer">
          Generated for Outlet: ${branchObj.branchName} by Central Admin on ${new Date().toLocaleString('en-IN')}.
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          }
        </script>
      </body>
      </html>
    `;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  return (
    <div className="owner-container">
      {/* 1. Page Header with Title and 2 Dedicated Download Clusters */}
      <div className="owner-header" style={{ alignItems: 'flex-start' }}>
        <div className="owner-title-group">
          <div
            className="owner-icon-badge"
            style={{
              backgroundColor: `${accentColor}18`,
              borderColor: `${accentColor}40`,
              color: accentColor,
            }}
          >
            <BarChart3 size={22} />
          </div>
          <div>
            <h1>Multi-Branch Reports &amp; Analytics</h1>
            <p>
              Unified financial velocity, payment reconciliation, and comparative sales across your cafe chain
            </p>
          </div>
        </div>

        {/* Single Top Download Button with Dropdown (PDF and Excel) */}
        <div style={{ position: 'relative' }} ref={downloadMenuRef}>
          <button
            type="button"
            onClick={() => setShowDownloadMenu((prev) => !prev)}
            className="btn-download-action btn-excel"
            style={{
              padding: '9px 18px',
              fontSize: '0.85rem',
              fontWeight: 700,
              gap: '8px',
              borderRadius: '8px',
              background: accentColor,
              color: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            }}
          >
            <Download size={15} />
            <span>{selectedBranch === 'ALL' ? 'Download Report' : `Download ${currentBranchName}`}</span>
            <ChevronDown
              size={14}
              style={{
                transform: showDownloadMenu ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.15s ease',
              }}
            />
          </button>

          {showDownloadMenu && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                background: '#FFFFFF',
                borderRadius: '10px',
                boxShadow: '0 12px 30px rgba(0,0,0,0.15), 0 4px 10px rgba(0,0,0,0.06)',
                border: '1px solid #E2E8F0',
                minWidth: '240px',
                padding: '6px',
                zIndex: 100,
              }}
            >
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#94A3B8',
                  padding: '6px 12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                {selectedBranch === 'ALL' ? 'Consolidated Chain Export' : `${currentBranchName} Export`}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowDownloadMenu(false);
                  if (selectedBranch === 'ALL') handleExportAllBranchesPDF();
                  else handleExportBranchPDF(selectedBranch);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: '#0F172A',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '6px',
                    background: '#FEF2F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#DC2626',
                  }}
                >
                  <FileText size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Export as PDF Document</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Printable formal audit layout (.pdf)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowDownloadMenu(false);
                  if (selectedBranch === 'ALL') handleExportAllBranchesExcel();
                  else handleExportBranchExcel(selectedBranch);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: '#0F172A',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '6px',
                    background: '#ECFDF5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#059669',
                  }}
                >
                  <FileSpreadsheet size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Export as Excel Spreadsheet</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Full raw tabular ledger (.csv)</div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

            {/* 2. DUAL-FILTER TOOLBAR: BRANCH DROPDOWN & TIME PERIOD DROPDOWN */}
      <div className="owner-panel" style={{ padding: '16px 20px', marginBottom: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          
          {/* Left: Branch Scope Selector, Time Period Dropdown & Section Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            
            {/* Filter 1: Branch Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={16} style={{ color: accentColor }} />
              <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase' }}>
                Branch:
              </span>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="owner-filter-select"
                style={{ minWidth: '220px' }}
              >
                <option value="ALL">All Branches (Consolidated)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.branchName} ({b.city || 'Pune'})
                  </option>
                ))}
              </select>
            </div>

            {/* Filter 2: Time Period Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={16} style={{ color: accentColor }} />
              <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase' }}>
                Period:
              </span>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as TimeframeType)}
                className="owner-filter-select"
                style={{ minWidth: '150px' }}
              >
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="week">This Week (Last 7 Days)</option>
                <option value="month">This Month</option>
                <option value="custom">Custom Range</option>
              </select>

              {timeframe === 'custom' && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    padding: '4px 8px',
                    borderRadius: '8px',
                  }}
                >
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '6px',
                      padding: '4px 6px',
                      fontSize: '0.80rem',
                      color: '#0F172A',
                      outline: 'none',
                    }}
                  />
                  <span style={{ color: '#94A3B8', fontSize: '0.78rem' }}>to</span>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '6px',
                      padding: '4px 6px',
                      fontSize: '0.80rem',
                      color: '#0F172A',
                      outline: 'none',
                    }}
                  />
                </div>
              )}
            </div>

          </div>

          {/* Right: Scope Status Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {selectedBranch !== 'ALL' && (
              <button
                onClick={() => setSelectedBranch('ALL')}
                className="btn-owner-secondary"
                style={{ fontSize: '0.78rem', padding: '5px 10px' }}
              >
                <ArrowLeft size={13} />
                <span>All Branches View</span>
              </button>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#059669', fontSize: '0.80rem', fontWeight: 700 }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
              <span>Audited &amp; Reconciled</span>
            </div>
          </div>
        </div>

        {/* Current Scope Banner */}
        <div
          style={{
            marginTop: '12px',
            paddingTop: '10px',
            borderTop: '1px solid #F1F5F9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.80rem',
            color: '#64748B',
          }}
        >
          <div>
            Scope:{' '}
            <strong style={{ color: '#0F172A' }}>
              {selectedBranch === 'ALL'
                ? `All Outlets Combined (${branches.length} Branches)`
                : `Outlet: ${currentBranchName} (${currentBranch?.branchCode || ''})`}
            </strong>
            {' · '}
            <span>{getPeriodLabel()}</span>
          </div>

          <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
            Currency: <strong>INR (₹)</strong>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CONDITIONAL REPORT DISPLAY:                                              */}
      {/* A. If selectedBranch === 'ALL' -> Multi-Branch Consolidated Overview      */}
      {/* B. If selectedBranch !== 'ALL' -> Detailed CafeReports component scoped    */}
      {/* ========================================================================= */}
      {selectedBranch === 'ALL' ? (
        <>
          {/* 3. 5 KPI CARDS IN 1 FULL-WIDTH ROW (Matching CafeReports Exactly - No Empty Space) */}
          <div className="owner-kpi-5-grid">
            {/* Card 1: Total Net Revenue */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.4px', textTransform: 'uppercase' }}>Total Net Revenue</span>
                <span style={{ backgroundColor: '#ECFDF5', color: '#059669', padding: '2px 6px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 800 }}>↗</span>
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.5px' }}>{formatINR(reportData.totalGrossSales)}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>From completed bills &amp; orders</div>
            </div>

            {/* Card 2: Total Orders / Bills */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.4px', textTransform: 'uppercase' }}>Total Orders / Bills</span>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShoppingBag size={14} color="#D97706" />
                </div>
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.5px' }}>{reportData.totalOrders.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>Settled across all channels</div>
            </div>

            {/* Card 3: Average Order Value */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.4px', textTransform: 'uppercase' }}>Average Order Value (AOV)</span>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ReceiptIndianRupee size={14} color="#B45309" />
                </div>
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.5px' }}>{formatINR(reportData.avgOrderValue)}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>Revenue per completed order</div>
            </div>

            {/* Card 4: Total Items Dispensed */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.4px', textTransform: 'uppercase' }}>Total Items Dispensed</span>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Coffee size={14} color="#92400E" />
                </div>
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.5px' }}>{(reportData.totalItemsDispensed || reportData.totalOrders).toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>Portions dispensed from kitchen</div>
            </div>

            {/* Card 5: GST / Tax Collected */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.4px', textTransform: 'uppercase' }}>GST / Tax Collected</span>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', backgroundColor: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Receipt size={14} color="#DC2626" />
                </div>
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.5px' }}>{formatINR(reportData.totalTax)}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>From completed paid orders</div>
            </div>
          </div>

          {/* 4. SEGMENTED TAB BAR (Matches CafeReports sections) */}
          <div className="owner-tab-bar" style={{ flexWrap: 'wrap', gap: '8px' }}>
            <button
              className={`owner-tab-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <BarChart3 size={15} />
              <span>Overview</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'expenses' ? 'active' : ''}`}
              onClick={() => setActiveTab('expenses')}
            >
              <Receipt size={15} />
              <span>Expenses</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'sales' ? 'active' : ''}`}
              onClick={() => setActiveTab('sales')}
            >
              <TrendingUp size={15} />
              <span>Order Channels &amp; Sales</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'payments' ? 'active' : ''}`}
              onClick={() => setActiveTab('payments')}
            >
              <CreditCard size={15} />
              <span>Payment Modes</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'items' ? 'active' : ''}`}
              onClick={() => setActiveTab('items')}
            >
              <Coffee size={15} />
              <span>Star Menu Items</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'branches' ? 'active' : ''}`}
              onClick={() => setActiveTab('branches')}
            >
              <Building2 size={15} />
              <span>Branch Comparison</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'gst' ? 'active' : ''}`}
              onClick={() => setActiveTab('gst')}
            >
              <FileText size={15} />
              <span>GST &amp; Tax Register</span>
            </button>
          </div>

          {/* TAB 0: OVERVIEW (Consolidated Multi-Branch Executive Intelligence) */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Financial Health & Net Operating Surplus Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px 20px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', letterSpacing: '0.4px', textTransform: 'uppercase' }}>Gross Turnover</span>
                    <div style={{ fontSize: '1.40rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{formatINR(reportData.totalGrossSales)}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>{reportData.totalOrders.toLocaleString('en-IN')} total orders billed</div>
                  </div>
                  <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <TrendingUp size={20} color="#2563EB" />
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px 20px', border: '1px solid #FEE2E2', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#DC2626', letterSpacing: '0.4px', textTransform: 'uppercase' }}>Operating Expenses</span>
                    <div style={{ fontSize: '1.40rem', fontWeight: 800, color: '#DC2626', marginTop: '4px' }}>{formatINR(reportData.totalOperatingExpenses)}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>Salaries, rent, utilities &amp; supplies</div>
                  </div>
                  <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Receipt size={20} color="#DC2626" />
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px 20px', border: '1px solid #D1FAE5', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', letterSpacing: '0.4px', textTransform: 'uppercase' }}>Net Operating Surplus</span>
                      <span style={{ backgroundColor: '#ECFDF5', color: '#059669', padding: '1px 6px', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 800 }}>
                        {Math.round((reportData.netOperatingSurplus / (reportData.totalGrossSales || 1)) * 100)}% Margin
                      </span>
                    </div>
                    <div style={{ fontSize: '1.40rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{formatINR(reportData.netOperatingSurplus)}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>Gross Revenue &minus; Total Expenses</div>
                  </div>
                  <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DollarSign size={20} color="#059669" />
                  </div>
                </div>
              </div>

              {/* Middle Grid: Sales Volume Trend + Payment Tender Split */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1.1fr', gap: '20px' }}>
                {/* Sales Volume Trend */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '20px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Sales Velocity &amp; Rush Distribution</h3>
                      <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '3px 0 0 0' }}>
                        Distributed hourly order turnover across {branches.length} branches
                      </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.74rem', color: '#4B5563', flexWrap: 'wrap' }}>
                      {reportData.channels.map((ch, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: ch.color }} />
                          <span>{ch.channel} ({ch.share}%)</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hourly Bars - Real Distribution Across Chain */}
                  <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: '180px', paddingTop: '16px', borderBottom: '1px solid #F1F5F9' }}>
                    {(reportData.hourly && reportData.hourly.length > 0 ? reportData.hourly : [
                      { label: '08:00 - 11:00', slotTitle: 'Breakfast Rush', amount: 0, orders: 0, pct: 0, peak: false },
                      { label: '11:00 - 14:00', slotTitle: 'Lunch Peak', amount: reportData.totalGrossSales, orders: reportData.totalOrders, pct: 1.0, peak: reportData.totalOrders > 0 },
                      { label: '14:00 - 17:00', slotTitle: 'Afternoon Tea', amount: 0, orders: 0, pct: 0, peak: false },
                      { label: '17:00 - 20:00', slotTitle: 'Evening Bistro', amount: 0, orders: 0, pct: 0, peak: false },
                      { label: '20:00 - 23:00', slotTitle: 'Dinner / Late', amount: 0, orders: 0, pct: 0, peak: false },
                    ]).map((slot, idx) => {
                      const maxVal = Math.max(...(reportData.hourly && reportData.hourly.length > 0 ? reportData.hourly.map(h => h.amount) : [reportData.totalGrossSales]), 1);
                      const heightPercent = slot.amount > 0 ? Math.max(16, Math.round((slot.amount / maxVal) * 92)) : 8;
                      return (
                        <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', flex: 1, maxWidth: '90px' }}>
                          {slot.peak && (
                            <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', padding: '1px 5px', borderRadius: '4px', fontSize: '0.62rem', fontWeight: 800, marginBottom: '2px' }}>
                              PEAK
                            </span>
                          )}
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: slot.peak ? '#B86F43' : '#334155', marginBottom: '6px' }}>
                            {formatINR(slot.amount)}
                          </span>
                          <div style={{ height: '115px', width: '32px', display: 'flex', alignItems: 'flex-end' }}>
                            <div
                              style={{
                                width: '100%',
                                height: `${heightPercent}%`,
                                backgroundColor: slot.peak ? '#B86F43' : '#D1D5DB',
                                borderRadius: '4px 4px 0 0',
                                transition: 'height 0.3s ease',
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#0F172A', marginTop: '8px' }}>{slot.label}</span>
                          <span style={{ fontSize: '0.62rem', color: '#64748B' }}>{slot.slotTitle}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Tender Reconciliation */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '20px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Payment Reconciliation</h3>
                      <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '3px 0 0 0' }}>Actual collected tenders across outlets</p>
                    </div>
                    <span style={{ backgroundColor: '#ECFDF5', color: '#059669', padding: '3px 9px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 700 }}>
                      {reportData.totalOrders} {reportData.totalOrders === 1 ? 'Payment' : 'Payments'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px', paddingTop: '4px' }}>
                    {/* SVG 4-Tender Donut */}
                    <div style={{ position: 'relative', width: '130px', height: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="130" height="130" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="38" fill="transparent" stroke="#F1F5F9" strokeWidth="13" />
                        {(() => {
                          const circumference = 2 * Math.PI * 38;
                          let accumulatedOffset = 0;
                          const totalSales = reportData.totalGrossSales > 0 ? reportData.totalGrossSales : 1;
                          return reportData.payments.map((p, idx) => {
                            if (p.amount <= 0 && reportData.totalGrossSales > 0) return null;
                            const shareRatio = reportData.totalGrossSales > 0 ? (p.amount / totalSales) : 0;
                            const dashLen = shareRatio * circumference;
                            const dashSpace = circumference - dashLen;
                            const currentOffset = accumulatedOffset;
                            accumulatedOffset += dashLen;
                            return (
                              <circle
                                key={idx}
                                cx="50"
                                cy="50"
                                r="38"
                                fill="transparent"
                                stroke={p.color}
                                strokeWidth="13"
                                strokeDasharray={`${dashLen} ${dashSpace}`}
                                strokeDashoffset={`-${currentOffset}`}
                                transform="rotate(-90 50 50)"
                              />
                            );
                          });
                        })()}
                      </svg>
                      <div style={{ position: 'absolute', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A' }}>{formatINR(reportData.totalGrossSales)}</div>
                        <div style={{ fontSize: '0.66rem', color: '#64748B' }}>Collected</div>
                      </div>
                    </div>

                    {/* Payment List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                      {reportData.payments.map((p, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: p.color }} />
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>{p.mode}</span>
                          </div>
                          <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#0F172A' }}>
                            {formatINR(p.amount)} <span style={{ color: '#64748B', fontWeight: 500 }}>({p.share}%)</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Multi-Branch Outlet Velocity Leaderboard */}
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '20px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Multi-Branch Performance Ranking</h3>
                    <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0 0' }}>Real-time turnover contribution across all {branches.length} outlets</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('branches')}
                    style={{ background: 'transparent', border: 'none', color: '#D97706', fontSize: '0.80rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Full Branch Comparison &rarr;
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  {reportData.branchComparison.map((b, idx) => (
                    <div
                      key={b.id}
                      style={{
                        padding: '14px',
                        borderRadius: '10px',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: idx === 0 ? '#D97706' : '#64748B' }}>
                            RANK #{idx + 1}
                          </span>
                          <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#D97706' }}>{b.share}% of Chain</span>
                        </div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0F172A' }}>{b.name}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px' }}>
                          Code: {b.code} &bull; {b.city}
                        </div>
                      </div>

                      <div style={{ marginTop: '12px' }}>
                        <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: '#E2E8F0', overflow: 'hidden', marginBottom: '8px' }}>
                          <div style={{ width: `${b.share}%`, height: '100%', backgroundColor: accentColor, borderRadius: '3px' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                          <span style={{ color: '#64748B' }}>{b.orders} bills &bull; AOV {formatINR(b.aov)}</span>
                          <strong style={{ color: '#0F172A', fontSize: '0.92rem' }}>{formatINR(b.sales)}</strong>
                        </div>
                        <button
                          onClick={() => setSelectedBranch(String(b.id))}
                          style={{
                            width: '100%',
                            marginTop: '10px',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            background: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: '#334155',
                            cursor: 'pointer',
                          }}
                        >
                          Inspect Outlet Reports &rarr;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Selling Star Dishes Row */}
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '20px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Top Selling Star Dishes Across Chain</h3>
                    <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0 0' }}>Highest volume dishes from kitchen counters</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('items')}
                    style={{ background: 'transparent', border: 'none', color: '#D97706', fontSize: '0.80rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    View All Menu &rarr;
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
                  {reportData.starItems.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '20px', color: '#64748B', fontSize: '0.84rem' }}>
                      No dishes sold yet for the selected period.
                    </div>
                  ) : (
                    reportData.starItems.slice(0, 5).map((dish, idx) => (
                      <div key={idx} style={{ padding: '14px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#B86F43' }}>#{idx + 1}</span>
                          <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{dish.category}</span>
                        </div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A' }}>{dish.name}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '0.78rem' }}>
                          <span style={{ color: '#64748B' }}>{dish.units} units sold</span>
                          <strong style={{ color: '#059669' }}>{formatINR(dish.revenue)}</strong>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 0.5: EXPENSES (Consolidated Operating Expenses across all branches) */}
          {activeTab === 'expenses' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Top 3 Operating Expense Summary Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px 20px', border: '1px solid #FEE2E2', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#DC2626', textTransform: 'uppercase' }}>Period Operating Expenses</span>
                    <div style={{ fontSize: '1.40rem', fontWeight: 800, color: '#DC2626', marginTop: '4px' }}>{formatINR(reportData.totalOperatingExpenses)}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>Rent, salaries &amp; utilities</div>
                  </div>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Receipt size={20} color="#DC2626" />
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px 20px', border: '1px solid #D1FAE5', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Net Operating Surplus</span>
                    <div style={{ fontSize: '1.40rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{formatINR(reportData.netOperatingSurplus)}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>Gross Revenue - Total Expenses</div>
                  </div>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <TrendingUp size={20} color="#059669" />
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '16px 20px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Operating Cost Ratio</span>
                    <div style={{ fontSize: '1.40rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                      {Math.round((reportData.totalOperatingExpenses / (reportData.totalGrossSales || 1)) * 100)}%
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>of gross turnover</div>
                  </div>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <BarChart3 size={20} color="#475569" />
                  </div>
                </div>
              </div>

              <div className="owner-panel" style={{ margin: 0 }}>
              <div className="owner-panel-header">
                <div>
                  <h3 className="owner-panel-title">
                    {selectedBranch === 'ALL'
                      ? 'Consolidated Multi-Branch Operating Expenses'
                      : `${currentBranchName} Operating Expenses`}
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '2px 0 0 0' }}>
                    {selectedBranch === 'ALL'
                      ? `Consolidated utilities, salaries, supplies & maintenance across all ${branches.length} branches`
                      : `Operational expenses logged for ${currentBranchName}`}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '0.80rem', color: '#64748B' }}>Total Expenses:</span>
                  <strong style={{ color: '#DC2626', fontSize: '1.05rem', fontWeight: 800 }}>{formatINR(reportData.totalOperatingExpenses)}</strong>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: selectedBranch === 'ALL' ? '#EEF2FF' : '#F1F5F9',
                      color: selectedBranch === 'ALL' ? '#4F46E5' : '#475569',
                      border: `1px solid ${selectedBranch === 'ALL' ? '#C7D2FE' : '#E2E8F0'}`,
                      borderRadius: '20px',
                      padding: '4px 12px',
                      fontSize: '0.74rem',
                      fontWeight: 700
                    }}
                  >
                    {selectedBranch === 'ALL' ? '🌐 All Outlets Consolidated' : `📍 ${currentBranchName}`}
                  </span>
                </div>
              </div>

              {selectedBranch === 'ALL' && branches.length > 0 && (
                <div style={{
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                  padding: '14px 16px',
                  margin: '16px 20px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Branch-wise Operating Expense Breakdown ({branches.length} Outlets)
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      Chain Total: <strong style={{ color: '#DC2626' }}>{formatINR(reportData.totalOperatingExpenses)}</strong>
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                    {branchExpenseBreakdown.map((b) => (
                      <div
                        key={b.branchId}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B' }}>{b.branchName}</div>
                          <div style={{ fontSize: '0.70rem', color: '#64748B' }}>{b.city} &bull; {b.count} voucher{b.count === 1 ? '' : 's'}</div>
                        </div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 800, color: b.total > 0 ? '#DC2626' : '#64748B' }}>
                          {formatINR(b.total)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="owner-table-wrapper" style={{ overflowX: 'auto' }}>
                <table className="owner-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Voucher ID</th>
                      <th>Outlet Branch</th>
                      <th>Date</th>
                      <th>Category</th>
                      <th>Expense Description</th>
                      <th>Vendor / Payee</th>
                      <th>Mode</th>
                      <th style={{ textAlign: 'right' }}>Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.expensesList.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <Receipt size={32} style={{ color: '#94A3B8' }} />
                            <span style={{ fontWeight: 600, fontSize: '0.90rem', color: '#334155' }}>
                              {selectedBranch === 'ALL'
                                ? 'No operating expense vouchers recorded across any branch for this timeframe.'
                                : `No operating expense vouchers recorded for ${currentBranchName} for this timeframe.`}
                            </span>
                            <span style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                              Operational expense vouchers recorded from branch billing/POS terminals will automatically appear here.
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      reportData.expensesList.map((exp, idx) => (
                        <tr key={exp.id} style={{ background: idx % 2 === 0 ? '#FFFFFF' : '#FAFBFD' }}>
                          <td style={{ fontWeight: 700, color: '#334155' }}>{exp.id}</td>
                          <td style={{ fontWeight: 600, color: '#0F172A' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', backgroundColor: '#F1F5F9', padding: '2px 8px', borderRadius: '6px', fontSize: '0.76rem' }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#6366F1' }} />
                              {exp.branch}
                            </span>
                          </td>
                          <td style={{ color: '#64748B' }}>{exp.date}</td>
                          <td>
                            <span style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700, background: '#F1F5F9', color: '#475569' }}>
                              {exp.cat}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600, color: '#0F172A' }}>{exp.title}</td>
                          <td style={{ color: '#64748B' }}>{exp.vendor}</td>
                          <td>
                            <span style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 600, background: exp.mode === 'UPI' ? '#EFF6FF' : exp.mode === 'Cash' ? '#ECFDF5' : '#F5F3FF', color: exp.mode === 'UPI' ? '#2563EB' : exp.mode === 'Cash' ? '#059669' : '#7C3AED' }}>
                              {exp.mode}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: '#DC2626' }}>
                            {formatINR(exp.amt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          )}

          {/* TAB 1: ORDER CHANNELS & SALES REVENUE */}
          {activeTab === 'sales' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Card 1: Order Channel Velocity Breakdown (Dine-In, Takeaway, Online Delivery) */}
              <div className="owner-panel" style={{ margin: 0, padding: '22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div>
                    <h3 className="owner-panel-title" style={{ fontSize: '1.05rem', fontWeight: 800 }}>Order Channels Velocity Distribution</h3>
                    <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '3px 0 0 0' }}>
                      Breakdown of customer orders across Dine-In tables, Takeaway counter, and Online delivery
                    </p>
                  </div>
                  <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#059669', backgroundColor: '#ECFDF5', padding: '3px 10px', borderRadius: '12px' }}>
                    3 Active Channels
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  {reportData.channels.map((ch, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '16px',
                        borderRadius: '10px',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: ch.color }} />
                          <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>{ch.channel}</strong>
                        </div>
                        <span style={{ fontSize: '0.86rem', fontWeight: 800, color: ch.color }}>{ch.share}%</span>
                      </div>

                      <div style={{ width: '100%', height: '8px', borderRadius: '4px', backgroundColor: '#E2E8F0', overflow: 'hidden', margin: '10px 0 8px 0' }}>
                        <div style={{ width: `${ch.share}%`, height: '100%', backgroundColor: ch.color, borderRadius: '4px' }} />
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.80rem' }}>
                        <span style={{ color: '#64748B' }}>{ch.orders.toLocaleString('en-IN')} settled bills</span>
                        <strong style={{ color: '#0F172A', fontSize: '0.98rem' }}>{formatINR(ch.amount)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom 2-Column Grid: Summary Register & Velocity / AOV */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
                
                {/* Panel A: Consolidated Revenue & Sales Summary Register (Clean Responsive List, NO Scrollbar) */}
                <div className="owner-panel" style={{ margin: 0, padding: '22px' }}>
                  <div className="owner-panel-header" style={{ padding: 0, border: 'none', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 className="owner-panel-title" style={{ fontSize: '1rem', fontWeight: 800 }}>Consolidated Revenue Register</h3>
                      <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0 0' }}>Sales turnover, discounts &amp; tax reconciliation</p>
                    </div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>INR (₹)</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                      <span style={{ fontWeight: 600, color: '#334155', fontSize: '0.86rem' }}>Gross Sales Turnover</span>
                      <strong style={{ fontSize: '1.02rem', color: '#0F172A' }}>{formatINR(reportData.totalGrossSales)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px' }}>
                      <span style={{ color: '#64748B', fontSize: '0.84rem' }}>Less: Promo Discounts &amp; Coupons</span>
                      <strong style={{ color: '#DC2626', fontSize: '0.90rem' }}>&minus; {formatINR(reportData.totalDiscounts)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.88rem' }}>Net Taxable Turnover</span>
                      <strong style={{ fontSize: '1.05rem', color: '#0F172A' }}>{formatINR(reportData.taxableTurnover)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 12px' }}>
                      <span style={{ color: '#475569', fontSize: '0.82rem' }}>Central GST (CGST @ 2.5%)</span>
                      <strong style={{ color: '#2563EB', fontSize: '0.86rem' }}>+ {formatINR(reportData.cgst)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 12px' }}>
                      <span style={{ color: '#475569', fontSize: '0.82rem' }}>State GST (SGST @ 2.5%)</span>
                      <strong style={{ color: '#7C3AED', fontSize: '0.86rem' }}>+ {formatINR(reportData.sgst)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: '8px', backgroundColor: '#EFF6FF', border: '1.5px solid #BFDBFE', marginTop: '4px' }}>
                      <div>
                        <div style={{ fontWeight: 800, color: '#1E3A8A', fontSize: '0.92rem' }}>Net Total Billed to Customers</div>
                        <div style={{ fontSize: '0.70rem', color: '#3B82F6' }}>Gross revenue inclusive of 5% GST</div>
                      </div>
                      <strong style={{ fontSize: '1.20rem', color: '#1E3A8A', fontWeight: 900 }}>{formatINR(reportData.netRevenue)}</strong>
                    </div>
                  </div>
                </div>

                {/* Panel B: Sales Velocity & Average Ticket Size */}
                <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
                  <div className="owner-panel-header" style={{ padding: 0, border: 'none', marginBottom: '16px' }}>
                    <h3 className="owner-panel-title" style={{ fontSize: '1rem', fontWeight: 800 }}>Sales Velocity &amp; Average Ticket Size</h3>
                    <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0 0' }}>Order frequency and counter billing volume</p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '20px' }}>
                    <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Bills Billed</div>
                      <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>
                        {reportData.totalOrders.toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#059669', marginTop: '4px', fontWeight: 600 }}>Settled across outlets</div>
                    </div>

                    <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Avg Spend / Bill</div>
                      <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#D97706', marginTop: '6px' }}>
                        {formatINR(reportData.avgOrderValue)}
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#64748B', marginTop: '4px' }}>Average Order Value (AOV)</div>
                    </div>
                  </div>

                  <div style={{ background: '#FAFBFD', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.80rem', color: '#475569', lineHeight: '1.55' }}>
                    <strong style={{ color: '#0F172A' }}>Channel Insight:</strong> Dine-In generates the largest ticket volume ({reportData.channels[0]?.share}%), followed by Takeaway counter pickups ({reportData.channels[1]?.share}%). To see detailed kitchen KOT tickets for an individual branch, switch the <strong>Branch</strong> dropdown at the top.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PAYMENT MODES */}
          {activeTab === 'payments' && (
            <div className="owner-panel" style={{ margin: 0 }}>
              <div className="owner-panel-header">
                <h3 className="owner-panel-title">Consolidated Payment Tender &amp; Reconciliation</h3>
                <span style={{ fontSize: '0.78rem', color: '#64748B' }}>100% Reconciled</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th>Payment Channel</th>
                      <th style={{ textAlign: 'right' }}>Total Volume (₹)</th>
                      <th style={{ textAlign: 'right' }}>Transaction Count</th>
                      <th style={{ textAlign: 'right' }}>Share of Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.payments.map((p, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: p.color }} />
                            <strong>{p.mode}</strong>
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatINR(p.amount)}</td>
                        <td style={{ textAlign: 'right' }}>{p.count.toLocaleString('en-IN')}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: p.color }}>{p.share}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: STAR MENU ITEMS */}
          {activeTab === 'items' && (
            <div className="owner-panel" style={{ margin: 0 }}>
              <div className="owner-panel-header">
                <h3 className="owner-panel-title">Top-Selling Star Items Across Chain</h3>
                <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Ranked by Revenue</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Menu Item Name</th>
                      <th>Category</th>
                      <th style={{ textAlign: 'right' }}>Units Sold</th>
                      <th style={{ textAlign: 'right' }}>Unit Price</th>
                      <th style={{ textAlign: 'right' }}>Total Turnover (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.starItems.map((it, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 700, color: '#94A3B8' }}>#{idx + 1}</td>
                        <td style={{ fontWeight: 700, color: '#0F172A' }}>{it.name}</td>
                        <td>
                          <span style={{ background: '#F1F5F9', padding: '3px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 600 }}>
                            {it.category}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{it.units} units</td>
                        <td style={{ textAlign: 'right' }}>{formatINR(it.price)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>
                          {formatINR(it.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: BRANCH COMPARISON */}
          {activeTab === 'branches' && (
            <div className="owner-panel" style={{ margin: 0 }}>
              <div className="owner-panel-header">
                <h3 className="owner-panel-title">Cross-Branch Comparative Velocity</h3>
                <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Active Cafe Outlets ({branches.length})</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Branch Identifier</th>
                      <th>Location</th>
                      <th style={{ textAlign: 'right' }}>Completed Bills</th>
                      <th style={{ textAlign: 'right' }}>Gross Sales (₹)</th>
                      <th style={{ textAlign: 'right' }}>Average Spend (AOV)</th>
                      <th style={{ textAlign: 'right' }}>Chain Share (%)</th>
                      <th style={{ textAlign: 'center' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.branchComparison.map((b, idx) => (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 700, color: '#94A3B8' }}>#{idx + 1}</td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{b.name}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{b.code}</div>
                        </td>
                        <td>{b.city}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{b.orders}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>{formatINR(b.sales)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR(b.aov)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#D97706' }}>{b.share}%</td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            onClick={() => setSelectedBranch(String(b.id))}
                            className="btn-owner-secondary"
                            style={{ fontSize: '0.74rem', padding: '4px 8px' }}
                          >
                            Detailed Report →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: GST REGISTER */}
          {activeTab === 'gst' && (
            <div className="owner-panel" style={{ margin: 0 }}>
              <div className="owner-panel-header">
                <h3 className="owner-panel-title">Consolidated GST &amp; Tax Liability Register</h3>
                <span style={{ fontSize: '0.78rem', color: '#64748B' }}>SAC: 996331 (Restaurant Services)</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th>Tax Component</th>
                      <th>Applicable Rate</th>
                      <th style={{ textAlign: 'right' }}>Taxable Base Turnover</th>
                      <th style={{ textAlign: 'right' }}>Tax Liability (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ fontWeight: 700 }}>Central GST (CGST)</td>
                      <td>2.50%</td>
                      <td style={{ textAlign: 'right' }}>{formatINR(reportData.taxableTurnover)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#2563EB' }}>
                        {formatINR(reportData.cgst)}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 700 }}>State GST (SGST)</td>
                      <td>2.50%</td>
                      <td style={{ textAlign: 'right' }}>{formatINR(reportData.taxableTurnover)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#7C3AED' }}>
                        {formatINR(reportData.sgst)}
                      </td>
                    </tr>
                    <tr style={{ background: '#F8FAFC', fontWeight: 800 }}>
                      <td style={{ color: '#0F172A' }}>Total Tax Liability (CGST + SGST)</td>
                      <td>5.00% Combined</td>
                      <td style={{ textAlign: 'right' }}>{formatINR(reportData.taxableTurnover)}</td>
                      <td style={{ textAlign: 'right', color: '#059669', fontSize: '1.05rem' }}>
                        {formatINR(reportData.totalTax)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        /* ========================================================================= */
        /* INDIVIDUAL BRANCH DETAILED REPORT: EXACT MATCH TO CafeReports.tsx        */
        /* ========================================================================= */
        <div style={{ marginTop: '10px' }}>
          {/* Subheader Banner for Selected Branch */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'linear-gradient(135deg, rgba(217, 119, 6, 0.08) 0%, rgba(24, 24, 27, 0.03) 100%)',
              border: '1.5px solid rgba(217, 119, 6, 0.25)',
              borderRadius: '12px',
              padding: '12px 18px',
              marginBottom: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Building2 size={20} style={{ color: accentColor }} />
              <div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A' }}>
                  Branch Performance &amp; Sales Audit: {currentBranchName}
                </div>
                <div style={{ fontSize: '0.80rem', color: '#64748B' }}>
                  Live scoped analytics, sales orders, payments, star items and GST register for this outlet
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedBranch('ALL')}
              className="btn-owner-secondary"
              style={{ fontSize: '0.80rem', padding: '6px 14px' }}
            >
              ← Back to All Branches Overview
            </button>
          </div>

          {/* Embedded Full CafeReports Component Scoped to This Branch */}
          <CafeReports
            branchId={Number(selectedBranch)}
            branchName={currentBranchName}
            initialDateFilter={
              timeframe === 'today'
                ? 'Today'
                : timeframe === 'yesterday'
                ? 'Yesterday'
                : timeframe === 'week'
                ? 'Last 7 Days'
                : timeframe === 'month'
                ? 'This Month'
                : 'Custom'
            }
            hideHeaderNavigation={true}
          />
        </div>
      )}

    </div>
  );
};

export default OwnerReportsModule;

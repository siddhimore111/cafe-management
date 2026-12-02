import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';
import { branchService } from '../services/branchService';
import { useRealTimeSync } from '../services/realTimeSyncService';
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
  Menu,
  TrendingUp,
  ReceiptIndianRupee,
  CreditCard,
  ShoppingBag,
  Coffee,
  Check,
  RefreshCw,
  ChevronDown,
  Eye,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { useToast } from '../context/ToastContext';
import { exportOwnerReportPdf } from '../utils/exportDownloadService';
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

export const OwnerReportsModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || getActiveBusinessId();
  const { tr, tDb } = useCafeLanguage();
  const { showToast } = useToast();

  // Filters State - 100% loaded dynamically from centralized database
  const [branches, setBranches] = useState<CafeBranch[]>([]);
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

  // Real-time synchronization when bills, payments, orders, or expenses occur across any sub-branch
  useRealTimeSync(
    [
      'BILL_CREATED',
      'BILL_UPDATED',
      'PAYMENT_RECORDED',
      'ORDER_CREATED',
      'ORDER_UPDATED',
      'KOT_CREATED',
      'KOT_UPDATED',
      'TABLE_UPDATED',
      'EXPENSE_CREATED',
      'EXPENSE_DELETED',
      'BRANCH_UPDATED',
    ],
    () => {
      fetchOwnerReports();
    },
    [fetchOwnerReports]
  );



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
  const [accentColor, setAccentColor] = useState<string>('#C18553');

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
          setBranches(res.data.filter((b: any) => b.businessId === businessId || (!b.businessId && businessId === 1)));
        } else {
          const rawLocal = localStorage.getItem(`ajalkar_cafe_branches_biz_${businessId}`);
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setBranches(parsed.filter((b: any) => b.businessId === businessId || (!b.businessId && businessId === 1)));
            }
          }
        }
      } catch (err) {
        console.error('Failed to load branches for reports', err);
        const rawLocal = localStorage.getItem(`ajalkar_cafe_branches_biz_${businessId}`);
        if (rawLocal) {
          try {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setBranches(parsed.filter((b: any) => b.businessId === businessId || (!b.businessId && businessId === 1)));
            }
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
      csv += `Taxable Sales Turnover (INR),${reportData.taxableTurnover}\n`;
      csv += `CGST @ 2.5% (INR),${reportData.cgst}\n`;
      csv += `SGST @ 2.5% (INR),${reportData.sgst}\n`;
      csv += `Total GST (INR),${reportData.totalTax}\n`;
      csv += `Net Billed Revenue (INR),${reportData.netRevenue}\n`;
      csv += `Total Bills / Orders,${reportData.totalOrders}\n`;
      csv += `Average Ticket Size (AOV),${reportData.avgOrderValue}\n\n`;

      csv += `OPERATING EXPENSES & FINANCIAL SURPLUS\n`;
      csv += `Gross Sales Revenue (INR),${reportData.totalGrossSales}\n`;
      csv += `Total Operating Expenses (INR),${reportData.totalOperatingExpenses}\n`;
      csv += `Net Operating Surplus (INR),${reportData.netOperatingSurplus}\n`;
      csv += `Operating Expense Ratio,${reportData.totalGrossSales > 0 ? ((reportData.totalOperatingExpenses / reportData.totalGrossSales) * 100).toFixed(1) : 0}%\n\n`;

      csv += `GST & TAX LIABILITY REGISTER (SAC 996331 - RESTAURANT & CAFE SERVICES)\n`;
      csv += `Taxable Turnover (INR),${reportData.taxableTurnover}\n`;
      csv += `Central Tax (CGST) Rate & Amount,2.5%,${reportData.cgst}\n`;
      csv += `State Tax (SGST) Rate & Amount,2.5%,${reportData.sgst}\n`;
      csv += `Total GST Rate & Liability,5.0%,${reportData.totalTax}\n`;
      csv += `Net Tax Payable (INR),${reportData.totalTax}\n\n`;

      csv += `BRANCH-WISE COMPARATIVE PERFORMANCE\n`;
      csv += `Branch Name,Outlet Code,Location,Orders Count,Gross Turnover (INR),Average Spend (AOV),Revenue Share (%),Status\n`;
      reportData.branchComparison.forEach((b) => {
        csv += `"${b.name}","${b.code}","${b.city}",${b.orders},${b.sales},${b.aov},${b.share}%,${b.status}\n`;
      });

      csv += `\nBRANCH-WISE EXPENSES BREAKDOWN\n`;
      csv += `Branch Name,Location,Total Operating Expenses (INR),Expense Vouchers Count\n`;
      branchExpenseBreakdown.forEach((b) => {
        csv += `"${b.branchName}","${b.city}",${b.total},${b.count}\n`;
      });

      csv += `\nORDER CHANNELS DISTRIBUTION\n`;
      csv += `Channel,Orders Count,Turnover (INR),Percentage Share (%)\n`;
      reportData.channels.forEach((ch) => {
        csv += `"${ch.channel}",${ch.orders},${ch.amount},${ch.share}%\n`;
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

      csv += `\nITEMIZED OPERATING EXPENSES VOUCHERS\n`;
      csv += `Voucher ID,Date,Branch/Outlet,Category,Description,Vendor / Payee,Payment Mode,Amount (INR)\n`;
      if (reportData.expensesList.length === 0) {
        csv += `None,N/A,All Outlets,General,"No expenses logged for this period",N/A,N/A,0\n`;
      } else {
        reportData.expensesList.forEach((e: any) => {
          csv += `"${e.id}","${e.date}","${e.branch}","${e.cat}","${(e.title || '').replace(/"/g, '""')}","${(e.vendor || '').replace(/"/g, '""')}","${e.mode}",${e.amt}\n`;
        });
      }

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
      showToast('success', `📥 Consolidated Multi-Branch Report CSV downloaded successfully! (${filename})`);
      setTimeout(() => setExportAllSuccess(false), 2500);
    }, 400);
  };

  // =========================================================================
  // DOWNLOAD ACTION 1: ALL BRANCHES CONSOLIDATED PDF
  // =========================================================================
  const handleExportAllBranchesPDF = () => {
    try {
      const filename = exportOwnerReportPdf({
        scopeLabel: `All Branches (${branches.length} Outlets Consolidated)`,
        periodLabel: getPeriodLabel(),
        reportData,
        branchName: 'All_Branches',
      });
      setIsExportingAll(false);
      setExportAllSuccess(true);
      showToast('success', `📥 Consolidated Multi-Branch Report CSV downloaded successfully! (${filename})`);
      setTimeout(() => setExportAllSuccess(false), 2500);
      showToast('success', `📥 Consolidated Multi-Branch Report PDF downloaded successfully! (${filename})`);
    } catch (err: any) {
      console.error('Failed to export PDF:', err);
      showToast('error', `Failed to generate PDF: ${err?.message || 'Error'}`);
    }
  };


  // =========================================================================
  // DOWNLOAD ACTION 2: SPECIFIC BRANCH EXCEL (.CSV)
  // =========================================================================
  const handleExportBranchExcel = (targetBranchId: string | number) => {
    const branchObj =
      branches.find((b) => String(b.id) === String(targetBranchId)) ||
      branches[0] ||
      ({ id: 1, branchName: 'Branch', branchCode: 'BR-01' } as CafeBranch);

    const branchExpenses = reportData.expensesList.filter((e: any) =>
      e.branchId ? String(e.branchId) === String(targetBranchId) : (e.branch || '').toLowerCase() === branchObj.branchName.toLowerCase()
    );
    const branchTotalExpenses = branchExpenses.reduce((sum: number, e: any) => sum + (e.amt || 0), 0);
    const branchNetSurplus = Math.max(0, reportData.totalGrossSales - branchTotalExpenses);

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
      csv += `Taxable Sales Turnover (INR),${reportData.taxableTurnover}\n`;
      csv += `CGST @ 2.5% (INR),${reportData.cgst}\n`;
      csv += `SGST @ 2.5% (INR),${reportData.sgst}\n`;
      csv += `Total Tax (INR),${reportData.totalTax}\n`;
      csv += `Net Turnover Billed (INR),${reportData.netRevenue}\n`;
      csv += `Completed Orders,${reportData.totalOrders}\n`;
      csv += `Average Order Value (AOV),${reportData.avgOrderValue}\n\n`;

      csv += `OUTLET OPERATING EXPENSES & FINANCIAL SURPLUS\n`;
      csv += `Gross Sales Revenue (INR),${reportData.totalGrossSales}\n`;
      csv += `Total Operating Expenses (INR),${branchTotalExpenses}\n`;
      csv += `Net Operating Surplus (INR),${branchNetSurplus}\n`;
      csv += `Operating Expense Ratio,${reportData.totalGrossSales > 0 ? ((branchTotalExpenses / reportData.totalGrossSales) * 100).toFixed(1) : 0}%\n\n`;

      csv += `GST & TAX LIABILITY REGISTER (SAC 996331 - RESTAURANT & CAFE SERVICES)\n`;
      csv += `Taxable Turnover (INR),${reportData.taxableTurnover}\n`;
      csv += `Central Tax (CGST) Rate & Amount,2.5%,${reportData.cgst}\n`;
      csv += `State Tax (SGST) Rate & Amount,2.5%,${reportData.sgst}\n`;
      csv += `Total GST Rate & Liability,5.0%,${reportData.totalTax}\n`;
      csv += `Net Tax Payable (INR),${reportData.totalTax}\n\n`;

      csv += `ORDER CHANNELS DISTRIBUTION (THIS OUTLET)\n`;
      csv += `Channel,Orders Count,Turnover (INR),Percentage Share (%)\n`;
      reportData.channels.forEach((ch) => {
        csv += `"${ch.channel}",${ch.orders},${ch.amount},${ch.share}%\n`;
      });

      csv += `\nPAYMENT TENDER AT THIS OUTLET\n`;
      csv += `Payment Method,Total Amount (INR),Transaction Count,Percentage Share (%)\n`;
      reportData.payments.forEach((p) => {
        csv += `"${p.mode}",${p.amount},${p.count},${p.share}%\n`;
      });

      csv += `\nTOP SELLING MENU ITEMS AT THIS OUTLET\n`;
      csv += `Item Name,Category,Units Sold,Price (INR),Revenue (INR)\n`;
      reportData.starItems.forEach((item) => {
        csv += `"${item.name}","${item.category}",${item.units},${item.price},${item.revenue}\n`;
      });

      csv += `\nITEMIZED OPERATING EXPENSES VOUCHERS (THIS OUTLET)\n`;
      csv += `Voucher ID,Date,Category,Description,Vendor / Payee,Payment Mode,Amount (INR)\n`;
      if (branchExpenses.length === 0) {
        csv += `None,N/A,General,"No expenses logged for this outlet",N/A,N/A,0\n`;
      } else {
        branchExpenses.forEach((e: any) => {
          csv += `"${e.id}","${e.date}","${e.cat}","${(e.title || '').replace(/"/g, '""')}","${(e.vendor || '').replace(/"/g, '""')}","${e.mode}",${e.amt}\n`;
        });
      }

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
      showToast('success', `📥 Branch Report CSV downloaded successfully! (${filename})`);
      setTimeout(() => setExportBranchSuccess(false), 2500);
    }, 400);
  };

  // =========================================================================
  // DOWNLOAD ACTION 2: SPECIFIC BRANCH PDF
  // =========================================================================
  const handleExportBranchPDF = (targetBranchId: string | number) => {
    try {
      const branchObj =
        branches.find((b) => String(b.id) === String(targetBranchId)) ||
        branches[0] ||
        ({ id: 1, branchName: 'Branch', branchCode: 'BR-01' } as CafeBranch);

      const branchExpenses = reportData.expensesList.filter((e: any) =>
        e.branchId ? String(e.branchId) === String(targetBranchId) : (e.branch || '').toLowerCase() === branchObj.branchName.toLowerCase()
      );

      const filename = exportOwnerReportPdf({
        scopeLabel: `${branchObj.branchName} (${branchObj.branchCode || 'BR-01'})`,
        periodLabel: getPeriodLabel(),
        reportData: {
          ...reportData,
          expensesList: branchExpenses,
        },
        branchName: branchObj.branchName,
      });

      setIsExportingBranch(false);
      setExportBranchSuccess(true);
      showToast('success', `📥 Branch Report CSV downloaded successfully! (${filename})`);
      setTimeout(() => setExportBranchSuccess(false), 2500);
      showToast('success', `📥 Branch Report PDF downloaded successfully! (${filename})`);
    } catch (err: any) {
      console.error('Failed to export branch PDF:', err);
      showToast('error', `Failed to generate PDF: ${err?.message || 'Error'}`);
    }
  };

  return (
    <div className="owner-container">
      {/* 1. Page Header with Title, Branch & Period Filters, and Download Button */}
      <div
        className="owner-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'nowrap',
          gap: '16px',
        }}
      >
        <div className="owner-title-group" style={{ flex: '1 1 auto', minWidth: 0 }}>
          <div
            className="owner-icon-badge"
            style={{
              backgroundColor: `${accentColor}18`,
              borderColor: `${accentColor}40`,
              color: accentColor,
              flexShrink: 0,
            }}
          >
            <BarChart3 size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: '1.45rem', whiteSpace: 'nowrap' }}>{tr('Multi-Branch Reports & Analytics')}</h1>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '3px 0 0', lineHeight: 1.35 }}>
              {tr('Unified financial velocity, payment reconciliation, and comparative sales across your cafe chain')}
            </p>
          </div>
        </div>

        {/* Top Right Controls: Branch Scope Selector, Period Dropdown & Download Button */}
        <div
          className="owner-header-actions"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexShrink: 0,
            flexWrap: 'nowrap',
          }}
        >
          {/* Branch Filter Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Building2 size={16} style={{ color: accentColor }} />
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="owner-filter-select"
              style={{ minWidth: '160px', padding: '6px 10px', fontSize: '0.82rem' }}
            >
              <option value="ALL">{tr('All Branches (Consolidated View)')}</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.branchName} ({b.city || 'Pune'})
                </option>
              ))}
            </select>
          </div>

          {/* Time Period Filter Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={16} style={{ color: accentColor }} />
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as TimeframeType)}
              className="owner-filter-select"
              style={{ minWidth: '115px', padding: '6px 10px', fontSize: '0.82rem' }}
            >
              <option value="today">{tr('Today')}</option>
              <option value="yesterday">{tr('Yesterday')}</option>
              <option value="week">{tr('This Week')}</option>
              <option value="month">{tr('This Month')}</option>
              <option value="custom">{tr('Custom Range')}</option>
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

          {/* Refresh Reports Icon Button */}
          <button
            type="button"
            onClick={() => fetchOwnerReports()}
            disabled={isLoadingApi}
            title={isLoadingApi ? 'Refreshing reports...' : 'Refresh reports'}
            aria-label="Refresh Reports"
            className="btn-owner-secondary"
            style={{
              width: '38px',
              height: '38px',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '9px',
            }}
          >
            <RefreshCw size={16} className={isLoadingApi ? 'animate-spin' : ''} />
          </button>

          {/* Single Top Download Button with Dropdown (PDF and Excel) */}
          <div style={{ position: 'relative' }} ref={downloadMenuRef}>
            <button
              type="button"
              onClick={() => setShowDownloadMenu((prev) => !prev)}
              className="btn-download-action btn-excel"
              style={{
                padding: '9px 16px',
                fontSize: '0.84rem',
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
                    <div style={{ fontWeight: 700 }}>{tr('Export as PDF Document')}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{tr('Printable formal audit layout (.pdf)')}</div>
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
                    <div style={{ fontWeight: 700 }}>{tr('Export as Excel Spreadsheet')}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{tr('Full raw tabular ledger (.csv)')}</div>
                  </div>
                </button>
              </div>
            )}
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
          {/* 1. SEGMENTED TAB BAR AT TOP */}
          <div className="owner-tab-bar" style={{ flexWrap: 'nowrap', gap: '4px', marginBottom: '20px' }}>
            <button
              className={`owner-tab-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <BarChart3 size={15} />
              <span>{tr('Overview')}</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'expenses' ? 'active' : ''}`}
              onClick={() => setActiveTab('expenses')}
            >
              <Receipt size={15} />
              <span>{tr('Expenses')}</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'sales' ? 'active' : ''}`}
              onClick={() => setActiveTab('sales')}
            >
              <TrendingUp size={15} />
              <span>{tr('Order Channels & Sales')}</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'payments' ? 'active' : ''}`}
              onClick={() => setActiveTab('payments')}
            >
              <CreditCard size={15} />
              <span>{tr('Payment Modes')}</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'items' ? 'active' : ''}`}
              onClick={() => setActiveTab('items')}
            >
              <Coffee size={15} />
              <span>{tr('Star Menu Items')}</span>
            </button>

            <button
              className={`owner-tab-item ${activeTab === 'branches' ? 'active' : ''}`}
              onClick={() => setActiveTab('branches')}
            >
              <Building2 size={15} />
              <span>{tr('Branch Comparison')}</span>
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
              
              {/* TOP KPI CARDS IN 1 FULL-WIDTH ROW INSIDE OVERVIEW */}
              <div className="owner-kpi-5-grid" style={{ marginBottom: 0 }}>
                {/* Card 1: Total Net Revenue */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '18px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#475569', letterSpacing: '0.4px', textTransform: 'uppercase' }}>{tr('Total Net Revenue')}</span>
                    <span style={{ backgroundColor: '#ECFDF5', color: '#059669', padding: '2px 8px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 800 }}>↗</span>
                  </div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 850, color: '#0F172A', letterSpacing: '-0.5px' }}>{formatINR(reportData.totalGrossSales)}</div>
                  <div style={{ fontSize: '0.80rem', color: '#64748B', marginTop: '4px' }}>From completed bills &amp; orders</div>
                </div>

                {/* Card 2: Total Orders / Bills */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '18px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#475569', letterSpacing: '0.4px', textTransform: 'uppercase' }}>{tr('Total Orders / Bills')}</span>
                    <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ShoppingBag size={15} color="#D97706" />
                    </div>
                  </div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 850, color: '#0F172A', letterSpacing: '-0.5px' }}>{reportData.totalOrders.toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: '0.80rem', color: '#64748B', marginTop: '4px' }}>Settled across all channels</div>
                </div>

                {/* Card 3: Average Order Value */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '18px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#475569', letterSpacing: '0.4px', textTransform: 'uppercase' }}>{tr('Average Ticket Size')}</span>
                    <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ReceiptIndianRupee size={15} color="#B45309" />
                    </div>
                  </div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 850, color: '#0F172A', letterSpacing: '-0.5px' }}>{formatINR(reportData.avgOrderValue)}</div>
                  <div style={{ fontSize: '0.80rem', color: '#64748B', marginTop: '4px' }}>Revenue per completed order</div>
                </div>

                {/* Card 4: Total Items Dispensed */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '18px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#475569', letterSpacing: '0.4px', textTransform: 'uppercase' }}>{tr('Total Items Dispensed')}</span>
                    <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Coffee size={15} color="#92400E" />
                    </div>
                  </div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 850, color: '#0F172A', letterSpacing: '-0.5px' }}>{(reportData.totalItemsDispensed || reportData.totalOrders).toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: '0.80rem', color: '#64748B', marginTop: '4px' }}>Portions dispensed from kitchen</div>
                </div>

                {/* Card 5: GST / Tax Collected */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '18px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#475569', letterSpacing: '0.4px', textTransform: 'uppercase' }}>{tr('GST / Tax Collected')}</span>
                    <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Receipt size={15} color="#DC2626" />
                    </div>
                  </div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 850, color: '#0F172A', letterSpacing: '-0.5px' }}>{formatINR(reportData.totalTax)}</div>
                  <div style={{ fontSize: '0.80rem', color: '#64748B', marginTop: '4px' }}>From completed paid orders</div>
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
                  padding: '16px 20px',
                  margin: '16px 20px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Branch-wise Operating Expense Breakdown ({branches.length} Outlets)
                    </span>
                    <span style={{ fontSize: '0.84rem', color: '#64748B' }}>
                      Chain Total: <strong style={{ color: '#DC2626', fontSize: '0.96rem' }}>{formatINR(reportData.totalOperatingExpenses)}</strong>
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    {branchExpenseBreakdown.map((b) => (
                      <div
                        key={b.branchId}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px',
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.94rem', fontWeight: 750, color: '#0F172A' }}>{b.branchName}</div>
                          <div style={{ fontSize: '0.80rem', color: '#64748B', marginTop: '2px' }}>{b.city} &bull; {b.count} voucher{b.count === 1 ? '' : 's'}</div>
                        </div>
                        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: b.total > 0 ? '#DC2626' : '#64748B' }}>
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
                      <th style={{ fontSize: '0.86rem' }}>Voucher ID</th>
                      <th style={{ fontSize: '0.86rem' }}>Outlet Branch</th>
                      <th style={{ fontSize: '0.86rem' }}>Date</th>
                      <th style={{ fontSize: '0.86rem' }}>Category</th>
                      <th style={{ fontSize: '0.86rem' }}>Expense Description</th>
                      <th style={{ fontSize: '0.86rem' }}>Vendor / Payee</th>
                      <th style={{ fontSize: '0.86rem' }}>Mode</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.expensesList.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <Receipt size={32} style={{ color: '#94A3B8' }} />
                            <span style={{ fontWeight: 650, fontSize: '0.96rem', color: '#334155' }}>
                              {selectedBranch === 'ALL'
                                ? 'No operating expense vouchers recorded across any branch for this timeframe.'
                                : `No operating expense vouchers recorded for ${currentBranchName} for this timeframe.`}
                            </span>
                            <span style={{ fontSize: '0.82rem', color: '#94A3B8' }}>
                              Operational expense vouchers recorded from branch billing/POS terminals will automatically appear here.
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      reportData.expensesList.map((exp, idx) => (
                        <tr key={exp.id} style={{ background: idx % 2 === 0 ? '#FFFFFF' : '#FAFBFD' }}>
                          <td style={{ fontWeight: 700, color: '#334155', fontSize: '0.94rem' }}>{exp.id}</td>
                          <td style={{ fontWeight: 600, color: '#0F172A' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#F1F5F9', padding: '3px 10px', borderRadius: '6px', fontSize: '0.84rem' }}>
                              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#6366F1' }} />
                              {exp.branch}
                            </span>
                          </td>
                          <td style={{ color: '#475569', fontSize: '0.92rem' }}>{exp.date}</td>
                          <td>
                            <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 700, background: '#F1F5F9', color: '#334155' }}>
                              {exp.cat}
                            </span>
                          </td>
                          <td style={{ fontWeight: 650, color: '#0F172A', fontSize: '0.96rem' }}>{exp.title}</td>
                          <td style={{ color: '#475569', fontSize: '0.92rem' }}>{exp.vendor}</td>
                          <td>
                            <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 700, background: exp.mode === 'UPI' ? '#EFF6FF' : exp.mode === 'Cash' ? '#ECFDF5' : '#F5F3FF', color: exp.mode === 'UPI' ? '#2563EB' : exp.mode === 'Cash' ? '#059669' : '#7C3AED' }}>
                              {exp.mode}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: '#DC2626', fontSize: '1.05rem' }}>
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
                      Breakdown of customer orders across Dine-In tables and Takeaway counter
                    </p>
                  </div>
                  <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#059669', backgroundColor: '#ECFDF5', padding: '3px 10px', borderRadius: '12px' }}>
                    2 Active Channels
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
                          <strong style={{ fontSize: '0.98rem', color: '#0F172A' }}>{ch.channel}</strong>
                        </div>
                        <span style={{ fontSize: '0.92rem', fontWeight: 800, color: ch.color }}>{ch.share}%</span>
                      </div>

                      <div style={{ width: '100%', height: '8px', borderRadius: '4px', backgroundColor: '#E2E8F0', overflow: 'hidden', margin: '10px 0 8px 0' }}>
                        <div style={{ width: `${ch.share}%`, height: '100%', backgroundColor: ch.color, borderRadius: '4px' }} />
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem' }}>
                        <span style={{ color: '#64748B' }}>{ch.orders.toLocaleString('en-IN')} settled bills</span>
                        <strong style={{ color: '#0F172A', fontSize: '1.05rem' }}>{formatINR(ch.amount)}</strong>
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
                      <h3 className="owner-panel-title" style={{ fontSize: '1.10rem', fontWeight: 800 }}>Consolidated Revenue Register</h3>
                      <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>Sales turnover, discounts &amp; tax reconciliation</p>
                    </div>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#64748B' }}>INR (₹)</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                      <span style={{ fontWeight: 650, color: '#334155', fontSize: '0.94rem' }}>Gross Sales Turnover</span>
                      <strong style={{ fontSize: '1.10rem', color: '#0F172A' }}>{formatINR(reportData.totalGrossSales)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px' }}>
                      <span style={{ color: '#64748B', fontSize: '0.90rem' }}>Less: Promo Discounts &amp; Coupons</span>
                      <strong style={{ color: '#DC2626', fontSize: '0.98rem' }}>&minus; {formatINR(reportData.totalDiscounts)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <span style={{ fontWeight: 750, color: '#0F172A', fontSize: '0.95rem' }}>Net Taxable Turnover</span>
                      <strong style={{ fontSize: '1.12rem', color: '#0F172A' }}>{formatINR(reportData.taxableTurnover)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 14px' }}>
                      <span style={{ color: '#475569', fontSize: '0.88rem' }}>Central GST (CGST @ 2.5%)</span>
                      <strong style={{ color: '#2563EB', fontSize: '0.94rem' }}>+ {formatINR(reportData.cgst)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 14px' }}>
                      <span style={{ color: '#475569', fontSize: '0.88rem' }}>State GST (SGST @ 2.5%)</span>
                      <strong style={{ color: '#7C3AED', fontSize: '0.94rem' }}>+ {formatINR(reportData.sgst)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderRadius: '8px', backgroundColor: '#EFF6FF', border: '1.5px solid #BFDBFE', marginTop: '4px' }}>
                      <div>
                        <div style={{ fontWeight: 800, color: '#1E3A8A', fontSize: '1rem' }}>Net Total Billed to Customers</div>
                        <div style={{ fontSize: '0.78rem', color: '#3B82F6', marginTop: '2px' }}>Gross revenue inclusive of 5% GST</div>
                      </div>
                      <strong style={{ fontSize: '1.25rem', color: '#1E3A8A', fontWeight: 900 }}>{formatINR(reportData.netRevenue)}</strong>
                    </div>
                  </div>
                </div>

                {/* Panel B: Sales Velocity & Average Ticket Size */}
                <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
                  <div className="owner-panel-header" style={{ padding: 0, border: 'none', marginBottom: '16px' }}>
                    <h3 className="owner-panel-title" style={{ fontSize: '1.10rem', fontWeight: 800 }}>Sales Velocity &amp; Average Ticket Size</h3>
                    <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>Order frequency and counter billing volume</p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '20px' }}>
                    <div style={{ background: '#F8FAFC', padding: '18px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.80rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Bills Billed</div>
                      <div style={{ fontSize: '1.65rem', fontWeight: 850, color: '#0F172A', marginTop: '6px' }}>
                        {reportData.totalOrders.toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#059669', marginTop: '4px', fontWeight: 650 }}>Settled across outlets</div>
                    </div>

                    <div style={{ background: '#F8FAFC', padding: '18px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.80rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Avg Spend / Bill</div>
                      <div style={{ fontSize: '1.65rem', fontWeight: 850, color: '#D97706', marginTop: '6px' }}>
                        {formatINR(reportData.avgOrderValue)}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px' }}>Average Order Value (AOV)</div>
                    </div>
                  </div>

                  <div style={{ background: '#FAFBFD', padding: '16px', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.86rem', color: '#475569', lineHeight: '1.6' }}>
                    <strong style={{ color: '#0F172A' }}>Channel Insight:</strong> Dine-In generates the largest ticket volume ({reportData.channels[0]?.share}%), followed by Takeaway counter pickups ({reportData.channels[1]?.share}%). To see detailed kitchen KOT tickets for an individual branch, switch the <strong>Branch</strong> dropdown at the top.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PAYMENT MODES */}
          {activeTab === 'payments' && (
            <div className="owner-panel" style={{ margin: 0 }}>
              <div className="owner-panel-header" style={{ padding: '18px 24px' }}>
                <h3 className="owner-panel-title" style={{ fontSize: '1.15rem', fontWeight: 800 }}>Consolidated Payment Tender &amp; Reconciliation</h3>
                <span style={{ fontSize: '0.86rem', color: '#64748B', fontWeight: 600 }}>100% Reconciled</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th style={{ fontSize: '0.86rem' }}>Payment Channel</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Total Volume (₹)</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Transaction Count</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Share of Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.payments.map((p, idx) => (
                      <tr key={idx}>
                        <td style={{ fontSize: '0.96rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: p.color, flexShrink: 0 }} />
                            <strong style={{ fontSize: '0.98rem' }}>{p.mode}</strong>
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 750, fontSize: '1.02rem', color: '#0F172A' }}>{formatINR(p.amount)}</td>
                        <td style={{ textAlign: 'right', fontSize: '0.96rem', fontWeight: 600 }}>{p.count.toLocaleString('en-IN')}</td>
                        <td style={{ textAlign: 'right', fontWeight: 750, color: p.color, fontSize: '1.02rem' }}>{p.share}%</td>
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
              <div className="owner-panel-header" style={{ padding: '18px 24px' }}>
                <h3 className="owner-panel-title" style={{ fontSize: '1.15rem', fontWeight: 800 }}>Top-Selling Star Items Across Chain</h3>
                <span style={{ fontSize: '0.86rem', color: '#64748B', fontWeight: 600 }}>Ranked by Revenue</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th style={{ fontSize: '0.86rem' }}>Rank</th>
                      <th style={{ fontSize: '0.86rem' }}>Menu Item Name</th>
                      <th style={{ fontSize: '0.86rem' }}>Category</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Units Sold</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Unit Price</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Total Turnover (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.starItems.map((it, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 800, color: '#94A3B8', fontSize: '0.94rem' }}>#{idx + 1}</td>
                        <td style={{ fontWeight: 750, color: '#0F172A', fontSize: '0.98rem' }}>{it.name}</td>
                        <td>
                          <span style={{ background: '#F1F5F9', padding: '4px 10px', borderRadius: '6px', fontSize: '0.84rem', fontWeight: 650, color: '#334155' }}>
                            {it.category}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 650, fontSize: '0.96rem' }}>{it.units} units</td>
                        <td style={{ textAlign: 'right', fontSize: '0.96rem', color: '#475569' }}>{formatINR(it.price)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#0F172A', fontSize: '1.05rem' }}>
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
              <div className="owner-panel-header" style={{ padding: '18px 24px' }}>
                <h3 className="owner-panel-title" style={{ fontSize: '1.15rem', fontWeight: 800 }}>Cross-Branch Comparative Velocity</h3>
                <span style={{ fontSize: '0.86rem', color: '#64748B', fontWeight: 600 }}>Active Cafe Outlets ({branches.length})</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th style={{ fontSize: '0.86rem' }}>Rank</th>
                      <th style={{ fontSize: '0.86rem' }}>Branch Identifier</th>
                      <th style={{ fontSize: '0.86rem' }}>Location</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Completed Bills</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Gross Sales (₹)</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Average Spend (AOV)</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Chain Share (%)</th>
                      <th style={{ textAlign: 'center', fontSize: '0.86rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.branchComparison.map((b, idx) => (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 800, color: '#94A3B8', fontSize: '0.94rem' }}>#{idx + 1}</td>
                        <td>
                          <div style={{ fontWeight: 750, color: '#0F172A', fontSize: '1rem' }}>{b.name}</div>
                          <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '2px' }}>{b.code}</div>
                        </td>
                        <td style={{ fontSize: '0.95rem', color: '#334155' }}>{b.city}</td>
                        <td style={{ textAlign: 'right', fontWeight: 650, fontSize: '0.96rem' }}>{b.orders}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#0F172A', fontSize: '1.05rem' }}>{formatINR(b.sales)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 650, fontSize: '0.96rem' }}>{formatINR(b.aov)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#D97706', fontSize: '1.05rem' }}>{b.share}%</td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => setSelectedBranch(String(b.id))}
                            className="btn-owner-icon"
                            title={`View Detailed Report - ${b.name}`}
                            aria-label={`View Detailed Report - ${b.name}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              border: '1px solid #CBD5E1',
                              backgroundColor: '#FFFFFF',
                              color: '#475569',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#FDF8F4';
                              e.currentTarget.style.borderColor = '#B86F43';
                              e.currentTarget.style.color = '#B86F43';
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.boxShadow = '0 2px 6px rgba(184, 111, 67, 0.15)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#FFFFFF';
                              e.currentTarget.style.borderColor = '#CBD5E1';
                              e.currentTarget.style.color = '#475569';
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.03)';
                            }}
                          >
                            <Eye size={18} />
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
              <div className="owner-panel-header" style={{ padding: '18px 24px' }}>
                <h3 className="owner-panel-title" style={{ fontSize: '1.15rem', fontWeight: 800 }}>Consolidated GST &amp; Tax Liability Register</h3>
                <span style={{ fontSize: '0.86rem', color: '#64748B', fontWeight: 600 }}>SAC: 996331 (Restaurant Services)</span>
              </div>

              <div className="owner-table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th style={{ fontSize: '0.86rem' }}>Tax Component</th>
                      <th style={{ fontSize: '0.86rem' }}>Applicable Rate</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Taxable Base Turnover</th>
                      <th style={{ textAlign: 'right', fontSize: '0.86rem' }}>Tax Liability (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ fontWeight: 750, fontSize: '0.98rem' }}>Central GST (CGST)</td>
                      <td style={{ fontSize: '0.95rem' }}>2.50%</td>
                      <td style={{ textAlign: 'right', fontSize: '0.98rem' }}>{formatINR(reportData.taxableTurnover)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 750, color: '#2563EB', fontSize: '1.05rem' }}>
                        {formatINR(reportData.cgst)}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 750, fontSize: '0.98rem' }}>State GST (SGST)</td>
                      <td style={{ fontSize: '0.95rem' }}>2.50%</td>
                      <td style={{ textAlign: 'right', fontSize: '0.98rem' }}>{formatINR(reportData.taxableTurnover)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 750, color: '#7C3AED', fontSize: '1.05rem' }}>
                        {formatINR(reportData.sgst)}
                      </td>
                    </tr>
                    <tr style={{ background: '#F8FAFC', fontWeight: 800 }}>
                      <td style={{ color: '#0F172A', fontSize: '1rem' }}>Total Tax Liability (CGST + SGST)</td>
                      <td style={{ fontSize: '0.95rem' }}>5.00% Combined</td>
                      <td style={{ textAlign: 'right', fontSize: '1.02rem' }}>{formatINR(reportData.taxableTurnover)}</td>
                      <td style={{ textAlign: 'right', color: '#059669', fontSize: '1.15rem', fontWeight: 850 }}>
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
            readOnly={true}
          />
        </div>
      )}

    </div>
  );
};

export default OwnerReportsModule;

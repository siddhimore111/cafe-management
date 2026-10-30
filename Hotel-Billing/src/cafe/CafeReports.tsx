<<<<<<< HEAD
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Receipt,
  ShoppingBag,
  CreditCard,
  Calendar,
  Download,
  RefreshCw,
  BarChart3,
  CheckCircle,
  Clock,
  Search,
  ArrowRight,
  Coffee,
  IndianRupee,
  Layers,
  ChevronRight,
  Sparkles,
  UtensilsCrossed,
  Printer,
  X,
  FileSpreadsheet,
  FileText,
  FileCheck,
  Check,
  Menu,
  ChevronDown,
  QrCode,
  Banknote,
  Wallet,
} from 'lucide-react';
import { cafeService } from '../services/cafeService';
import { CafeOrder, CafePayment, CafeMenuItem, CafeSettingsConfig } from '../types';
import { useToast } from '../context/ToastContext';
import { useCafeLanguage } from './useCafeLanguage';
import { CafeGstReportsSection } from './CafeGstReportsSection';
import { useTenant } from '../hooks/useTenant';
import { CafeStatCard, CafeStatGrid, CafeSearchBar, CafeTable, CafeBadge } from './components';
import './CafeDashboard.css';
import './CafeReports.css';

interface CafeReportsProps {
  onNavigateToMenu?: () => void;
}

type MainTab = 'Overview' | 'Sales' | 'Payments' | 'Items' | 'GST Reports';
type DateFilter = 'Today' | 'Yesterday' | 'Last 7 Days' | 'This Month' | 'Custom';

interface TrendBar {
  label: string;
  dineIn: number;
  takeaway: number;
  delivery: number;
  total: number;
}

interface SoldItemSummary {
  name: string;
  category: string;
  quantity: number;
  revenue: number;
  avgUnitPrice: number;
}

interface PaymentMethodSummary {
  method: 'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'OTHER';
  label: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

const formatMoney = (val: number): string => {
  return `₹${Math.round(val || 0).toLocaleString('en-IN')}`;
};

const formatDate = (dateStr?: string): string => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? '—'
      : d.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
  } catch {
    return '—';
  }
};

/**
 * Smooth ease-out cubic count-up animation hook with prefers-reduced-motion support
 */
const useCountUp = (endValue: number, duration = 750): number => {
  const [displayValue, setDisplayValue] = useState<number>(0);
  const prevEndRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(endValue);
      prevEndRef.current = endValue;
      return;
    }

    const startValue = prevEndRef.current;
    const diff = endValue - startValue;
    if (diff === 0) {
      setDisplayValue(endValue);
      return;
    }

    let startTime: number | null = null;
    let frameId: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // easeOutCubic: 1 - (1 - t)^3
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + diff * ease));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevEndRef.current = endValue;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [endValue, duration]);

  return displayValue;
};

const CafeReports: React.FC<CafeReportsProps> = ({ onNavigateToMenu }) => {
  const { language, t: dict } = useCafeLanguage();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const businessId = useTenant();

  // Primary Navigation Tabs
  const [activeTab, setActiveTab] = useState<MainTab>('Overview');
  const [showNavDropdown, setShowNavDropdown] = useState<boolean>(false);
  const navDropdownRef = useRef<HTMLDivElement>(null);

  // Close nav dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navDropdownRef.current && !navDropdownRef.current.contains(event.target as Node)) {
        setShowNavDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Categorized Report Navigation Tabs
  const reportTabs = useMemo(() => [
    {
      groupName: 'Sales & Revenue',
      items: [
        {
          id: 'Overview' as MainTab,
          label: dict.reports.tabOverview || 'Overview',
          icon: <BarChart3 size={15} />,
          desc: 'Sales volume trend, KPI summary & top selling items',
        },
        {
          id: 'Sales' as MainTab,
          label: dict.reports.tabChannels || 'Order Channels',
          icon: <TrendingUp size={15} />,
          desc: 'Channel distribution: Dine-In, Takeaway, and Delivery orders',
        },
        {
          id: 'Payments' as MainTab,
          label: dict.reports.tabTenders || 'Payment Tenders',
          icon: <CreditCard size={15} />,
          desc: 'Tender mode breakdown: Cash, UPI, Cards, and Wallets',
        },
      ],
    },
    {
      groupName: 'Menu & Tax Compliance',
      items: [
        {
          id: 'Items' as MainTab,
          label: dict.reports.tabMenu || 'Menu Performance',
          icon: <Coffee size={15} />,
          desc: 'Dishes velocity, volume sold, and category revenue ranking',
        },
        {
          id: 'GST Reports' as MainTab,
          label: 'GST Reports',
          icon: <FileCheck size={15} />,
          desc: 'B2B/B2C invoices, GSTR-1, GSTR-3B, and HSN summary suite',
          badge: 'Tax Suite',
        },
      ],
    },
  ], [dict]);

  const activeTabMeta = useMemo(() => {
    for (const group of reportTabs) {
      const found = group.items.find((item) => item.id === activeTab);
      if (found) return found;
    }
    return {
      id: activeTab,
      label: activeTab,
      icon: <BarChart3 size={15} />,
      desc: 'Analytics & Insights',
    };
  }, [reportTabs, activeTab]);

  // Date Filter State
  const [dateFilter, setDateFilter] = useState<DateFilter>('Today');
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Search Filter for Items tab
  const [itemSearchQuery, setItemSearchQuery] = useState<string>('');

  // Core Data States loaded directly from cafeService
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [payments, setPayments] = useState<CafePayment[]>([]);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  // Load real cafe data
  const loadData = async () => {
    try {
      setLoading(true);
      const [orderList, paymentList, menuList, settingsData] = await Promise.all([
        cafeService.getOrders(businessId),
        cafeService.getPayments(),
        cafeService.getMenuItems(businessId),
        cafeService.getSettings(),
      ]);

      setOrders(orderList || []);
      setPayments(paymentList || []);
      setMenuItems(menuList || []);
      setSettings(settingsData || null);
      setLastRefreshedAt(new Date());
    } catch (err) {
      console.error('Failed to load Cafe Reports data:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const isRefreshingRef = useRef<boolean>(false);

  const handleManualRefresh = async () => {
    if (isRefreshing || loading || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      await loadData();
      showToast('success', 'Reports updated with latest data');
    } catch (err: any) {
      console.error('Failed to refresh reports:', err);
      showToast('error', err?.message || 'Failed to refresh reports');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadData();

    // Real-time synchronization when order or payment happens in POS / Kitchen
    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener('cafe_data_updated', handleUpdate);
    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
    };
  }, []);

  // Keyboard shortcut (Escape) & background scroll lock for Report Modal
  useEffect(() => {
    if (!isReportModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsReportModalOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isReportModalOpen]);

  // Compute timestamp boundaries for active date filter
  const filterRange = useMemo(() => {
    const now = new Date();
    const startOfDay = (d: Date) => {
      const dt = new Date(d);
      dt.setHours(0, 0, 0, 0);
      return dt.getTime();
    };
    const endOfDay = (d: Date) => {
      const dt = new Date(d);
      dt.setHours(23, 59, 59, 999);
      return dt.getTime();
    };

    if (dateFilter === 'Today') {
      return { start: startOfDay(now), end: endOfDay(now), label: 'Today' };
    }
    if (dateFilter === 'Yesterday') {
      const yest = new Date(now.getTime() - 86400000);
      return { start: startOfDay(yest), end: endOfDay(yest), label: 'Yesterday' };
    }
    if (dateFilter === 'Last 7 Days') {
      const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000);
      return { start: startOfDay(sevenDaysAgo), end: endOfDay(now), label: 'Last 7 Days' };
    }
    if (dateFilter === 'This Month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: startOfDay(firstDay), end: endOfDay(now), label: 'This Month' };
    }

    // Custom date range
    const s = new Date(startDate);
    const e = new Date(endDate);
    const validS = isNaN(s.getTime()) ? startOfDay(now) : startOfDay(s);
    const validE = isNaN(e.getTime()) ? endOfDay(now) : endOfDay(e);
    return {
      start: Math.min(validS, validE),
      end: Math.max(validS, validE),
      label: `${startDate} to ${endDate}`,
    };
  }, [dateFilter, startDate, endDate]);

  // Helper to test if ISO date string is inside the filter range
  const isDateInRange = (dateStr?: string): boolean => {
    if (!dateStr) return false;
    const t = new Date(dateStr).getTime();
    if (isNaN(t)) return false;
    return t >= filterRange.start && t <= filterRange.end;
  };

  // Filter orders by selected date range
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => isDateInRange(o.createdAt || o.updatedAt));
  }, [orders, filterRange]);

  // Non-cancelled and completed order subsets
  const nonCancelledOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status !== 'CANCELLED');
  }, [filteredOrders]);

  const completedOrders = useMemo(() => {
    return filteredOrders.filter((o) => ['COMPLETED', 'PAID'].includes(o.status));
  }, [filteredOrders]);

  // Filter payments by selected date range
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => isDateInRange(p.createdAt || p.completedAt));
  }, [payments, filterRange]);

  const successfulPayments = useMemo(() => {
    return filteredPayments.filter((p) => p.status === 'SUCCESS');
  }, [filteredPayments]);

  // Financial Revenue Calculation
  const totalRevenue = useMemo(() => {
    // Revenue is payment-backed: unpaid/completed-looking orders never become revenue.
    return successfulPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  }, [successfulPayments]);

  // Total Orders Count
  const totalOrdersCount = nonCancelledOrders.length;
  const completedOrdersCount = completedOrders.length;

  // Average Order Value (AOV)
  const averageOrderValue = useMemo(() => {
    if (completedOrdersCount > 0) {
      return Math.round(totalRevenue / completedOrdersCount);
    }
    if (totalOrdersCount > 0) {
      return Math.round(totalRevenue / totalOrdersCount);
    }
    return 0;
  }, [totalRevenue, completedOrdersCount, totalOrdersCount]);

  // Set of paid order IDs for accurate filtering
  const paidOrderIds = useMemo(() => {
    return new Set(successfulPayments.map((p) => p.orderId).filter(Boolean));
  }, [successfulPayments]);

  // Tax / GST Collected from paid orders
  const totalTaxCollected = useMemo(() => {
    return filteredOrders
      .filter((ord) => paidOrderIds.has(ord.id) && ord.status !== 'CANCELLED')
      .reduce((sum, ord) => sum + (Number(ord.taxAmount) || 0), 0);
  }, [filteredOrders, paidOrderIds]);

  const itemsSoldSummary = useMemo(() => {
    const map: Record<string, SoldItemSummary> = {};

    filteredOrders.filter((ord) => paidOrderIds.has(ord.id) && ord.status !== 'CANCELLED').forEach((ord) => {
      (ord.items || []).forEach((item) => {
        const itemName = item.itemName || 'Unnamed Item';
        const qty = Number(item.quantity) || 0;
        const rev = Number(item.totalPrice) || qty * (Number(item.unitPrice) || 0);

        if (!map[itemName]) {
          const matchedMenu = menuItems.find(
            (m) => m.id === item.menuItemId || m.itemName.toLowerCase() === itemName.toLowerCase()
          );
          map[itemName] = {
            name: itemName,
            category: matchedMenu?.categoryName || 'Beverages',
            quantity: 0,
            revenue: 0,
            avgUnitPrice: Number(item.unitPrice) || (matchedMenu?.price ?? 0),
          };
        }
        map[itemName].quantity += qty;
        map[itemName].revenue += rev;
        if (item.unitPrice) {
          map[itemName].avgUnitPrice = Number(item.unitPrice);
        }
      });
    });

    return Object.values(map).sort((a, b) => b.quantity - a.quantity);
  }, [filteredOrders, menuItems, paidOrderIds]);

  const totalItemsSold = useMemo(() => {
    return itemsSoldSummary.reduce((sum, item) => sum + item.quantity, 0);
  }, [itemsSoldSummary]);

  // Top 5 Selling Items for Overview
  const topSellingItems = useMemo(() => {
    return itemsSoldSummary.slice(0, 5);
  }, [itemsSoldSummary]);

  // Filtered items list for the Items tab search
  const filteredItemRows = useMemo(() => {
    if (!itemSearchQuery.trim()) return itemsSoldSummary;
    const q = itemSearchQuery.toLowerCase();
    return itemsSoldSummary.filter(
      (it) => it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q)
    );
  }, [itemsSoldSummary, itemSearchQuery]);

  // Payment Breakdown Aggregation
  const paymentBreakdown = useMemo(() => {
    const methodMap: Record<
      string,
      { amount: number; count: number; color: string; label: string; icon: React.ComponentType<{ size?: number; color?: string; className?: string }> }
    > = {
      UPI: { amount: 0, count: 0, color: '#7C3AED', label: 'UPI / QR', icon: QrCode },
      CARD: { amount: 0, count: 0, color: '#C18553', label: 'Card (POS)', icon: CreditCard },
      CASH: { amount: 0, count: 0, color: '#16A34A', label: 'Cash in Till', icon: Banknote },
      WALLET: { amount: 0, count: 0, color: '#D97706', label: 'Digital Wallet', icon: Wallet },
      OTHER: { amount: 0, count: 0, color: '#6B7280', label: 'Other Tender', icon: CreditCard },
    };

    successfulPayments.forEach((p) => {
      const m = (p.paymentMethod || 'OTHER').toUpperCase();
      const target = methodMap[m] || methodMap.OTHER;
      target.amount += Number(p.amount) || 0;
      target.count += 1;
    });

    const totalCollected = Object.values(methodMap).reduce((sum, item) => sum + item.amount, 0);

    const list: PaymentMethodSummary[] = (
      Object.keys(methodMap) as Array<'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'OTHER'>
    ).map((key) => ({
      method: key,
      label: methodMap[key].label,
      amount: methodMap[key].amount,
      count: methodMap[key].count,
      percentage: totalCollected > 0 ? Math.round((methodMap[key].amount / totalCollected) * 100) : 0,
      color: methodMap[key].color,
    }));

    const methods = (
      Object.keys(methodMap) as Array<'UPI' | 'CARD' | 'CASH' | 'WALLET' | 'OTHER'>
    ).map((key) => ({
      key,
      method: key,
      label: methodMap[key].label,
      amount: methodMap[key].amount,
      count: methodMap[key].count,
      percent: totalCollected > 0 ? (methodMap[key].amount / totalCollected) * 100 : 0,
      color: methodMap[key].color,
      icon: methodMap[key].icon,
    })).filter((m) => m.amount > 0 || totalCollected === 0);

    return {
      list: list.filter((p) => p.amount > 0 || totalCollected === 0),
      allMethods: list,
      methods,
      totalCollected,
      total: totalCollected,
    };
  }, [successfulPayments]);

  // Donut Chart SVG Math matching CafeDashboard
  const donutMath = useMemo(() => {
    const radius = 62;
    const circumference = Number((2 * Math.PI * radius).toFixed(2)); // ~389.56
    const total = paymentBreakdown.totalCollected;

    let cumulativeOffset = 0;
    const slices = paymentBreakdown.methods.map((method) => {
      const share = total > 0 ? method.amount / total : 0;
      const dashLength = Number((share * circumference).toFixed(2));
      const offset = cumulativeOffset;
      cumulativeOffset += dashLength;
      return {
        ...method,
        dashLength,
        dashArray: `${dashLength} ${circumference}`,
        dashOffset: -offset,
      };
    });

    return { radius, circumference, total, slices };
  }, [paymentBreakdown]);

  // Animated KPI values matching dashboard
  const animatedTotalRevenue = useCountUp(totalRevenue, 800);
  const animatedTotalOrdersCount = useCountUp(totalOrdersCount, 700);
  const animatedAverageOrderValue = useCountUp(averageOrderValue, 750);
  const animatedTotalItemsSold = useCountUp(totalItemsSold, 700);
  const animatedTotalTaxCollected = useCountUp(totalTaxCollected, 750);

  // Hover state for interactive payment donut breakdown matching dashboard
  const [hoveredTenderMethod, setHoveredTenderMethod] = useState<string | null>(null);

  // Dynamic Sales Trend Aggregation
  const salesTrendData = useMemo((): TrendBar[] => {
    const bars: TrendBar[] = [];

    if (dateFilter === 'Today' || dateFilter === 'Yesterday') {
      const slots = [
        { label: '08:00 - 11:00', startH: 8, endH: 11 },
        { label: '11:00 - 14:00', startH: 11, endH: 14 },
        { label: '14:00 - 17:00', startH: 14, endH: 17 },
        { label: '17:00 - 20:00', startH: 17, endH: 20 },
        { label: '20:00 - 23:00', startH: 20, endH: 23 },
      ];

      slots.forEach((slot) => {
        let dineIn = 0;
        let takeaway = 0;
        let delivery = 0;

        nonCancelledOrders.forEach((o) => {
          const d = new Date(o.createdAt);
          const h = d.getHours();
          if (h >= slot.startH && h < slot.endH) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else if (o.orderType === 'DELIVERY') delivery += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: slot.label,
          dineIn,
          takeaway,
          delivery,
          total: dineIn + takeaway + delivery,
        });
      });
    } else {
      // Multiple days (Last 7 Days, Month, Custom)
      const daySpan = Math.min(
        Math.max(Math.ceil((filterRange.end - filterRange.start) / 86400000), 1),
        7
      );
      const endTimestamp = filterRange.end;

      for (let i = daySpan - 1; i >= 0; i--) {
        const targetDate = new Date(endTimestamp - i * 86400000);
        const dateLabel = targetDate.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        });

        let dineIn = 0;
        let takeaway = 0;
        let delivery = 0;

        nonCancelledOrders.forEach((o) => {
          const oDate = new Date(o.createdAt);
          if (oDate.toDateString() === targetDate.toDateString()) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else if (o.orderType === 'DELIVERY') delivery += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: dateLabel,
          dineIn,
          takeaway,
          delivery,
          total: dineIn + takeaway + delivery,
        });
      }
    }

    return bars;
  }, [dateFilter, nonCancelledOrders, filterRange]);

  const maxTrendValue = useMemo(() => {
    return Math.max(...salesTrendData.map((b) => b.total), 1);
  }, [salesTrendData]);

  // Sales by Order Type Breakdown (Dine-In, Takeaway, Delivery)
  const salesByOrderType = useMemo(() => {
    let dineInAmt = 0;
    let dineInOrders = 0;
    let takeawayAmt = 0;
    let takeawayOrders = 0;
    let deliveryAmt = 0;
    let deliveryOrders = 0;

    nonCancelledOrders.forEach((o) => {
      const amt = Number(o.totalAmount) || 0;
      if (o.orderType === 'TAKEAWAY') {
        takeawayAmt += amt;
        takeawayOrders += 1;
      } else if (o.orderType === 'DELIVERY') {
        deliveryAmt += amt;
        deliveryOrders += 1;
      } else {
        dineInAmt += amt;
        dineInOrders += 1;
      }
    });

    const totalAmt = dineInAmt + takeawayAmt + deliveryAmt || 1;

    return [
      {
        type: 'Dine-In',
        orders: dineInOrders,
        amount: dineInAmt,
        percentage: Math.round((dineInAmt / totalAmt) * 100),
        color: 'var(--primary, #C18553)',
      },
      {
        type: 'Takeaway',
        orders: takeawayOrders,
        amount: takeawayAmt,
        percentage: Math.round((takeawayAmt / totalAmt) * 100),
        color: 'var(--text-primary, #332218)',
      },
      {
        type: 'Delivery',
        orders: deliveryOrders,
        amount: deliveryAmt,
        percentage: Math.round((deliveryAmt / totalAmt) * 100),
        color: '#C59B27',
      },
    ];
  }, [nonCancelledOrders]);

  // Open Executive Report Modal
  const handleOpenReportModal = () => {
    setIsReportModalOpen(true);
  };

  // CSV Export Handler
  const handleDownloadCSV = () => {
    try {
      const rows = [
        ['CAFE SALES & PERFORMANCE AUDIT REPORT'],
        ['Restaurant', settings?.restaurantName || 'Cafe & Bistro'],
        ['Address', settings?.address || 'Premises'],
        ['GSTIN', settings?.gstNumber || 'N/A'],
        ['Reporting Scope / Period', filterRange.label],
        ['Generated Timestamp', new Date().toLocaleString('en-IN')],
        [],
        ['1. EXECUTIVE FINANCIAL SUMMARY'],
        ['Metric', 'Value'],
        ['Total Net Revenue', formatMoney(totalRevenue)],
        ['Total Orders / Bills', totalOrdersCount],
        ['Completed / Settled Orders', completedOrdersCount],
        ['Average Order Value (AOV)', formatMoney(averageOrderValue)],
        ['Tax / GST Collected', formatMoney(totalTaxCollected)],
        ['Total Items Dispensed', totalItemsSold],
        [],
        ['2. PAYMENT TENDER RECONCILIATION'],
        ['Payment Method', 'Transactions Count', 'Amount (INR)', 'Share %'],
        ...paymentBreakdown.list.map((p) => [p.label, p.count, p.amount, `${p.percentage}%`]),
        ['Total Collected', paymentBreakdown.list.reduce((sum, p) => sum + p.count, 0), paymentBreakdown.totalCollected, '100%'],
        [],
        ['3. DINING CHANNELS & FULFILLMENT'],
        ['Channel', 'Orders Count', 'Amount (INR)', 'Share %'],
        ...salesByOrderType.map((s) => [s.type, s.orders, s.amount, `${s.percentage}%`]),
        [],
        ['4. TOP SELLING MENU ITEMS'],
        ['Item Name', 'Category', 'Quantity Sold', 'Total Revenue (INR)', 'Avg Price (INR)'],
        ...itemsSoldSummary.slice(0, 25).map((it) => [it.name, it.category, it.quantity, it.revenue, Math.round(it.avgUnitPrice)]),
        [],
        ['5. DETAILED ORDERS & TRANSACTIONS LOG'],
        ['Order Number', 'Date & Time', 'Channel', 'Table / Customer', 'Items Count', 'Total Amount (INR)', 'Status'],
        ...nonCancelledOrders.map((o) => [
          o.orderNumber,
          formatDate(o.createdAt),
          o.orderType,
          o.tableNumber ? `Table ${o.tableNumber}` : o.customerName || 'Counter',
          o.items?.length || 0,
          o.totalAmount,
          ['COMPLETED', 'PAID'].includes(o.status) ? 'PAID' : o.status,
        ]),
      ];

      const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Cafe_Report_${filterRange.label.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('success', 'Report CSV exported successfully');
    } catch (err: any) {
      showToast('error', 'Failed to export CSV: ' + (err?.message || 'Error'));
    }
  };

  // Dedicated Clean Print / PDF Export Handler
  const handlePrintReport = () => {
    const clearPrintState = () => {
      document.body.classList.remove('printing-report');
    };
    document.body.classList.add('printing-report');
    window.addEventListener('afterprint', clearPrintState, { once: true });
    setTimeout(clearPrintState, 2000);
    window.print();
  };

  // Safe Navigation to Menu / POS
  const handleNavigateToMenu = () => {
    if (onNavigateToMenu) {
      onNavigateToMenu();
    } else {
      navigate('/cafe/pos');
    }
  };

  return (
    <div style={styles.pageContainer}>
      <style>{`
        @media print {
          /* Hide app chrome, background and modal navigation */
          .no-print, nav, aside, header, .report-modal-header, .report-modal-footer {
            display: none !important;
          }
          body {
            background-color: #FFFFFF !important;
            margin: 0 !important;
            padding: 0 !important;
            color: #111827 !important;
          }
          .report-modal-overlay {
            position: static !important;
            background: transparent !important;
            padding: 0 !important;
            display: block !important;
            inset: auto !important;
          }
          .report-modal-shell {
            max-width: 100% !important;
            height: auto !important;
            max-height: none !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            overflow: visible !important;
          }
          .report-document-body {
            padding: 0 !important;
            overflow: visible !important;
            height: auto !important;
          }
          .print-header {
            display: block !important;
            margin-bottom: 24px;
            text-align: center;
          }
          .page-break-avoid {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          @page {
            size: A4 portrait;
            margin: 10mm 12mm;
          }
        }
        @media screen {
          .print-header {
            display: none;
          }
        }
      `}</style>

      {/* Print Only Header */}
      <div className="print-header">
        <h1 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 4px 0', color: '#111827' }}>
          {settings?.restaurantName || 'Cafe & Bistro'}
        </h1>
        <p style={{ fontSize: '14px', color: '#4B5563', margin: '0 0 8px 0' }}>
          Performance & Sales Report ({filterRange.label})
        </p>
        <p style={{ fontSize: '11px', color: '#9CA3AF', margin: 0 }}>
          Generated on {new Date().toLocaleString('en-IN')}
        </p>
      </div>

      {isReportModalOpen && (
        <style>{`
          @media print {
            #root, .app-container, .reports-screen-dashboard, .print-header {
              display: none !important;
            }
          }
        `}</style>
      )}

      <div className="reports-screen-dashboard">
        {/* Top Header Bar */}
        <div style={styles.headerRow} className="no-print">
        <div>
          <div style={styles.headerTitleFlex}>
            <h1 style={styles.mainTitle}>{dict.reports.title}</h1>
            <span style={styles.liveIndicator} className="reports-live-indicator">
              <span style={styles.liveDot} className="reports-live-dot" />
              {dict.common.realTime}
            </span>
          </div>
          <p style={styles.subTitle}>
            {dict.reports.subtitle}
          </p>
        </div>

        {/* Date Filter & Actions */}
        <div style={styles.headerActions}>
          <div style={styles.dateFilterWrapper}>
            <Calendar size={16} color="#6B7280" />
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              style={styles.dateSelect}
            >
              <option value="Today">{dict.purchase.filterToday}</option>
              <option value="Yesterday">{dict.purchase.filterYesterday}</option>
              <option value="Last 7 Days">{dict.purchase.filterLast7Days}</option>
              <option value="This Month">{dict.purchase.filterThisMonth}</option>
              <option value="Custom">{dict.purchase.filterCustom}</option>
            </select>
          </div>

          {dateFilter === 'Custom' && (
            <div style={styles.customDateBox}>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={styles.dateInput}
              />
              <span style={{ color: '#9CA3AF' }}>to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={styles.dateInput}
              />
            </div>
          )}

          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing || loading}
            style={{
              ...styles.iconBtn,
              opacity: (isRefreshing || loading) ? 0.6 : 1,
              cursor: (isRefreshing || loading) ? 'not-allowed' : 'pointer',
            }}
            title={isRefreshing ? 'Refreshing report data...' : `Last refreshed at ${lastRefreshedAt.toLocaleTimeString()}`}
          >
            <RefreshCw size={16} className={(isRefreshing || loading) ? 'animate-spin' : ''} color="#4B5563" />
          </button>

          <button onClick={handleOpenReportModal} style={styles.exportBtn}>
            <Download size={16} />
            <span>{dict.reports.exportPdfBtn}</span>
          </button>
        </div>
      </div>

      {/* Top KPI Cards (Summary) */}
      <CafeStatGrid minWidth="200px" style={{ marginBottom: '20px' }} key={`kpis-${dateFilter}`}>
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.totalNetRevenue}
          value={formatMoney(animatedTotalRevenue)}
          variant="green"
          icon={<TrendingUp size={20} />}
          subtext="From completed bills & orders"
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.totalBillsCount}
          value={animatedTotalOrdersCount.toLocaleString()}
          variant="blue"
          icon={<Receipt size={20} />}
          subtext={`${completedOrdersCount} completed`}
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.avgOrderValue}
          value={formatMoney(animatedAverageOrderValue)}
          variant="amber"
          icon={<IndianRupee size={20} />}
          subtext="Revenue per completed order"
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.itemsSold}
          value={animatedTotalItemsSold.toLocaleString()}
          variant="purple"
          icon={<ShoppingBag size={20} />}
          subtext={`${itemsSoldSummary.length} unique items sold`}
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.taxCollected}
          value={formatMoney(animatedTotalTaxCollected)}
          variant="red"
          icon={<Receipt size={20} />}
          subtext="From completed paid orders"
          interactive
        />
      </CafeStatGrid>

      {/* Navigation Section Bar with Popup Menu (Transforms multiple tags into popup menu) */}
      <div className="reports-nav-bar no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: '#FAF0E4',
              color: '#C18553',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {activeTabMeta.icon}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B' }}>
              {activeTabMeta.label}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
              {activeTabMeta.desc}
            </div>
          </div>
        </div>

        {/* Navigation Popup Menu Trigger */}
        <div style={{ position: 'relative' }} ref={navDropdownRef}>
          <button
            type="button"
            onClick={() => setShowNavDropdown((prev) => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              background: '#FFFFFF',
              border: '1px solid var(--apple-border, #EEDFCF)',
              borderRadius: '8px',
              boxShadow: '0 1px 2px rgba(15, 15, 15, 0.04)',
              fontWeight: 650,
              cursor: 'pointer',
              color: '#1E293B',
              fontSize: '0.84rem',
            }}
            title="Switch Report View"
          >
            <Menu size={15} color="#475569" />
            <span>{activeTabMeta.label}</span>
            <ChevronDown
              size={14}
              style={{
                transform: showNavDropdown ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.15s ease',
                color: '#94A3B8',
              }}
            />
          </button>

          {/* Popup Dropdown Menu */}
          {showNavDropdown && (
            <div className="reports-nav-popup-menu">
              {reportTabs.map((group, gIdx) => (
                <div key={group.groupName} className="reports-nav-popup-group">
                  <div className="reports-nav-popup-group-title">{group.groupName}</div>
                  {group.items.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setShowNavDropdown(false);
                        }}
                        className={`reports-nav-popup-item ${active ? 'active' : ''}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                          <span className="reports-nav-popup-icon">{tab.icon}</span>
                          <span style={{ fontWeight: active ? 700 : 500 }}>{tab.label}</span>
                        </div>
                        {tab.badge && <span className="reports-nav-pill-badge">{tab.badge}</span>}
                        {active && <Check size={14} color="#C18553" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                  {gIdx < reportTabs.length - 1 && (
                    <div style={{ height: '1px', background: '#F1F5F9', margin: '4px 6px' }} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'Overview' && (
        <div key={`overview-${dateFilter}`} style={styles.tabContentStack} className="reports-overview-tab-content">
          {/* Middle Grid: Sales Trend + Payment Breakdown */}
          <section className="cafe-overview-middle-grid">
            {/* Sales Trend Chart */}
            <div className="cafe-analytics-panel">
              <div className="cafe-analytics-panel__header">
                <div className="cafe-analytics-panel__title-wrap">
                  <BarChart3 size={18} color="#C18553" />
                  <div>
                    <h3 className="cafe-analytics-panel__title">{dict.reports.salesVolumeTrend}</h3>
                    <p className="cafe-analytics-panel__subtitle">
                      {dateFilter === 'Today' || dateFilter === 'Yesterday'
                        ? 'Hourly order revenue'
                        : 'Daily sales timeline'}
                    </p>
                  </div>
                </div>
                <div style={styles.trendLegend}>
                  <div style={styles.legendItem}>
                    <span style={{ ...styles.legendDot, backgroundColor: '#6B3E26' }} />
                    <span>{dict.pos.dineIn}</span>
                  </div>
                  <div style={styles.legendItem}>
                    <span style={{ ...styles.legendDot, backgroundColor: '#B86F43' }} />
                    <span>{dict.pos.takeaway}</span>
                  </div>
                  <div style={styles.legendItem}>
                    <span style={{ ...styles.legendDot, backgroundColor: '#F3B178' }} />
                    <span>{dict.pos.delivery}</span>
                  </div>
                </div>
              </div>

              {salesTrendData.every((b) => b.total === 0) ? (
                <div style={styles.emptyState}>
                  <Coffee size={36} color="#D1D5DB" />
                  <p style={styles.emptyStateText}>No sales recorded for {filterRange.label}</p>
                </div>
              ) : (
                <div className="reports-bar-chart-container" style={{ paddingTop: '20px', borderBottom: '1px solid #E5E7EB' }}>
                  <div className="reports-bars-flex" style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: '180px', paddingBottom: '8px' }}>
                    {salesTrendData.map((bar, idx) => {
                      const totalBarHeight =
                        bar.total > 0 ? Math.max(Math.round((bar.total / maxTrendValue) * 140), 12) : 4;
                      const dineInH =
                        bar.total > 0 ? Math.round((bar.dineIn / bar.total) * totalBarHeight) : 0;
                      const takeawayH =
                        bar.total > 0 ? Math.round((bar.takeaway / bar.total) * totalBarHeight) : 0;
                      const deliveryH = totalBarHeight - (dineInH + takeawayH);

                      return (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            height: '100%',
                            justifyContent: 'flex-end',
                            flex: 1,
                            maxWidth: '64px',
                            animationDelay: `${idx * 35}ms`,
                          }}
                          className="reports-bar-col"
                        >
                          <div className="reports-bar-val" style={{ fontSize: '10px', fontWeight: 600, color: '#6B7280', marginBottom: '6px', whiteSpace: 'nowrap' }}>
                            {bar.total > 0 ? formatMoney(bar.total) : ''}
                          </div>
                          <div className="reports-bar-track" style={{ height: '140px', display: 'flex', alignItems: 'flex-end', width: '24px' }}>
                            {bar.total > 0 ? (
                              <div
                                style={{
                                  width: '100%',
                                  borderRadius: '4px 4px 0 0',
                                  overflow: 'hidden',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'flex-end',
                                  height: `${totalBarHeight}px`,
                                }}
                                className="reports-stacked-bar"
                              >
                                {deliveryH > 0 && (
                                  <div
                                    style={{
                                      height: `${deliveryH}px`,
                                      backgroundColor: '#C59B27',
                                    }}
                                    title={`Delivery: ${formatMoney(bar.delivery)}`}
                                  />
                                )}
                                {takeawayH > 0 && (
                                  <div
                                    style={{
                                      height: `${takeawayH}px`,
                                      backgroundColor: 'var(--primary, #C18553)',
                                    }}
                                    title={`Takeaway: ${formatMoney(bar.takeaway)}`}
                                  />
                                )}
                                {dineInH > 0 && (
                                  <div
                                    style={{
                                      height: `${dineInH}px`,
                                      backgroundColor: 'var(--primary, #C18553)',
                                    }}
                                    title={`Dine-In: ${formatMoney(bar.dineIn)}`}
                                  />
                                )}
                              </div>
                            ) : (
                              <div className="reports-zero-bar" style={{ width: '100%', height: '3px', backgroundColor: '#E5E7EB', borderRadius: '2px' }} />
                            )}
                          </div>
                          <div className="reports-bar-xlabel" style={{ fontSize: '11px', color: '#6B7280', marginTop: '8px', textAlign: 'center', whiteSpace: 'nowrap' }}>{bar.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Payment Breakdown Donut Chart — Exactly matching CafeDashboard */}
            <div className="cafe-analytics-panel">
              <div className="cafe-analytics-panel__header">
                <div className="cafe-analytics-panel__title-wrap">
                  <CreditCard size={18} color="#C18553" />
                  <div>
                    <h3 className="cafe-analytics-panel__title">{dict.reports.paymentTenderSplit}</h3>
                    <p className="cafe-analytics-panel__subtitle">Actual collected tenders</p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="cafe-analytics-panel__tag" style={{ background: '#ECFDF5', color: '#059669', borderColor: '#A7F3D0' }}>
                    {successfulPayments.length} Payments
                  </span>
                  <span className="cafe-analytics-panel__tag">
                    Total: ₹{paymentBreakdown.totalCollected.toLocaleString()}
                  </span>
                </div>
              </div>

              {paymentBreakdown.totalCollected === 0 ? (
                <div style={styles.emptyState}>
                  <CreditCard size={36} color="#D1D5DB" />
                  <p style={styles.emptyStateText}>No payment records in {filterRange.label}</p>
                </div>
              ) : (
                <div className="cafe-payment-breakdown-body">
                  {/* Donut SVG */}
                  <div className="cafe-donut-wrapper">
                    <svg viewBox="0 0 170 170" className="cafe-donut-svg">
                      {/* Background Ring */}
                      <circle
                        cx="85"
                        cy="85"
                        r={donutMath.radius}
                        fill="none"
                        stroke="#FAF0E4"
                        strokeWidth="14"
                      />

                      {/* Slices */}
                      {donutMath.slices.map((slice) => {
                        if (slice.amount <= 0) return null;
                        const isHovered = hoveredTenderMethod === slice.key;
                        const isAnyHovered = hoveredTenderMethod !== null;
                        return (
                          <circle
                            key={slice.key}
                            cx="85"
                            cy="85"
                            r={donutMath.radius}
                            fill="none"
                            stroke={slice.color}
                            strokeWidth={isHovered ? 18 : 14}
                            strokeDasharray={slice.dashArray}
                            strokeDashoffset={slice.dashOffset}
                            strokeLinecap="butt"
                            opacity={isAnyHovered && !isHovered ? 0.45 : 1}
                            className="cafe-donut-segment"
                            style={{
                              transition: 'stroke-width 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease',
                              cursor: 'pointer',
                            }}
                            onMouseEnter={() => setHoveredTenderMethod(slice.key)}
                            onMouseLeave={() => setHoveredTenderMethod(null)}
                          />
                        );
                      })}
                    </svg>

                    {/* Central Readout */}
                    <div className="cafe-donut-center-readout">
                      {(() => {
                        const activeSlice = donutMath.slices.find((s) => s.key === hoveredTenderMethod);
                        if (activeSlice) {
                          return (
                            <>
                              <span className="cafe-donut-center-label" style={{ color: activeSlice.color }}>
                                {activeSlice.label}
                              </span>
                              <div className="cafe-donut-center-val">₹{activeSlice.amount.toLocaleString()}</div>
                              <span className="cafe-donut-center-share" style={{ color: activeSlice.color }}>
                                {activeSlice.percent.toFixed(1)}% Share
                              </span>
                            </>
                          );
                        }
                        return (
                          <>
                            <span className="cafe-donut-center-label">Total Settled</span>
                            <div className="cafe-donut-center-val">₹{donutMath.total.toLocaleString()}</div>
                            <span className="cafe-donut-center-share">
                              {donutMath.total > 0
                                ? `${donutMath.slices.filter((s) => s.amount > 0).length} Methods`
                                : 'No Sales Yet'}
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Interactive Tender Legend */}
                  <div className="cafe-tender-list">
                    {paymentBreakdown.methods.map((method) => {
                      const IconComponent = method.icon;
                      const isHovered = hoveredTenderMethod === method.key;
                      return (
                        <div
                          key={method.key}
                          className={`cafe-tender-row ${isHovered ? 'cafe-tender-row--active' : ''}`}
                          onMouseEnter={() => setHoveredTenderMethod(method.key)}
                          onMouseLeave={() => setHoveredTenderMethod(null)}
                        >
                          <div className="cafe-tender-row__info">
                            <span className="cafe-tender-row__dot" style={{ backgroundColor: method.color }} />
                            <IconComponent size={14} color={method.color} />
                            <span className="cafe-tender-row__name">{method.label}</span>
                          </div>
                          <div className="cafe-tender-row__figures">
                            <div className="cafe-tender-row__amount">₹{method.amount.toLocaleString()}</div>
                            <span className="cafe-tender-row__pct">{method.percent.toFixed(1)}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Bottom Card: Top Selling Items Table */}
          <div className="cafe-analytics-panel reports-topitems-panel">
            <div className="cafe-analytics-panel__header">
              <div className="cafe-analytics-panel__title-wrap">
                <Coffee size={18} color="#C18553" />
                <div>
                  <h3 className="cafe-analytics-panel__title">{dict.reports.topSellingItems}</h3>
                  <p className="cafe-analytics-panel__subtitle">Highest ordered menu items during this period</p>
                </div>
              </div>
              <button onClick={() => setActiveTab('Items')} style={styles.linkButton}>
                View All Items <ChevronRight size={14} />
              </button>
            </div>

            <CafeTable
              data={topSellingItems}
              minWidth="600px"
              className="reports-topitems-table"
              keyExtractor={(item) => item.name}
              columns={[
                {
                  header: '#',
                  width: '56px',
                  render: (_, idx) => {
                    const rankClass =
                      idx === 0
                        ? 'reports-topitem-rank--1'
                        : idx === 1
                        ? 'reports-topitem-rank--2'
                        : idx === 2
                        ? 'reports-topitem-rank--3'
                        : 'reports-topitem-rank--other';
                    return <span className={`reports-topitem-rank ${rankClass}`}>#{idx + 1}</span>;
                  },
                },
                {
                  header: 'Menu Item',
                  accessor: 'name',
                  sortable: true,
                  render: (item) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Coffee size={16} color="#C18553" />
                      <span style={{ fontWeight: 650 }}>{item.name}</span>
                    </div>
                  ),
                },
                {
                  header: 'Category',
                  accessor: 'category',
                  sortable: true,
                  render: (item) => <span style={styles.categoryBadge}>{item.category}</span>,
                },
                {
                  header: 'Units Sold',
                  accessor: 'quantity',
                  align: 'left',
                  sortable: true,
                  render: (item) => {
                    const maxUnits = topSellingItems[0]?.quantity || 1;
                    const percent = Math.min(100, Math.round((item.quantity / maxUnits) * 100));
                    return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '120px' }}>
                        <span style={{ fontWeight: 700, minWidth: '24px' }}>{item.quantity}</span>
                        <div className="reports-topitem-track" style={{ flex: 1, maxWidth: '80px' }}>
                          <div
                            className="reports-topitem-fill"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  },
                },
                {
                  header: 'Revenue',
                  accessor: 'revenue',
                  align: 'right',
                  sortable: true,
                  render: (item) => <span style={{ fontWeight: 750, color: '#16A34A' }}>{formatMoney(item.revenue)}</span>,
                },
              ]}
              emptyState={{
                icon: <ShoppingBag size={24} />,
                title: `No items sold yet in ${filterRange.label}`,
                description: 'Sales of menu items will be tracked automatically here.',
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 2: SALES */}
      {activeTab === 'Sales' && (
        <div style={styles.tabContentStack}>
          {/* Order Types Cards */}
          <div style={styles.salesTypeGrid}>
            {salesByOrderType.map((st) => (
              <div key={st.type} style={styles.salesTypeCard}>
                <div style={styles.salesTypeHeader}>
                  <div style={styles.salesTypeBadge}>
                    <span style={{ ...styles.legendDot, backgroundColor: st.color }} />
                    <span style={{ fontWeight: '700', color: '#111827' }}>{st.type}</span>
                  </div>
                  <span style={styles.salesTypePct}>{st.percentage}%</span>
                </div>
                <div style={styles.salesTypeValue}>{formatMoney(st.amount)}</div>
                <div style={styles.salesTypeSub}>
                  {st.orders} {st.orders === 1 ? 'order' : 'orders'}
                </div>
                <div style={styles.progressTrack}>
                  <div
                    style={{
                      ...styles.progressBar,
                      width: `${st.percentage}%`,
                      backgroundColor: st.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Sales Trend Details */}
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <div>
                <h3 style={styles.cardTitle}>Sales Trend Breakdown</h3>
                <p style={styles.cardSubtitle}>
                  Order volume distribution for {filterRange.label}
                </p>
              </div>
              <div style={styles.trendLegend}>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: 'var(--primary, #C18553)' }} />
                  <span>Dine-In</span>
                </div>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: 'var(--primary, #C18553)' }} />
                  <span>Takeaway</span>
                </div>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: '#C59B27' }} />
                  <span>Delivery</span>
                </div>
              </div>
            </div>

            {salesTrendData.every((b) => b.total === 0) ? (
              <div style={styles.emptyState}>
                <Coffee size={36} color="#D1D5DB" />
                <p style={styles.emptyStateText}>No sales recorded in {filterRange.label}</p>
              </div>
            ) : (
              <div style={styles.barChartContainer}>
                <div style={styles.barsFlex}>
                  {salesTrendData.map((bar, idx) => {
                    const totalBarHeight =
                      bar.total > 0 ? Math.max(Math.round((bar.total / maxTrendValue) * 140), 12) : 4;
                    const dineInH =
                      bar.total > 0 ? Math.round((bar.dineIn / bar.total) * totalBarHeight) : 0;
                    const takeawayH =
                      bar.total > 0 ? Math.round((bar.takeaway / bar.total) * totalBarHeight) : 0;
                    const deliveryH = totalBarHeight - (dineInH + takeawayH);

                    return (
                      <div key={idx} style={styles.barCol}>
                        <div style={styles.barValText}>
                          {bar.total > 0 ? formatMoney(bar.total) : ''}
                        </div>
                        <div style={styles.barColumnTrack}>
                          {bar.total > 0 ? (
                            <div style={{ ...styles.stackedBar, height: `${totalBarHeight}px` }}>
                              {deliveryH > 0 && (
                                <div
                                  style={{ height: `${deliveryH}px`, backgroundColor: '#C59B27' }}
                                />
                              )}
                              {takeawayH > 0 && (
                                <div
                                  style={{ height: `${takeawayH}px`, backgroundColor: 'var(--primary, #C18553)' }}
                                />
                              )}
                              {dineInH > 0 && (
                                <div
                                  style={{ height: `${dineInH}px`, backgroundColor: 'var(--primary, #C18553)' }}
                                />
                              )}
                            </div>
                          ) : (
                            <div style={styles.zeroBar} />
                          )}
                        </div>
                        <div style={styles.barXLabel}>{bar.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Orders Log Table */}
          <div style={styles.card}>
            <div style={styles.cardHeaderFlex}>
              <div>
                <h3 style={styles.cardTitle}>Sales Order Log</h3>
                <p style={styles.cardSubtitle}>
                  {nonCancelledOrders.length} orders recorded in {filterRange.label}
                </p>
              </div>
            </div>

            <CafeTable
              data={nonCancelledOrders}
              minWidth="800px"
              keyExtractor={(ord) => ord.id}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50],
                showSummary: true,
                showPageSizeSelect: true,
              }}
              columns={[
                {
                  header: 'Order #',
                  accessor: 'orderNumber',
                  sortable: true,
                  render: (ord) => <span style={{ fontWeight: 750, color: '#0F172A' }}>{ord.orderNumber}</span>,
                },
                {
                  header: 'Time',
                  accessor: 'createdAt',
                  sortable: true,
                  render: (ord) => <span style={styles.tdMuted}>{formatDate(ord.createdAt)}</span>,
                },
                {
                  header: 'Type',
                  accessor: 'orderType',
                  sortable: true,
                  render: (ord) => {
                    const t = ord.orderType || 'DINE_IN';
                    return (
                      <span
                        style={{
                          ...styles.typeTag,
                          backgroundColor:
                            t === 'TAKEAWAY' ? '#FEF3C7' : t === 'DELIVERY' ? '#FFEDD5' : '#E0E7FF',
                          color:
                            t === 'TAKEAWAY' ? '#92400E' : t === 'DELIVERY' ? '#9A3412' : '#3730A3',
                        }}
                      >
                        {t}
                      </span>
                    );
                  },
                },
                {
                  header: 'Customer / Table',
                  render: (ord) => <span>{ord.customerName || (ord.tableNumber ? `Table ${ord.tableNumber}` : 'Customer')}</span>,
                },
                {
                  header: 'Items',
                  align: 'center',
                  render: (ord) => {
                    const itemCount = (ord.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
                    return <span style={{ fontWeight: 600 }}>{itemCount}</span>;
                  },
                },
                {
                  header: 'Status',
                  accessor: 'status',
                  sortable: true,
                  render: (ord) => {
                    const isDone = ['COMPLETED', 'PAID'].includes(ord.status);
                    return (
                      <span
                        style={{
                          ...styles.statusBadge,
                          backgroundColor: isDone ? '#DCFCE7' : '#FEF3C7',
                          color: isDone ? '#15803D' : '#B45309',
                        }}
                      >
                        {ord.status}
                      </span>
                    );
                  },
                },
                {
                  header: 'Total',
                  accessor: 'totalAmount',
                  align: 'right',
                  sortable: true,
                  render: (ord) => <span style={{ fontWeight: 750, color: '#16A34A' }}>{formatMoney(ord.totalAmount)}</span>,
                },
              ]}
              emptyState={{
                icon: <Receipt size={24} />,
                title: 'No orders found for this period',
                description: 'Completed orders for the selected time filter will show here.',
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENTS */}
      {activeTab === 'Payments' && (
        <div style={styles.tabContentStack}>
          {/* Method Cards */}
          <div style={styles.salesTypeGrid}>
            {paymentBreakdown.allMethods.map((m) => (
              <div key={m.method} style={styles.salesTypeCard}>
                <div style={styles.salesTypeHeader}>
                  <div style={styles.salesTypeBadge}>
                    <span style={{ ...styles.legendDot, backgroundColor: m.color }} />
                    <span style={{ fontWeight: '700', color: '#111827' }}>{m.label}</span>
                  </div>
                  <span style={styles.salesTypePct}>{m.percentage}%</span>
                </div>
                <div style={styles.salesTypeValue}>{formatMoney(m.amount)}</div>
                <div style={styles.salesTypeSub}>
                  {m.count} {m.count === 1 ? 'transaction' : 'transactions'}
                </div>
                <div style={styles.progressTrack}>
                  <div
                    style={{
                      ...styles.progressBar,
                      width: `${m.percentage}%`,
                      backgroundColor: m.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Payment Transactions Log */}
          <div style={styles.card}>
            <div style={styles.cardHeaderFlex}>
              <div>
                <h3 style={styles.cardTitle}>Payment Transactions Log</h3>
                <p style={styles.cardSubtitle}>
                  All payment transactions collected during {filterRange.label}
                </p>
              </div>
              <span style={styles.badgeSuccess}>
                Total Collected: {formatMoney(paymentBreakdown.totalCollected)}
              </span>
            </div>

            <CafeTable<CafePayment>
              data={filteredPayments}
              minWidth="800px"
              keyExtractor={(p) => p.id}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage="No payment transactions found for this period"
              emptyIcon={<CreditCard size={36} color="#9CA3AF" />}
              columns={[
                {
                  key: 'paymentId',
                  header: 'Payment ID',
                  render: (p) => (
                    <span style={{ fontWeight: 700, color: '#111827' }}>
                      {p.paymentId || p.id}
                    </span>
                  ),
                },
                {
                  key: 'bill',
                  header: 'Bill / Order',
                  render: (p) => p.billNumber || p.orderNumber || (p.orderId ? `ORD-${p.orderId}` : '—'),
                },
                {
                  key: 'time',
                  header: 'Time',
                  render: (p) => <span style={{ color: '#6B7280' }}>{formatDate(p.createdAt || p.completedAt)}</span>,
                },
                {
                  key: 'method',
                  header: 'Method',
                  render: (p) => (
                    <CafeBadge
                      variant={
                        p.paymentMethod === 'UPI'
                          ? 'purple'
                          : p.paymentMethod === 'CASH'
                          ? 'success'
                          : p.paymentMethod === 'CARD'
                          ? 'info'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {p.paymentMethod}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'ref',
                  header: 'Ref #',
                  render: (p) => <span style={{ color: '#6B7280' }}>{p.transactionRef || '—'}</span>,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (p) => (
                    <CafeBadge variant={p.status === 'SUCCESS' ? 'success' : 'error'} size="sm">
                      {p.status}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'amount',
                  header: 'Amount',
                  align: 'right',
                  render: (p) => (
                    <span style={{ fontWeight: 700, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(p.amount)}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 4: ITEMS */}
      {activeTab === 'Items' && (
        <div style={styles.tabContentStack}>
          {/* Header Controls for Items */}
          <div style={styles.cardHeaderFlex}>
            <CafeSearchBar
              placeholder="Search sold items or category..."
              value={itemSearchQuery}
              onChange={setItemSearchQuery}
              maxWidth="320px"
            />

            <button onClick={handleNavigateToMenu} style={styles.menuNavBtn}>
              <UtensilsCrossed size={16} />
              <span>Go to Menu & POS</span>
            </button>
          </div>

          {/* All Items Sold Table */}
          <div style={styles.card}>
            <div style={styles.cardHeaderFlex}>
              <div>
                <h3 style={styles.cardTitle}>Item Sales Analytics</h3>
                <p style={styles.cardSubtitle}>
                  {filteredItemRows.length} items sold across {filterRange.label}
                </p>
              </div>
              <span style={styles.badgeSuccess}>
                Total Units Sold: {totalItemsSold}
              </span>
            </div>

            <CafeTable<SoldItemSummary>
              data={filteredItemRows}
              minWidth="750px"
              keyExtractor={(it) => it.name}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage={itemSearchQuery ? 'No matching items found' : 'No items sold during this period'}
              emptyIcon={<ShoppingBag size={36} color="#9CA3AF" />}
              columns={[
                {
                  key: 'rank',
                  header: '#',
                  width: '50px',
                  align: 'center',
                  render: (_it, idx) => <span style={{ fontWeight: 600, color: '#6B7280' }}>{idx + 1}</span>,
                },
                {
                  key: 'name',
                  header: 'Item Name',
                  render: (it) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: '#111827' }}>
                      <Coffee size={16} color="#C18553" />
                      <span>{it.name}</span>
                    </div>
                  ),
                },
                {
                  key: 'category',
                  header: 'Category',
                  render: (it) => (
                    <CafeBadge variant="neutral" size="sm">
                      {it.category}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'avgUnitPrice',
                  header: 'Avg Price',
                  align: 'right',
                  render: (it) => (
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(it.avgUnitPrice)}
                    </span>
                  ),
                },
                {
                  key: 'quantity',
                  header: 'Qty Sold',
                  align: 'center',
                  render: (it) => (
                    <span style={{ fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>
                      {it.quantity}
                    </span>
                  ),
                },
                {
                  key: 'revenue',
                  header: 'Revenue',
                  align: 'right',
                  render: (it) => (
                    <span style={{ fontWeight: 700, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(it.revenue)}
                    </span>
                  ),
                },
                {
                  key: 'share',
                  header: 'Share',
                  width: '120px',
                  render: (it) => {
                    const sharePct = totalRevenue > 0 ? Math.round((it.revenue / totalRevenue) * 100) : 0;
                    return (
                      <div style={styles.shareFlex}>
                        <div style={styles.miniTrack}>
                          <div
                            style={{
                              ...styles.miniBar,
                              width: `${Math.min(sharePct * 2, 100)}%`,
                            }}
                          />
                        </div>
                        <span style={styles.shareText}>{sharePct}%</span>
                      </div>
                    );
                  },
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 5: GST REPORTS SUITE */}
      {activeTab === 'GST Reports' && (
        <div style={styles.tabContentStack}>
          <CafeGstReportsSection businessId={businessId} settings={settings || undefined} />
        </div>
      )}

      {/* Footer Info Banner */}
      <div style={styles.footerBar}>
        <div style={styles.footerNotice}>
          <CheckCircle size={18} color="#16A34A" />
          <span>
            Connected to Live POS & Billing. All figures reflect verified orders and payments.
          </span>
        </div>
        <div style={styles.lastSyncText}>
          Last sync: {lastRefreshedAt.toLocaleTimeString()}
        </div>
      </div>
    </div>

    {/* Executive Report Preview & PDF Export Modal */}
    {isReportModalOpen && createPortal(
      <div
        className="report-modal-overlay printable-content"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 999999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          boxSizing: 'border-box',
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setIsReportModalOpen(false);
        }}
      >
        <style>{`
          @media print {
            body {
              background-color: #FFFFFF !important;
              margin: 0 !important;
              padding: 0 !important;
              color: #111827 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body > *:not(.report-modal-overlay) {
              display: none !important;
            }
            .report-modal-overlay,
            .report-modal-overlay * {
              visibility: visible !important;
            }
            .report-modal-overlay {
              position: static !important;
              background: transparent !important;
              padding: 0 !important;
              display: block !important;
              inset: auto !important;
              width: 100% !important;
              height: auto !important;
              min-height: 100% !important;
              box-shadow: none !important;
              border: none !important;
            }
            .report-modal-shell {
              position: static !important;
              display: block !important;
              max-width: 100% !important;
              width: 100% !important;
              height: auto !important;
              max-height: none !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              background: #FFFFFF !important;
              overflow: visible !important;
            }
            .report-document-body {
              position: static !important;
              display: block !important;
              width: 100% !important;
              height: auto !important;
              max-height: none !important;
              overflow: visible !important;
              background: #FFFFFF !important;
              padding: 0 !important;
              margin: 0 !important;
            }
            .report-paper-sheet {
              position: static !important;
              max-width: 100% !important;
              width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              background: #FFFFFF !important;
            }
            .report-modal-header,
            .report-modal-footer,
            .no-print {
              display: none !important;
              visibility: hidden !important;
            }
            .page-break-avoid {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            @page {
              size: A4 portrait;
              margin: 8mm 10mm;
            }
          }
        `}</style>

        <div
          className="report-modal-shell animate-fade-in"
          style={{
            backgroundColor: '#F8FAFC',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '1000px',
            height: '92vh',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45)',
            border: '1px solid #E2E8F0',
            position: 'relative',
            zIndex: 1000000,
          }}
        >
          {/* Modal Screen-Only Control Toolbar */}
          <div
            className="report-modal-header"
            style={{
              backgroundColor: '#3E1D0E',
              color: '#FFFFFF',
              padding: '14px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  padding: '6px',
                  borderRadius: '8px',
                  display: 'flex',
                }}
              >
                <FileText size={20} color="#F3B178" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      backgroundColor: '#F3B178',
                      color: '#3E1D0E',
                      padding: '2px 6px',
                      borderRadius: '4px',
                    }}
                  >
                    Executive Audit Preview
                  </span>
                  <span style={{ fontSize: '12px', color: '#E2E8F0', fontWeight: 500 }}>
                    Scope: <strong>{filterRange.label}</strong>
                  </span>
                </div>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '15px', fontWeight: 700, color: '#FFFFFF' }}>
                  {settings?.restaurantName || 'Cafe & Bistro'} — Performance & Financial Audit
                </h3>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                onClick={handleDownloadCSV}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                title="Download full dataset in CSV format"
              >
                <FileSpreadsheet size={15} color="#A7F3D0" />
                <span>Download CSV</span>
              </button>

              <button
                onClick={handlePrintReport}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#E07A5F',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(224, 122, 95, 0.35)',
                  transition: 'all 0.15s ease',
                }}
                title="Print or Save official PDF document"
              >
                <Printer size={15} />
                <span>Print / Save as PDF</span>
              </button>

              <button
                onClick={() => setIsReportModalOpen(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'transparent',
                  color: '#D1D5DB',
                  cursor: 'pointer',
                }}
                title="Close preview"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Modal Body: A4 Document Sheet with Paper Container */}
          <div
            className="report-document-body report-print-target"
            style={{
              flex: 1,
              overflowY: 'auto',
              backgroundColor: '#F1F5F9',
              padding: '24px 20px',
            }}
          >
            {/* Paper Sheet View */}
            <div
              className="report-paper-sheet printable-content"
              style={{
                maxWidth: '860px',
                margin: '0 auto',
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #E2E8F0',
                padding: '36px 40px',
                fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                color: '#1E293B',
              }}
            >
              {/* 1. Official Document Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  borderBottom: '2px solid var(--primary, #C18553)',
                  paddingBottom: '20px',
                  marginBottom: '24px',
                  gap: '24px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <Coffee size={24} color="#C18553" />
                    <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--text-primary, #332218)' }}>
                      {settings?.restaurantName || 'Cafe & Bistro'}
                    </h1>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.5' }}>
                    <div>{settings?.address || 'Cafe Premises & Dining Floor'}</div>
                    {settings?.phone && <div>Phone: {settings.phone}</div>}
                    {settings?.email && <div>Email: {settings.email}</div>}
                    {settings?.gstNumber && (
                      <div style={{ fontWeight: 600, color: '#475569', marginTop: '2px' }}>
                        GSTIN: {settings.gstNumber}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      display: 'inline-block',
                      backgroundColor: '#FAF9F7',
                      border: '1px solid #E8E5DF',
                      color: 'var(--primary, #C18553)',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      marginBottom: '6px',
                    }}
                  >
                    SALES & REVENUE AUDIT
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>
                    Period: {filterRange.label}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                    Generated: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} at {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px', fontFamily: 'monospace' }}>
                    REF: CAFE-RPT-{filterRange.label.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}-{nonCancelledOrders.length}TX
                  </div>
                </div>
              </div>

              {/* 2. Executive Financial Highlights (KPIs) */}
              <div style={{ marginBottom: '28px' }}>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--primary, #C18553)',
                    marginBottom: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>1. Executive Financial Highlights</span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Total Net Revenue</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#16A34A', marginTop: '4px' }}>
                      {formatMoney(totalRevenue)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>
                      Payment settled
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Orders Count</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                      {totalOrdersCount}
                    </div>
                    <div style={{ fontSize: '10px', color: '#64748B', marginTop: '2px' }}>
                      {completedOrdersCount} completed / paid
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Average Order Value</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#C18553', marginTop: '4px' }}>
                      {formatMoney(averageOrderValue)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>Per settled bill</div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Tax / GST Collected</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#7C3AED', marginTop: '4px' }}>
                      {formatMoney(totalTaxCollected)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>
                      {totalItemsSold} items sold
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Payment Tenders & Channel Breakdown (Two Columns) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '20px',
                  marginBottom: '28px',
                }}
                className="page-break-avoid"
              >
                {/* Payment Methods Table */}
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      padding: '12px 16px',
                      borderBottom: '1px solid #E2E8F0',
                      fontSize: '0.9rem',
                      fontWeight: 750,
                      color: '#1E293B',
                    }}
                  >
                    2. Payment Tender Reconciliation
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#334155' }}>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Tender Method</th>
                        <th style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Count</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Amount</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentBreakdown.list.map((p, idx) => (
                        <tr
                          key={p.method}
                          style={{
                            borderBottom: idx === paymentBreakdown.list.length - 1 ? 'none' : '1px solid #F1F5F9',
                          }}
                        >
                          <td style={{ padding: '11px 14px', fontWeight: 650, color: '#1E293B' }}>{p.label}</td>
                          <td style={{ textAlign: 'center', padding: '11px 14px', color: '#64748B' }}>{p.count}</td>
                          <td style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
                            {formatMoney(p.amount)}
                          </td>
                          <td style={{ textAlign: 'right', padding: '11px 14px', color: '#64748B', fontWeight: 600 }}>{p.percentage}%</td>
                        </tr>
                      ))}
                      <tr style={{ backgroundColor: '#F8FAFC', borderTop: '2px solid #E2E8F0', fontWeight: 750 }}>
                        <td style={{ padding: '12px 14px', color: '#0F172A' }}>Total Collected</td>
                        <td style={{ textAlign: 'center', padding: '12px 14px', color: '#0F172A' }}>
                          {paymentBreakdown.list.reduce((sum, p) => sum + p.count, 0)}
                        </td>
                        <td style={{ textAlign: 'right', padding: '12px 14px', color: '#15803D', fontVariantNumeric: 'tabular-nums', fontWeight: 800 }}>
                          {formatMoney(paymentBreakdown.totalCollected)}
                        </td>
                        <td style={{ textAlign: 'right', padding: '12px 14px', color: '#0F172A' }}>100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Channel Breakdown Table */}
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      padding: '12px 16px',
                      borderBottom: '1px solid #E2E8F0',
                      fontSize: '0.9rem',
                      fontWeight: 750,
                      color: '#1E293B',
                    }}
                  >
                    3. Dining Channels & Fulfillment
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#334155' }}>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Channel</th>
                        <th style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Orders</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Revenue</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesByOrderType.map((s, idx) => (
                        <tr
                          key={s.type}
                          style={{
                            borderBottom: idx === salesByOrderType.length - 1 ? 'none' : '1px solid #F1F5F9',
                          }}
                        >
                          <td style={{ padding: '8px 12px', fontWeight: 600, color: '#1E293B' }}>{s.type}</td>
                          <td style={{ textAlign: 'center', padding: '8px 12px', color: '#64748B' }}>{s.orders}</td>
                          <td style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 600, color: '#0F172A' }}>
                            {formatMoney(s.amount)}
                          </td>
                          <td style={{ textAlign: 'right', padding: '8px 12px', color: '#64748B' }}>{s.percentage}%</td>
                        </tr>
                      ))}
                      <tr style={{ backgroundColor: '#F8FAFC', borderTop: '2px solid #E2E8F0', fontWeight: 700 }}>
                        <td style={{ padding: '8px 12px', color: '#0F172A' }}>All Channels</td>
                        <td style={{ textAlign: 'center', padding: '8px 12px', color: '#0F172A' }}>
                          {salesByOrderType.reduce((sum, s) => sum + s.orders, 0)}
                        </td>
                        <td style={{ textAlign: 'right', padding: '8px 12px', color: '#16A34A' }}>
                          {formatMoney(salesByOrderType.reduce((sum, s) => sum + s.amount, 0))}
                        </td>
                        <td style={{ textAlign: 'right', padding: '8px 12px', color: '#0F172A' }}>100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. Top Selling Menu Items */}
              <div style={{ marginBottom: '28px' }} className="page-break-avoid">
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--primary, #C18553)',
                    marginBottom: '10px',
                  }}
                >
                  4. Top Selling Menu Items (Ranked by Volume)
                </div>
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#334155' }}>
                        <th style={{ textAlign: 'center', width: '48px', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>#</th>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Item Name</th>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Category</th>
                        <th style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Quantity Sold</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Avg Unit Price</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemsSoldSummary.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#94A3B8' }}>
                            No items recorded for this period
                          </td>
                        </tr>
                      ) : (
                        itemsSoldSummary.slice(0, 10).map((it, idx) => (
                          <tr
                            key={it.name}
                            style={{
                              borderBottom: idx === Math.min(itemsSoldSummary.length, 10) - 1 ? 'none' : '1px solid #F1F5F9',
                            }}
                          >
                            <td style={{ textAlign: 'center', padding: '11px 14px', color: '#94A3B8', fontWeight: 700 }}>
                              {idx + 1}
                            </td>
                            <td style={{ padding: '11px 14px', fontWeight: 650, color: '#0F172A' }}>{it.name}</td>
                            <td style={{ padding: '11px 14px', color: '#475569' }}>
                              <span
                                style={{
                                  backgroundColor: '#F1F5F9',
                                  padding: '4px 10px',
                                  borderRadius: '999px',
                                  fontSize: '0.8rem',
                                  fontWeight: 650,
                                }}
                              >
                                {it.category}
                              </span>
                            </td>
                            <td style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, color: '#0F172A' }}>
                              {it.quantity}
                            </td>
                            <td style={{ textAlign: 'right', padding: '11px 14px', color: '#475569' }}>
                              {formatMoney(it.avgUnitPrice)}
                            </td>
                            <td style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 750, color: '#16A34A', fontVariantNumeric: 'tabular-nums' }}>
                              {formatMoney(it.revenue)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 5. Detailed Orders & Transactions Log */}
              <div style={{ marginBottom: '28px' }} className="page-break-avoid">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '10px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--primary, #C18553)',
                    }}
                  >
                    5. Verified Transactions Ledger
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>
                    Showing latest {Math.min(nonCancelledOrders.length, 15)} of {nonCancelledOrders.length} transactions
                  </div>
                </div>
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FAF7F2', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Order #</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Date & Time</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Type</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Table / Customer</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Items</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Amount</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {nonCancelledOrders.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '16px', color: '#94A3B8' }}>
                            No orders recorded for this period
                          </td>
                        </tr>
                      ) : (
                        nonCancelledOrders.slice(0, 15).map((o, idx) => {
                          const isPaid = ['COMPLETED', 'PAID'].includes(o.status);
                          return (
                            <tr
                              key={o.id || o.orderNumber}
                              style={{
                                borderBottom: idx === Math.min(nonCancelledOrders.length, 15) - 1 ? 'none' : '1px solid #F1F5F9',
                              }}
                            >
                              <td style={{ padding: '10px 12px', fontWeight: 700, color: '#3E1D0E' }}>
                                {o.orderNumber}
                              </td>
                              <td style={{ padding: '10px 12px', color: '#64748B' }}>
                                {formatDate(o.createdAt)}
                              </td>
                              <td style={{ padding: '10px 12px', color: '#475569' }}>
                                {o.orderType}
                              </td>
                              <td style={{ padding: '10px 12px', color: '#1E293B' }}>
                                {o.tableNumber ? `Table ${o.tableNumber}` : o.customerName || 'Walk-in'}
                              </td>
                              <td style={{ textAlign: 'center', padding: '10px 12px', color: '#64748B' }}>
                                {o.items?.length || 0}
                              </td>
                              <td style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, color: '#0F172A' }}>
                                {formatMoney(o.totalAmount)}
                              </td>
                              <td style={{ textAlign: 'center', padding: '10px 12px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '3px 9px',
                                    borderRadius: '12px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    backgroundColor: isPaid ? '#DCFCE7' : '#FEF3C7',
                                    color: isPaid ? '#166534' : '#B45309',
                                  }}
                                >
                                  {isPaid ? 'PAID' : o.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                {nonCancelledOrders.length > 15 && (
                  <div style={{ textAlign: 'right', fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                    * Complete {nonCancelledOrders.length} transaction entries are included in the downloadable CSV.
                  </div>
                )}
              </div>

              {/* 6. Certification & Sign-off Block */}
              <div
                style={{
                  borderTop: '2px solid #E2E8F0',
                  paddingTop: '20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: '24px',
                }}
                className="page-break-avoid"
              >
                <div style={{ maxWidth: '420px', fontSize: '11px', color: '#64748B', lineHeight: '1.6' }}>
                  <div style={{ fontWeight: 600, color: '#334155', marginBottom: '2px' }}>
                    Certification of Performance
                  </div>
                  <div>
                    This document is a certified executive audit report produced by the Cafe Management & POS Engine.
                    All monetary figures reflect verified completed transactions and tender settlements in INR (₹).
                  </div>
                </div>

                <div style={{ textAlign: 'right', minWidth: '220px' }}>
                  <div style={{ borderBottom: '1px solid #94A3B8', width: '180px', marginLeft: 'auto', marginBottom: '6px' }} />
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A' }}>Authorized Signatory</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Store Manager / Auditor</div>
                  <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>
                    Date: {new Date().toLocaleDateString('en-IN')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Modal Screen-Only Footer */}
          <div
            className="report-modal-footer"
            style={{
              backgroundColor: '#FFFFFF',
              borderTop: '1px solid #E2E8F0',
              padding: '12px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ fontSize: '12px', color: '#64748B' }}>
              Displaying <strong>{filterRange.label}</strong> • {nonCancelledOrders.length} verified orders • Net Revenue: <strong style={{ color: '#16A34A' }}>{formatMoney(totalRevenue)}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                onClick={() => setIsReportModalOpen(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close Preview
              </button>

              <button
                onClick={handleDownloadCSV}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #10B981',
                  backgroundColor: '#ECFDF5',
                  color: '#065F46',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <FileSpreadsheet size={15} color="#059669" />
                <span>Download CSV</span>
              </button>

              <button
                onClick={handlePrintReport}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--primary, #C18553)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(9, 51, 29, 0.25)',
                }}
              >
                <Printer size={15} />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    )}
    </div>
  );
};

// Inline CSS Styles tailored to the warm Cafe theme
const styles: { [key: string]: React.CSSProperties } = {
  pageContainer: {
    backgroundColor: '#FAF9F7',
    minHeight: '100vh',
    padding: 'clamp(16px, 2.5vw, 28px) clamp(12px, 2.5vw, 32px)',
    boxSizing: 'border-box',
    fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    color: 'var(--text-primary, #332218)',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '16px',
  },
  headerTitleFlex: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  mainTitle: {
    fontSize: '26px',
    fontWeight: '800',
    color: 'var(--text-primary, #332218)',
    margin: 0,
    letterSpacing: '-0.5px',
  },
  liveIndicator: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#ECFDF5',
    color: 'var(--primary, #C18553)',
    padding: '3px 9px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '700',
  },
  liveDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary, #C18553)',
  },
  subTitle: {
    fontSize: '13px',
    color: '#64748B',
    margin: '4px 0 0 0',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  dateFilterWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E8E5DF',
    padding: '7px 12px',
    borderRadius: '8px',
  },
  dateSelect: {
    border: 'none',
    outline: 'none',
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-primary, #332218)',
    backgroundColor: 'transparent',
    cursor: 'pointer',
  },
  customDateBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E8E5DF',
    padding: '6px 10px',
    borderRadius: '8px',
  },
  dateInput: {
    border: 'none',
    outline: 'none',
    fontSize: '12px',
    color: 'var(--text-primary, #332218)',
    cursor: 'pointer',
    backgroundColor: 'transparent',
  },
  iconBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E8E5DF',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  exportBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary, #C18553)',
    color: '#FFFFFF',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px',
    marginBottom: '20px',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '18px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    border: '1px solid #E8E5DF',
    boxShadow: '0 2px 8px rgba(23,16,68,0.03)',
  },
  kpiIconWrapper: {
    padding: '12px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    fontSize: '12px',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  kpiValue: {
    fontSize: '22px',
    fontWeight: '800',
    color: 'var(--text-primary, #332218)',
    marginTop: '2px',
    letterSpacing: '-0.5px',
  },
  kpiSub: {
    fontSize: '11px',
    color: '#64748B',
    marginTop: '2px',
  },
  tabsContainer: {
    display: 'flex',
    backgroundColor: '#FFFFFF',
    padding: '4px',
    borderRadius: '10px',
    border: '1px solid #E8E5DF',
    gap: '4px',
    marginBottom: '20px',
    overflowX: 'auto',
  },
  tabButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px 18px',
    fontSize: '13px',
    fontWeight: '700',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s ease',
  },
  activeTabButton: {
    backgroundColor: 'var(--primary, #C18553)',
    color: '#FFFFFF',
    boxShadow: '0 2px 6px rgba(9, 51, 29, 0.25)',
  },
  inactiveTabButton: {
    backgroundColor: 'transparent',
    color: 'var(--text-primary, #332218)',
  },
  tabContentStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  twoColumnGrid: {
    display: 'grid',
    gridTemplateColumns: '1.6fr 1.2fr',
    gap: '20px',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '20px',
    border: '1px solid #E8E5DF',
    boxShadow: '0 2px 8px rgba(23,16,68,0.02)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  cardHeaderFlex: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  cardTitle: {
    fontSize: '16px',
    fontWeight: '800',
    color: 'var(--text-primary, #332218)',
    margin: 0,
  },
  cardSubtitle: {
    fontSize: '12px',
    color: '#64748B',
    margin: '3px 0 0 0',
  },
  trendLegend: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '12px',
    color: '#4B5563',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  legendDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  barChartContainer: {
    paddingTop: '20px',
    borderBottom: '1px solid #E5E7EB',
  },
  barsFlex: {
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: '180px',
    paddingBottom: '8px',
  },
  barCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    flex: 1,
    maxWidth: '64px',
  },
  barValText: {
    fontSize: '10px',
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: '6px',
    whiteSpace: 'nowrap',
  },
  barColumnTrack: {
    height: '140px',
    display: 'flex',
    alignItems: 'flex-end',
    width: '24px',
  },
  stackedBar: {
    width: '100%',
    borderRadius: '4px 4px 0 0',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  zeroBar: {
    width: '100%',
    height: '3px',
    backgroundColor: '#E5E7EB',
    borderRadius: '2px',
  },
  barXLabel: {
    fontSize: '11px',
    color: '#6B7280',
    marginTop: '8px',
    textAlign: 'center',
    whiteSpace: 'nowrap',
  },
  donutRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px',
    paddingTop: '8px',
    flexWrap: 'wrap',
  },
  donutSvgWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '150px',
    height: '150px',
  },
  donutCenter: {
    position: 'absolute',
    textAlign: 'center',
  },
  donutCenterValue: {
    fontSize: '15px',
    fontWeight: '800',
    color: '#111827',
  },
  donutCenterLabel: {
    fontSize: '11px',
    color: '#6B7280',
  },
  paymentList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    flex: 1,
    minWidth: '160px',
  },
  paymentRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
    padding: '6px 10px',
    backgroundColor: '#F9FAFB',
    borderRadius: '6px',
  },
  paymentLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  dot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  paymentName: {
    color: '#374151',
    fontWeight: '500',
  },
  paymentRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  paymentAmount: {
    fontWeight: '700',
    color: '#111827',
  },
  paymentPct: {
    fontSize: '11px',
    color: '#6B7280',
    fontWeight: '600',
  },
  linkButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: 'none',
    border: 'none',
    color: 'var(--primary, #C18553)',
    fontWeight: '750',
    fontSize: '0.86rem',
    cursor: 'pointer',
    padding: 0,
  },
  tableResponsive: {
    overflowX: 'auto',
    WebkitOverflowScrolling: 'touch',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.96rem',
    minWidth: '780px',
  },
  theadRow: {
    borderBottom: '2px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  th: {
    textAlign: 'left',
    padding: '14px 16px',
    fontSize: '0.92rem',
    fontWeight: '750',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    whiteSpace: 'nowrap',
  },
  tbodyRow: {
    borderBottom: '1px solid #F1F5F9',
    transition: 'background-color 0.15s ease',
  },
  td: {
    padding: '15px 16px',
    color: 'var(--text-primary, #332218)',
    verticalAlign: 'middle',
    fontSize: '0.96rem',
  },
  tdMuted: {
    padding: '15px 16px',
    color: '#475569',
    fontSize: '0.94rem',
    fontWeight: '500',
    verticalAlign: 'middle',
    whiteSpace: 'nowrap',
  },
  tdRank: {
    padding: '15px 16px',
    color: '#94A3B8',
    fontWeight: '750',
    fontSize: '0.95rem',
    verticalAlign: 'middle',
  },
  tdItemName: {
    padding: '15px 16px',
    fontWeight: '750',
    color: 'var(--text-primary, #332218)',
    fontSize: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    verticalAlign: 'middle',
  },
  tdCategory: {
    padding: '15px 16px',
    verticalAlign: 'middle',
  },
  categoryBadge: {
    backgroundColor: '#F1F5F9',
    color: '#334155',
    border: '1px solid #CBD5E1',
    padding: '5px 12px',
    borderRadius: '999px',
    fontSize: '0.85rem',
    fontWeight: '750',
    display: 'inline-block',
    whiteSpace: 'nowrap',
  },
  tdRevenue: {
    padding: '15px 16px',
    fontWeight: '800',
    color: 'var(--primary, #C18553)',
    fontSize: '1.08rem',
    fontVariantNumeric: 'tabular-nums',
    verticalAlign: 'middle',
  },
  salesTypeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px',
  },
  salesTypeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '18px',
    border: '1px solid #E8E5DF',
    boxShadow: '0 2px 8px rgba(23,16,68,0.02)',
  },
  salesTypeHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
  },
  salesTypeBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
  },
  salesTypePct: {
    fontSize: '12px',
    fontWeight: '700',
    color: '#6B7280',
  },
  salesTypeValue: {
    fontSize: '20px',
    fontWeight: '800',
    color: '#111827',
    marginBottom: '2px',
  },
  salesTypeSub: {
    fontSize: '11px',
    color: '#6B7280',
    marginBottom: '10px',
  },
  progressTrack: {
    height: '6px',
    backgroundColor: '#F3F4F6',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  typeTag: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
  },
  badgeSuccess: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '4px 10px',
    backgroundColor: '#DCFCE7',
    color: '#15803D',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #D1D5DB',
    padding: '8px 12px',
    borderRadius: '8px',
    flex: 1,
    maxWidth: '360px',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    fontSize: '13px',
    width: '100%',
  },
  menuNavBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary, #C18553)',
    color: '#FFFFFF',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  shareFlex: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  miniTrack: {
    flex: 1,
    height: '6px',
    backgroundColor: '#F3F4F6',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  miniBar: {
    height: '100%',
    backgroundColor: 'var(--primary, #C18553)',
    borderRadius: '3px',
  },
  shareText: {
    fontSize: '11px',
    color: '#6B7280',
    fontWeight: '600',
    minWidth: '28px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: '13px',
    color: '#6B7280',
    marginTop: '10px',
  },
  footerBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: '14px 20px',
    borderRadius: '10px',
    border: '1px solid #E5E7EB',
    marginTop: '20px',
    flexWrap: 'wrap',
    gap: '10px',
  },
  footerNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: '#4B5563',
  },
  lastSyncText: {
    fontSize: '11px',
    color: '#9CA3AF',
  },
};

=======
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Receipt,
  ShoppingBag,
  CreditCard,
  Calendar,
  Download,
  RefreshCw,
  BarChart3,
  CheckCircle,
  Clock,
  Search,
  ArrowRight,
  Coffee,
  IndianRupee,
  Layers,
  ChevronRight,
  Sparkles,
  UtensilsCrossed,
  Printer,
  X,
  FileSpreadsheet,
  FileText,
  FileCheck,
  Check,
  Menu,
  ChevronDown,
  QrCode,
  Banknote,
  Wallet,
} from 'lucide-react';
import { cafeService } from '../services/cafeService';
import { CafeOrder, CafePayment, CafeMenuItem, CafeSettingsConfig } from '../types';
import { useToast } from '../context/ToastContext';
import { useCafeLanguage } from './useCafeLanguage';
import { CafeGstReportsSection } from './CafeGstReportsSection';
import { useTenant } from '../hooks/useTenant';
import { CafeStatCard, CafeStatGrid, CafeSearchBar, CafeTable, CafeBadge, CafePageHeader } from './components';
import './CafeDashboard.css';
import './CafeReports.css';

interface CafeReportsProps {
  onNavigateToMenu?: () => void;
}

type MainTab = 'Overview' | 'Sales' | 'Payments' | 'Items' | 'GST Reports';
type DateFilter = 'Today' | 'Yesterday' | 'Last 7 Days' | 'This Month' | 'Custom';

interface TrendBar {
  label: string;
  dineIn: number;
  takeaway: number;
  delivery: number;
  total: number;
}

interface SoldItemSummary {
  name: string;
  category: string;
  quantity: number;
  revenue: number;
  avgUnitPrice: number;
}

interface PaymentMethodSummary {
  method: 'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'OTHER';
  label: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

const formatMoney = (val: number): string => {
  return `₹${Math.round(val || 0).toLocaleString('en-IN')}`;
};

const formatDate = (dateStr?: string): string => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? '—'
      : d.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
  } catch {
    return '—';
  }
};

/**
 * Smooth ease-out cubic count-up animation hook with prefers-reduced-motion support
 */
const useCountUp = (endValue: number, duration = 750): number => {
  const [displayValue, setDisplayValue] = useState<number>(0);
  const prevEndRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(endValue);
      prevEndRef.current = endValue;
      return;
    }

    const startValue = prevEndRef.current;
    const diff = endValue - startValue;
    if (diff === 0) {
      setDisplayValue(endValue);
      return;
    }

    let startTime: number | null = null;
    let frameId: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // easeOutCubic: 1 - (1 - t)^3
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + diff * ease));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevEndRef.current = endValue;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [endValue, duration]);

  return displayValue;
};

const CafeReports: React.FC<CafeReportsProps> = ({ onNavigateToMenu }) => {
  const { language, t: dict } = useCafeLanguage();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const businessId = useTenant();

  // Primary Navigation Tabs
  const [activeTab, setActiveTab] = useState<MainTab>('Overview');
  const [showNavDropdown, setShowNavDropdown] = useState<boolean>(false);
  const navDropdownRef = useRef<HTMLDivElement>(null);

  // Close nav dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navDropdownRef.current && !navDropdownRef.current.contains(event.target as Node)) {
        setShowNavDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Categorized Report Navigation Tabs
  const reportTabs = useMemo(() => [
    {
      groupName: 'Sales & Revenue',
      items: [
        {
          id: 'Overview' as MainTab,
          label: dict.reports.tabOverview || 'Overview',
          icon: <BarChart3 size={15} />,
          desc: 'Sales volume trend, KPI summary & top selling items',
        },
        {
          id: 'Sales' as MainTab,
          label: dict.reports.tabChannels || 'Order Channels',
          icon: <TrendingUp size={15} />,
          desc: 'Channel distribution: Dine-In, Takeaway, and Delivery orders',
        },
        {
          id: 'Payments' as MainTab,
          label: dict.reports.tabTenders || 'Payment Tenders',
          icon: <CreditCard size={15} />,
          desc: 'Tender mode breakdown: Cash, UPI, Cards, and Wallets',
        },
      ],
    },
    {
      groupName: 'Menu & Tax Compliance',
      items: [
        {
          id: 'Items' as MainTab,
          label: dict.reports.tabMenu || 'Menu Performance',
          icon: <Coffee size={15} />,
          desc: 'Dishes velocity, volume sold, and category revenue ranking',
        },
        {
          id: 'GST Reports' as MainTab,
          label: 'GST Reports',
          icon: <FileCheck size={15} />,
          desc: 'B2B/B2C invoices, GSTR-1, GSTR-3B, and HSN summary suite',
          badge: 'Tax Suite',
        },
      ],
    },
  ], [dict]);

  const activeTabMeta = useMemo(() => {
    for (const group of reportTabs) {
      const found = group.items.find((item) => item.id === activeTab);
      if (found) return found;
    }
    return {
      id: activeTab,
      label: activeTab,
      icon: <BarChart3 size={15} />,
      desc: 'Analytics & Insights',
    };
  }, [reportTabs, activeTab]);

  // Date Filter State
  const [dateFilter, setDateFilter] = useState<DateFilter>('Today');
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Search Filter for Items tab
  const [itemSearchQuery, setItemSearchQuery] = useState<string>('');

  // Core Data States loaded directly from cafeService
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [payments, setPayments] = useState<CafePayment[]>([]);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  // Load real cafe data
  const loadData = async () => {
    try {
      setLoading(true);
      const [orderList, paymentList, menuList, settingsData] = await Promise.all([
        cafeService.getOrders(businessId),
        cafeService.getPayments(),
        cafeService.getMenuItems(businessId),
        cafeService.getSettings(),
      ]);

      setOrders(orderList || []);
      setPayments(paymentList || []);
      setMenuItems(menuList || []);
      setSettings(settingsData || null);
      setLastRefreshedAt(new Date());
    } catch (err) {
      console.error('Failed to load Cafe Reports data:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const isRefreshingRef = useRef<boolean>(false);

  const handleManualRefresh = async () => {
    if (isRefreshing || loading || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      await loadData();
      showToast('success', 'Reports updated with latest data');
    } catch (err: any) {
      console.error('Failed to refresh reports:', err);
      showToast('error', err?.message || 'Failed to refresh reports');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadData();

    // Real-time synchronization when order or payment happens in POS / Kitchen
    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener('cafe_data_updated', handleUpdate);
    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
    };
  }, []);

  // Keyboard shortcut (Escape) & background scroll lock for Report Modal
  useEffect(() => {
    if (!isReportModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsReportModalOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isReportModalOpen]);

  // Compute timestamp boundaries for active date filter
  const filterRange = useMemo(() => {
    const now = new Date();
    const startOfDay = (d: Date) => {
      const dt = new Date(d);
      dt.setHours(0, 0, 0, 0);
      return dt.getTime();
    };
    const endOfDay = (d: Date) => {
      const dt = new Date(d);
      dt.setHours(23, 59, 59, 999);
      return dt.getTime();
    };

    if (dateFilter === 'Today') {
      return { start: startOfDay(now), end: endOfDay(now), label: 'Today' };
    }
    if (dateFilter === 'Yesterday') {
      const yest = new Date(now.getTime() - 86400000);
      return { start: startOfDay(yest), end: endOfDay(yest), label: 'Yesterday' };
    }
    if (dateFilter === 'Last 7 Days') {
      const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000);
      return { start: startOfDay(sevenDaysAgo), end: endOfDay(now), label: 'Last 7 Days' };
    }
    if (dateFilter === 'This Month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: startOfDay(firstDay), end: endOfDay(now), label: 'This Month' };
    }

    // Custom date range
    const s = new Date(startDate);
    const e = new Date(endDate);
    const validS = isNaN(s.getTime()) ? startOfDay(now) : startOfDay(s);
    const validE = isNaN(e.getTime()) ? endOfDay(now) : endOfDay(e);
    return {
      start: Math.min(validS, validE),
      end: Math.max(validS, validE),
      label: `${startDate} to ${endDate}`,
    };
  }, [dateFilter, startDate, endDate]);

  // Helper to test if ISO date string is inside the filter range
  const isDateInRange = (dateStr?: string): boolean => {
    if (!dateStr) return false;
    const t = new Date(dateStr).getTime();
    if (isNaN(t)) return false;
    return t >= filterRange.start && t <= filterRange.end;
  };

  // Filter orders by selected date range
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => isDateInRange(o.createdAt || o.updatedAt));
  }, [orders, filterRange]);

  // Non-cancelled and completed order subsets
  const nonCancelledOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status !== 'CANCELLED');
  }, [filteredOrders]);

  const completedOrders = useMemo(() => {
    return filteredOrders.filter((o) => ['COMPLETED', 'PAID'].includes(o.status));
  }, [filteredOrders]);

  // Filter payments by selected date range
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => isDateInRange(p.createdAt || p.completedAt));
  }, [payments, filterRange]);

  const successfulPayments = useMemo(() => {
    return filteredPayments.filter((p) => p.status === 'SUCCESS');
  }, [filteredPayments]);

  // Financial Revenue Calculation
  const totalRevenue = useMemo(() => {
    // Revenue is payment-backed: unpaid/completed-looking orders never become revenue.
    return successfulPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  }, [successfulPayments]);

  // Total Orders Count
  const totalOrdersCount = nonCancelledOrders.length;
  const completedOrdersCount = completedOrders.length;

  // Average Order Value (AOV)
  const averageOrderValue = useMemo(() => {
    if (completedOrdersCount > 0) {
      return Math.round(totalRevenue / completedOrdersCount);
    }
    if (totalOrdersCount > 0) {
      return Math.round(totalRevenue / totalOrdersCount);
    }
    return 0;
  }, [totalRevenue, completedOrdersCount, totalOrdersCount]);

  // Set of paid order IDs for accurate filtering
  const paidOrderIds = useMemo(() => {
    return new Set(successfulPayments.map((p) => p.orderId).filter(Boolean));
  }, [successfulPayments]);

  // Tax / GST Collected from paid orders
  const totalTaxCollected = useMemo(() => {
    return filteredOrders
      .filter((ord) => paidOrderIds.has(ord.id) && ord.status !== 'CANCELLED')
      .reduce((sum, ord) => sum + (Number(ord.taxAmount) || 0), 0);
  }, [filteredOrders, paidOrderIds]);

  const itemsSoldSummary = useMemo(() => {
    const map: Record<string, SoldItemSummary> = {};

    filteredOrders.filter((ord) => paidOrderIds.has(ord.id) && ord.status !== 'CANCELLED').forEach((ord) => {
      (ord.items || []).forEach((item) => {
        const itemName = item.itemName || 'Unnamed Item';
        const qty = Number(item.quantity) || 0;
        const rev = Number(item.totalPrice) || qty * (Number(item.unitPrice) || 0);

        if (!map[itemName]) {
          const matchedMenu = menuItems.find(
            (m) => m.id === item.menuItemId || m.itemName.toLowerCase() === itemName.toLowerCase()
          );
          map[itemName] = {
            name: itemName,
            category: matchedMenu?.categoryName || 'Beverages',
            quantity: 0,
            revenue: 0,
            avgUnitPrice: Number(item.unitPrice) || (matchedMenu?.price ?? 0),
          };
        }
        map[itemName].quantity += qty;
        map[itemName].revenue += rev;
        if (item.unitPrice) {
          map[itemName].avgUnitPrice = Number(item.unitPrice);
        }
      });
    });

    return Object.values(map).sort((a, b) => b.quantity - a.quantity);
  }, [filteredOrders, menuItems, paidOrderIds]);

  const totalItemsSold = useMemo(() => {
    return itemsSoldSummary.reduce((sum, item) => sum + item.quantity, 0);
  }, [itemsSoldSummary]);

  // Top 5 Selling Items for Overview
  const topSellingItems = useMemo(() => {
    return itemsSoldSummary.slice(0, 5);
  }, [itemsSoldSummary]);

  // Filtered items list for the Items tab search
  const filteredItemRows = useMemo(() => {
    if (!itemSearchQuery.trim()) return itemsSoldSummary;
    const q = itemSearchQuery.toLowerCase();
    return itemsSoldSummary.filter(
      (it) => it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q)
    );
  }, [itemsSoldSummary, itemSearchQuery]);

  // Payment Breakdown Aggregation
  const paymentBreakdown = useMemo(() => {
    const methodMap: Record<
      string,
      { amount: number; count: number; color: string; label: string; icon: React.ComponentType<{ size?: number; color?: string; className?: string }> }
    > = {
      UPI: { amount: 0, count: 0, color: '#7C3AED', label: 'UPI / QR', icon: QrCode },
      CARD: { amount: 0, count: 0, color: '#C18553', label: 'Card (POS)', icon: CreditCard },
      CASH: { amount: 0, count: 0, color: '#16A34A', label: 'Cash in Till', icon: Banknote },
      WALLET: { amount: 0, count: 0, color: '#D97706', label: 'Digital Wallet', icon: Wallet },
      OTHER: { amount: 0, count: 0, color: '#6B7280', label: 'Other Tender', icon: CreditCard },
    };

    successfulPayments.forEach((p) => {
      const m = (p.paymentMethod || 'OTHER').toUpperCase();
      const target = methodMap[m] || methodMap.OTHER;
      target.amount += Number(p.amount) || 0;
      target.count += 1;
    });

    const totalCollected = Object.values(methodMap).reduce((sum, item) => sum + item.amount, 0);

    const list: PaymentMethodSummary[] = (
      Object.keys(methodMap) as Array<'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'OTHER'>
    ).map((key) => ({
      method: key,
      label: methodMap[key].label,
      amount: methodMap[key].amount,
      count: methodMap[key].count,
      percentage: totalCollected > 0 ? Math.round((methodMap[key].amount / totalCollected) * 100) : 0,
      color: methodMap[key].color,
    }));

    const methods = (
      Object.keys(methodMap) as Array<'UPI' | 'CARD' | 'CASH' | 'WALLET' | 'OTHER'>
    ).map((key) => ({
      key,
      method: key,
      label: methodMap[key].label,
      amount: methodMap[key].amount,
      count: methodMap[key].count,
      percent: totalCollected > 0 ? (methodMap[key].amount / totalCollected) * 100 : 0,
      color: methodMap[key].color,
      icon: methodMap[key].icon,
    })).filter((m) => m.amount > 0 || totalCollected === 0);

    return {
      list: list.filter((p) => p.amount > 0 || totalCollected === 0),
      allMethods: list,
      methods,
      totalCollected,
      total: totalCollected,
    };
  }, [successfulPayments]);

  // Donut Chart SVG Math matching CafeDashboard
  const donutMath = useMemo(() => {
    const radius = 62;
    const circumference = Number((2 * Math.PI * radius).toFixed(2)); // ~389.56
    const total = paymentBreakdown.totalCollected;

    let cumulativeOffset = 0;
    const slices = paymentBreakdown.methods.map((method) => {
      const share = total > 0 ? method.amount / total : 0;
      const dashLength = Number((share * circumference).toFixed(2));
      const offset = cumulativeOffset;
      cumulativeOffset += dashLength;
      return {
        ...method,
        dashLength,
        dashArray: `${dashLength} ${circumference}`,
        dashOffset: -offset,
      };
    });

    return { radius, circumference, total, slices };
  }, [paymentBreakdown]);

  // Animated KPI values matching dashboard
  const animatedTotalRevenue = useCountUp(totalRevenue, 800);
  const animatedTotalOrdersCount = useCountUp(totalOrdersCount, 700);
  const animatedAverageOrderValue = useCountUp(averageOrderValue, 750);
  const animatedTotalItemsSold = useCountUp(totalItemsSold, 700);
  const animatedTotalTaxCollected = useCountUp(totalTaxCollected, 750);

  // Hover state for interactive payment donut breakdown matching dashboard
  const [hoveredTenderMethod, setHoveredTenderMethod] = useState<string | null>(null);

  // Dynamic Sales Trend Aggregation
  const salesTrendData = useMemo((): TrendBar[] => {
    const bars: TrendBar[] = [];

    if (dateFilter === 'Today' || dateFilter === 'Yesterday') {
      const slots = [
        { label: '08:00 - 11:00', startH: 8, endH: 11 },
        { label: '11:00 - 14:00', startH: 11, endH: 14 },
        { label: '14:00 - 17:00', startH: 14, endH: 17 },
        { label: '17:00 - 20:00', startH: 17, endH: 20 },
        { label: '20:00 - 23:00', startH: 20, endH: 23 },
      ];

      slots.forEach((slot) => {
        let dineIn = 0;
        let takeaway = 0;
        let delivery = 0;

        nonCancelledOrders.forEach((o) => {
          const d = new Date(o.createdAt);
          const h = d.getHours();
          if (h >= slot.startH && h < slot.endH) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else if (o.orderType === 'DELIVERY') delivery += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: slot.label,
          dineIn,
          takeaway,
          delivery,
          total: dineIn + takeaway + delivery,
        });
      });
    } else {
      // Multiple days (Last 7 Days, Month, Custom)
      const daySpan = Math.min(
        Math.max(Math.ceil((filterRange.end - filterRange.start) / 86400000), 1),
        7
      );
      const endTimestamp = filterRange.end;

      for (let i = daySpan - 1; i >= 0; i--) {
        const targetDate = new Date(endTimestamp - i * 86400000);
        const dateLabel = targetDate.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        });

        let dineIn = 0;
        let takeaway = 0;
        let delivery = 0;

        nonCancelledOrders.forEach((o) => {
          const oDate = new Date(o.createdAt);
          if (oDate.toDateString() === targetDate.toDateString()) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else if (o.orderType === 'DELIVERY') delivery += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: dateLabel,
          dineIn,
          takeaway,
          delivery,
          total: dineIn + takeaway + delivery,
        });
      }
    }

    return bars;
  }, [dateFilter, nonCancelledOrders, filterRange]);

  const maxTrendValue = useMemo(() => {
    return Math.max(...salesTrendData.map((b) => b.total), 1);
  }, [salesTrendData]);

  // Sales by Order Type Breakdown (Dine-In, Takeaway, Delivery)
  const salesByOrderType = useMemo(() => {
    let dineInAmt = 0;
    let dineInOrders = 0;
    let takeawayAmt = 0;
    let takeawayOrders = 0;
    let deliveryAmt = 0;
    let deliveryOrders = 0;

    nonCancelledOrders.forEach((o) => {
      const amt = Number(o.totalAmount) || 0;
      if (o.orderType === 'TAKEAWAY') {
        takeawayAmt += amt;
        takeawayOrders += 1;
      } else if (o.orderType === 'DELIVERY') {
        deliveryAmt += amt;
        deliveryOrders += 1;
      } else {
        dineInAmt += amt;
        dineInOrders += 1;
      }
    });

    const totalAmt = dineInAmt + takeawayAmt + deliveryAmt || 1;

    return [
      {
        type: 'Dine-In',
        orders: dineInOrders,
        amount: dineInAmt,
        percentage: Math.round((dineInAmt / totalAmt) * 100),
        color: 'var(--primary, #C18553)',
      },
      {
        type: 'Takeaway',
        orders: takeawayOrders,
        amount: takeawayAmt,
        percentage: Math.round((takeawayAmt / totalAmt) * 100),
        color: 'var(--text-primary, #332218)',
      },
      {
        type: 'Delivery',
        orders: deliveryOrders,
        amount: deliveryAmt,
        percentage: Math.round((deliveryAmt / totalAmt) * 100),
        color: '#C59B27',
      },
    ];
  }, [nonCancelledOrders]);

  // Open Executive Report Modal
  const handleOpenReportModal = () => {
    setIsReportModalOpen(true);
  };

  // CSV Export Handler
  const handleDownloadCSV = () => {
    try {
      const rows = [
        ['CAFE SALES & PERFORMANCE AUDIT REPORT'],
        ['Restaurant', settings?.restaurantName || 'Cafe & Bistro'],
        ['Address', settings?.address || 'Premises'],
        ['GSTIN', settings?.gstNumber || 'N/A'],
        ['Reporting Scope / Period', filterRange.label],
        ['Generated Timestamp', new Date().toLocaleString('en-IN')],
        [],
        ['1. EXECUTIVE FINANCIAL SUMMARY'],
        ['Metric', 'Value'],
        ['Total Net Revenue', formatMoney(totalRevenue)],
        ['Total Orders / Bills', totalOrdersCount],
        ['Completed / Settled Orders', completedOrdersCount],
        ['Average Order Value (AOV)', formatMoney(averageOrderValue)],
        ['Tax / GST Collected', formatMoney(totalTaxCollected)],
        ['Total Items Dispensed', totalItemsSold],
        [],
        ['2. PAYMENT TENDER RECONCILIATION'],
        ['Payment Method', 'Transactions Count', 'Amount (INR)', 'Share %'],
        ...paymentBreakdown.list.map((p) => [p.label, p.count, p.amount, `${p.percentage}%`]),
        ['Total Collected', paymentBreakdown.list.reduce((sum, p) => sum + p.count, 0), paymentBreakdown.totalCollected, '100%'],
        [],
        ['3. DINING CHANNELS & FULFILLMENT'],
        ['Channel', 'Orders Count', 'Amount (INR)', 'Share %'],
        ...salesByOrderType.map((s) => [s.type, s.orders, s.amount, `${s.percentage}%`]),
        [],
        ['4. TOP SELLING MENU ITEMS'],
        ['Item Name', 'Category', 'Quantity Sold', 'Total Revenue (INR)', 'Avg Price (INR)'],
        ...itemsSoldSummary.slice(0, 25).map((it) => [it.name, it.category, it.quantity, it.revenue, Math.round(it.avgUnitPrice)]),
        [],
        ['5. DETAILED ORDERS & TRANSACTIONS LOG'],
        ['Order Number', 'Date & Time', 'Channel', 'Table / Customer', 'Items Count', 'Total Amount (INR)', 'Status'],
        ...nonCancelledOrders.map((o) => [
          o.orderNumber,
          formatDate(o.createdAt),
          o.orderType,
          o.tableNumber ? `Table ${o.tableNumber}` : o.customerName || 'Counter',
          o.items?.length || 0,
          o.totalAmount,
          ['COMPLETED', 'PAID'].includes(o.status) ? 'PAID' : o.status,
        ]),
      ];

      const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Cafe_Report_${filterRange.label.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('success', 'Report CSV exported successfully');
    } catch (err: any) {
      showToast('error', 'Failed to export CSV: ' + (err?.message || 'Error'));
    }
  };

  // Dedicated Clean Print / PDF Export Handler
  const handlePrintReport = () => {
    const clearPrintState = () => {
      document.body.classList.remove('printing-report');
    };
    document.body.classList.add('printing-report');
    window.addEventListener('afterprint', clearPrintState, { once: true });
    setTimeout(clearPrintState, 2000);
    window.print();
  };

  // Safe Navigation to Menu / POS
  const handleNavigateToMenu = () => {
    if (onNavigateToMenu) {
      onNavigateToMenu();
    } else {
      navigate('/cafe/pos');
    }
  };

  return (
    <div className="reports-container" style={styles.pageContainer}>
      <style>{`
        @media print {
          /* Hide app chrome, background and modal navigation */
          .no-print, nav, aside, header, .report-modal-header, .report-modal-footer {
            display: none !important;
          }
          body {
            background-color: #FFFFFF !important;
            margin: 0 !important;
            padding: 0 !important;
            color: #111827 !important;
          }
          .report-modal-overlay {
            position: static !important;
            background: transparent !important;
            padding: 0 !important;
            display: block !important;
            inset: auto !important;
          }
          .report-modal-shell {
            max-width: 100% !important;
            height: auto !important;
            max-height: none !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            overflow: visible !important;
          }
          .report-document-body {
            padding: 0 !important;
            overflow: visible !important;
            height: auto !important;
          }
          .print-header {
            display: block !important;
            margin-bottom: 24px;
            text-align: center;
          }
          .page-break-avoid {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          @page {
            size: A4 portrait;
            margin: 10mm 12mm;
          }
        }
        @media screen {
          .print-header {
            display: none;
          }
        }
      `}</style>

      {/* Print Only Header */}
      <div className="print-header">
        <h1 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 4px 0', color: '#111827' }}>
          {settings?.restaurantName || 'Cafe & Bistro'}
        </h1>
        <p style={{ fontSize: '14px', color: '#4B5563', margin: '0 0 8px 0' }}>
          Performance & Sales Report ({filterRange.label})
        </p>
        <p style={{ fontSize: '11px', color: '#9CA3AF', margin: 0 }}>
          Generated on {new Date().toLocaleString('en-IN')}
        </p>
      </div>

      {isReportModalOpen && (
        <style>{`
          @media print {
            #root, .app-container, .reports-screen-dashboard, .print-header {
              display: none !important;
            }
          }
        `}</style>
      )}

      <div className="reports-screen-dashboard">
        {/* Top Header Bar */}
        <div className="no-print" style={{ width: '100%' }}>
          <CafePageHeader
            title={dict.reports.title}
            subtitle={dict.reports.subtitle}
            badge={
              <span style={styles.liveIndicator} className="reports-live-indicator">
                <span style={styles.liveDot} className="reports-live-dot" />
                {dict.common.realTime}
              </span>
            }
            actions={
              <>
                <div style={styles.dateFilterWrapper}>
                  <Calendar size={15} color="#6B7280" />
                  <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value as DateFilter)}
                    style={styles.dateSelect}
                  >
                    <option value="Today">{dict.purchase.filterToday}</option>
                    <option value="Yesterday">{dict.purchase.filterYesterday}</option>
                    <option value="Last 7 Days">{dict.purchase.filterLast7Days}</option>
                    <option value="This Month">{dict.purchase.filterThisMonth}</option>
                    <option value="Custom">{dict.purchase.filterCustom}</option>
                  </select>
                </div>

                {dateFilter === 'Custom' && (
                  <div style={styles.customDateBox}>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      style={styles.dateInput}
                    />
                    <span style={{ color: '#9CA3AF' }}>to</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      style={styles.dateInput}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={isRefreshing || loading}
                  className="cafe-btn cafe-btn--outline"
                  style={{ height: '36px', padding: '0 12px' }}
                  title={isRefreshing ? 'Refreshing report data...' : `Last refreshed at ${lastRefreshedAt.toLocaleTimeString()}`}
                >
                  <RefreshCw size={14} className={(isRefreshing || loading) ? 'animate-spin' : ''} />
                  <span>{isRefreshing ? dict.common.loading : dict.common.refresh}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenReportModal}
                  className="cafe-btn cafe-btn--primary"
                  style={{ height: '36px', padding: '0 14px' }}
                >
                  <Download size={15} />
                  <span>{dict.reports.exportPdfBtn}</span>
                </button>
              </>
            }
          />
        </div>

      {/* Top KPI Cards (Summary) */}
      <CafeStatGrid minWidth="200px" style={{ marginBottom: '20px' }} key={`kpis-${dateFilter}`}>
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.totalNetRevenue}
          value={formatMoney(animatedTotalRevenue)}
          variant="green"
          icon={<TrendingUp size={20} />}
          subtext="From completed bills & orders"
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.totalBillsCount}
          value={animatedTotalOrdersCount.toLocaleString()}
          variant="blue"
          icon={<Receipt size={20} />}
          subtext={`${completedOrdersCount} completed`}
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.avgOrderValue}
          value={formatMoney(animatedAverageOrderValue)}
          variant="amber"
          icon={<IndianRupee size={20} />}
          subtext="Revenue per completed order"
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.itemsSold}
          value={animatedTotalItemsSold.toLocaleString()}
          variant="purple"
          icon={<ShoppingBag size={20} />}
          subtext={`${itemsSoldSummary.length} unique items sold`}
          interactive
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.taxCollected}
          value={formatMoney(animatedTotalTaxCollected)}
          variant="red"
          icon={<Receipt size={20} />}
          subtext="From completed paid orders"
          interactive
        />
      </CafeStatGrid>

      {/* Navigation Section Bar with Popup Menu (Transforms multiple tags into popup menu) */}
      <div className="reports-nav-bar no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: '#FAF0E4',
              color: '#C18553',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {activeTabMeta.icon}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B' }}>
              {activeTabMeta.label}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
              {activeTabMeta.desc}
            </div>
          </div>
        </div>

        {/* Navigation Popup Menu Trigger */}
        <div style={{ position: 'relative' }} ref={navDropdownRef}>
          <button
            type="button"
            onClick={() => setShowNavDropdown((prev) => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              background: '#FFFFFF',
              border: '1px solid var(--apple-border, #EEDFCF)',
              borderRadius: '8px',
              boxShadow: '0 1px 2px rgba(15, 15, 15, 0.04)',
              fontWeight: 650,
              cursor: 'pointer',
              color: '#1E293B',
              fontSize: '0.84rem',
            }}
            title="Switch Report View"
          >
            <Menu size={15} color="#475569" />
            <span>{activeTabMeta.label}</span>
            <ChevronDown
              size={14}
              style={{
                transform: showNavDropdown ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.15s ease',
                color: '#94A3B8',
              }}
            />
          </button>

          {/* Popup Dropdown Menu */}
          {showNavDropdown && (
            <div className="reports-nav-popup-menu">
              {reportTabs.map((group, gIdx) => (
                <div key={group.groupName} className="reports-nav-popup-group">
                  <div className="reports-nav-popup-group-title">{group.groupName}</div>
                  {group.items.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setShowNavDropdown(false);
                        }}
                        className={`reports-nav-popup-item ${active ? 'active' : ''}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                          <span className="reports-nav-popup-icon">{tab.icon}</span>
                          <span style={{ fontWeight: active ? 700 : 500 }}>{tab.label}</span>
                        </div>
                        {tab.badge && <span className="reports-nav-pill-badge">{tab.badge}</span>}
                        {active && <Check size={14} color="#C18553" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                  {gIdx < reportTabs.length - 1 && (
                    <div style={{ height: '1px', background: '#F1F5F9', margin: '4px 6px' }} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'Overview' && (
        <div key={`overview-${dateFilter}`} style={styles.tabContentStack} className="reports-tab-pane reports-overview-tab-content animate-fade-slide-up">
          {/* Middle Grid: Sales Trend + Payment Breakdown */}
          <section className="cafe-overview-middle-grid">
            {/* Sales Trend Chart */}
            <div className="cafe-analytics-panel">
              <div className="cafe-analytics-panel__header">
                <div className="cafe-analytics-panel__title-wrap">
                  <BarChart3 size={18} color="#C18553" />
                  <div>
                    <h3 className="cafe-analytics-panel__title">{dict.reports.salesVolumeTrend}</h3>
                    <p className="cafe-analytics-panel__subtitle">
                      {dateFilter === 'Today' || dateFilter === 'Yesterday'
                        ? 'Hourly order revenue'
                        : 'Daily sales timeline'}
                    </p>
                  </div>
                </div>
                <div style={styles.trendLegend}>
                  <div style={styles.legendItem}>
                    <span style={{ ...styles.legendDot, backgroundColor: '#6B3E26' }} />
                    <span>{dict.pos.dineIn}</span>
                  </div>
                  <div style={styles.legendItem}>
                    <span style={{ ...styles.legendDot, backgroundColor: '#B86F43' }} />
                    <span>{dict.pos.takeaway}</span>
                  </div>
                  <div style={styles.legendItem}>
                    <span style={{ ...styles.legendDot, backgroundColor: '#F3B178' }} />
                    <span>{dict.pos.delivery}</span>
                  </div>
                </div>
              </div>

              {salesTrendData.every((b) => b.total === 0) ? (
                <div style={styles.emptyState}>
                  <Coffee size={36} color="#D1D5DB" />
                  <p style={styles.emptyStateText}>No sales recorded for {filterRange.label}</p>
                </div>
              ) : (
                <div className="reports-bar-chart-container" style={{ paddingTop: '20px', borderBottom: '1px solid #E5E7EB' }}>
                  <div className="reports-bars-flex" style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: '180px', paddingBottom: '8px' }}>
                    {salesTrendData.map((bar, idx) => {
                      const totalBarHeight =
                        bar.total > 0 ? Math.max(Math.round((bar.total / maxTrendValue) * 140), 12) : 4;
                      const dineInH =
                        bar.total > 0 ? Math.round((bar.dineIn / bar.total) * totalBarHeight) : 0;
                      const takeawayH =
                        bar.total > 0 ? Math.round((bar.takeaway / bar.total) * totalBarHeight) : 0;
                      const deliveryH = totalBarHeight - (dineInH + takeawayH);

                      return (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            height: '100%',
                            justifyContent: 'flex-end',
                            flex: 1,
                            maxWidth: '64px',
                            animationDelay: `${idx * 35}ms`,
                          }}
                          className="reports-bar-col"
                        >
                          <div className="reports-bar-val" style={{ fontSize: '10px', fontWeight: 600, color: '#6B7280', marginBottom: '6px', whiteSpace: 'nowrap' }}>
                            {bar.total > 0 ? formatMoney(bar.total) : ''}
                          </div>
                          <div className="reports-bar-track" style={{ height: '140px', display: 'flex', alignItems: 'flex-end', width: '24px' }}>
                            {bar.total > 0 ? (
                              <div
                                style={{
                                  width: '100%',
                                  borderRadius: '4px 4px 0 0',
                                  overflow: 'hidden',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'flex-end',
                                  height: `${totalBarHeight}px`,
                                }}
                                className="reports-stacked-bar"
                              >
                                {deliveryH > 0 && (
                                  <div
                                    style={{
                                      height: `${deliveryH}px`,
                                      backgroundColor: '#C59B27',
                                    }}
                                    title={`Delivery: ${formatMoney(bar.delivery)}`}
                                  />
                                )}
                                {takeawayH > 0 && (
                                  <div
                                    style={{
                                      height: `${takeawayH}px`,
                                      backgroundColor: 'var(--primary, #C18553)',
                                    }}
                                    title={`Takeaway: ${formatMoney(bar.takeaway)}`}
                                  />
                                )}
                                {dineInH > 0 && (
                                  <div
                                    style={{
                                      height: `${dineInH}px`,
                                      backgroundColor: 'var(--primary, #C18553)',
                                    }}
                                    title={`Dine-In: ${formatMoney(bar.dineIn)}`}
                                  />
                                )}
                              </div>
                            ) : (
                              <div className="reports-zero-bar" style={{ width: '100%', height: '3px', backgroundColor: '#E5E7EB', borderRadius: '2px' }} />
                            )}
                          </div>
                          <div className="reports-bar-xlabel" style={{ fontSize: '11px', color: '#6B7280', marginTop: '8px', textAlign: 'center', whiteSpace: 'nowrap' }}>{bar.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Payment Breakdown Donut Chart — Exactly matching CafeDashboard */}
            <div className="cafe-analytics-panel">
              <div className="cafe-analytics-panel__header">
                <div className="cafe-analytics-panel__title-wrap">
                  <CreditCard size={18} color="#C18553" />
                  <div>
                    <h3 className="cafe-analytics-panel__title">{dict.reports.paymentTenderSplit}</h3>
                    <p className="cafe-analytics-panel__subtitle">Actual collected tenders</p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="cafe-analytics-panel__tag" style={{ background: '#ECFDF5', color: '#059669', borderColor: '#A7F3D0' }}>
                    {successfulPayments.length} Payments
                  </span>
                  <span className="cafe-analytics-panel__tag">
                    Total: ₹{paymentBreakdown.totalCollected.toLocaleString()}
                  </span>
                </div>
              </div>

              {paymentBreakdown.totalCollected === 0 ? (
                <div style={styles.emptyState}>
                  <CreditCard size={36} color="#D1D5DB" />
                  <p style={styles.emptyStateText}>No payment records in {filterRange.label}</p>
                </div>
              ) : (
                <div className="cafe-payment-breakdown-body">
                  {/* Donut SVG */}
                  <div className="cafe-donut-wrapper">
                    <svg viewBox="0 0 170 170" className="cafe-donut-svg">
                      {/* Background Ring */}
                      <circle
                        cx="85"
                        cy="85"
                        r={donutMath.radius}
                        fill="none"
                        stroke="#FAF0E4"
                        strokeWidth="14"
                      />

                      {/* Slices */}
                      {donutMath.slices.map((slice) => {
                        if (slice.amount <= 0) return null;
                        const isHovered = hoveredTenderMethod === slice.key;
                        const isAnyHovered = hoveredTenderMethod !== null;
                        return (
                          <circle
                            key={slice.key}
                            cx="85"
                            cy="85"
                            r={donutMath.radius}
                            fill="none"
                            stroke={slice.color}
                            strokeWidth={isHovered ? 18 : 14}
                            strokeDasharray={slice.dashArray}
                            strokeDashoffset={slice.dashOffset}
                            strokeLinecap="butt"
                            opacity={isAnyHovered && !isHovered ? 0.45 : 1}
                            className="cafe-donut-segment"
                            style={{
                              transition: 'stroke-width 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease',
                              cursor: 'pointer',
                            }}
                            onMouseEnter={() => setHoveredTenderMethod(slice.key)}
                            onMouseLeave={() => setHoveredTenderMethod(null)}
                          />
                        );
                      })}
                    </svg>

                    {/* Central Readout */}
                    <div className="cafe-donut-center-readout">
                      {(() => {
                        const activeSlice = donutMath.slices.find((s) => s.key === hoveredTenderMethod);
                        if (activeSlice) {
                          return (
                            <>
                              <span className="cafe-donut-center-label" style={{ color: activeSlice.color }}>
                                {activeSlice.label}
                              </span>
                              <div className="cafe-donut-center-val">₹{activeSlice.amount.toLocaleString()}</div>
                              <span className="cafe-donut-center-share" style={{ color: activeSlice.color }}>
                                {activeSlice.percent.toFixed(1)}% Share
                              </span>
                            </>
                          );
                        }
                        return (
                          <>
                            <span className="cafe-donut-center-label">Total Settled</span>
                            <div className="cafe-donut-center-val">₹{donutMath.total.toLocaleString()}</div>
                            <span className="cafe-donut-center-share">
                              {donutMath.total > 0
                                ? `${donutMath.slices.filter((s) => s.amount > 0).length} Methods`
                                : 'No Sales Yet'}
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Interactive Tender Legend */}
                  <div className="cafe-tender-list">
                    {paymentBreakdown.methods.map((method) => {
                      const IconComponent = method.icon;
                      const isHovered = hoveredTenderMethod === method.key;
                      return (
                        <div
                          key={method.key}
                          className={`cafe-tender-row ${isHovered ? 'cafe-tender-row--active' : ''}`}
                          onMouseEnter={() => setHoveredTenderMethod(method.key)}
                          onMouseLeave={() => setHoveredTenderMethod(null)}
                        >
                          <div className="cafe-tender-row__info">
                            <span className="cafe-tender-row__dot" style={{ backgroundColor: method.color }} />
                            <IconComponent size={14} color={method.color} />
                            <span className="cafe-tender-row__name">{method.label}</span>
                          </div>
                          <div className="cafe-tender-row__figures">
                            <div className="cafe-tender-row__amount">₹{method.amount.toLocaleString()}</div>
                            <span className="cafe-tender-row__pct">{method.percent.toFixed(1)}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Bottom Card: Top Selling Items Table */}
          <div className="cafe-analytics-panel reports-topitems-panel">
            <div className="cafe-analytics-panel__header">
              <div className="cafe-analytics-panel__title-wrap">
                <Coffee size={18} color="#C18553" />
                <div>
                  <h3 className="cafe-analytics-panel__title">{dict.reports.topSellingItems}</h3>
                  <p className="cafe-analytics-panel__subtitle">Highest ordered menu items during this period</p>
                </div>
              </div>
              <button onClick={() => setActiveTab('Items')} style={styles.linkButton}>
                View All Items <ChevronRight size={14} />
              </button>
            </div>

            <CafeTable
              data={topSellingItems}
              minWidth="600px"
              className="reports-topitems-table"
              keyExtractor={(item) => item.name}
              columns={[
                {
                  header: '#',
                  width: '56px',
                  render: (_, idx) => {
                    const rankClass =
                      idx === 0
                        ? 'reports-topitem-rank--1'
                        : idx === 1
                        ? 'reports-topitem-rank--2'
                        : idx === 2
                        ? 'reports-topitem-rank--3'
                        : 'reports-topitem-rank--other';
                    return <span className={`reports-topitem-rank ${rankClass}`}>#{idx + 1}</span>;
                  },
                },
                {
                  header: 'Menu Item',
                  accessor: 'name',
                  sortable: true,
                  render: (item) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Coffee size={16} color="#C18553" />
                      <span style={{ fontWeight: 650 }}>{item.name}</span>
                    </div>
                  ),
                },
                {
                  header: 'Category',
                  accessor: 'category',
                  sortable: true,
                  render: (item) => <span style={styles.categoryBadge}>{item.category}</span>,
                },
                {
                  header: 'Units Sold',
                  accessor: 'quantity',
                  align: 'left',
                  sortable: true,
                  render: (item) => {
                    const maxUnits = topSellingItems[0]?.quantity || 1;
                    const percent = Math.min(100, Math.round((item.quantity / maxUnits) * 100));
                    return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '120px' }}>
                        <span style={{ fontWeight: 700, minWidth: '24px' }}>{item.quantity}</span>
                        <div className="reports-topitem-track" style={{ flex: 1, maxWidth: '80px' }}>
                          <div
                            className="reports-topitem-fill"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  },
                },
                {
                  header: 'Revenue',
                  accessor: 'revenue',
                  align: 'right',
                  sortable: true,
                  render: (item) => <span style={{ fontWeight: 750, color: '#16A34A' }}>{formatMoney(item.revenue)}</span>,
                },
              ]}
              emptyState={{
                icon: <ShoppingBag size={24} />,
                title: `No items sold yet in ${filterRange.label}`,
                description: 'Sales of menu items will be tracked automatically here.',
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 2: SALES */}
      {activeTab === 'Sales' && (
        <div style={styles.tabContentStack}>
          {/* Order Types Cards */}
          <div style={styles.salesTypeGrid}>
            {salesByOrderType.map((st) => (
              <div key={st.type} style={styles.salesTypeCard} className="reports-sales-card cafe-reports-type-card animate-fade-slide-up">
                <div style={styles.salesTypeHeader}>
                  <div style={styles.salesTypeBadge}>
                    <span style={{ ...styles.legendDot, backgroundColor: st.color }} />
                    <span style={{ fontWeight: '700', color: '#111827' }}>{st.type}</span>
                  </div>
                  <span style={styles.salesTypePct}>{st.percentage}%</span>
                </div>
                <div style={styles.salesTypeValue}>{formatMoney(st.amount)}</div>
                <div style={styles.salesTypeSub}>
                  {st.orders} {st.orders === 1 ? 'order' : 'orders'}
                </div>
                <div style={styles.progressTrack}>
                  <div
                    style={{
                      ...styles.progressBar,
                      width: `${st.percentage}%`,
                      backgroundColor: st.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Sales Trend Details */}
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <div>
                <h3 style={styles.cardTitle}>Sales Trend Breakdown</h3>
                <p style={styles.cardSubtitle}>
                  Order volume distribution for {filterRange.label}
                </p>
              </div>
              <div style={styles.trendLegend}>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: 'var(--primary, #C18553)' }} />
                  <span>Dine-In</span>
                </div>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: 'var(--primary, #C18553)' }} />
                  <span>Takeaway</span>
                </div>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: '#C59B27' }} />
                  <span>Delivery</span>
                </div>
              </div>
            </div>

            {salesTrendData.every((b) => b.total === 0) ? (
              <div style={styles.emptyState}>
                <Coffee size={36} color="#D1D5DB" />
                <p style={styles.emptyStateText}>No sales recorded in {filterRange.label}</p>
              </div>
            ) : (
              <div style={styles.barChartContainer}>
                <div style={styles.barsFlex}>
                  {salesTrendData.map((bar, idx) => {
                    const totalBarHeight =
                      bar.total > 0 ? Math.max(Math.round((bar.total / maxTrendValue) * 140), 12) : 4;
                    const dineInH =
                      bar.total > 0 ? Math.round((bar.dineIn / bar.total) * totalBarHeight) : 0;
                    const takeawayH =
                      bar.total > 0 ? Math.round((bar.takeaway / bar.total) * totalBarHeight) : 0;
                    const deliveryH = totalBarHeight - (dineInH + takeawayH);

                    return (
                      <div key={idx} style={styles.barCol}>
                        <div style={styles.barValText}>
                          {bar.total > 0 ? formatMoney(bar.total) : ''}
                        </div>
                        <div style={styles.barColumnTrack}>
                          {bar.total > 0 ? (
                            <div style={{ ...styles.stackedBar, height: `${totalBarHeight}px` }}>
                              {deliveryH > 0 && (
                                <div
                                  style={{ height: `${deliveryH}px`, backgroundColor: '#C59B27' }}
                                />
                              )}
                              {takeawayH > 0 && (
                                <div
                                  style={{ height: `${takeawayH}px`, backgroundColor: 'var(--primary, #C18553)' }}
                                />
                              )}
                              {dineInH > 0 && (
                                <div
                                  style={{ height: `${dineInH}px`, backgroundColor: 'var(--primary, #C18553)' }}
                                />
                              )}
                            </div>
                          ) : (
                            <div style={styles.zeroBar} />
                          )}
                        </div>
                        <div style={styles.barXLabel}>{bar.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Orders Log Table */}
          <div style={styles.card}>
            <div style={styles.cardHeaderFlex}>
              <div>
                <h3 style={styles.cardTitle}>Sales Order Log</h3>
                <p style={styles.cardSubtitle}>
                  {nonCancelledOrders.length} orders recorded in {filterRange.label}
                </p>
              </div>
            </div>

            <CafeTable
              data={nonCancelledOrders}
              minWidth="800px"
              keyExtractor={(ord) => ord.id}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50],
                showSummary: true,
                showPageSizeSelect: true,
              }}
              columns={[
                {
                  header: 'Order #',
                  accessor: 'orderNumber',
                  sortable: true,
                  render: (ord) => <span style={{ fontWeight: 750, color: '#0F172A' }}>{ord.orderNumber}</span>,
                },
                {
                  header: 'Time',
                  accessor: 'createdAt',
                  sortable: true,
                  render: (ord) => <span style={styles.tdMuted}>{formatDate(ord.createdAt)}</span>,
                },
                {
                  header: 'Type',
                  accessor: 'orderType',
                  sortable: true,
                  render: (ord) => {
                    const t = ord.orderType || 'DINE_IN';
                    return (
                      <span
                        style={{
                          ...styles.typeTag,
                          backgroundColor:
                            t === 'TAKEAWAY' ? '#FEF3C7' : t === 'DELIVERY' ? '#FFEDD5' : '#E0E7FF',
                          color:
                            t === 'TAKEAWAY' ? '#92400E' : t === 'DELIVERY' ? '#9A3412' : '#3730A3',
                        }}
                      >
                        {t}
                      </span>
                    );
                  },
                },
                {
                  header: 'Customer / Table',
                  render: (ord) => <span>{ord.customerName || (ord.tableNumber ? `Table ${ord.tableNumber}` : 'Customer')}</span>,
                },
                {
                  header: 'Items',
                  align: 'center',
                  render: (ord) => {
                    const itemCount = (ord.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
                    return <span style={{ fontWeight: 600 }}>{itemCount}</span>;
                  },
                },
                {
                  header: 'Status',
                  accessor: 'status',
                  sortable: true,
                  render: (ord) => {
                    const isDone = ['COMPLETED', 'PAID'].includes(ord.status);
                    return (
                      <span
                        style={{
                          ...styles.statusBadge,
                          backgroundColor: isDone ? '#DCFCE7' : '#FEF3C7',
                          color: isDone ? '#15803D' : '#B45309',
                        }}
                      >
                        {ord.status}
                      </span>
                    );
                  },
                },
                {
                  header: 'Total',
                  accessor: 'totalAmount',
                  align: 'right',
                  sortable: true,
                  render: (ord) => <span style={{ fontWeight: 750, color: '#16A34A' }}>{formatMoney(ord.totalAmount)}</span>,
                },
              ]}
              emptyState={{
                icon: <Receipt size={24} />,
                title: 'No orders found for this period',
                description: 'Completed orders for the selected time filter will show here.',
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENTS */}
      {activeTab === 'Payments' && (
        <div style={styles.tabContentStack}>
          {/* Method Cards */}
          <div style={styles.salesTypeGrid}>
            {paymentBreakdown.allMethods.map((m) => (
              <div key={m.method} style={styles.salesTypeCard} className="reports-method-card cafe-reports-type-card animate-fade-slide-up">
                <div style={styles.salesTypeHeader}>
                  <div style={styles.salesTypeBadge}>
                    <span style={{ ...styles.legendDot, backgroundColor: m.color }} />
                    <span style={{ fontWeight: '700', color: '#111827' }}>{m.label}</span>
                  </div>
                  <span style={styles.salesTypePct}>{m.percentage}%</span>
                </div>
                <div style={styles.salesTypeValue}>{formatMoney(m.amount)}</div>
                <div style={styles.salesTypeSub}>
                  {m.count} {m.count === 1 ? 'transaction' : 'transactions'}
                </div>
                <div style={styles.progressTrack}>
                  <div
                    style={{
                      ...styles.progressBar,
                      width: `${m.percentage}%`,
                      backgroundColor: m.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Payment Transactions Log */}
          <div style={styles.card}>
            <div style={styles.cardHeaderFlex}>
              <div>
                <h3 style={styles.cardTitle}>Payment Transactions Log</h3>
                <p style={styles.cardSubtitle}>
                  All payment transactions collected during {filterRange.label}
                </p>
              </div>
              <span style={styles.badgeSuccess}>
                Total Collected: {formatMoney(paymentBreakdown.totalCollected)}
              </span>
            </div>

            <CafeTable<CafePayment>
              data={filteredPayments}
              minWidth="800px"
              keyExtractor={(p) => p.id}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage="No payment transactions found for this period"
              emptyIcon={<CreditCard size={36} color="#9CA3AF" />}
              columns={[
                {
                  key: 'paymentId',
                  header: 'Payment ID',
                  render: (p) => (
                    <span style={{ fontWeight: 700, color: '#111827' }}>
                      {p.paymentId || p.id}
                    </span>
                  ),
                },
                {
                  key: 'bill',
                  header: 'Bill / Order',
                  render: (p) => p.billNumber || p.orderNumber || (p.orderId ? `ORD-${p.orderId}` : '—'),
                },
                {
                  key: 'time',
                  header: 'Time',
                  render: (p) => <span style={{ color: '#6B7280' }}>{formatDate(p.createdAt || p.completedAt)}</span>,
                },
                {
                  key: 'method',
                  header: 'Method',
                  render: (p) => (
                    <CafeBadge
                      variant={
                        p.paymentMethod === 'UPI'
                          ? 'purple'
                          : p.paymentMethod === 'CASH'
                          ? 'success'
                          : p.paymentMethod === 'CARD'
                          ? 'info'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {p.paymentMethod}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'ref',
                  header: 'Ref #',
                  render: (p) => <span style={{ color: '#6B7280' }}>{p.transactionRef || '—'}</span>,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (p) => (
                    <CafeBadge variant={p.status === 'SUCCESS' ? 'success' : 'error'} size="sm">
                      {p.status}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'amount',
                  header: 'Amount',
                  align: 'right',
                  render: (p) => (
                    <span style={{ fontWeight: 700, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(p.amount)}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 4: ITEMS */}
      {activeTab === 'Items' && (
        <div style={styles.tabContentStack}>
          {/* Header Controls for Items */}
          <div style={styles.cardHeaderFlex}>
            <CafeSearchBar
              placeholder="Search sold items or category..."
              value={itemSearchQuery}
              onChange={setItemSearchQuery}
              maxWidth="320px"
            />

            <button onClick={handleNavigateToMenu} style={styles.menuNavBtn}>
              <UtensilsCrossed size={16} />
              <span>Go to Menu & POS</span>
            </button>
          </div>

          {/* All Items Sold Table */}
          <div style={styles.card}>
            <div style={styles.cardHeaderFlex}>
              <div>
                <h3 style={styles.cardTitle}>Item Sales Analytics</h3>
                <p style={styles.cardSubtitle}>
                  {filteredItemRows.length} items sold across {filterRange.label}
                </p>
              </div>
              <span style={styles.badgeSuccess}>
                Total Units Sold: {totalItemsSold}
              </span>
            </div>

            <CafeTable<SoldItemSummary>
              data={filteredItemRows}
              minWidth="750px"
              keyExtractor={(it) => it.name}
              pagination={{
                pageSize: 15,
                pageSizeOptions: [10, 15, 25, 50, 100],
              }}
              emptyMessage={itemSearchQuery ? 'No matching items found' : 'No items sold during this period'}
              emptyIcon={<ShoppingBag size={36} color="#9CA3AF" />}
              columns={[
                {
                  key: 'rank',
                  header: '#',
                  width: '50px',
                  align: 'center',
                  render: (_it, idx) => <span style={{ fontWeight: 600, color: '#6B7280' }}>{idx + 1}</span>,
                },
                {
                  key: 'name',
                  header: 'Item Name',
                  render: (it) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: '#111827' }}>
                      <Coffee size={16} color="#C18553" />
                      <span>{it.name}</span>
                    </div>
                  ),
                },
                {
                  key: 'category',
                  header: 'Category',
                  render: (it) => (
                    <CafeBadge variant="neutral" size="sm">
                      {it.category}
                    </CafeBadge>
                  ),
                },
                {
                  key: 'avgUnitPrice',
                  header: 'Avg Price',
                  align: 'right',
                  render: (it) => (
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(it.avgUnitPrice)}
                    </span>
                  ),
                },
                {
                  key: 'quantity',
                  header: 'Qty Sold',
                  align: 'center',
                  render: (it) => (
                    <span style={{ fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>
                      {it.quantity}
                    </span>
                  ),
                },
                {
                  key: 'revenue',
                  header: 'Revenue',
                  align: 'right',
                  render: (it) => (
                    <span style={{ fontWeight: 700, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(it.revenue)}
                    </span>
                  ),
                },
                {
                  key: 'share',
                  header: 'Share',
                  width: '120px',
                  render: (it) => {
                    const sharePct = totalRevenue > 0 ? Math.round((it.revenue / totalRevenue) * 100) : 0;
                    return (
                      <div style={styles.shareFlex}>
                        <div style={styles.miniTrack}>
                          <div
                            style={{
                              ...styles.miniBar,
                              width: `${Math.min(sharePct * 2, 100)}%`,
                            }}
                          />
                        </div>
                        <span style={styles.shareText}>{sharePct}%</span>
                      </div>
                    );
                  },
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 5: GST REPORTS SUITE */}
      {activeTab === 'GST Reports' && (
        <div style={styles.tabContentStack}>
          <CafeGstReportsSection businessId={businessId} settings={settings || undefined} />
        </div>
      )}

      {/* Footer Info Banner */}
      <div style={styles.footerBar}>
        <div style={styles.footerNotice}>
          <CheckCircle size={18} color="#16A34A" />
          <span>
            Connected to Live POS & Billing. All figures reflect verified orders and payments.
          </span>
        </div>
        <div style={styles.lastSyncText}>
          Last sync: {lastRefreshedAt.toLocaleTimeString()}
        </div>
      </div>
    </div>

    {/* Executive Report Preview & PDF Export Modal */}
    {isReportModalOpen && createPortal(
      <div
        className="report-modal-overlay printable-content"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 999999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          boxSizing: 'border-box',
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setIsReportModalOpen(false);
        }}
      >
        <style>{`
          @media print {
            body {
              background-color: #FFFFFF !important;
              margin: 0 !important;
              padding: 0 !important;
              color: #111827 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body > *:not(.report-modal-overlay) {
              display: none !important;
            }
            .report-modal-overlay,
            .report-modal-overlay * {
              visibility: visible !important;
            }
            .report-modal-overlay {
              position: static !important;
              background: transparent !important;
              padding: 0 !important;
              display: block !important;
              inset: auto !important;
              width: 100% !important;
              height: auto !important;
              min-height: 100% !important;
              box-shadow: none !important;
              border: none !important;
            }
            .report-modal-shell {
              position: static !important;
              display: block !important;
              max-width: 100% !important;
              width: 100% !important;
              height: auto !important;
              max-height: none !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              background: #FFFFFF !important;
              overflow: visible !important;
            }
            .report-document-body {
              position: static !important;
              display: block !important;
              width: 100% !important;
              height: auto !important;
              max-height: none !important;
              overflow: visible !important;
              background: #FFFFFF !important;
              padding: 0 !important;
              margin: 0 !important;
            }
            .report-paper-sheet {
              position: static !important;
              max-width: 100% !important;
              width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              background: #FFFFFF !important;
            }
            .report-modal-header,
            .report-modal-footer,
            .no-print {
              display: none !important;
              visibility: hidden !important;
            }
            .page-break-avoid {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            @page {
              size: A4 portrait;
              margin: 8mm 10mm;
            }
          }
        `}</style>

        <div
          className="report-modal-shell animate-fade-in"
          style={{
            backgroundColor: '#F8FAFC',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '1000px',
            height: '92vh',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45)',
            border: '1px solid #E2E8F0',
            position: 'relative',
            zIndex: 1000000,
          }}
        >
          {/* Modal Screen-Only Control Toolbar */}
          <div
            className="report-modal-header"
            style={{
              backgroundColor: '#3E1D0E',
              color: '#FFFFFF',
              padding: '14px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  padding: '6px',
                  borderRadius: '8px',
                  display: 'flex',
                }}
              >
                <FileText size={20} color="#F3B178" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      backgroundColor: '#F3B178',
                      color: '#3E1D0E',
                      padding: '2px 6px',
                      borderRadius: '4px',
                    }}
                  >
                    Executive Audit Preview
                  </span>
                  <span style={{ fontSize: '12px', color: '#E2E8F0', fontWeight: 500 }}>
                    Scope: <strong>{filterRange.label}</strong>
                  </span>
                </div>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '15px', fontWeight: 700, color: '#FFFFFF' }}>
                  {settings?.restaurantName || 'Cafe & Bistro'} — Performance & Financial Audit
                </h3>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                onClick={handleDownloadCSV}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                title="Download full dataset in CSV format"
              >
                <FileSpreadsheet size={15} color="#A7F3D0" />
                <span>Download CSV</span>
              </button>

              <button
                onClick={handlePrintReport}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#E07A5F',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(224, 122, 95, 0.35)',
                  transition: 'all 0.15s ease',
                }}
                title="Print or Save official PDF document"
              >
                <Printer size={15} />
                <span>Print / Save as PDF</span>
              </button>

              <button
                onClick={() => setIsReportModalOpen(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'transparent',
                  color: '#D1D5DB',
                  cursor: 'pointer',
                }}
                title="Close preview"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Modal Body: A4 Document Sheet with Paper Container */}
          <div
            className="report-document-body report-print-target"
            style={{
              flex: 1,
              overflowY: 'auto',
              backgroundColor: '#F1F5F9',
              padding: '24px 20px',
            }}
          >
            {/* Paper Sheet View */}
            <div
              className="report-paper-sheet printable-content"
              style={{
                maxWidth: '860px',
                margin: '0 auto',
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #E2E8F0',
                padding: '36px 40px',
                fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                color: '#1E293B',
              }}
            >
              {/* 1. Official Document Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  borderBottom: '2px solid var(--primary, #C18553)',
                  paddingBottom: '20px',
                  marginBottom: '24px',
                  gap: '24px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <Coffee size={24} color="#C18553" />
                    <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--text-primary, #332218)' }}>
                      {settings?.restaurantName || 'Cafe & Bistro'}
                    </h1>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.5' }}>
                    <div>{settings?.address || 'Cafe Premises & Dining Floor'}</div>
                    {settings?.phone && <div>Phone: {settings.phone}</div>}
                    {settings?.email && <div>Email: {settings.email}</div>}
                    {settings?.gstNumber && (
                      <div style={{ fontWeight: 600, color: '#475569', marginTop: '2px' }}>
                        GSTIN: {settings.gstNumber}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      display: 'inline-block',
                      backgroundColor: '#FAF9F7',
                      border: '1px solid #E8E5DF',
                      color: 'var(--primary, #C18553)',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      marginBottom: '6px',
                    }}
                  >
                    SALES & REVENUE AUDIT
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>
                    Period: {filterRange.label}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                    Generated: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} at {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px', fontFamily: 'monospace' }}>
                    REF: CAFE-RPT-{filterRange.label.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}-{nonCancelledOrders.length}TX
                  </div>
                </div>
              </div>

              {/* 2. Executive Financial Highlights (KPIs) */}
              <div style={{ marginBottom: '28px' }}>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--primary, #C18553)',
                    marginBottom: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>1. Executive Financial Highlights</span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Total Net Revenue</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#16A34A', marginTop: '4px' }}>
                      {formatMoney(totalRevenue)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>
                      Payment settled
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Orders Count</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
                      {totalOrdersCount}
                    </div>
                    <div style={{ fontSize: '10px', color: '#64748B', marginTop: '2px' }}>
                      {completedOrdersCount} completed / paid
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Average Order Value</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#C18553', marginTop: '4px' }}>
                      {formatMoney(averageOrderValue)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>Per settled bill</div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Tax / GST Collected</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#7C3AED', marginTop: '4px' }}>
                      {formatMoney(totalTaxCollected)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>
                      {totalItemsSold} items sold
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Payment Tenders & Channel Breakdown (Two Columns) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '20px',
                  marginBottom: '28px',
                }}
                className="page-break-avoid"
              >
                {/* Payment Methods Table */}
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      padding: '12px 16px',
                      borderBottom: '1px solid #E2E8F0',
                      fontSize: '0.9rem',
                      fontWeight: 750,
                      color: '#1E293B',
                    }}
                  >
                    2. Payment Tender Reconciliation
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#334155' }}>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Tender Method</th>
                        <th style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Count</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Amount</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentBreakdown.list.map((p, idx) => (
                        <tr
                          key={p.method}
                          style={{
                            borderBottom: idx === paymentBreakdown.list.length - 1 ? 'none' : '1px solid #F1F5F9',
                          }}
                        >
                          <td style={{ padding: '11px 14px', fontWeight: 650, color: '#1E293B' }}>{p.label}</td>
                          <td style={{ textAlign: 'center', padding: '11px 14px', color: '#64748B' }}>{p.count}</td>
                          <td style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
                            {formatMoney(p.amount)}
                          </td>
                          <td style={{ textAlign: 'right', padding: '11px 14px', color: '#64748B', fontWeight: 600 }}>{p.percentage}%</td>
                        </tr>
                      ))}
                      <tr style={{ backgroundColor: '#F8FAFC', borderTop: '2px solid #E2E8F0', fontWeight: 750 }}>
                        <td style={{ padding: '12px 14px', color: '#0F172A' }}>Total Collected</td>
                        <td style={{ textAlign: 'center', padding: '12px 14px', color: '#0F172A' }}>
                          {paymentBreakdown.list.reduce((sum, p) => sum + p.count, 0)}
                        </td>
                        <td style={{ textAlign: 'right', padding: '12px 14px', color: '#15803D', fontVariantNumeric: 'tabular-nums', fontWeight: 800 }}>
                          {formatMoney(paymentBreakdown.totalCollected)}
                        </td>
                        <td style={{ textAlign: 'right', padding: '12px 14px', color: '#0F172A' }}>100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Channel Breakdown Table */}
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      padding: '12px 16px',
                      borderBottom: '1px solid #E2E8F0',
                      fontSize: '0.9rem',
                      fontWeight: 750,
                      color: '#1E293B',
                    }}
                  >
                    3. Dining Channels & Fulfillment
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#334155' }}>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Channel</th>
                        <th style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Orders</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Revenue</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesByOrderType.map((s, idx) => (
                        <tr
                          key={s.type}
                          style={{
                            borderBottom: idx === salesByOrderType.length - 1 ? 'none' : '1px solid #F1F5F9',
                          }}
                        >
                          <td style={{ padding: '8px 12px', fontWeight: 600, color: '#1E293B' }}>{s.type}</td>
                          <td style={{ textAlign: 'center', padding: '8px 12px', color: '#64748B' }}>{s.orders}</td>
                          <td style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 600, color: '#0F172A' }}>
                            {formatMoney(s.amount)}
                          </td>
                          <td style={{ textAlign: 'right', padding: '8px 12px', color: '#64748B' }}>{s.percentage}%</td>
                        </tr>
                      ))}
                      <tr style={{ backgroundColor: '#F8FAFC', borderTop: '2px solid #E2E8F0', fontWeight: 700 }}>
                        <td style={{ padding: '8px 12px', color: '#0F172A' }}>All Channels</td>
                        <td style={{ textAlign: 'center', padding: '8px 12px', color: '#0F172A' }}>
                          {salesByOrderType.reduce((sum, s) => sum + s.orders, 0)}
                        </td>
                        <td style={{ textAlign: 'right', padding: '8px 12px', color: '#16A34A' }}>
                          {formatMoney(salesByOrderType.reduce((sum, s) => sum + s.amount, 0))}
                        </td>
                        <td style={{ textAlign: 'right', padding: '8px 12px', color: '#0F172A' }}>100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. Top Selling Menu Items */}
              <div style={{ marginBottom: '28px' }} className="page-break-avoid">
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--primary, #C18553)',
                    marginBottom: '10px',
                  }}
                >
                  4. Top Selling Menu Items (Ranked by Volume)
                </div>
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#334155' }}>
                        <th style={{ textAlign: 'center', width: '48px', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>#</th>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Item Name</th>
                        <th style={{ textAlign: 'left', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Category</th>
                        <th style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Quantity Sold</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Avg Unit Price</th>
                        <th style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 700, fontSize: '0.85rem' }}>Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemsSoldSummary.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#94A3B8' }}>
                            No items recorded for this period
                          </td>
                        </tr>
                      ) : (
                        itemsSoldSummary.slice(0, 10).map((it, idx) => (
                          <tr
                            key={it.name}
                            style={{
                              borderBottom: idx === Math.min(itemsSoldSummary.length, 10) - 1 ? 'none' : '1px solid #F1F5F9',
                            }}
                          >
                            <td style={{ textAlign: 'center', padding: '11px 14px', color: '#94A3B8', fontWeight: 700 }}>
                              {idx + 1}
                            </td>
                            <td style={{ padding: '11px 14px', fontWeight: 650, color: '#0F172A' }}>{it.name}</td>
                            <td style={{ padding: '11px 14px', color: '#475569' }}>
                              <span
                                style={{
                                  backgroundColor: '#F1F5F9',
                                  padding: '4px 10px',
                                  borderRadius: '999px',
                                  fontSize: '0.8rem',
                                  fontWeight: 650,
                                }}
                              >
                                {it.category}
                              </span>
                            </td>
                            <td style={{ textAlign: 'center', padding: '11px 14px', fontWeight: 700, color: '#0F172A' }}>
                              {it.quantity}
                            </td>
                            <td style={{ textAlign: 'right', padding: '11px 14px', color: '#475569' }}>
                              {formatMoney(it.avgUnitPrice)}
                            </td>
                            <td style={{ textAlign: 'right', padding: '11px 14px', fontWeight: 750, color: '#16A34A', fontVariantNumeric: 'tabular-nums' }}>
                              {formatMoney(it.revenue)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 5. Detailed Orders & Transactions Log */}
              <div style={{ marginBottom: '28px' }} className="page-break-avoid">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '10px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--primary, #C18553)',
                    }}
                  >
                    5. Verified Transactions Ledger
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>
                    Showing latest {Math.min(nonCancelledOrders.length, 15)} of {nonCancelledOrders.length} transactions
                  </div>
                </div>
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FAF7F2', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Order #</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Date & Time</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Type</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Table / Customer</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Items</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Amount</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', fontWeight: 700, fontSize: '0.84rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {nonCancelledOrders.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '16px', color: '#94A3B8' }}>
                            No orders recorded for this period
                          </td>
                        </tr>
                      ) : (
                        nonCancelledOrders.slice(0, 15).map((o, idx) => {
                          const isPaid = ['COMPLETED', 'PAID'].includes(o.status);
                          return (
                            <tr
                              key={o.id || o.orderNumber}
                              style={{
                                borderBottom: idx === Math.min(nonCancelledOrders.length, 15) - 1 ? 'none' : '1px solid #F1F5F9',
                              }}
                            >
                              <td style={{ padding: '10px 12px', fontWeight: 700, color: '#3E1D0E' }}>
                                {o.orderNumber}
                              </td>
                              <td style={{ padding: '10px 12px', color: '#64748B' }}>
                                {formatDate(o.createdAt)}
                              </td>
                              <td style={{ padding: '10px 12px', color: '#475569' }}>
                                {o.orderType}
                              </td>
                              <td style={{ padding: '10px 12px', color: '#1E293B' }}>
                                {o.tableNumber ? `Table ${o.tableNumber}` : o.customerName || 'Walk-in'}
                              </td>
                              <td style={{ textAlign: 'center', padding: '10px 12px', color: '#64748B' }}>
                                {o.items?.length || 0}
                              </td>
                              <td style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, color: '#0F172A' }}>
                                {formatMoney(o.totalAmount)}
                              </td>
                              <td style={{ textAlign: 'center', padding: '10px 12px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '3px 9px',
                                    borderRadius: '12px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    backgroundColor: isPaid ? '#DCFCE7' : '#FEF3C7',
                                    color: isPaid ? '#166534' : '#B45309',
                                  }}
                                >
                                  {isPaid ? 'PAID' : o.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                {nonCancelledOrders.length > 15 && (
                  <div style={{ textAlign: 'right', fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                    * Complete {nonCancelledOrders.length} transaction entries are included in the downloadable CSV.
                  </div>
                )}
              </div>

              {/* 6. Certification & Sign-off Block */}
              <div
                style={{
                  borderTop: '2px solid #E2E8F0',
                  paddingTop: '20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: '24px',
                }}
                className="page-break-avoid"
              >
                <div style={{ maxWidth: '420px', fontSize: '11px', color: '#64748B', lineHeight: '1.6' }}>
                  <div style={{ fontWeight: 600, color: '#334155', marginBottom: '2px' }}>
                    Certification of Performance
                  </div>
                  <div>
                    This document is a certified executive audit report produced by the Cafe Management & POS Engine.
                    All monetary figures reflect verified completed transactions and tender settlements in INR (₹).
                  </div>
                </div>

                <div style={{ textAlign: 'right', minWidth: '220px' }}>
                  <div style={{ borderBottom: '1px solid #94A3B8', width: '180px', marginLeft: 'auto', marginBottom: '6px' }} />
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A' }}>Authorized Signatory</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Store Manager / Auditor</div>
                  <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px' }}>
                    Date: {new Date().toLocaleDateString('en-IN')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Modal Screen-Only Footer */}
          <div
            className="report-modal-footer"
            style={{
              backgroundColor: '#FFFFFF',
              borderTop: '1px solid #E2E8F0',
              padding: '12px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ fontSize: '12px', color: '#64748B' }}>
              Displaying <strong>{filterRange.label}</strong> • {nonCancelledOrders.length} verified orders • Net Revenue: <strong style={{ color: '#16A34A' }}>{formatMoney(totalRevenue)}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                onClick={() => setIsReportModalOpen(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close Preview
              </button>

              <button
                onClick={handleDownloadCSV}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #10B981',
                  backgroundColor: '#ECFDF5',
                  color: '#065F46',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <FileSpreadsheet size={15} color="#059669" />
                <span>Download CSV</span>
              </button>

              <button
                onClick={handlePrintReport}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--primary, #C18553)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(9, 51, 29, 0.25)',
                }}
              >
                <Printer size={15} />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    )}
    </div>
  );
};

// Inline CSS Styles tailored to the warm Cafe theme
const styles: { [key: string]: React.CSSProperties } = {
  pageContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--space-4, 16px)',
    width: '100%',
    maxWidth: '100%',
    boxSizing: 'border-box',
    fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    color: 'var(--text-primary, #332218)',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '16px',
  },
  headerTitleFlex: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  mainTitle: {
    fontSize: '26px',
    fontWeight: '800',
    color: 'var(--text-primary, #332218)',
    margin: 0,
    letterSpacing: '-0.5px',
  },
  liveIndicator: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#ECFDF5',
    color: 'var(--primary, #C18553)',
    padding: '3px 9px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '700',
  },
  liveDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary, #C18553)',
  },
  subTitle: {
    fontSize: '13px',
    color: '#64748B',
    margin: '4px 0 0 0',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  dateFilterWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E8E5DF',
    padding: '7px 12px',
    borderRadius: '8px',
  },
  dateSelect: {
    border: 'none',
    outline: 'none',
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-primary, #332218)',
    backgroundColor: 'transparent',
    cursor: 'pointer',
  },
  customDateBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E8E5DF',
    padding: '6px 10px',
    borderRadius: '8px',
  },
  dateInput: {
    border: 'none',
    outline: 'none',
    fontSize: '12px',
    color: 'var(--text-primary, #332218)',
    cursor: 'pointer',
    backgroundColor: 'transparent',
  },
  iconBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E8E5DF',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  exportBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary, #C18553)',
    color: '#FFFFFF',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px',
    marginBottom: '20px',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '18px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    border: '1px solid #E8E5DF',
    boxShadow: '0 2px 8px rgba(23,16,68,0.03)',
  },
  kpiIconWrapper: {
    padding: '12px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    fontSize: '12px',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  kpiValue: {
    fontSize: '22px',
    fontWeight: '800',
    color: 'var(--text-primary, #332218)',
    marginTop: '2px',
    letterSpacing: '-0.5px',
  },
  kpiSub: {
    fontSize: '11px',
    color: '#64748B',
    marginTop: '2px',
  },
  tabsContainer: {
    display: 'flex',
    backgroundColor: '#FFFFFF',
    padding: '4px',
    borderRadius: '10px',
    border: '1px solid #E8E5DF',
    gap: '4px',
    marginBottom: '20px',
    overflowX: 'auto',
  },
  tabButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px 18px',
    fontSize: '13px',
    fontWeight: '700',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s ease',
  },
  activeTabButton: {
    backgroundColor: 'var(--primary, #C18553)',
    color: '#FFFFFF',
    boxShadow: '0 2px 6px rgba(9, 51, 29, 0.25)',
  },
  inactiveTabButton: {
    backgroundColor: 'transparent',
    color: 'var(--text-primary, #332218)',
  },
  tabContentStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  twoColumnGrid: {
    display: 'grid',
    gridTemplateColumns: '1.6fr 1.2fr',
    gap: '20px',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '20px',
    border: '1px solid #E8E5DF',
    boxShadow: '0 2px 8px rgba(23,16,68,0.02)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  cardHeaderFlex: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  cardTitle: {
    fontSize: '16px',
    fontWeight: '800',
    color: 'var(--text-primary, #332218)',
    margin: 0,
  },
  cardSubtitle: {
    fontSize: '12px',
    color: '#64748B',
    margin: '3px 0 0 0',
  },
  trendLegend: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '12px',
    color: '#4B5563',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  legendDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  barChartContainer: {
    paddingTop: '20px',
    borderBottom: '1px solid #E5E7EB',
  },
  barsFlex: {
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: '180px',
    paddingBottom: '8px',
  },
  barCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    flex: 1,
    maxWidth: '64px',
  },
  barValText: {
    fontSize: '10px',
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: '6px',
    whiteSpace: 'nowrap',
  },
  barColumnTrack: {
    height: '140px',
    display: 'flex',
    alignItems: 'flex-end',
    width: '24px',
  },
  stackedBar: {
    width: '100%',
    borderRadius: '4px 4px 0 0',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  zeroBar: {
    width: '100%',
    height: '3px',
    backgroundColor: '#E5E7EB',
    borderRadius: '2px',
  },
  barXLabel: {
    fontSize: '11px',
    color: '#6B7280',
    marginTop: '8px',
    textAlign: 'center',
    whiteSpace: 'nowrap',
  },
  donutRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px',
    paddingTop: '8px',
    flexWrap: 'wrap',
  },
  donutSvgWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '150px',
    height: '150px',
  },
  donutCenter: {
    position: 'absolute',
    textAlign: 'center',
  },
  donutCenterValue: {
    fontSize: '15px',
    fontWeight: '800',
    color: '#111827',
  },
  donutCenterLabel: {
    fontSize: '11px',
    color: '#6B7280',
  },
  paymentList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    flex: 1,
    minWidth: '160px',
  },
  paymentRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
    padding: '6px 10px',
    backgroundColor: '#F9FAFB',
    borderRadius: '6px',
  },
  paymentLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  dot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  paymentName: {
    color: '#374151',
    fontWeight: '500',
  },
  paymentRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  paymentAmount: {
    fontWeight: '700',
    color: '#111827',
  },
  paymentPct: {
    fontSize: '11px',
    color: '#6B7280',
    fontWeight: '600',
  },
  linkButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: 'none',
    border: 'none',
    color: 'var(--primary, #C18553)',
    fontWeight: '750',
    fontSize: '0.86rem',
    cursor: 'pointer',
    padding: 0,
  },
  tableResponsive: {
    overflowX: 'auto',
    WebkitOverflowScrolling: 'touch',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.96rem',
    minWidth: '780px',
  },
  theadRow: {
    borderBottom: '2px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  th: {
    textAlign: 'left',
    padding: '14px 16px',
    fontSize: '0.92rem',
    fontWeight: '750',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    whiteSpace: 'nowrap',
  },
  tbodyRow: {
    borderBottom: '1px solid #F1F5F9',
    transition: 'background-color 0.15s ease',
  },
  td: {
    padding: '15px 16px',
    color: 'var(--text-primary, #332218)',
    verticalAlign: 'middle',
    fontSize: '0.96rem',
  },
  tdMuted: {
    padding: '15px 16px',
    color: '#475569',
    fontSize: '0.94rem',
    fontWeight: '500',
    verticalAlign: 'middle',
    whiteSpace: 'nowrap',
  },
  tdRank: {
    padding: '15px 16px',
    color: '#94A3B8',
    fontWeight: '750',
    fontSize: '0.95rem',
    verticalAlign: 'middle',
  },
  tdItemName: {
    padding: '15px 16px',
    fontWeight: '750',
    color: 'var(--text-primary, #332218)',
    fontSize: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    verticalAlign: 'middle',
  },
  tdCategory: {
    padding: '15px 16px',
    verticalAlign: 'middle',
  },
  categoryBadge: {
    backgroundColor: '#F1F5F9',
    color: '#334155',
    border: '1px solid #CBD5E1',
    padding: '5px 12px',
    borderRadius: '999px',
    fontSize: '0.85rem',
    fontWeight: '750',
    display: 'inline-block',
    whiteSpace: 'nowrap',
  },
  tdRevenue: {
    padding: '15px 16px',
    fontWeight: '800',
    color: 'var(--primary, #C18553)',
    fontSize: '1.08rem',
    fontVariantNumeric: 'tabular-nums',
    verticalAlign: 'middle',
  },
  salesTypeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px',
  },
  salesTypeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '18px',
    border: '1px solid #E8E5DF',
    boxShadow: '0 2px 8px rgba(23,16,68,0.02)',
  },
  salesTypeHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
  },
  salesTypeBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
  },
  salesTypePct: {
    fontSize: '12px',
    fontWeight: '700',
    color: '#6B7280',
  },
  salesTypeValue: {
    fontSize: '20px',
    fontWeight: '800',
    color: '#111827',
    marginBottom: '2px',
  },
  salesTypeSub: {
    fontSize: '11px',
    color: '#6B7280',
    marginBottom: '10px',
  },
  progressTrack: {
    height: '6px',
    backgroundColor: '#F3F4F6',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  typeTag: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
  },
  badgeSuccess: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '4px 10px',
    backgroundColor: '#DCFCE7',
    color: '#15803D',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #D1D5DB',
    padding: '8px 12px',
    borderRadius: '8px',
    flex: 1,
    maxWidth: '360px',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    fontSize: '13px',
    width: '100%',
  },
  menuNavBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary, #C18553)',
    color: '#FFFFFF',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  shareFlex: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  miniTrack: {
    flex: 1,
    height: '6px',
    backgroundColor: '#F3F4F6',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  miniBar: {
    height: '100%',
    backgroundColor: 'var(--primary, #C18553)',
    borderRadius: '3px',
  },
  shareText: {
    fontSize: '11px',
    color: '#6B7280',
    fontWeight: '600',
    minWidth: '28px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: '13px',
    color: '#6B7280',
    marginTop: '10px',
  },
  footerBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: '14px 20px',
    borderRadius: '10px',
    border: '1px solid #E5E7EB',
    marginTop: '20px',
    flexWrap: 'wrap',
    gap: '10px',
  },
  footerNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: '#4B5563',
  },
  lastSyncText: {
    fontSize: '11px',
    color: '#9CA3AF',
  },
};

>>>>>>> feature/report-analytics-module
export default CafeReports;
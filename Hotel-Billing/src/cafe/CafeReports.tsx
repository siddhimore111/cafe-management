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
  Plus,
  Edit2,
  Trash2,
  Eye,
  ChevronLeft,
  Tag,
  Zap,
  Users,
  Home,
  Wrench,
  Truck,
  Droplets,
  Wifi,
  Megaphone,
  Hash,
  User,
  Mail,
  Send,
} from 'lucide-react';
import { api } from '../services/api';
import { cafeService } from '../services/cafeService';
import { ownerReportService } from '../services/ownerReportService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeOrder, CafePayment, CafeMenuItem, CafeSettingsConfig } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useCafeLanguage } from './useCafeLanguage';
import { CafeGstReportsSection } from './CafeGstReportsSection';
import { exportCafeAuditReportPdf, downloadCsvFile } from '../utils/exportDownloadService';
import { useTenant } from '../hooks/useTenant';
import { CafeStatCard, CafeStatGrid, CafeSearchBar, CafeTable, CafeBadge, CafePageHeader } from './components';
import './CafeReports.css';

export interface CafeExpense {
  id: string; // e.g. "EXP-001"
  numericId?: number;
  date: string; // "YYYY-MM-DD" e.g. "2026-11-02"
  category: string;
  name: string;
  description?: string;
  amount: number;
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
  paidTo?: string;
  notes?: string;
  createdAt?: string;
}

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Electricity',
  'Salary',
  'Maintenance',
  'Transport',
  'Cleaning',
  'Internet',
  'Marketing',
  'Miscellaneous',
] as const;

export const EXPENSE_PAYMENT_METHODS: ('Cash' | 'UPI' | 'Card' | 'Bank Transfer')[] = [
  'Cash',
  'UPI',
  'Card',
  'Bank Transfer',
];

export const INITIAL_EXPENSES: CafeExpense[] = [];

export const generateNextExpenseId = (list: CafeExpense[]): string => {
  let maxIdNum = 0;
  for (const item of list) {
    const match = (item.id || '').match(/EXP-(\d+)/i);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxIdNum) {
        maxIdNum = num;
      }
    }
  }
  const nextNum = maxIdNum + 1;
  return `EXP-${String(nextNum).padStart(3, '0')}`;
};

export const getCategoryIcon = (cat: string) => {
  switch (cat) {
    case 'Electricity':
      return <Zap size={14} />;
    case 'Salary':
      return <Users size={14} />;
    case 'Rent':
      return <Home size={14} />;
    case 'Maintenance':
      return <Wrench size={14} />;
    case 'Transport':
      return <Truck size={14} />;
    case 'Cleaning':
      return <Droplets size={14} />;
    case 'Internet':
      return <Wifi size={14} />;
    case 'Marketing':
      return <Megaphone size={14} />;
    default:
      return <Tag size={14} />;
  }
};

export const getCategoryColor = (cat: string): string => {
  switch (cat) {
    case 'Electricity':
      return '#D97706';
    case 'Salary':
      return '#4338CA';
    case 'Rent':
      return '#7C3AED';
    case 'Maintenance':
      return '#DC2626';
    case 'Transport':
      return '#2563EB';
    case 'Cleaning':
      return '#0D9488';
    case 'Internet':
      return '#0284C7';
    case 'Marketing':
      return '#EA580C';
    default:
      return '#3366CC';
  }
};

export interface CafeReportsProps {
  onNavigateToMenu?: () => void;
  branchId?: number | 'ALL';
  branchName?: string;
  initialDateFilter?: DateFilter;
  hideHeaderNavigation?: boolean;
  readOnly?: boolean;
}

type MainTab = 'Overview' | 'Expenses' | 'Sales' | 'Payments' | 'Items' | 'GST Reports';
type DateFilter = 'Today' | 'Yesterday' | 'Last 7 Days' | 'This Month' | 'Custom';

interface TrendBar {
  label: string;
  dineIn: number;
  takeaway: number;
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
  method: 'CASH' | 'UPI' | 'CARD';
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

export const CafeReports: React.FC<CafeReportsProps> = ({
  onNavigateToMenu,
  branchId: branchIdProp,
  branchName,
  initialDateFilter,
  hideHeaderNavigation = false,
  readOnly = false,
}) => {
  const isReadOnly = readOnly || hideHeaderNavigation;
  const { user, selectedBranchId } = useAuth();
  const branchId = useMemo(() => {
    if (branchIdProp !== undefined && branchIdProp !== null) return branchIdProp;
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return 1;
  }, [branchIdProp, user?.branchId, selectedBranchId]);

  const { language, t: dict } = useCafeLanguage();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const businessId = useTenant();

  // Primary Navigation Tabs
  const [activeTab, setActiveTab] = useState<MainTab>('Overview');

  // Export Dropdown State (Aligned with Payments Hub UX)
  const [showExportMenu, setShowExportMenu] = useState<boolean>(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(target)) {
        setShowExportMenu(false);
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
          id: 'Expenses' as MainTab,
          label: 'Expenses',
          icon: <Receipt size={15} />,
          desc: 'Daily & monthly expense history, vouchers, and operating costs',
        },
        {
          id: 'Sales' as MainTab,
          label: dict.reports.tabChannels || 'Order Channels',
          icon: <TrendingUp size={15} />,
          desc: 'Channel distribution: Dine-In and Takeaway orders',
        },
        {
          id: 'Payments' as MainTab,
          label: dict.reports.tabTenders || 'Payment Tenders',
          icon: <CreditCard size={15} />,
          desc: 'Tender mode breakdown: Cash, UPI, and Cards',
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

  // Date Filter State
  const [dateFilter, setDateFilter] = useState<DateFilter>(initialDateFilter || 'Today');

  useEffect(() => {
    if (initialDateFilter) {
      setDateFilter(initialDateFilter);
    }
  }, [initialDateFilter]);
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

  // Expenses State & Storage (Aligned with ReportsScreen.tsx)
  const [expenses, setExpenses] = useState<CafeExpense[]>([]);
  const [expenseSearchQuery, setExpenseSearchQuery] = useState('');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('ALL');
  const [expensePaymentFilter, setExpensePaymentFilter] = useState('ALL');
  const [expensePage, setExpensePage] = useState(1);
  const EXPENSES_PER_PAGE = 7;

  // Add / Edit Expense Modal State
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [expenseModalMode, setExpenseModalMode] = useState<'ADD' | 'EDIT'>('ADD');
  const [formExpenseId, setFormExpenseId] = useState('');
  const [formExpenseDate, setFormExpenseDate] = useState('');
  const [formExpenseCategory, setFormExpenseCategory] = useState<string>('Electricity');
  const [formExpenseCustomCategory, setFormExpenseCustomCategory] = useState('');
  const [formExpenseName, setFormExpenseName] = useState('');
  const [formExpenseAmount, setFormExpenseAmount] = useState('');
  const [formExpensePaymentMethod, setFormExpensePaymentMethod] = useState<'Cash' | 'UPI' | 'Card' | 'Bank Transfer'>('Cash');
  const [formExpensePaidTo, setFormExpensePaidTo] = useState('');
  const [formExpenseDescription, setFormExpenseDescription] = useState('');
  const [formExpenseNotes, setFormExpenseNotes] = useState('');

  // View Expense Modal State
  const [viewExpenseModalVisible, setViewExpenseModalVisible] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<CafeExpense | null>(null);

  const expenseStorageKey = useMemo(() => {
    return `@cafe_expenses_${businessId || 'default'}_branch_${branchId || 'ALL'}`;
  }, [businessId, branchId]);

  const loadExpenses = async () => {
    try {
      const bParam = (branchId && branchId !== 'ALL') ? Number(branchId) : undefined;
      const apiExpenses = await ownerReportService.getExpenses(businessId, bParam);
      if (Array.isArray(apiExpenses)) {
        const mapped: CafeExpense[] = apiExpenses.map((e) => ({
          id: e.voucherCode || `EXP-${e.id}`,
          numericId: e.id,
          date: e.expenseDate,
          category: e.category,
          name: e.title,
          amount: Number(e.amount) || 0,
          paymentMethod: (e.paymentMode as any) || 'Cash',
          paidTo: e.vendor,
          notes: e.notes,
          createdAt: e.expenseDate,
        }));
        setExpenses(mapped);
        localStorage.setItem(expenseStorageKey, JSON.stringify(mapped));
        return;
      }
      const stored = localStorage.getItem(expenseStorageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setExpenses(parsed);
          return;
        }
      }
      setExpenses([]);
    } catch (err) {
      console.warn('Failed to load expenses from API, using cached:', err);
      try {
        const stored = localStorage.getItem(expenseStorageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) setExpenses(parsed);
        }
      } catch {}
    }
  };

  const saveExpenses = (newExpenses: CafeExpense[]) => {
    setExpenses(newExpenses);
    try {
      localStorage.setItem(expenseStorageKey, JSON.stringify(newExpenses));
      window.dispatchEvent(new Event('cafe_expenses_updated'));
    } catch (err) {
      console.warn('Failed to save expenses to localStorage:', err);
    }
  };

  useEffect(() => {
    loadExpenses();
    const handleExpenseSync = () => {
      try {
        const stored = localStorage.getItem(expenseStorageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) setExpenses(parsed);
        }
      } catch (err) {
        console.warn('Failed to sync expenses:', err);
      }
    };
    window.addEventListener('cafe_expenses_updated', handleExpenseSync);
    return () => {
      window.removeEventListener('cafe_expenses_updated', handleExpenseSync);
    };
  }, [expenseStorageKey]);

  // Load real cafe data
  const loadData = async () => {
    try {
      setLoading(true);
      const bParam = (branchId && branchId !== 'ALL') ? Number(branchId) : undefined;
      const [orderList, paymentList, menuList, settingsData] = await Promise.all([
        cafeService.getOrders(businessId, undefined, bParam),
        cafeService.getPayments(undefined, bParam),
        cafeService.getMenuItems(businessId),
        cafeService.getSettings(),
      ]);

      setOrders(orderList || []);
      setPayments(paymentList || []);
      setMenuItems(menuList || []);
      setSettings(settingsData || null);
      loadExpenses();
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
  }, [branchId]);

  // Centralized Real-Time Event Sync
  useRealTimeSync(
    ['BILL_CREATED', 'BILL_UPDATED', 'PAYMENT_RECORDED', 'ORDER_CREATED', 'ORDER_UPDATED', 'MENU_UPDATED', 'SETTINGS_UPDATED', 'EXPENSE_CREATED', 'EXPENSE_DELETED', 'BRANCH_UPDATED'],
    (event) => {
      const bParam = branchId && branchId !== 'ALL' ? Number(branchId) : undefined;
      if (!bParam || !event.branchId || Number(event.branchId) === bParam) {
        loadData();
      }
    },
    [branchId]
  );

  // Keyboard shortcut (Escape) & background scroll lock for Report Modal & Expense Modals
  useEffect(() => {
    if (!isReportModalOpen && !expenseModalVisible && !viewExpenseModalVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (expenseModalVisible) setExpenseModalVisible(false);
        else if (viewExpenseModalVisible) setViewExpenseModalVisible(false);
        else if (isReportModalOpen) setIsReportModalOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isReportModalOpen, expenseModalVisible, viewExpenseModalVisible]);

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

  // Filter orders by selected date range and branch
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (branchId && branchId !== 'ALL') {
        const oBranch = (o as any).branchId != null ? Number((o as any).branchId) : 1;
        if (oBranch !== Number(branchId)) return false;
      }
      return isDateInRange(o.createdAt || o.updatedAt);
    });
  }, [orders, filterRange, branchId]);

  // Non-cancelled and completed order subsets
  const nonCancelledOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status !== 'CANCELLED');
  }, [filteredOrders]);

  const completedOrders = useMemo(() => {
    return filteredOrders.filter((o) => ['COMPLETED', 'PAID'].includes(o.status));
  }, [filteredOrders]);

  // Filter payments by selected date range and branch
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (branchId && branchId !== 'ALL') {
        const pBranch = (p as any).branchId != null ? Number((p as any).branchId) : 1;
        if (pBranch !== Number(branchId)) return false;
      }
      return isDateInRange(p.createdAt || p.completedAt);
    });
  }, [payments, filterRange, branchId]);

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
      { amount: number; count: number; color: string; label: string }
    > = {
      CASH: { amount: 0, count: 0, color: '#16A34A', label: 'Cash' },
      CARD: { amount: 0, count: 0, color: '#2563EB', label: 'Card' },
      UPI: { amount: 0, count: 0, color: '#7C3AED', label: 'UPI' },
    };

    successfulPayments.forEach((p) => {
      const m = (p.paymentMethod || 'CASH').toUpperCase();
      let target = methodMap.CASH;
      if (m.includes('UPI') || m.includes('QR')) target = methodMap.UPI;
      else if (m.includes('CARD') || m.includes('POS')) target = methodMap.CARD;
      else if (m.includes('CASH')) target = methodMap.CASH;
      target.amount += Number(p.amount) || 0;
      target.count += 1;
    });

    const totalCollected = Object.values(methodMap).reduce((sum, item) => sum + item.amount, 0);

    const list: PaymentMethodSummary[] = (
      Object.keys(methodMap) as Array<'CASH' | 'CARD' | 'UPI'>
    ).map((key) => ({
      method: key,
      label: methodMap[key].label,
      amount: methodMap[key].amount,
      count: methodMap[key].count,
      percentage: totalCollected > 0 ? Math.round((methodMap[key].amount / totalCollected) * 100) : 0,
      color: methodMap[key].color,
    }));

    return {
      list: list.filter((p) => p.amount > 0 || totalCollected === 0),
      allMethods: list,
      totalCollected,
    };
  }, [successfulPayments]);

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

        nonCancelledOrders.forEach((o) => {
          const d = new Date(o.createdAt);
          const h = d.getHours();
          if (h >= slot.startH && h < slot.endH) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: slot.label,
          dineIn,
          takeaway,
          total: dineIn + takeaway,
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

        nonCancelledOrders.forEach((o) => {
          const oDate = new Date(o.createdAt);
          if (oDate.toDateString() === targetDate.toDateString()) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: dateLabel,
          dineIn,
          takeaway,
          total: dineIn + takeaway,
        });
      }
    }

    return bars;
  }, [dateFilter, nonCancelledOrders, filterRange]);

  const maxTrendValue = useMemo(() => {
    return Math.max(...salesTrendData.map((b) => b.total), 1);
  }, [salesTrendData]);

  // Sales by Order Type Breakdown (Dine-In, Takeaway)
  const salesByOrderType = useMemo(() => {
    let dineInAmt = 0;
    let dineInOrders = 0;
    let takeawayAmt = 0;
    let takeawayOrders = 0;

    nonCancelledOrders.forEach((o) => {
      const amt = Number(o.totalAmount) || 0;
      if (o.orderType === 'TAKEAWAY') {
        takeawayAmt += amt;
        takeawayOrders += 1;
      } else {
        dineInAmt += amt;
        dineInOrders += 1;
      }
    });

    const totalAmt = dineInAmt + takeawayAmt || 1;

    return [
      {
        type: 'Dine-In',
        orders: dineInOrders,
        amount: dineInAmt,
        percentage: Math.round((dineInAmt / totalAmt) * 100),
        color: 'var(--primary, #3366CC)',
      },
      {
        type: 'Takeaway',
        orders: takeawayOrders,
        amount: takeawayAmt,
        percentage: Math.round((takeawayAmt / totalAmt) * 100),
        color: 'var(--text-primary, #37352F)',
      },
    ];
  }, [nonCancelledOrders]);

  // Dynamic Expense Metrics (Today & Monthly totals)
  const expenseMetrics = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonthPrefix = todayStr.substring(0, 7); // "YYYY-MM"

    let todayTotal = 0;
    let monthlyTotal = 0;

    for (const exp of expenses) {
      const amt = Number(exp.amount) || 0;
      if (exp.date === todayStr) {
        todayTotal += amt;
      }
      if (exp.date && exp.date.startsWith(currentMonthPrefix)) {
        monthlyTotal += amt;
      }
    }

    return { todayTotal, monthlyTotal };
  }, [expenses]);

  // Expenses in active date filter range
  const dateFilteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (!exp.date) return false;
      const t = new Date(exp.date + 'T12:00:00').getTime();
      return t >= filterRange.start && t <= filterRange.end;
    });
  }, [expenses, filterRange]);

  const totalPeriodExpenses = useMemo(() => {
    return dateFilteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }, [dateFilteredExpenses]);

  const netOperatingSurplus = useMemo(() => {
    return Math.round(totalRevenue - totalPeriodExpenses);
  }, [totalRevenue, totalPeriodExpenses]);

  // Filtered Expenses for List/Table (Search Query + Category + Payment Method + Date Range)
  const filteredExpenses = useMemo(() => {
    const q = expenseSearchQuery.trim().toLowerCase();

    return expenses.filter((exp) => {
      // 1. Search Query: ID, Name, Category, or Paid To
      if (q) {
        const idMatch = (exp.id || '').toLowerCase().includes(q);
        const nameMatch = (exp.name || '').toLowerCase().includes(q);
        const catMatch = (exp.category || '').toLowerCase().includes(q);
        const paidToMatch = (exp.paidTo || '').toLowerCase().includes(q);
        if (!idMatch && !nameMatch && !catMatch && !paidToMatch) return false;
      }

      // 2. Category Filter
      if (expenseCategoryFilter !== 'ALL' && exp.category !== expenseCategoryFilter) {
        return false;
      }

      // 3. Payment Method Filter
      if (expensePaymentFilter !== 'ALL' && exp.paymentMethod !== expensePaymentFilter) {
        return false;
      }

      // 4. Date Range Filter
      if (exp.date) {
        const expTime = new Date(exp.date + 'T12:00:00').getTime();
        if (expTime < filterRange.start || expTime > filterRange.end) {
          return false;
        }
      }

      return true;
    });
  }, [expenses, expenseSearchQuery, expenseCategoryFilter, expensePaymentFilter, filterRange]);

  const totalExpensePages = Math.max(1, Math.ceil(filteredExpenses.length / EXPENSES_PER_PAGE));
  const paginatedExpenses = useMemo(() => {
    const startIdx = (expensePage - 1) * EXPENSES_PER_PAGE;
    return filteredExpenses.slice(startIdx, startIdx + EXPENSES_PER_PAGE);
  }, [filteredExpenses, expensePage]);

  // Animated Expense KPI values
  const animatedTodayExpense = useCountUp(expenseMetrics.todayTotal, 700);
  const animatedMonthlyExpense = useCountUp(expenseMetrics.monthlyTotal, 700);
  const animatedNetOperatingSurplus = useCountUp(Math.abs(netOperatingSurplus), 700);

  // Expense Handlers
  const handleOpenAddExpense = () => {
    const nextId = generateNextExpenseId(expenses);
    setExpenseModalMode('ADD');
    setFormExpenseId(nextId);
    setFormExpenseDate(new Date().toISOString().split('T')[0]);
    setFormExpenseCategory('Electricity');
    setFormExpenseCustomCategory('');
    setFormExpenseName('');
    setFormExpenseAmount('');
    setFormExpensePaymentMethod('Cash');
    setFormExpensePaidTo('');
    setFormExpenseDescription('');
    setFormExpenseNotes('');
    setExpenseModalVisible(true);
  };

  const handleOpenEditExpense = (exp: CafeExpense) => {
    setExpenseModalMode('EDIT');
    setFormExpenseId(exp.id);
    setFormExpenseDate(exp.date);
    const isPredefined = (EXPENSE_CATEGORIES as readonly string[]).includes(exp.category as any);
    if (isPredefined) {
      setFormExpenseCategory(exp.category);
      setFormExpenseCustomCategory('');
    } else {
      setFormExpenseCategory('Custom');
      setFormExpenseCustomCategory(exp.category);
    }
    setFormExpenseName(exp.name);
    setFormExpenseAmount(String(exp.amount));
    setFormExpensePaymentMethod(exp.paymentMethod || 'Cash');
    setFormExpensePaidTo(exp.paidTo || '');
    setFormExpenseDescription(exp.description || '');
    setFormExpenseNotes(exp.notes || '');
    setViewExpenseModalVisible(false);
    setExpenseModalVisible(true);
  };

  const handleSaveExpense = () => {
    const cleanDate = formExpenseDate.trim();
    if (!cleanDate) {
      showToast('error', 'Expense Date is mandatory.');
      return;
    }
    const amt = parseFloat(formExpenseAmount);
    if (isNaN(amt) || amt <= 0) {
      showToast('error', 'Amount must be greater than zero.');
      return;
    }

    const finalCategory =
      formExpenseCategory === 'Custom'
        ? formExpenseCustomCategory.trim() || 'Miscellaneous'
        : formExpenseCategory;

    // Expense Name is optional; if left empty, defaults to selected category or "General Expense"
    const finalName = formExpenseName.trim() || finalCategory || 'General Expense';

    if (expenseModalMode === 'ADD') {
      const newExp: CafeExpense = {
        id: formExpenseId || generateNextExpenseId(expenses),
        date: cleanDate,
        category: finalCategory,
        name: finalName,
        amount: Math.round(amt),
        paymentMethod: formExpensePaymentMethod,
        paidTo: formExpensePaidTo.trim() || undefined,
        description: formExpenseDescription.trim() || undefined,
        notes: formExpenseNotes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      const updated = [newExp, ...expenses];
      saveExpenses(updated);

      // Persist directly to backend database cafe_expenses!
      const bParam = (branchId && branchId !== 'ALL') ? Number(branchId) : undefined;
      ownerReportService.createExpense(
        {
          voucherCode: newExp.id,
          branchId: bParam,
          expenseDate: cleanDate,
          category: finalCategory,
          title: finalName,
          vendor: formExpensePaidTo.trim() || undefined,
          paymentMode: formExpensePaymentMethod,
          amount: Math.round(amt),
          notes: formExpenseNotes.trim() || formExpenseDescription.trim() || undefined,
        },
        businessId
      ).then((res) => {
        if (res?.id) {
          newExp.numericId = res.id;
        }
      }).catch((e) => {
        console.warn('Backend expense create failed, retained locally:', e);
      });

      showToast('success', `Expense ${newExp.id} added successfully`);
    } else {
      const updated = expenses.map((exp) => {
        if (exp.id === formExpenseId) {
          return {
            ...exp,
            date: cleanDate,
            category: finalCategory,
            name: finalName,
            amount: Math.round(amt),
            paymentMethod: formExpensePaymentMethod,
            paidTo: formExpensePaidTo.trim() || undefined,
            description: formExpenseDescription.trim() || undefined,
            notes: formExpenseNotes.trim() || undefined,
          };
        }
        return exp;
      });
      saveExpenses(updated);
      showToast('success', `Expense ${formExpenseId} updated successfully`);
    }
    setExpenseModalVisible(false);
  };

  const handleDeleteExpense = (exp: CafeExpense) => {
    if (window.confirm(`Are you sure you want to permanently delete expense "${exp.id} - ${exp.name}"?`)) {
      const updated = expenses.filter((e) => e.id !== exp.id);
      saveExpenses(updated);
      if (selectedExpense?.id === exp.id) {
        setViewExpenseModalVisible(false);
        setSelectedExpense(null);
      }

      // Persist delete directly to backend database!
      const numId = exp.numericId || parseInt(exp.id.replace(/\D/g, ''), 10);
      if (numId && !isNaN(numId)) {
        ownerReportService.deleteExpense(numId, businessId).catch((err) => {
          console.warn('Backend expense delete failed:', err);
        });
      }

      showToast('success', `Expense ${exp.id} deleted`);
    }
  };

  const handleOpenViewExpense = (exp: CafeExpense) => {
    setSelectedExpense(exp);
    setViewExpenseModalVisible(true);
  };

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
        ['Total Operating Expenses', formatMoney(totalPeriodExpenses)],
        ['Net Operating Balance (Revenue - Expenses)', `${netOperatingSurplus < 0 ? '-' : ''}${formatMoney(Math.abs(netOperatingSurplus))}`],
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
        [],
        ['6. OPERATING EXPENSES & COST LEDGER'],
        ['Voucher ID', 'Date', 'Category', 'Expense Name', 'Payment Mode', 'Paid To', 'Amount (INR)', 'Description / Notes'],
        ...(dateFilteredExpenses.length === 0
          ? [['No operating expenses recorded for this period', '', '', '', '', '', '', '']]
          : dateFilteredExpenses.map((exp) => [
              exp.id,
              exp.date,
              exp.category,
              exp.name,
              exp.paymentMethod,
              exp.paidTo || '—',
              exp.amount,
              exp.description || exp.notes || '',
            ])),
      ];

      const filename = `Cafe_Audit_Report_${filterRange.label.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCsvFile(filename, rows);
      showToast('success', `📥 Cafe Audit Report CSV downloaded successfully! (${filename})`);
    } catch (err: any) {
      showToast('error', 'Failed to export CSV: ' + (err?.message || 'Error'));
    }
  };

  // Direct PDF Download Handler (Never opens print dialog, downloads .pdf directly!)
  const handleDownloadPDF = () => {
    try {
      const filename = exportCafeAuditReportPdf({
        settings,
        periodLabel: filterRange.label,
        totalRevenue,
        totalOrdersCount,
        completedOrdersCount,
        averageOrderValue,
        totalTaxCollected,
        totalItemsSold,
        totalPeriodExpenses,
        netOperatingSurplus,
        paymentBreakdown,
        starItems: topSellingItems,
        expenses: dateFilteredExpenses.map((exp) => ({
          id: exp.id,
          date: exp.date,
          category: exp.category,
          title: exp.name || exp.description || '',
          mode: exp.paymentMethod || 'Cash',
          amount: exp.amount || 0,
        })),
        orders: filteredOrders,
      });
      showToast('success', `📥 Cafe Audit Report PDF downloaded successfully! (${filename})`);
    } catch (err: any) {
      console.error('Failed to export PDF:', err);
      showToast('error', 'Failed to generate PDF: ' + (err?.message || 'Error'));
    }
  };

  const handlePrintReport = () => {
    handleDownloadPDF();
  };

  const [backupEmailSending, setBackupEmailSending] = useState(false);

  const handleTriggerDailyBackupEmail = async () => {
    if (backupEmailSending) return;
    setBackupEmailSending(true);
    showToast('info', 'Compiling daily reports and dispatching backup emails with PDF & Excel attachments...');
    try {
      const res = await api.post('/cafe/reports/daily-backup/trigger');
      const data = res.data;
      const successCount = data?.successfulEmails ?? 0;
      showToast('success', `Daily Backup & Report successfully sent to ${successCount} user(s) with PDF and Excel attachments!`);
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || err?.message || 'Failed to dispatch backup emails.');
    } finally {
      setBackupEmailSending(false);
    }
  };

  const handleDownloadDailyPdf = async () => {
    try {
      showToast('info', 'Generating Daily Backup PDF Report...');
      const res = await api.get('/cafe/reports/daily-backup/preview/pdf', {
        params: { branchId: selectedBranchId ? Number(selectedBranchId) : undefined },
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Daily_Backup_Report_${new Date().toISOString().split('T')[0]}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      showToast('success', 'PDF Report downloaded successfully!');
    } catch (err: any) {
      showToast('error', 'Failed to generate PDF report.');
    }
  };

  const handleDownloadDailyExcel = async () => {
    try {
      showToast('info', 'Generating Daily Backup Excel (.xlsx) Report...');
      const res = await api.get('/cafe/reports/daily-backup/preview/excel', {
        params: { branchId: selectedBranchId ? Number(selectedBranchId) : undefined },
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Daily_Backup_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
      showToast('success', 'Excel Report downloaded successfully!');
    } catch (err: any) {
      showToast('error', 'Failed to generate Excel report.');
    }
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
    <div className="cafe-dashboard-container reports-screen-dashboard" style={styles.pageContainer}>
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

      {/* Top Header Box */}
      {!hideHeaderNavigation && (
        <div className="no-print">
          <CafePageHeader
            eyebrow="CAFE & BISTRO MANAGEMENT • REPORTS & ANALYTICS"
            title={dict.reports.title}
            badge={
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: '20px',
                    background: '#EDF3EC',
                    color: '#059669',
                    border: '1px solid #D3E5D2',
                    letterSpacing: '0.02em',
                  }}
                  className="reports-live-indicator"
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: '#059669',
                    }}
                    className="reports-live-dot"
                  />
                  {dict.common.realTime || 'Real-time'}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: '20px',
                    background: '#EFF6FF',
                    color: '#1D4ED8',
                    border: '1px solid #BFDBFE',
                  }}
                  title="Automatic Daily Backup and Report Email triggers daily at 11:00 PM IST"
                >
                  <Clock size={11} color="#2563EB" />
                  Auto Backup: 11:00 PM IST
                </span>
              </div>
            }
            subtitle={dict.reports.subtitle}
            actions={
                <div style={styles.headerActions}>
                  <div style={styles.dateFilterWrapper}>
                    <Calendar size={15} color="#6B7280" />
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value as DateFilter)}
                      style={styles.dateSelect}
                    >
                      <option value="Today">{dict.reports.filterToday}</option>
                      <option value="Yesterday">{dict.reports.filterYesterday}</option>
                      <option value="Last 7 Days">{dict.reports.filterLast7Days}</option>
                      <option value="This Month">{dict.reports.filterThisMonth}</option>
                      <option value="Custom">{dict.reports.filterCustom}</option>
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
                    className="cafe-btn cafe-btn--icon"
                    title={isRefreshing ? 'Refreshing report data...' : `Refresh (Last at ${lastRefreshedAt.toLocaleTimeString()})`}
                    aria-label="Refresh Reports"
                  >
                    <RefreshCw size={16} className={(isRefreshing || loading) ? 'animate-spin' : ''} />
                  </button>

                  <div style={{ position: 'relative', zIndex: 60 }} ref={exportDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setShowExportMenu((prev) => !prev)}
                      className="cafe-btn cafe-btn--primary"
                      style={{ height: '36px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      title="Export Reports (CSV or PDF)"
                    >
                      <Download size={15} />
                      <span>Export</span>
                      <ChevronDown
                        size={14}
                        style={{
                          transform: showExportMenu ? 'rotate(180deg)' : 'none',
                          transition: 'transform 0.15s ease',
                        }}
                      />
                    </button>

                    {showExportMenu && (
                      <div className="reports-export-dropdown-menu">
                        <button
                          type="button"
                          onClick={() => {
                            setShowExportMenu(false);
                            handleDownloadCSV();
                          }}
                          className="reports-export-dropdown-item"
                        >
                          <FileSpreadsheet size={16} color="#16A34A" />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Export CSV</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary, #78716C)' }}>
                              All Over Reports (.csv)
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowExportMenu(false);
                            handleDownloadPDF();
                          }}
                          className="reports-export-dropdown-item"
                        >
                          <FileText size={16} color="#DC2626" />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Export PDF</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary, #78716C)' }}>
                              All Over Reports (.pdf)
                            </div>
                          </div>
                        </button>

                        <div style={{ height: '1px', backgroundColor: '#E2E8F0', margin: '4px 0' }} />

                        <button
                          type="button"
                          onClick={() => {
                            setShowExportMenu(false);
                            handleDownloadDailyPdf();
                          }}
                          className="reports-export-dropdown-item"
                        >
                          <FileText size={16} color="#2563EB" />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Daily Backup PDF</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary, #78716C)' }}>
                              Sales, GST & P&L Document (.pdf)
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowExportMenu(false);
                            handleDownloadDailyExcel();
                          }}
                          className="reports-export-dropdown-item"
                        >
                          <FileSpreadsheet size={16} color="#059669" />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Daily Backup Excel</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary, #78716C)' }}>
                              Complete Multi-Sheet (.xlsx)
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowExportMenu(false);
                            handleTriggerDailyBackupEmail();
                          }}
                          disabled={backupEmailSending}
                          className="reports-export-dropdown-item"
                          style={{ backgroundColor: '#F0FDF4' }}
                        >
                          <Send size={16} color="#16A34A" />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#15803D' }}>
                              {backupEmailSending ? 'Dispatching Emails...' : 'Send Daily Backup Email Now'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#166534' }}>
                              Email PDF & XLSX to Registered Users
                            </div>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              }
            />
          </div>
        )}

      {/* Top KPI Cards (Summary) */}
      <CafeStatGrid minWidth="200px" style={{ marginBottom: '20px' }}>
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.totalNetRevenue}
          value={formatMoney(animatedTotalRevenue)}
          variant="green"
          icon={<TrendingUp size={20} />}
          subtext="From completed bills & orders"
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.totalBillsCount}
          value={animatedTotalOrdersCount.toLocaleString()}
          variant="blue"
          icon={<Receipt size={20} />}
          subtext={`${completedOrdersCount} completed`}
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.avgOrderValue}
          value={formatMoney(animatedAverageOrderValue)}
          variant="amber"
          icon={<IndianRupee size={20} />}
          subtext="Revenue per completed order"
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.itemsSold}
          value={animatedTotalItemsSold.toLocaleString()}
          variant="purple"
          icon={<ShoppingBag size={20} />}
          subtext={`${itemsSoldSummary.length} unique items sold`}
        />
        <CafeStatCard
          className="reports-overview-kpi-card"
          label={dict.reports.taxCollected}
          value={formatMoney(animatedTotalTaxCollected)}
          variant="red"
          icon={<Receipt size={20} />}
          subtext="From completed paid orders"
        />
      </CafeStatGrid>

      {/* 1. Primary Modern Segmented Navigation Tabs Bar */}
      <div className="reports-segmented-tabs-wrapper no-print">
        <div className="reports-segmented-tabs">
          {reportTabs.flatMap((group) => group.items).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`reports-tab-btn ${active ? 'active' : ''}`}
                title={tab.desc}
              >
                <span className="reports-tab-btn-icon">{tab.icon}</span>
                <span className="reports-tab-btn-label">{tab.label}</span>
                {tab.badge && <span className="reports-tab-btn-badge">{tab.badge}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'Overview' && (
        <div key={`overview-${dateFilter}`} style={styles.tabContentStack} className="reports-overview-tab-content">
          {/* Middle Grid: Sales Trend + Payment Breakdown */}
          <div style={styles.twoColumnGrid} className="reports-overview-middle-grid">
            {/* Sales Trend Chart */}
            <div style={styles.card} className="reports-analytics-panel reports-trend-panel">
              <div style={styles.cardHeader}>
                <div>
                  <h3 style={styles.cardTitle}>{dict.reports.salesVolumeTrend}</h3>
                  <p style={styles.cardSubtitle}>
                    {dateFilter === 'Today' || dateFilter === 'Yesterday'
                      ? 'Hourly order revenue'
                      : 'Daily sales timeline'}
                  </p>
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
                </div>
              </div>

              {salesTrendData.every((b) => b.total === 0) ? (
                <div style={styles.emptyState}>
                  <Coffee size={36} color="#D1D5DB" />
                  <p style={styles.emptyStateText}>No sales recorded for {filterRange.label}</p>
                </div>
              ) : (
                <div style={styles.barChartContainer} className="reports-bar-chart-container">
                  <div style={styles.barsFlex} className="reports-bars-flex">
                    {salesTrendData.map((bar, idx) => {
                      const totalBarHeight =
                        bar.total > 0 ? Math.max(Math.round((bar.total / maxTrendValue) * 140), 12) : 4;
                      const dineInH =
                        bar.total > 0 ? Math.round((bar.dineIn / bar.total) * totalBarHeight) : 0;
                      const takeawayH = totalBarHeight - dineInH;

                      return (
                        <div
                          key={idx}
                          style={{
                            ...styles.barCol,
                            animationDelay: `${idx * 35}ms`,
                          }}
                          className="reports-bar-col"
                        >
                          <div style={styles.barValText} className="reports-bar-val">
                            {bar.total > 0 ? formatMoney(bar.total) : ''}
                          </div>
                          <div style={styles.barColumnTrack} className="reports-bar-track">
                            {bar.total > 0 ? (
                              <div
                                style={{ ...styles.stackedBar, height: `${totalBarHeight}px` }}
                                className="reports-stacked-bar"
                              >
                                {takeawayH > 0 && (
                                  <div
                                    style={{
                                      height: `${takeawayH}px`,
                                      backgroundColor: 'var(--primary, #3366CC)',
                                    }}
                                    title={`Takeaway: ${formatMoney(bar.takeaway)}`}
                                  />
                                )}
                                {dineInH > 0 && (
                                  <div
                                    style={{
                                      height: `${dineInH}px`,
                                      backgroundColor: 'var(--primary, #3366CC)',
                                    }}
                                    title={`Dine-In: ${formatMoney(bar.dineIn)}`}
                                  />
                                )}
                              </div>
                            ) : (
                              <div style={styles.zeroBar} className="reports-zero-bar" />
                            )}
                          </div>
                          <div style={styles.barXLabel} className="reports-bar-xlabel">{bar.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Payment Breakdown Donut */}
            <div style={styles.card} className="reports-analytics-panel reports-payment-panel">
              <div style={styles.cardHeader}>
                <div>
                  <h3 style={styles.cardTitle}>{dict.reports.paymentTenderSplit}</h3>
                  <p style={styles.cardSubtitle}>Actual collected tenders</p>
                </div>
                <span style={styles.badgeSuccess}>
                  {successfulPayments.length} Payments
                </span>
              </div>

              {paymentBreakdown.totalCollected === 0 ? (
                <div style={styles.emptyState}>
                  <CreditCard size={36} color="#D1D5DB" />
                  <p style={styles.emptyStateText}>No payment records in {filterRange.label}</p>
                </div>
              ) : (
                <div style={styles.donutRow} className="reports-donut-row">
                  {/* SVG Donut */}
                  <div style={styles.donutSvgWrapper} className="reports-donut-wrapper">
                    <svg width="150" height="150" viewBox="0 0 100 100" className="reports-donut-svg">
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="transparent"
                        stroke="#F1F1EF"
                        strokeWidth="14"
                      />
                      {(() => {
                        let offset = 0;
                        const c = 2 * Math.PI * 38;
                        const isAnyHovered = hoveredTenderMethod !== null;
                        return paymentBreakdown.list.map((item, i) => {
                          const dash = (item.percentage * c) / 100;
                          const currentOffset = offset;
                          offset += dash;
                          const isHovered = hoveredTenderMethod === item.method;
                          return (
                            <circle
                              key={i}
                              cx="50"
                              cy="50"
                              r="38"
                              fill="transparent"
                              stroke={item.color}
                              strokeWidth={isHovered ? 18 : 14}
                              strokeDasharray={`${dash} ${c - dash}`}
                              strokeDashoffset={-currentOffset}
                              transform="rotate(-90 50 50)"
                              opacity={isAnyHovered && !isHovered ? 0.45 : 1}
                              className="reports-donut-segment"
                              onMouseEnter={() => setHoveredTenderMethod(item.method)}
                              onMouseLeave={() => setHoveredTenderMethod(null)}
                            />
                          );
                        });
                      })()}
                    </svg>
                    <div style={styles.donutCenter} className="reports-donut-center">
                      {(() => {
                        const activeItem = paymentBreakdown.list.find((p) => p.method === hoveredTenderMethod);
                        if (activeItem) {
                          return (
                            <>
                              <div style={{ ...styles.donutCenterLabel, color: activeItem.color, fontWeight: 750 }}>
                                {activeItem.label}
                              </div>
                              <div style={{ ...styles.donutCenterValue, color: '#111827' }}>
                                {formatMoney(activeItem.amount)}
                              </div>
                              <div style={{ fontSize: '10px', color: activeItem.color, fontWeight: 700 }}>
                                {activeItem.percentage}% Share
                              </div>
                            </>
                          );
                        }
                        return (
                          <>
                            <div style={styles.donutCenterValue}>
                              {formatMoney(paymentBreakdown.totalCollected)}
                            </div>
                            <div style={styles.donutCenterLabel}>Collected</div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Payment Methods List */}
                  <div style={styles.paymentList} className="reports-payment-list">
                    {paymentBreakdown.list.map((pay) => {
                      const isHovered = hoveredTenderMethod === pay.method;
                      return (
                        <div
                          key={pay.method}
                          style={styles.paymentRow}
                          className={`reports-payment-row ${isHovered ? 'reports-payment-row--active' : ''}`}
                          onMouseEnter={() => setHoveredTenderMethod(pay.method)}
                          onMouseLeave={() => setHoveredTenderMethod(null)}
                        >
                          <div style={styles.paymentLeft}>
                            <span style={{ ...styles.dot, backgroundColor: pay.color }} />
                            <span style={styles.paymentName}>{pay.label}</span>
                          </div>
                          <div style={styles.paymentRight}>
                            <span style={styles.paymentAmount}>{formatMoney(pay.amount)}</span>
                            <span style={styles.paymentPct}>{pay.percentage}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Card: Top Selling Items Table */}
          <div style={styles.card} className="reports-analytics-panel reports-topitems-panel">
            <div style={styles.cardHeaderFlex}>
              <div>
                <h3 style={styles.cardTitle}>{dict.reports.topSellingItems}</h3>
                <p style={styles.cardSubtitle}>Highest ordered menu items during this period</p>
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
                      <Coffee size={16} color="#3366CC" />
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

      {/* TAB 2: EXPENSES (Aligned with ReportsScreen.tsx) */}
      {activeTab === 'Expenses' && (
        <div key="expenses-tab" style={styles.tabContentStack} className="reports-expenses-tab-content">
          {/* 1. Top 3 Metric Summary Cards */}
          <CafeStatGrid columns={3}>
            <CafeStatCard
              label="TODAY'S EXPENSES"
              value={formatMoney(animatedTodayExpense)}
              icon={<Calendar size={16} />}
              variant="red"
              subtext="Recorded for today"
            />
            <CafeStatCard
              label="MONTHLY EXPENSES"
              value={formatMoney(animatedMonthlyExpense)}
              icon={<Receipt size={16} />}
              variant="amber"
              subtext="Current month total"
            />
            <CafeStatCard
              label="NET OPERATING BALANCE"
              value={`${netOperatingSurplus < 0 ? '-' : ''}${formatMoney(animatedNetOperatingSurplus)}`}
              icon={<TrendingUp size={16} />}
              variant={netOperatingSurplus >= 0 ? "green" : "red"}
              subtext="Revenue minus period expenses"
            />
          </CafeStatGrid>

          {/* 2. Search Bar with Dual Filter Dropdowns & Add Expense Button */}
          <div className="reports-expense-search-row">
            <div className="reports-expense-search-box">
              <Search size={15} color="#94A3B8" />
              <input
                type="text"
                className="reports-expense-search-input"
                placeholder="Search ID, Name, Category, or Paid To..."
                value={expenseSearchQuery}
                onChange={(e) => {
                  setExpenseSearchQuery(e.target.value);
                  setExpensePage(1);
                }}
              />
              {expenseSearchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExpenseSearchQuery('');
                    setExpensePage(1);
                  }}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, color: '#94A3B8', display: 'flex' }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="reports-expense-filters-row">
              {/* Category Filter */}
              <select
                className="reports-expense-select"
                value={expenseCategoryFilter}
                onChange={(e) => {
                  setExpenseCategoryFilter(e.target.value);
                  setExpensePage(1);
                }}
                title="Filter by Category"
              >
                <option value="ALL">All Categories</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              {/* Payment Method Filter */}
              <select
                className="reports-expense-select"
                value={expensePaymentFilter}
                onChange={(e) => {
                  setExpensePaymentFilter(e.target.value);
                  setExpensePage(1);
                }}
                title="Filter by Payment Method"
              >
                <option value="ALL">All Payments</option>
                {EXPENSE_PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>{pm}</option>
                ))}
              </select>

              {/* Add Expense Button - Hidden in Read-Only / Scoped Report Mode */}
              {!isReadOnly && (
                <button
                  type="button"
                  className="reports-expense-btn-add"
                  onClick={handleOpenAddExpense}
                >
                  <Plus size={15} />
                  <span>Add Expense</span>
                </button>
              )}
            </div>
          </div>

          {/* 3. Expense History Table Card */}
          <div style={styles.card} className="reports-analytics-panel">
            <div style={styles.cardHeader}>
              <div>
                <h3 style={styles.cardTitle}>Expense History</h3>
                <p style={styles.cardSubtitle}>
                  {filteredExpenses.length} records • {filterRange.label}
                </p>
              </div>
              <span className="reports-nav-pill-badge">{dateFilter}</span>
            </div>

            {filteredExpenses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <FileText size={38} color="#CBD5E1" />
                <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#1E293B' }}>No Expenses Found</div>
                <div style={{ fontSize: '0.8rem', color: '#64748B', maxWidth: '360px' }}>
                  No expense records match your current filters and date range.
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={handleOpenAddExpense}
                    className="reports-expense-btn-add"
                    style={{ marginTop: '8px' }}
                  >
                    <Plus size={14} />
                    <span>Add New Expense</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="reports-expense-table-container">
                <table className="reports-expense-table">
                  <thead>
                    <tr>
                      <th style={{ width: '100px' }}>Voucher ID</th>
                      <th style={{ width: '110px' }}>Date</th>
                      <th style={{ width: '140px' }}>Category</th>
                      <th>Expense Details</th>
                      <th>Paid To</th>
                      <th style={{ width: '110px' }}>Mode</th>
                      <th style={{ textAlign: 'right', width: '120px' }}>Amount (₹)</th>
                      <th style={{ textAlign: 'center', width: '110px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedExpenses.map((exp) => (
                      <tr key={exp.id} className="reports-expense-row">
                        <td>
                          <span className="reports-expense-badge-id">{exp.id}</span>
                        </td>
                        <td style={{ color: '#64748B', whiteSpace: 'nowrap' }}>{exp.date}</td>
                        <td>
                          <span
                            className="reports-expense-category-pill"
                            style={{
                              backgroundColor: `${getCategoryColor(exp.category)}18`,
                              color: getCategoryColor(exp.category),
                            }}
                          >
                            {getCategoryIcon(exp.category)}
                            <span>{exp.category}</span>
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 650, color: '#0F172A' }}>{exp.name}</div>
                          {exp.description && (
                            <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px', lineHeight: '1.4' }}>
                              {exp.description}
                            </div>
                          )}
                        </td>
                        <td style={{ color: '#475569' }}>{exp.paidTo || '—'}</td>
                        <td>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 650,
                              background:
                                exp.paymentMethod === 'UPI'
                                  ? '#EFF6FF'
                                  : exp.paymentMethod === 'Cash'
                                  ? '#ECFDF5'
                                  : exp.paymentMethod === 'Card'
                                  ? '#F5F3FF'
                                  : '#F8FAFC',
                              color:
                                exp.paymentMethod === 'UPI'
                                  ? '#2563EB'
                                  : exp.paymentMethod === 'Cash'
                                  ? '#059669'
                                  : exp.paymentMethod === 'Card'
                                  ? '#7C3AED'
                                  : '#475569',
                            }}
                          >
                            {exp.paymentMethod}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#DC2626' }}>
                          ₹{Number(exp.amount).toLocaleString('en-IN')}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <button
                              type="button"
                              className="reports-expense-action-btn"
                              onClick={() => handleOpenViewExpense(exp)}
                              title="View details"
                            >
                              <Eye size={13} color="var(--primary, #3366CC)" />
                            </button>
                            {!isReadOnly && (
                              <>
                                <button
                                  type="button"
                                  className="reports-expense-action-btn"
                                  onClick={() => handleOpenEditExpense(exp)}
                                  title="Edit expense"
                                >
                                  <Edit2 size={13} color="#2563EB" />
                                </button>
                                <button
                                  type="button"
                                  className="reports-expense-action-btn delete"
                                  onClick={() => handleDeleteExpense(exp)}
                                  title="Delete expense"
                                >
                                  <Trash2 size={13} color="#DC2626" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination Controls */}
                {totalExpensePages > 1 && (
                  <div className="reports-expense-pagination">
                    <button
                      type="button"
                      className="reports-expense-page-btn"
                      disabled={expensePage <= 1}
                      onClick={() => setExpensePage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft size={14} />
                      <span>Prev</span>
                    </button>

                    <span>
                      Page <strong>{expensePage}</strong> of <strong>{totalExpensePages}</strong> ({filteredExpenses.length} records)
                    </span>

                    <button
                      type="button"
                      className="reports-expense-page-btn"
                      disabled={expensePage >= totalExpensePages}
                      onClick={() => setExpensePage((p) => Math.min(totalExpensePages, p + 1))}
                    >
                      <span>Next</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. Expense Reconciliation Card (Matching ReportsScreen.tsx) */}
          <div style={styles.card} className="reports-analytics-panel">
            <h3 style={styles.cardTitle}>Expense Reconciliation</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem', marginTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ color: '#64748B' }}>Total Operating Expenses ({filterRange.label}):</span>
                <span style={{ fontWeight: 800, color: '#DC2626' }}>{formatMoney(totalPeriodExpenses)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ color: '#64748B' }}>Net Operating Balance (Revenue - Expenses):</span>
                <span style={{ fontWeight: 800, color: netOperatingSurplus >= 0 ? '#059669' : '#DC2626' }}>
                  {netOperatingSurplus < 0 ? '-' : ''}{formatMoney(Math.abs(netOperatingSurplus))}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#64748B' }}>Status:</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#ECFDF5', color: '#059669', padding: '3px 9px', borderRadius: '12px', fontSize: '0.78rem', fontWeight: 700 }}>
                  <CheckCircle size={13} color="#059669" />
                  <span>Recorded & Logged</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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
                  <span style={{ ...styles.legendDot, backgroundColor: 'var(--primary, #3366CC)' }} />
                  <span>Dine-In</span>
                </div>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: 'var(--primary, #3366CC)' }} />
                  <span>Takeaway</span>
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
                    const takeawayH = totalBarHeight - dineInH;

                    return (
                      <div key={idx} style={styles.barCol}>
                        <div style={styles.barValText}>
                          {bar.total > 0 ? formatMoney(bar.total) : ''}
                        </div>
                        <div style={styles.barColumnTrack}>
                          {bar.total > 0 ? (
                            <div style={{ ...styles.stackedBar, height: `${totalBarHeight}px` }}>
                              {takeawayH > 0 && (
                                <div
                                  style={{ height: `${takeawayH}px`, backgroundColor: 'var(--primary, #3366CC)' }}
                                />
                              )}
                              {dineInH > 0 && (
                                <div
                                  style={{ height: `${dineInH}px`, backgroundColor: 'var(--primary, #3366CC)' }}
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
                            t === 'TAKEAWAY' ? '#FEF3C7' : '#E0E7FF',
                          color:
                            t === 'TAKEAWAY' ? '#92400E' : '#3730A3',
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
                      <Coffee size={16} color="#3366CC" />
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
          <CafeGstReportsSection businessId={businessId} settings={settings || undefined} readOnly={isReadOnly} />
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
                title="Download official PDF report"
              >
                <Download size={15} />
                <span>Download PDF</span>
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
                  borderBottom: '2px solid var(--primary, #3366CC)',
                  paddingBottom: '20px',
                  marginBottom: '24px',
                  gap: '24px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <Coffee size={24} color="#3366CC" />
                    <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>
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
                      color: 'var(--primary, #3366CC)',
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
                    color: 'var(--primary, #3366CC)',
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
                    gridTemplateColumns: 'repeat(3, 1fr)',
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
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#2563EB', marginTop: '4px' }}>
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

                  <div
                    style={{
                      backgroundColor: '#FEF2F2',
                      border: '1px solid #FECDD3',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#991B1B', fontWeight: 600 }}>Total Operating Expenses</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#DC2626', marginTop: '4px' }}>
                      {formatMoney(totalPeriodExpenses)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#991B1B', marginTop: '2px' }}>
                      {dateFilteredExpenses.length} vouchers recorded
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: netOperatingSurplus >= 0 ? '#ECFDF5' : '#FEF2F2',
                      border: netOperatingSurplus >= 0 ? '1px solid #A7F3D0' : '1px solid #FECDD3',
                      borderRadius: '8px',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: netOperatingSurplus >= 0 ? '#065F46' : '#991B1B', fontWeight: 600 }}>Net Operating Balance</div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: netOperatingSurplus >= 0 ? '#059669' : '#DC2626', marginTop: '4px' }}>
                      {netOperatingSurplus < 0 ? '-' : ''}{formatMoney(Math.abs(netOperatingSurplus))}
                    </div>
                    <div style={{ fontSize: '10px', color: netOperatingSurplus >= 0 ? '#065F46' : '#991B1B', marginTop: '2px' }}>
                      Revenue minus expenses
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
                    color: 'var(--primary, #3366CC)',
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
                      color: 'var(--primary, #3366CC)',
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

              {/* 6. Operating Expense History & Cost Ledger */}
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
                      color: 'var(--primary, #3366CC)',
                    }}
                  >
                    6. Operating Expense History & Cost Ledger
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>
                    {dateFilteredExpenses.length} expense vouchers recorded for {filterRange.label}
                  </div>
                </div>
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FAF7F2', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                        <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem' }}>Voucher ID</th>
                        <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem' }}>Date</th>
                        <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem' }}>Category</th>
                        <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem' }}>Expense Details</th>
                        <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem' }}>Paid To</th>
                        <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem' }}>Mode</th>
                        <th style={{ textAlign: 'right', padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem' }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dateFilteredExpenses.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '16px', color: '#94A3B8' }}>
                            No operating expenses recorded for this period
                          </td>
                        </tr>
                      ) : (
                        dateFilteredExpenses.map((exp, idx) => (
                          <tr
                            key={exp.id}
                            style={{
                              borderBottom: idx === dateFilteredExpenses.length - 1 ? 'none' : '1px solid #F1F5F9',
                            }}
                          >
                            <td style={{ padding: '9px 12px', fontWeight: 700, color: '#2563EB', fontFamily: 'monospace' }}>
                              {exp.id}
                            </td>
                            <td style={{ padding: '9px 12px', color: '#64748B' }}>{exp.date}</td>
                            <td style={{ padding: '9px 12px' }}>
                              <span style={{ backgroundColor: '#F1F5F9', padding: '3px 8px', borderRadius: '4px', fontSize: '0.78rem', fontWeight: 650, color: '#475569' }}>
                                {exp.category}
                              </span>
                            </td>
                            <td style={{ padding: '9px 12px', fontWeight: 600, color: '#0F172A' }}>
                              <div>{exp.name}</div>
                              {exp.description && <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{exp.description}</div>}
                            </td>
                            <td style={{ padding: '9px 12px', color: '#64748B' }}>{exp.paidTo || '—'}</td>
                            <td style={{ padding: '9px 12px', color: '#475569' }}>{exp.paymentMethod}</td>
                            <td style={{ textAlign: 'right', padding: '9px 12px', fontWeight: 750, color: '#DC2626' }}>
                              ₹{Number(exp.amount).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#FEF2F2', borderTop: '1.5px solid #FECDD3', fontWeight: 700 }}>
                        <td colSpan={6} style={{ padding: '9px 12px', color: '#991B1B' }}>
                          Total Operating Expenses
                        </td>
                        <td style={{ textAlign: 'right', padding: '9px 12px', color: '#DC2626', fontWeight: 800 }}>
                          {formatMoney(totalPeriodExpenses)}
                        </td>
                      </tr>
                      <tr style={{ background: netOperatingSurplus >= 0 ? '#ECFDF5' : '#FEF2F2', borderTop: '1px solid #E2E8F0', fontWeight: 800 }}>
                        <td colSpan={6} style={{ padding: '9px 12px', color: netOperatingSurplus >= 0 ? '#065F46' : '#991B1B' }}>
                          Net Operating Balance (Revenue - Expenses)
                        </td>
                        <td style={{ textAlign: 'right', padding: '9px 12px', color: netOperatingSurplus >= 0 ? '#059669' : '#DC2626', fontWeight: 850 }}>
                          {netOperatingSurplus < 0 ? '-' : ''}{formatMoney(Math.abs(netOperatingSurplus))}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* 7. Certification & Sign-off Block */}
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
                onClick={handleDownloadPDF}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--primary, #3366CC)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(9, 51, 29, 0.25)',
                }}
                title="Download official PDF report"
              >
                <Download size={15} />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    )}

    {/* Add / Edit Expense Modal (Portal) */}
    {expenseModalVisible && createPortal(
      <div
        className="reports-expense-modal-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) setExpenseModalVisible(false);
        }}
      >
        <div className="reports-expense-modal-card" onClick={(e) => e.stopPropagation()}>
          <div className="reports-expense-modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {expenseModalMode === 'ADD' ? <Plus size={16} /> : <Edit2 size={15} />}
              </div>
              <h3 className="reports-expense-modal-title">
                {expenseModalMode === 'ADD' ? 'Add New Expense' : `Edit Expense (${formExpenseId})`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setExpenseModalVisible(false)}
              className="reports-expense-action-btn"
              title="Close"
            >
              <X size={16} />
            </button>
          </div>

          <div className="reports-expense-modal-body">
            {/* Row 1: Voucher ID & Date */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                  Expense ID
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, color: '#2563EB', fontFamily: 'monospace' }}>
                  <Hash size={14} />
                  <span>{formExpenseId}</span>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                  Expense Date <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', background: '#FFFFFF' }}>
                  <Calendar size={14} color="#64748B" />
                  <input
                    type="date"
                    value={formExpenseDate}
                    onChange={(e) => setFormExpenseDate(e.target.value)}
                    style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.84rem', color: '#1E293B', background: 'transparent' }}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Expense Name & Amount */}
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                Expense Name <span style={{ fontWeight: 500, color: '#94A3B8' }}>(optional)</span>
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', background: '#FFFFFF' }}>
                <Tag size={14} color="#64748B" />
                <input
                  type="text"
                  placeholder="e.g. Light Bill (defaults to category)"
                  value={formExpenseName}
                  onChange={(e) => setFormExpenseName(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.84rem', color: '#1E293B', background: 'transparent' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                Amount (₹) <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', background: '#FFFFFF' }}>
                <span style={{ fontWeight: 800, color: '#1E293B' }}>₹</span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder="e.g. 2500"
                  value={formExpenseAmount}
                  onChange={(e) => setFormExpenseAmount(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.9rem', fontWeight: 700, color: '#1E293B', background: 'transparent' }}
                  required
                />
              </div>
            </div>

            {/* Row 3: Expense Category Chips */}
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '7px' }}>
                Expense Category <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <div className="reports-expense-chip-group">
                {[...EXPENSE_CATEGORIES, 'Custom'].map((cat) => {
                  const isSel = formExpenseCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFormExpenseCategory(cat)}
                      className={`reports-expense-chip ${isSel ? 'active' : ''}`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {formExpenseCategory === 'Custom' && (
                <div style={{ marginTop: '8px' }}>
                  <input
                    type="text"
                    placeholder="Enter custom category name..."
                    value={formExpenseCustomCategory}
                    onChange={(e) => setFormExpenseCustomCategory(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              )}
            </div>

            {/* Row 4: Payment Method Chips */}
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '7px' }}>
                Payment Method <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <div className="reports-expense-chip-group">
                {EXPENSE_PAYMENT_METHODS.map((pm) => {
                  const isSel = formExpensePaymentMethod === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setFormExpensePaymentMethod(pm)}
                      className={`reports-expense-chip ${isSel ? 'active' : ''}`}
                    >
                      {pm}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 5: Paid To */}
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                Paid To <span style={{ fontWeight: 500, color: '#94A3B8' }}>(Vendor or Person - optional)</span>
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', background: '#FFFFFF' }}>
                <User size={14} color="#64748B" />
                <input
                  type="text"
                  placeholder="e.g. MSEDCL, CleanMart, Suresh..."
                  value={formExpensePaidTo}
                  onChange={(e) => setFormExpensePaidTo(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.84rem', color: '#1E293B', background: 'transparent' }}
                />
              </div>
            </div>

            {/* Row 6: Description */}
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                Description <span style={{ fontWeight: 500, color: '#94A3B8' }}>(optional)</span>
              </label>
              <textarea
                rows={2}
                placeholder="Details about the expense..."
                value={formExpenseDescription}
                onChange={(e) => setFormExpenseDescription(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
              />
            </div>

            {/* Row 7: Notes */}
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                Internal Notes <span style={{ fontWeight: 500, color: '#94A3B8' }}>(optional)</span>
              </label>
              <textarea
                rows={2}
                placeholder="Internal remarks, voucher #, receipt info..."
                value={formExpenseNotes}
                onChange={(e) => setFormExpenseNotes(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
              />
            </div>
          </div>

          <div className="reports-expense-modal-footer">
            <button
              type="button"
              onClick={() => setExpenseModalVisible(false)}
              style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #D1D5DB', background: '#FFFFFF', color: '#475569', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveExpense}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 18px', borderRadius: '8px', border: 'none', background: 'var(--primary, #3366CC)', color: '#FFFFFF', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(51, 102, 204, 0.25)' }}
            >
              <Check size={15} />
              <span>{expenseModalMode === 'ADD' ? 'Save Expense' : 'Update Expense'}</span>
            </button>
          </div>
        </div>
      </div>,
      document.body
    )}

    {/* View Expense Details Modal (Portal) */}
    {viewExpenseModalVisible && selectedExpense && createPortal(
      <div
        className="reports-expense-modal-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) setViewExpenseModalVisible(false);
        }}
      >
        <div className="reports-expense-modal-card" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
          <div className="reports-expense-modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="reports-expense-badge-id">{selectedExpense.id}</span>
              <span
                className="reports-expense-category-pill"
                style={{
                  backgroundColor: `${getCategoryColor(selectedExpense.category)}18`,
                  color: getCategoryColor(selectedExpense.category),
                }}
              >
                {getCategoryIcon(selectedExpense.category)}
                <span>{selectedExpense.category}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setViewExpenseModalVisible(false)}
              className="reports-expense-action-btn"
              title="Close"
            >
              <X size={16} />
            </button>
          </div>

          <div className="reports-expense-modal-body" style={{ gap: '16px' }}>
            {/* Big Amount Card */}
            <div
              style={{
                background: 'linear-gradient(135deg, #FEF2F2 0%, #FFF1F2 100%)',
                border: '1px solid #FECDD3',
                borderRadius: '10px',
                padding: '16px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9F1239', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Expense Amount
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 850, color: '#DC2626', marginTop: '4px' }}>
                ₹{Number(selectedExpense.amount).toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1E293B', marginTop: '2px' }}>
                {selectedExpense.name}
              </div>
            </div>

            {/* Details List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.84rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Date:</span>
                <span style={{ fontWeight: 700, color: '#1E293B' }}>{selectedExpense.date}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Payment Method:</span>
                <span style={{ fontWeight: 700, color: '#1E293B' }}>{selectedExpense.paymentMethod}</span>
              </div>
              {selectedExpense.paidTo && (
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B', fontWeight: 600 }}>Paid To:</span>
                  <span style={{ fontWeight: 700, color: '#1E293B' }}>{selectedExpense.paidTo}</span>
                </div>
              )}
              {selectedExpense.description && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B', fontWeight: 600 }}>Description:</span>
                  <span style={{ color: '#334155', lineHeight: '1.5' }}>{selectedExpense.description}</span>
                </div>
              )}
              {selectedExpense.notes && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: '#64748B', fontWeight: 600 }}>Internal Notes:</span>
                  <span style={{ color: '#334155', lineHeight: '1.5', background: '#F8FAFC', padding: '8px 10px', borderRadius: '6px' }}>{selectedExpense.notes}</span>
                </div>
              )}
            </div>
          </div>

          <div className="reports-expense-modal-footer">
            {!isReadOnly && (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenEditExpense(selectedExpense)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#2563EB', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteExpense(selectedExpense)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '8px', border: '1px solid #FCA5A5', background: '#FEF2F2', color: '#DC2626', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setViewExpenseModalVisible(false)}
              style={{ padding: '7px 16px', borderRadius: '8px', border: 'none', background: '#334155', color: '#FFFFFF', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Close
            </button>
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
    width: '100%',
    maxWidth: '100%',
    boxSizing: 'border-box',
    fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    color: 'var(--apple-text-primary, #332218)',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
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
    color: 'var(--text-primary, #37352F)',
    margin: 0,
    letterSpacing: '-0.5px',
  },
  liveIndicator: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#EDF3EC',
    color: '#059669',
    border: '1px solid #D3E5D2',
    padding: '3px 9px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '700',
  },
  liveDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#059669',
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
    backgroundColor: 'var(--apple-surface, #FFFFFF)',
    border: '1px solid var(--apple-border, #EEDFCF)',
    padding: '7px 12px',
    borderRadius: '8px',
    boxShadow: 'var(--apple-shadow-xs, 0 1px 2px rgba(15, 15, 15, 0.04))',
  },
  dateSelect: {
    border: 'none',
    outline: 'none',
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-primary, #37352F)',
    backgroundColor: 'transparent',
    cursor: 'pointer',
  },
  customDateBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--apple-surface, #FFFFFF)',
    border: '1px solid var(--apple-border, #EEDFCF)',
    padding: '6px 10px',
    borderRadius: '8px',
  },
  dateInput: {
    border: 'none',
    outline: 'none',
    fontSize: '12px',
    color: 'var(--text-primary, #37352F)',
    cursor: 'pointer',
    backgroundColor: 'transparent',
  },
  iconBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px',
    backgroundColor: 'var(--apple-surface, #FFFFFF)',
    border: '1px solid var(--apple-border, #EEDFCF)',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  exportBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary, #3366CC)',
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
    backgroundColor: 'var(--apple-surface, #FFFFFF)',
    borderRadius: '12px',
    padding: '18px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    border: '1px solid var(--apple-border, #EEDFCF)',
    boxShadow: 'var(--apple-shadow-card, 0 1px 2px rgba(15, 15, 15, 0.04))',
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
    color: 'var(--text-primary, #37352F)',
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
    backgroundColor: 'var(--apple-surface, #FFFFFF)',
    padding: '4px',
    borderRadius: '10px',
    border: '1px solid var(--apple-border, #EEDFCF)',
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
    backgroundColor: 'var(--primary, #3366CC)',
    color: '#FFFFFF',
    boxShadow: '0 2px 6px rgba(9, 51, 29, 0.25)',
  },
  inactiveTabButton: {
    backgroundColor: 'transparent',
    color: 'var(--text-primary, #37352F)',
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
    backgroundColor: 'var(--apple-surface, #FFFFFF)',
    borderRadius: '12px',
    padding: '20px',
    border: '1px solid var(--apple-border, #EEDFCF)',
    boxShadow: 'var(--apple-shadow-card, 0 1px 2px rgba(15, 15, 15, 0.04))',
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
    color: 'var(--text-primary, #37352F)',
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
    color: 'var(--primary, #3366CC)',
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
    color: 'var(--text-primary, #37352F)',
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
    color: 'var(--text-primary, #37352F)',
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
    color: 'var(--primary, #3366CC)',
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
    backgroundColor: 'var(--primary, #3366CC)',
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
    backgroundColor: 'var(--primary, #3366CC)',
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

export default CafeReports;
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  Share,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import { toast } from '../services/cafeToastService';
import { useAuth } from '../context/AuthContext';
import {
  orderService,
  billService,
  menuService,
  paymentService,
  settingsService,
  ownerReportService,
  addSettingsChangeListener,
} from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeOrder, CafeBill, CafeMenuItem, CafePayment, CafeSettingsConfig } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapPressable } from '../components/GsapScreenWrapper';
import { parseSafeDate, getLocalDateKey, isTodaySafe, isDateInRangeSafe, formatSafeTime, formatSafeDateTime } from '../utils/dateUtils';
import { ReportsSkeleton } from '../components/CafeSkeleton';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import { downloadOrShareCsv } from '../utils/fileExportUtils';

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

export const INITIAL_EXPENSES: CafeExpense[] = [
  {
    id: 'EXP-001',
    date: '2026-11-02',
    category: 'Electricity',
    name: 'Light Bill',
    amount: 2500,
    paymentMethod: 'UPI',
    paidTo: 'MSEDCL',
    description: 'Cafe monthly power charges',
    notes: 'Paid via GPay',
    createdAt: '2026-11-02T10:00:00.000Z',
  },
  {
    id: 'EXP-002',
    date: '2026-11-02',
    category: 'Salary',
    name: 'Staff Salary',
    amount: 8000,
    paymentMethod: 'Cash',
    paidTo: 'Ramesh Chef',
    description: 'Kitchen helper salary advance',
    notes: 'Cash voucher #401',
    createdAt: '2026-11-02T11:30:00.000Z',
  },
  {
    id: 'EXP-003',
    date: '2026-11-01',
    category: 'Maintenance',
    name: 'Fridge Repair',
    amount: 1200,
    paymentMethod: 'Cash',
    paidTo: 'CoolTech Services',
    description: 'Display chiller repair & coolant',
    notes: '3 months service warranty',
    createdAt: '2026-11-01T14:15:00.000Z',
  },
  {
    id: 'EXP-004',
    date: '2026-10-31',
    category: 'Internet',
    name: 'Broadband Bill',
    amount: 1499,
    paymentMethod: 'Bank Transfer',
    paidTo: 'Airtel Fiber',
    description: 'Cafe optical fiber wifi plan',
    notes: 'Autopay debit',
    createdAt: '2026-10-31T09:00:00.000Z',
  },
  {
    id: 'EXP-005',
    date: '2026-10-28',
    category: 'Cleaning',
    name: 'Cleaning Supplies',
    amount: 1850,
    paymentMethod: 'UPI',
    paidTo: 'CleanMart Traders',
    description: 'Detergents, floor wash, mops & wipes',
    notes: 'Delivered at back entrance',
    createdAt: '2026-10-28T16:00:00.000Z',
  },
];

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

type MainTab = 'OVERVIEW' | 'EXPENSES' | 'CHANNELS' | 'PAYMENTS' | 'ITEMS' | 'GST';
type DateFilter = 'Today' | 'Yesterday' | 'Last 7 Days' | 'This Month' | 'Custom Range';

const REPORT_SECTIONS: { key: MainTab; label: string; icon: keyof typeof Feather.glyphMap; subtitle: string }[] = [
  { key: 'OVERVIEW', label: 'Overview', icon: 'bar-chart-2', subtitle: 'KPIs, Hourly Trends & Summary' },
  { key: 'EXPENSES', label: 'Expenses', icon: 'dollar-sign', subtitle: 'Daily & Monthly Expense History' },
  { key: 'CHANNELS', label: 'Channels', icon: 'trending-up', subtitle: 'Dine-In, Takeaway' },
  { key: 'PAYMENTS', label: 'Payments', icon: 'credit-card', subtitle: 'Cash, UPI, Card' },
  { key: 'ITEMS', label: 'Menu Items', icon: 'coffee', subtitle: 'Best Sellers & Performance' },
  { key: 'GST', label: 'GST (GSTR-1)', icon: 'file-text', subtitle: 'B2B, B2CS, Tax Breakdown' },
];

const DATE_FILTER_OPTIONS: { key: DateFilter; label: string; subtitle: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: 'Today', label: 'Today', subtitle: "Current day's live sales", icon: 'clock' },
  { key: 'Yesterday', label: 'Yesterday', subtitle: 'Previous day records', icon: 'rotate-ccw' },
  { key: 'Last 7 Days', label: 'Last 7 Days', subtitle: 'Weekly performance', icon: 'calendar' },
  { key: 'This Month', label: 'This Month', subtitle: 'Month-to-date metrics', icon: 'archive' },
  { key: 'Custom Range', label: 'Custom Range', subtitle: 'Select starting to ending date', icon: 'calendar' },
];

interface TrendBar {
  label: string;
  sublabel: string;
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

interface PaymentSummary {
  method: string;
  label: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
  icon: keyof typeof Feather.glyphMap;
}

export const getCategoryIcon = (cat: string): keyof typeof Feather.glyphMap => {
  switch (cat) {
    case 'Electricity':
      return 'zap';
    case 'Salary':
      return 'users';
    case 'Rent':
      return 'home';
    case 'Maintenance':
      return 'tool';
    case 'Transport':
      return 'truck';
    case 'Cleaning':
      return 'droplet';
    case 'Internet':
      return 'wifi';
    case 'Marketing':
      return 'speaker';
    default:
      return 'tag';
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
      return COLORS.primary;
  }
};

export interface ReportsScreenProps {
  embedded?: boolean;
  branchId?: number | 'ALL';
  branchName?: string;
  initialDateFilter?: DateFilter;
  hideHeaderNavigation?: boolean;
  readOnly?: boolean;
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({
  embedded = false,
  branchId: branchIdProp,
  branchName,
  initialDateFilter,
  hideHeaderNavigation = false,
  readOnly = false,
}) => {
  const navigation = useNavigation<any>();
  const { businessId, token, user, selectedBranchId } = useAuth();
  const { language, tr, t, tDb } = useCafeLanguage();
  const isReadOnly = readOnly || hideHeaderNavigation || embedded;

  const branchId = useMemo(() => {
    if (branchIdProp !== undefined && branchIdProp !== null) return branchIdProp;
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return 1;
  }, [branchIdProp, user?.branchId, selectedBranchId]);

  // Core Data
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [bills, setBills] = useState<CafeBill[]>([]);
  const [payments, setPayments] = useState<CafePayment[]>([]);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active Filters & Tabs
  const [activeTab, setActiveTab] = useState<MainTab>('OVERVIEW');
  const [dateFilter, setDateFilter] = useState<DateFilter>(initialDateFilter || 'Today');

  useEffect(() => {
    if (initialDateFilter) {
      setDateFilter(initialDateFilter);
    }
  }, [initialDateFilter]);
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Dropdown States
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [sectionDropdownOpen, setSectionDropdownOpen] = useState(false);

  // Custom Date Range State
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [tempStartDate, setTempStartDate] = useState(customStartDate);
  const [tempEndDate, setTempEndDate] = useState(customEndDate);
  const [customDateModalVisible, setCustomDateModalVisible] = useState(false);

  // Download Modal & PDF Export States
  const [downloadModalVisible, setDownloadModalVisible] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Audit Modal
  const [auditModalVisible, setAuditModalVisible] = useState(false);

  // Expenses State & Storage
  const [expenses, setExpenses] = useState<CafeExpense[]>([]);
  const [expenseSearchQuery, setExpenseSearchQuery] = useState('');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('ALL');
  const [expensePaymentFilter, setExpensePaymentFilter] = useState('ALL');
  const [expenseCategoryDropdownOpen, setExpenseCategoryDropdownOpen] = useState(false);
  const [expensePaymentDropdownOpen, setExpensePaymentDropdownOpen] = useState(false);
  const [expensePage, setExpensePage] = useState(1);
  const EXPENSES_PER_PAGE = 7;

  // Add / Edit Expense Modal State
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [expenseModalMode, setExpenseModalMode] = useState<'ADD' | 'EDIT'>('ADD');
  const [formExpenseId, setFormExpenseId] = useState('');
  const [formExpenseDate, setFormExpenseDate] = useState('');
  const [formExpenseCategory, setFormExpenseCategory] = useState<string>('Miscellaneous');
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

  const loadExpenses = useCallback(async () => {
    try {
      const bParam = branchId && branchId !== 'ALL' ? Number(branchId) : undefined;
      const apiExpenses = await ownerReportService.getExpenses(businessId, bParam);
      if (Array.isArray(apiExpenses)) {
        const mapped: CafeExpense[] = apiExpenses.map((e: any) => ({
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
        await AsyncStorage.setItem(expenseStorageKey, JSON.stringify(mapped));
        return;
      }
    } catch (apiErr) {
      console.warn('Backend getExpenses failed, reading local cache:', apiErr);
    }
    try {
      const stored = await AsyncStorage.getItem(expenseStorageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setExpenses(parsed);
          return;
        }
      }
      setExpenses([]);
    } catch (err) {
      console.warn('Failed to load expenses from storage:', err);
      setExpenses([]);
    }
  }, [businessId, branchId, expenseStorageKey]);

  const saveExpenses = useCallback(async (newExpenses: CafeExpense[]) => {
    setExpenses(newExpenses);
    try {
      await AsyncStorage.setItem(expenseStorageKey, JSON.stringify(newExpenses));
    } catch (err) {
      console.warn('Failed to save expenses to storage:', err);
    }
  }, [expenseStorageKey]);

  const loadData = useCallback(async () => {
    try {
      const bParam = branchId && branchId !== 'ALL' ? Number(branchId) : undefined;
      const [oList, bList, pList, mList, cfg] = await Promise.all([
        orderService.getOrders(businessId, undefined, undefined, bParam, true).catch(() => []),
        billService.getBills(businessId, undefined, bParam, true).catch(() => []),
        paymentService.getPayments(businessId, undefined, bParam).catch(() => []),
        menuService.getMenuItems(businessId, undefined, bParam, true).catch(() => []),
        settingsService.getSettings(businessId).catch(() => null),
      ]);
      setOrders(oList);
      setBills(bList);
      setPayments(pList);
      setMenuItems(mList);
      if (cfg) setSettings(cfg);
      await loadExpenses();
    } catch (e) {
      console.warn('Reports load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, branchId, loadExpenses]);

  useEffect(() => {
    loadData();
  }, [loadData, token]);

  useRealTimeSync(
    [
      'BILL_CREATED',
      'BILL_UPDATED',
      'ORDER_CREATED',
      'ORDER_UPDATED',
      'PAYMENT_RECORDED',
      'MENU_UPDATED',
      'SETTINGS_UPDATED',
      'EXPENSE_CREATED',
      'EXPENSE_DELETED',
      'BRANCH_UPDATED',
    ],
    () => {
      loadData();
    },
    [loadData]
  );

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const unsub = addSettingsChangeListener((newCfg) => {
      setSettings(newCfg);
    });
    return unsub;
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Date Range Calculation matching CafeReports.tsx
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
      const yest = new Date(now);
      yest.setDate(now.getDate() - 1);
      return { start: startOfDay(yest), end: endOfDay(yest), label: 'Yesterday' };
    }
    if (dateFilter === 'Last 7 Days') {
      const sevenDaysAgo = new Date(now);
      sevenDaysAgo.setDate(now.getDate() - 6);
      return { start: startOfDay(sevenDaysAgo), end: endOfDay(now), label: 'Last 7 Days' };
    }
    if (dateFilter === 'Custom Range') {
      const startD = new Date(customStartDate ? `${customStartDate}T00:00:00` : Date.now());
      const endD = new Date(customEndDate ? `${customEndDate}T23:59:59` : Date.now());
      const validStart = isNaN(startD.getTime()) ? now : startD;
      const validEnd = isNaN(endD.getTime()) ? now : endD;
      const sFormatted = validStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const eFormatted = validEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      return {
        start: startOfDay(validStart),
        end: endOfDay(validEnd),
        label: `${sFormatted} - ${eFormatted}`,
      };
    }
    // This Month
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: startOfDay(firstDay), end: endOfDay(now), label: 'This Month' };
  }, [dateFilter, customStartDate, customEndDate]);

  const isDateInRange = useCallback(
    (dateStr?: string | null): boolean => {
      if (!dateStr) return false;
      if (dateFilter === 'Today') {
        return isTodaySafe(dateStr);
      }
      return isDateInRangeSafe(dateStr, filterRange.start, filterRange.end);
    },
    [dateFilter, filterRange]
  );

  // Filtered Data based on Date Range and Branch
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (branchId && branchId !== 'ALL') {
        const oBranch = (o as any).branchId != null ? Number((o as any).branchId) : 1;
        if (oBranch !== Number(branchId)) return false;
      }
      return isDateInRange(o.createdAt || o.updatedAt);
    });
  }, [orders, isDateInRange, branchId]);

  const nonCancelledOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status !== 'CANCELLED');
  }, [filteredOrders]);

  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      if (branchId && branchId !== 'ALL') {
        const bBranch = (b as any).branchId != null ? Number((b as any).branchId) : 1;
        if (bBranch !== Number(branchId)) return false;
      }
      return isDateInRange(b.paidAt || b.createdAt);
    });
  }, [bills, isDateInRange, branchId]);

  const paidBills = useMemo(() => {
    return filteredBills.filter((b) => b.status === 'PAID');
  }, [filteredBills]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (branchId && branchId !== 'ALL') {
        const pBranch = (p as any).branchId != null ? Number((p as any).branchId) : 1;
        if (pBranch !== Number(branchId)) return false;
      }
      return isDateInRange(p.completedAt || p.createdAt);
    });
  }, [payments, isDateInRange, branchId]);

  const successfulPayments = useMemo(() => {
    return filteredPayments.filter((p) => p.status === 'SUCCESS');
  }, [filteredPayments]);

  // Financial Metrics Calculation
  const metrics = useMemo(() => {
    const totalOrders = nonCancelledOrders.length;

    // Revenue backed by paid bills or payments
    let revenue = paidBills.reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    if (revenue === 0 && successfulPayments.length > 0) {
      revenue = successfulPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
    }
    if (revenue === 0 && nonCancelledOrders.length > 0) {
      revenue = nonCancelledOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);
    }

    // Taxable & GST
    const taxableSales = paidBills.reduce((acc, b) => acc + (b.subtotal || 0), 0) || Math.round(revenue / 1.05);
    const totalGst = paidBills.reduce((acc, b) => acc + (b.gstAmount || 0), 0) || Math.round(revenue - taxableSales);
    const cgst = Number((totalGst / 2).toFixed(2));
    const sgst = Number((totalGst / 2).toFixed(2));

    const aov = totalOrders > 0 ? Math.round(revenue / totalOrders) : 0;

    return {
      revenue,
      totalOrders,
      taxableSales,
      totalGst,
      cgst,
      sgst,
      aov,
    };
  }, [nonCancelledOrders, paidBills, successfulPayments]);

  // Order Channels (Dine-In, Takeaway)
  const channelData = useMemo(() => {
    let dineInAmt = 0;
    let dineInCount = 0;
    let takeawayAmt = 0;
    let takeawayCount = 0;

    nonCancelledOrders.forEach((o) => {
      const amt = Number(o.totalAmount) || 0;
      if (o.orderType === 'TAKEAWAY') {
        takeawayAmt += amt;
        takeawayCount += 1;
      } else {
        dineInAmt += amt;
        dineInCount += 1;
      }
    });

    const totalAmt = dineInAmt + takeawayAmt || 1;

    return [
      {
        type: 'Dine-In',
        label: 'Dine-In Table Service',
        orders: dineInCount,
        amount: dineInAmt,
        percentage: Math.round((dineInAmt / totalAmt) * 100),
        color: COLORS.primary,
        icon: 'coffee' as const,
      },
      {
        type: 'Takeaway',
        label: 'Parcel & Takeaway',
        orders: takeawayCount,
        amount: takeawayAmt,
        percentage: Math.round((takeawayAmt / totalAmt) * 100),
        color: COLORS.secondary,
        icon: 'shopping-bag' as const,
      },
    ];
  }, [nonCancelledOrders]);

  // Payment Breakdown (UPI, Cash, Card)
  const paymentBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number; color: string; label: string; icon: keyof typeof Feather.glyphMap }> = {
      UPI: { amount: 0, count: 0, color: '#7C3AED', label: 'UPI / QR Scan', icon: 'smartphone' },
      CASH: { amount: 0, count: 0, color: '#16A34A', label: 'Cash Tender', icon: 'dollar-sign' },
      CARD: { amount: 0, count: 0, color: '#2563EB', label: 'Credit / Debit Card', icon: 'credit-card' },
    };

    const resolveMethod = (rawMethod: string) => {
      const m = (rawMethod || '').toUpperCase();
      if (m.includes('UPI') || m.includes('QR')) return 'UPI';
      if (m.includes('CARD') || m.includes('POS')) return 'CARD';
      return 'CASH';
    };

    // Primary: payments
    if (successfulPayments.length > 0) {
      successfulPayments.forEach((p) => {
        const key = resolveMethod(p.paymentMethod || 'CASH');
        const target = map[key];
        target.amount += Number(p.amount) || 0;
        target.count += 1;
      });
    } else {
      // Fallback: derive from paid bills
      paidBills.forEach((b) => {
        const key = resolveMethod(b.paymentMethod || 'CASH');
        const target = map[key];
        target.amount += Number(b.grandTotal) || 0;
        target.count += 1;
      });
    }

    const totalCollected = Object.values(map).reduce((sum, item) => sum + item.amount, 0);

    const list: PaymentSummary[] = Object.keys(map).map((key) => ({
      method: key,
      label: map[key].label,
      amount: map[key].amount,
      count: map[key].count,
      percentage: totalCollected > 0 ? Math.round((map[key].amount / totalCollected) * 100) : 0,
      color: map[key].color,
      icon: map[key].icon,
    }));

    return {
      list: list.filter((p) => p.amount > 0 || totalCollected === 0),
      allMethods: list,
      totalCollected: totalCollected || metrics.revenue,
    };
  }, [successfulPayments, paidBills, metrics.revenue]);

  // Sold Items Summary with category linking
  const itemsSoldSummary = useMemo(() => {
    const map: Record<string, SoldItemSummary> = {};

    nonCancelledOrders.forEach((ord) => {
      (ord.items || []).forEach((item) => {
        const itemName = item.itemName || 'Item';
        const qty = Number(item.quantity) || 1;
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
  }, [nonCancelledOrders, menuItems]);

  const totalItemsSold = useMemo(() => {
    return itemsSoldSummary.reduce((sum, it) => sum + it.quantity, 0);
  }, [itemsSoldSummary]);

  // Top 5 Selling Items for Overview
  const topSellingItems = useMemo(() => {
    return itemsSoldSummary.slice(0, 5);
  }, [itemsSoldSummary]);

  // Categories list for Items Tab
  const itemCategories = useMemo(() => {
    const set = new Set<string>();
    itemsSoldSummary.forEach((it) => set.add(it.category));
    return ['ALL', ...Array.from(set)];
  }, [itemsSoldSummary]);

  // Filtered Item Rows based on search query & category
  const filteredItemRows = useMemo(() => {
    return itemsSoldSummary.filter((it) => {
      const matchCat = selectedCategory === 'ALL' || it.category.toUpperCase() === selectedCategory.toUpperCase();
      const matchSearch =
        !itemSearchQuery.trim() ||
        it.name.toLowerCase().includes(itemSearchQuery.toLowerCase()) ||
        it.category.toLowerCase().includes(itemSearchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [itemsSoldSummary, selectedCategory, itemSearchQuery]);

  // Visual Sales Trend Bars (Hour-wise for Today/Yesterday, Day-wise for 7 Days/Month)
  const salesTrendData = useMemo((): TrendBar[] => {
    const bars: TrendBar[] = [];

    if (dateFilter === 'Today' || dateFilter === 'Yesterday') {
      const slots = [
        { label: '08-11h', sublabel: 'Morning', startH: 8, endH: 11 },
        { label: '11-14h', sublabel: 'Lunch', startH: 11, endH: 14 },
        { label: '14-17h', sublabel: 'Tea/Cafe', startH: 14, endH: 17 },
        { label: '17-20h', sublabel: 'Evening', startH: 17, endH: 20 },
        { label: '20-23h', sublabel: 'Dinner', startH: 20, endH: 23 },
      ];

      slots.forEach((slot) => {
        let dineIn = 0;
        let takeaway = 0;

        nonCancelledOrders.forEach((o) => {
          const d = parseSafeDate(o.createdAt) || new Date();
          const h = d.getHours();
          if (h >= slot.startH && h < slot.endH) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: slot.label,
          sublabel: slot.sublabel,
          dineIn,
          takeaway,
          total: dineIn + takeaway,
        });
      });
    } else {
      // 7 Days, Month, or Custom Range
      let daysCount = 7;
      if (dateFilter === 'Last 7 Days') daysCount = 7;
      else if (dateFilter === 'This Month') daysCount = 14;
      else if (dateFilter === 'Custom Range') {
        const diffDays = Math.max(
          Math.round((filterRange.end - filterRange.start) / 86400000),
          1
        );
        daysCount = Math.min(diffDays, 14);
      }
      const endDateRef = new Date(filterRange.end);

      for (let i = daysCount - 1; i >= 0; i--) {
        const targetDate = new Date(endDateRef.getTime() - i * 86400000);
        const dateLabel = targetDate.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        });
        const dayName = targetDate.toLocaleDateString('en-IN', { weekday: 'short' });

        let dineIn = 0;
        let takeaway = 0;

        nonCancelledOrders.forEach((o) => {
          const oDate = parseSafeDate(o.createdAt) || new Date();
          if (oDate.toDateString() === targetDate.toDateString()) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: dateLabel,
          sublabel: dayName,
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

  // Dynamic Expense Metrics (Requirement 6: Only Two Cards: Today's Expenses & Monthly Expenses)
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

  // Filtered Expenses (Requirement 5: Search & Filters)
  const filteredExpenses = useMemo(() => {
    const q = expenseSearchQuery.trim().toLowerCase();

    return expenses.filter((exp) => {
      // 1. Search Query: Search by Expense ID or Expense Name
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

      // 4. Date Range Filter (Uses the screen's active filterRange)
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

  // Expenses within active date filter range for PDF & CSV reports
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
    return Math.round(metrics.revenue - totalPeriodExpenses);
  }, [metrics.revenue, totalPeriodExpenses]);

  const expenseCategoryBreakdown = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    for (const exp of dateFilteredExpenses) {
      const cat = exp.category || 'Miscellaneous';
      if (!map[cat]) map[cat] = { count: 0, total: 0 };
      map[cat].count += 1;
      map[cat].total += Number(exp.amount) || 0;
    }
    return Object.entries(map)
      .map(([category, data]) => ({
        category,
        total: data.total,
        count: data.count,
        percentage: totalPeriodExpenses > 0 ? Math.round((data.total / totalPeriodExpenses) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [dateFilteredExpenses, totalPeriodExpenses]);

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
    const isPredefined = (EXPENSE_CATEGORIES as readonly string[]).includes(exp.category);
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

  const handleSaveExpense = async () => {
    const cleanDate = formExpenseDate.trim();
    if (!cleanDate) {
      Alert.alert('Validation Error', 'Expense Date is mandatory.');
      return;
    }
    const amt = parseFloat(formExpenseAmount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Validation Error', 'Amount must be greater than zero.');
      return;
    }

    const finalCategory =
      formExpenseCategory === 'Custom'
        ? formExpenseCustomCategory.trim() || 'Miscellaneous'
        : formExpenseCategory;

    // Expense Name is optional; if left empty, defaults to selected category or "Expense"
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
      const bParam = branchId && branchId !== 'ALL' ? Number(branchId) : undefined;
      try {
        const res = await ownerReportService.createExpense(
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
        );
        if (res?.id) {
          newExp.numericId = res.id;
        }
      } catch (e) {
        console.warn('Backend expense create failed, retained locally:', e);
      }
      const updated = [newExp, ...expenses];
      await saveExpenses(updated);
      toast.saved(`Expense ${newExp.id} added successfully`);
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
      await saveExpenses(updated);
      toast.saved(`Expense ${formExpenseId} updated successfully`);
    }
    setExpenseModalVisible(false);
  };

  const handleDeleteExpense = (exp: CafeExpense) => {
    Alert.alert(
      'Delete Expense',
      `Are you sure you want to permanently delete expense "${exp.id} - ${exp.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updated = expenses.filter((e) => e.id !== exp.id);
            await saveExpenses(updated);
            if (selectedExpense?.id === exp.id) {
              setViewExpenseModalVisible(false);
              setSelectedExpense(null);
            }
            if (exp.numericId) {
              ownerReportService.deleteExpense(exp.numericId, businessId).catch((err) => {
                console.warn('Backend expense delete failed:', err);
              });
            }
            toast.saved(`Expense ${exp.id} deleted`);
          },
        },
      ]
    );
  };

  const handleOpenViewExpense = (exp: CafeExpense) => {
    setSelectedExpense(exp);
    setViewExpenseModalVisible(true);
  };

  // Unified Date-Wise HTML generator for PDF download & print
  const generateDateWiseReportHtml = useCallback(() => {
    const cafeName = settings?.restaurantName || 'Ajalkar Boutique Café';
    const gstin = settings?.gstin || '27AADCB2230M1ZP';
    const address = settings?.address || 'Main High Street, Pune';
    const phone = settings?.phone || '+91 98765 43210';
    const periodLabel = `${filterRange.label} (${dateFilter})`;
    const generatedAt = new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const invoiceRecords = paidBills.length > 0 ? paidBills : filteredOrders;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${cafeName} - Date-Wise Report (${filterRange.label})</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 26px;
            color: #2D2319;
            background: #FFFFFF;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #5C3A21;
            padding-bottom: 14px;
            margin-bottom: 18px;
          }
          .brand-title {
            font-size: 22px;
            font-weight: 800;
            color: #5C3A21;
            margin: 0;
          }
          .brand-subtitle {
            font-size: 11px;
            color: #795548;
            margin-top: 3px;
          }
          .report-tag {
            text-align: right;
          }
          .report-name {
            font-size: 16px;
            font-weight: 800;
            color: #2D2319;
            margin: 0;
          }
          .report-period {
            font-size: 12px;
            font-weight: 700;
            color: #8B5E34;
            margin-top: 3px;
          }
          .kpi-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 18px;
          }
          .kpi-box {
            background: #FDFBF7;
            border: 1px solid #E6DCCD;
            border-radius: 8px;
            padding: 10px 14px;
          }
          .kpi-label {
            font-size: 9.5px;
            font-weight: 700;
            color: #8B5E34;
            letter-spacing: 0.5px;
          }
          .kpi-val {
            font-size: 18px;
            font-weight: 800;
            color: #2D2319;
            margin-top: 3px;
          }
          .two-col {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 14px;
            margin-bottom: 18px;
          }
          .section-heading {
            font-size: 14px;
            font-weight: 700;
            color: #5C3A21;
            margin: 14px 0 8px 0;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11.5px;
            margin-bottom: 16px;
          }
          th {
            background: #5C3A21;
            color: #FFFFFF;
            text-align: left;
            padding: 7px 9px;
            font-weight: 700;
          }
          td {
            padding: 6.5px 9px;
            border-bottom: 1px solid #EAE0D5;
          }
          tbody tr:nth-child(even) {
            background: #FAF6F0;
          }
          .badge {
            display: inline-block;
            background: #F0E6D8;
            color: #5C3A21;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 9.5px;
            font-weight: 700;
          }
          .footer {
            margin-top: 24px;
            padding-top: 10px;
            border-top: 1px solid #EAE0D5;
            display: flex;
            justify-content: space-between;
            font-size: 10.5px;
            color: #8B5E34;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="brand-title">${cafeName}</h1>
            <div class="brand-subtitle">${address} • Ph: ${phone}</div>
            <div class="brand-subtitle">GSTIN: <strong>${gstin}</strong></div>
          </div>
          <div class="report-tag">
            <h2 class="report-name">Date-Wise Sales & Tax Audit Report</h2>
            <div class="report-period">Period: ${periodLabel}</div>
            <div class="brand-subtitle">Generated: ${generatedAt}</div>
          </div>
        </div>

        <!-- 1. Executive KPIs Grid -->
        <div class="kpi-grid">
          <div class="kpi-box">
            <div class="kpi-label">GROSS REVENUE</div>
            <div class="kpi-val">₹${Math.round(metrics.revenue).toLocaleString('en-IN')}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">TOTAL ORDERS</div>
            <div class="kpi-val">${metrics.totalOrders}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">AVERAGE TICKET (AOV)</div>
            <div class="kpi-val">₹${metrics.aov}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">NET TAXABLE TURNOVER</div>
            <div class="kpi-val">₹${Math.round(metrics.taxableSales).toLocaleString('en-IN')}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">TOTAL GST 5%</div>
            <div class="kpi-val">₹${Math.round(metrics.totalGst).toLocaleString('en-IN')}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">PORTIONS DISPENSED</div>
            <div class="kpi-val">${totalItemsSold}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">OPERATING EXPENSES</div>
            <div class="kpi-val" style="color: #b91c1c;">₹${Math.round(totalPeriodExpenses).toLocaleString('en-IN')}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">NET OPERATING BALANCE</div>
            <div class="kpi-val" style="color: ${netOperatingSurplus >= 0 ? '#047857' : '#b91c1c'};">₹${netOperatingSurplus.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- 2. Dining Channels & Payment Tenders Side-by-Side -->
        <div class="two-col">
          <div>
            <h3 class="section-heading">Dining Channels Breakdown</h3>
            <table>
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Orders</th>
                  <th>Sales</th>
                  <th style="text-align: right;">Share</th>
                </tr>
              </thead>
              <tbody>
                ${channelData.map((c) => `
                  <tr>
                    <td><strong>${c.type}</strong></td>
                    <td>${c.orders}</td>
                    <td>₹${Math.round(c.amount).toLocaleString('en-IN')}</td>
                    <td style="text-align: right;">${c.percentage}%</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div>
            <h3 class="section-heading">Payment Tenders & Collections</h3>
            <table>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Count</th>
                  <th>Collected</th>
                  <th style="text-align: right;">Share</th>
                </tr>
              </thead>
              <tbody>
                ${paymentBreakdown.list.map((p) => `
                  <tr>
                    <td><strong>${p.label}</strong></td>
                    <td>${p.count}</td>
                    <td>₹${Math.round(p.amount).toLocaleString('en-IN')}</td>
                    <td style="text-align: right;">${p.percentage}%</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3. Top Dispensed Menu Items -->
        <h3 class="section-heading">Top Dispensed Menu Items (${periodLabel})</h3>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Dish / Beverage Name</th>
              <th>Category</th>
              <th>Quantity Dispensed</th>
              <th>Avg Price</th>
              <th style="text-align: right;">Total Sales</th>
            </tr>
          </thead>
          <tbody>
            ${topSellingItems.map((it, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td><strong>${it.name}</strong></td>
                <td><span class="badge">${it.category}</span></td>
                <td>${it.quantity} portions</td>
                <td>₹${Math.round(it.avgUnitPrice)}</td>
                <td style="text-align: right; font-weight: bold;">₹${Math.round(it.revenue).toLocaleString('en-IN')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- 4. GSTR-1 Sales & Tax Invoices Register -->
        <h3 class="section-heading">GSTR-1 Tax Invoice Register (${invoiceRecords.length} records)</h3>
        <table>
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Date & Time</th>
              <th>Table / Channel</th>
              <th>Taxable Value</th>
              <th>CGST (2.5%)</th>
              <th>SGST (2.5%)</th>
              <th style="text-align: right;">Invoice Total</th>
            </tr>
          </thead>
          <tbody>
            ${invoiceRecords.map((b: any) => {
              const billNum = b.billNumber || b.id || (b.orderNumber ? `INV-${b.orderNumber.replace(/^ORD-/, '')}` : `INV-${b.id}`);
              let bDate = '';
              try {
                const parsed = new Date(b.createdAt || Date.now());
                bDate = isNaN(parsed.getTime()) ? new Date().toLocaleDateString('en-IN') : parsed.toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
              } catch {
                bDate = new Date().toLocaleDateString('en-IN');
              }
              const tableInfo = b.tableNumber ? `Table ${b.tableNumber}` : b.orderType || 'Dine-In';
              const grand = Number(b.grandTotal || b.totalAmount) || 0;
              const subtotal = Number(b.subtotal || b.taxableAmount) || Math.round(grand / 1.05);
              const gst = Number(b.gstAmount || b.taxAmount) || Math.round(grand - subtotal);
              const halfGst = (gst / 2).toFixed(2);

              return `
                <tr>
                  <td><strong>${billNum}</strong></td>
                  <td>${bDate}</td>
                  <td>${tableInfo}</td>
                  <td>₹${subtotal}</td>
                  <td>₹${halfGst}</td>
                  <td>₹${halfGst}</td>
                  <td style="text-align: right; font-weight: bold;">₹${grand}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #f5ede6; font-weight: bold;">
              <td colspan="3">Total Summary</td>
              <td>₹${Math.round(metrics.taxableSales).toLocaleString('en-IN')}</td>
              <td>₹${Math.round(metrics.cgst).toLocaleString('en-IN')}</td>
              <td>₹${Math.round(metrics.sgst).toLocaleString('en-IN')}</td>
              <td style="text-align: right;">₹${Math.round(metrics.revenue).toLocaleString('en-IN')}</td>
            </tr>
          </tfoot>
        </table>

        <!-- 5. Cafe Expense History & Operating Cost Ledger -->
        <h3 class="section-heading">Cafe Expense History & Operating Costs (${dateFilteredExpenses.length} records)</h3>
        <table>
          <thead>
            <tr>
              <th>Expense ID</th>
              <th>Date</th>
              <th>Category</th>
              <th>Expense Name</th>
              <th>Payment Method</th>
              <th>Paid To</th>
              <th style="text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${dateFilteredExpenses.length === 0 ? `
              <tr>
                <td colspan="7" style="text-align: center; color: #888; padding: 12px;">No expenses recorded in this period</td>
              </tr>
            ` : dateFilteredExpenses.map((e) => `
              <tr>
                <td><strong>${e.id}</strong></td>
                <td>${e.date}</td>
                <td><span class="badge">${e.category}</span></td>
                <td><strong>${e.name}</strong>${e.description ? `<br><small style="color: #666;">${e.description}</small>` : ''}</td>
                <td>${e.paymentMethod}</td>
                <td>${e.paidTo || '-'}</td>
                <td style="text-align: right; font-weight: bold; color: #b91c1c;">₹${Number(e.amount).toLocaleString('en-IN')}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #fdf2f2; font-weight: bold;">
              <td colspan="6">Total Period Operating Expenses</td>
              <td style="text-align: right; color: #b91c1c;">₹${Math.round(totalPeriodExpenses).toLocaleString('en-IN')}</td>
            </tr>
            <tr style="background: ${netOperatingSurplus >= 0 ? '#ecfdf5' : '#fef2f2'}; font-weight: 800; font-size: 13px;">
              <td colspan="6">Net Operating Balance (Revenue - Expenses)</td>
              <td style="text-align: right; color: ${netOperatingSurplus >= 0 ? '#047857' : '#b91c1c'};">₹${netOperatingSurplus.toLocaleString('en-IN')}</td>
            </tr>
          </tfoot>
        </table>

        <div class="footer">
          <div>Verified Date-Wise POS Record • Confidential & Proprietary</div>
          <div>Bistro POS Pro System • ${cafeName}</div>
        </div>
      </body>
      </html>
    `;
  }, [
    settings,
    dateFilter,
    filterRange,
    metrics,
    totalItemsSold,
    channelData,
    paymentBreakdown,
    topSellingItems,
    paidBills,
    filteredOrders,
    dateFilteredExpenses,
    totalPeriodExpenses,
    netOperatingSurplus,
  ]);

  // Unified Date-Wise CSV generator
  const generateDateWiseReportCsv = useCallback(() => {
    const cafeName = settings?.restaurantName || 'Ajalkar Boutique Café';
    const gstin = settings?.gstin || '27AADCB2230M1ZP';
    const headerMeta = `Restaurant,"${cafeName}"\nGSTIN,"${gstin}"\nReport,"Date-Wise Sales & Tax Audit Report"\nPeriod,"${filterRange.label} (${dateFilter})"\nGenerated,"${new Date().toLocaleString('en-IN')}"\n\n`;

    const summaryLines = [
      '--- FINANCIAL SUMMARY ---',
      'Metric,Value',
      `Gross Sales Revenue (INR),${Math.round(metrics.revenue)}`,
      `Total Orders,${metrics.totalOrders}`,
      `Average Order Value (INR),${metrics.aov}`,
      `Net Taxable Sales (INR),${Math.round(metrics.taxableSales)}`,
      `Total GST 5% (INR),${Math.round(metrics.totalGst)}`,
      `CGST 2.5% (INR),${Math.round(metrics.cgst)}`,
      `SGST 2.5% (INR),${Math.round(metrics.sgst)}`,
      `Items Dispensed,${totalItemsSold}`,
      `Total Operating Expenses (INR),${Math.round(totalPeriodExpenses)}`,
      `Net Operating Balance (INR),${netOperatingSurplus}`,
      '',
      '--- DINING CHANNELS ---',
      'Channel,Orders,Gross Revenue (INR),Share (%)',
      ...channelData.map(
        (c) => `"${c.type}",${c.orders},${Math.round(c.amount)},${c.percentage}%`
      ),
      '',
      '--- PAYMENT TENDERS ---',
      'Payment Method,Transactions,Amount (INR),Share (%)',
      ...paymentBreakdown.list.map(
        (p) => `"${p.label}",${p.count},${Math.round(p.amount)},${p.percentage}%`
      ),
      '',
      '--- INVOICE TRANSACTIONS REGISTER ---',
      'Invoice Number,Date,Order Number,Table / Channel,Taxable Value (INR),CGST 2.5% (INR),SGST 2.5% (INR),Total GST (INR),Grand Total (INR)',
    ];

    const invoiceRecords = paidBills.length > 0 ? paidBills : filteredOrders;
    const invoiceLines = invoiceRecords.map((b: any) => {
      const billNum = b.billNumber || b.id || (b.orderNumber ? `INV-${b.orderNumber.replace(/^ORD-/, '')}` : `INV-${b.id}`);
      let bDate = '';
      try {
        const parsed = new Date(b.createdAt || Date.now());
        bDate = isNaN(parsed.getTime()) ? new Date().toISOString().split('T')[0] : parsed.toISOString().split('T')[0];
      } catch {
        bDate = new Date().toISOString().split('T')[0];
      }
      const tableInfo = b.tableNumber ? `Table ${b.tableNumber}` : b.orderType || 'Dine-In';
      const grand = Number(b.grandTotal || b.totalAmount) || 0;
      const subtotal = Number(b.subtotal || b.taxableAmount) || Math.round(grand / 1.05);
      const gst = Number(b.gstAmount || b.taxAmount) || Math.round(grand - subtotal);
      const halfGst = (gst / 2).toFixed(2);
      return `"${billNum}","${bDate}","${b.orderNumber || ''}","${tableInfo}",${subtotal},${halfGst},${halfGst},${gst},${grand}`;
    });

    const totalInvoiceLine = `Total Summary,-,-,-,${Math.round(metrics.taxableSales)},${Math.round(metrics.cgst)},${Math.round(metrics.sgst)},${Math.round(metrics.totalGst)},${Math.round(metrics.revenue)}`;

    const expenseLines = [
      '',
      '--- CAFE OPERATING EXPENSES REGISTER ---',
      'Expense ID,Date,Category,Expense Name,Payment Method,Paid To,Description,Notes,Amount (INR)',
      ...dateFilteredExpenses.map(
        (e) =>
          `"${e.id}","${e.date}","${e.category}","${(e.name || '').replace(/"/g, '""')}","${e.paymentMethod}","${(e.paidTo || '').replace(/"/g, '""')}","${(e.description || '').replace(/"/g, '""')}","${(e.notes || '').replace(/"/g, '""')}",${e.amount}`
      ),
      `Total Operating Expenses,-,-,-,-,-,-,-,${Math.round(totalPeriodExpenses)}`,
      `Net Operating Balance (Revenue - Expenses),-,-,-,-,-,-,-,${netOperatingSurplus}`,
    ];

    return headerMeta + [...summaryLines, ...invoiceLines, totalInvoiceLine, ...expenseLines].join('\n');
  }, [
    settings,
    dateFilter,
    filterRange,
    metrics,
    totalItemsSold,
    channelData,
    paymentBreakdown,
    paidBills,
    filteredOrders,
    dateFilteredExpenses,
    totalPeriodExpenses,
    netOperatingSurplus,
  ]);

  // Unified Date-Wise Text Summary
  const generateDateWiseTextSummary = useCallback(() => {
    const cafeName = settings?.restaurantName || 'Ajalkar Boutique Café';
    return `${cafeName.toUpperCase()}
DATE-WISE SALES, TAX & EXPENSE REPORT
Period: ${filterRange.label} (${dateFilter})
Generated: ${new Date().toLocaleString('en-IN')}

FINANCIAL SUMMARY:
• Gross Revenue: ₹${Math.round(metrics.revenue).toLocaleString()}
• Total Orders: ${metrics.totalOrders}
• Average Ticket (AOV): ₹${metrics.aov}
• Net Taxable Value: ₹${Math.round(metrics.taxableSales).toLocaleString()}
• GST (5% Food): ₹${Math.round(metrics.totalGst).toLocaleString()} (CGST: ₹${Math.round(metrics.cgst)} | SGST: ₹${Math.round(metrics.sgst)})
• Total Items Dispensed: ${totalItemsSold} portions

OPERATING EXPENSES & CASH FLOW:
• Total Operating Expenses: ₹${Math.round(totalPeriodExpenses).toLocaleString()}
• Net Operating Balance: ₹${netOperatingSurplus.toLocaleString()}
• Expenses Recorded: ${dateFilteredExpenses.length}

CHANNELS:
${channelData.map((c) => `• ${c.label}: ${c.orders} orders | ₹${Math.round(c.amount).toLocaleString()} (${c.percentage}%)`).join('\n')}

PAYMENTS:
${paymentBreakdown.list.map((p) => `• ${p.label}: ${p.count} txns | ₹${Math.round(p.amount).toLocaleString()} (${p.percentage}%)`).join('\n')}

TOP DISHES:
${topSellingItems.map((it, idx) => `${idx + 1}. ${it.name} - ${it.quantity} portions | ₹${Math.round(it.revenue)}`).join('\n')}

Good Food, Better Mood • Bistro POS Pro`;
  }, [
    settings,
    dateFilter,
    filterRange,
    metrics,
    totalItemsSold,
    channelData,
    paymentBreakdown,
    topSellingItems,
    dateFilteredExpenses,
    totalPeriodExpenses,
    netOperatingSurplus,
  ]);

  // Quick Preset Helper for Custom Date Modal
  const handleApplyPresetDays = (days: number) => {
    const end = new Date();
    const start = new Date(end.getTime() - (days - 1) * 86400000);
    setTempStartDate(start.toISOString().split('T')[0]);
    setTempEndDate(end.toISOString().split('T')[0]);
  };

  const handleApplyCustomDates = () => {
    if (!tempStartDate || !tempEndDate) {
      Alert.alert('Invalid Range', 'Please select both start and end date.');
      return;
    }
    setCustomStartDate(tempStartDate);
    setCustomEndDate(tempEndDate);
    setDateFilter('Custom Range');
    setCustomDateModalVisible(false);
    setDateDropdownOpen(false);
  };

  // Download Action Handlers
  const handleDownloadPdf = async () => {
    const cleanDate = filterRange.label.replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `Cafe_Sales_Report_${cleanDate}`;

    try {
      // 1. Close modal first so Android dialogs and modal backdrops don't freeze or block native intents
      setDownloadModalVisible(false);
      setIsGeneratingPdf(true);
      await new Promise((resolve) => setTimeout(resolve, 200));

      const html = generateDateWiseReportHtml();

      if (Platform.OS === 'web') {
        // Web Platform: Open dedicated clean window to trigger native Print / Save as PDF
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.open();
          printWindow.document.write(html);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
            printWindow.print();
          }, 350);
          toast.success('Print window opened — Select "Save as PDF"');
        } else {
          // If popup is blocked by browser, download formatted HTML document
          const blob = new Blob([html], { type: 'text/html' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${fileName}.html`;
          a.click();
          URL.revokeObjectURL(url);
          toast.success('Report file downloaded');
        }
      } else {
        // Native Android & iOS:
        // Built-in expo-print opens system print spooler with instant "Save as PDF" capability
        await Print.printAsync({ html });
        toast.info('Select "Save as PDF" in print preview');
      }
    } catch (err: any) {
      if (
        err?.message?.includes?.('canceled') ||
        err?.message?.includes?.('dismissed') ||
        err?.message?.includes?.('cancelled')
      ) {
        return;
      }
      console.warn('PDF Generation error:', err);
      Alert.alert('PDF Notice', 'Could not open print preview: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadCsv = async () => {
    try {
      setDownloadModalVisible(false);
      await new Promise((resolve) => setTimeout(resolve, Platform.OS === 'ios' ? 550 : 200));

      const csvContent = generateDateWiseReportCsv();
      const cleanDate = filterRange.label.replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `Cafe_Sales_Report_${cleanDate}.csv`;

      const result = await downloadOrShareCsv(
        fileName,
        csvContent,
        `Save or Share Sales Report (${filterRange.label})`
      );

      if (result.success) {
        toast.success(
          Platform.OS === 'ios'
            ? 'Report ready — Select "Save to Files" to download'
            : 'Sales Report (.csv) downloaded successfully'
        );
      } else {
        Alert.alert('Export Error', result.error || 'Could not export CSV data');
      }
      return;
    } catch (err: any) {
      if (err?.message?.includes?.('cancel') || err?.message?.includes?.('dismissed')) return;
      Alert.alert('Export Error', 'Could not export CSV data: ' + (err?.message || 'Unknown error'));
    }
  };

  const handleShareSummary = async () => {
    try {
      setDownloadModalVisible(false);
      await new Promise((resolve) => setTimeout(resolve, 200));

      const textSummary = generateDateWiseTextSummary();
      await Share.share({
        message: textSummary,
        title: `Sales Report (${filterRange.label})`,
      });
    } catch {
      // cancelled by user
    }
  };

  return (
    <View style={[styles.container, embedded && { paddingBottom: 20 }]}>
      {!hideHeaderNavigation && (
        <CafeHeader
          title={branchName ? `Reports · ${branchName}` : "Reports & Analytics"}
          rightAction={
            <View style={styles.headerActionRow}>
              <TouchableOpacity onPress={() => setAuditModalVisible(true)} style={styles.headerBtn}>
                <Feather name="file-text" size={17} color={COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setDownloadModalVisible(true)}
                style={styles.headerBtn}
                activeOpacity={0.8}
              >
                <Feather name="download" size={17} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <GsapScreenWrapper duration={0.35} slideDistance={10}>
        {/* Dual Dropdowns Controls Bar: Left (Date Range) | Right (Section Tabs) */}
        <View style={styles.controlsBar}>
          {/* Left Dropdown: Date Range */}
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setDateDropdownOpen(true)}
            activeOpacity={0.8}
          >
            <View style={styles.dropdownTriggerLeft}>
              <View style={styles.dropdownIconCircle}>
                <Feather
                  name={
                    (DATE_FILTER_OPTIONS.find((d) => d.key === dateFilter)?.icon as any) ||
                    'calendar'
                  }
                  size={13}
                  color={COLORS.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.dropdownTriggerSublabel}>{tr('Date')}</Text>
                <Text style={styles.dropdownTriggerValue} numberOfLines={1}>
                  {dateFilter === 'Custom Range' ? filterRange.label : tr(dateFilter)}
                </Text>
              </View>
            </View>
            <Feather name="chevron-down" size={14} color={COLORS.textSecondary} />
          </TouchableOpacity>

          {/* Right Dropdown: Section Tabs */}
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setSectionDropdownOpen(true)}
            activeOpacity={0.8}
          >
            <View style={styles.dropdownTriggerLeft}>
              <View style={[styles.dropdownIconCircle, { backgroundColor: '#F6EDE2' }]}>
                <Feather
                  name={
                    (REPORT_SECTIONS.find((s) => s.key === activeTab)?.icon as any) ||
                    'bar-chart-2'
                  }
                  size={13}
                  color={COLORS.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.dropdownTriggerSublabel}>{tr('Reports')}</Text>
                <Text style={styles.dropdownTriggerValue} numberOfLines={1}>
                  {tr(REPORT_SECTIONS.find((s) => s.key === activeTab)?.label || 'Overview')}
                </Text>
              </View>
            </View>
            <Feather name="chevron-down" size={14} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {loading && !refreshing ? (
          <ReportsSkeleton />
        ) : (
          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.scrollContent}
            scrollEnabled={!embedded}
            nestedScrollEnabled={true}
            refreshControl={!embedded ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} /> : undefined}
            showsVerticalScrollIndicator={false}
          >
            {/* Top KPI Cards Grid */}
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>{tr('Revenue')}</Text>
                  <Feather name="trending-up" size={15} color={COLORS.primary} />
                </View>
                <Text style={styles.kpiVal}>₹{Math.round(metrics.revenue).toLocaleString()}</Text>
                <Text style={styles.kpiSub}>{tr('Settled bills')}</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>{tr('Orders')}</Text>
                  <Feather name="shopping-bag" size={15} color="#2563EB" />
                </View>
                <Text style={styles.kpiVal}>{metrics.totalOrders}</Text>
                <Text style={styles.kpiSub}>{tr('All')}</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>{tr('Avg. Bill')}</Text>
                  <Feather name="target" size={15} color="#16A34A" />
                </View>
                <Text style={styles.kpiVal}>₹{metrics.aov}</Text>
                <Text style={styles.kpiSub}>{tr('/ ticket')}</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>{tr('Tax')}</Text>
                  <Feather name="shield" size={15} color="#D97706" />
                </View>
                <Text style={[styles.kpiVal, { color: COLORS.primary }]}>₹{Math.round(metrics.totalGst).toLocaleString()}</Text>
                <Text style={styles.kpiSub}>5% GST</Text>
              </View>
            </View>

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'OVERVIEW' && (
              <View style={styles.tabContent}>
                {/* Sales Volume Trend Visual Chart */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <View style={styles.cardTitleRow}>
                    <View>
                      <Text style={styles.sectionTitle}>{"Sales Volume Trend"}</Text>
                    </View>
                    <View style={styles.scopeBadge}>
                      <Text style={styles.scopeBadgeText}>{dateFilter}</Text>
                    </View>
                  </View>

                  {/* Bar Chart Visualization */}
                  <View style={styles.chartWrapper}>
                    {salesTrendData.map((bar, idx) => {
                      const heightPercent = maxTrendValue > 0 ? Math.max(Math.round((bar.total / maxTrendValue) * 100), 8) : 8;
                      const hasSales = bar.total > 0;
                      return (
                        <View key={idx} style={styles.barCol}>
                          <Text style={styles.barAmt}>{hasSales ? `₹${Math.round(bar.total)}` : '—'}</Text>
                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                {
                                  height: `${heightPercent}%`,
                                  backgroundColor: hasSales ? COLORS.primary : COLORS.border,
                                },
                              ]}
                            />
                          </View>
                          <Text style={styles.barLabel}>{bar.label}</Text>
                          <Text style={styles.barSublabel}>{bar.sublabel}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Tender Breakdown Mini Summary */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <Text style={styles.sectionTitle}>{"Payment Tender Breakdown"}</Text>
                  <View style={styles.tenderList}>
                    {paymentBreakdown.list.map((m) => (
                      <View key={m.method} style={styles.tenderRow}>
                        <View style={styles.tenderLeft}>
                          <View style={[styles.tenderDot, { backgroundColor: m.color }]} />
                          <Text style={styles.tenderName}>{m.label}</Text>
                        </View>
                        <View style={styles.tenderRight}>
                          <Text style={styles.tenderAmt}>₹{Math.round(m.amount).toLocaleString()}</Text>
                          <Text style={styles.tenderPct}>({m.percentage}%)</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Top 5 Selling Dishes */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.sectionTitle}>{"Top Selling Dishes"}</Text>
                    <TouchableOpacity onPress={() => setActiveTab('ITEMS')}>
                      <Text style={styles.seeAllLink}>{"View All Menu"}</Text>
                    </TouchableOpacity>
                  </View>
                  {topSellingItems.length === 0 ? (
                    <Text style={styles.emptyText}>{"No dishes sold in selected period."}</Text>
                  ) : (
                    topSellingItems.map((it, idx) => (
                      <View key={idx} style={styles.itemRow}>
                        <View style={styles.rankBadge}>
                          <Text style={styles.rankText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.itemRowName}>{it.name}</Text>
                          <Text style={styles.itemRowSub}>
                            {it.quantity} portions • {it.category}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.itemRowRev}>₹{Math.round(it.revenue).toLocaleString()}</Text>
                          <Text style={styles.itemRowUnit}>₹{Math.round(it.avgUnitPrice)}/ea</Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* TAB: EXPENSE MANAGEMENT */}
            {activeTab === 'EXPENSES' && (
              <View style={styles.tabContent}>
                {/* 1. Expense Summary Cards (Matches Overview tab's kpiGrid & kpiCard) */}
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <View style={styles.kpiHeaderRow}>
                      <Text style={styles.kpiLabel}>{"Today's Expenses"}</Text>
                      <Feather name="calendar" size={15} color="#DC2626" />
                    </View>
                    <Text style={[styles.kpiVal, { color: '#DC2626' }]}>
                      ₹{Math.round(expenseMetrics.todayTotal).toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.kpiSub}>{"Recorded for today"}</Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <View style={styles.kpiHeaderRow}>
                      <Text style={styles.kpiLabel}>{"Monthly Expenses"}</Text>
                      <Feather name="archive" size={15} color="#D97706" />
                    </View>
                    <Text style={[styles.kpiVal, { color: '#D97706' }]}>
                      ₹{Math.round(expenseMetrics.monthlyTotal).toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.kpiSub}>{"Current month total"}</Text>
                  </View>
                </View>

                {/* 2. Search Bar with Add Expense Button at the side */}
                <View style={styles.expenseSearchRow}>
                  <View style={[styles.expenseSearchBox, SHADOWS.card]}>
                    <Feather name="search" size={16} color={COLORS.textPlaceholder} style={{ marginRight: 8 }} />
                    <TextInput
                      style={styles.expenseSearchInput}
                      placeholder="Search ID, Name, or Vendor..."
                      placeholderTextColor={COLORS.textPlaceholder}
                      value={expenseSearchQuery}
                      onChangeText={(t) => {
                        setExpenseSearchQuery(t);
                        setExpensePage(1);
                      }}
                    />
                    {expenseSearchQuery.length > 0 && (
                      <TouchableOpacity onPress={() => setExpenseSearchQuery('')}>
                        <Feather name="x" size={15} color={COLORS.textPlaceholder} />
                      </TouchableOpacity>
                    )}
                  </View>

                  {!isReadOnly && (
                    <TouchableOpacity
                      style={[styles.expenseAddSideBtn, SHADOWS.card]}
                      onPress={handleOpenAddExpense}
                      activeOpacity={0.8}
                    >
                      <Feather name="plus" size={15} color="#FFFFFF" />
                      <Text style={styles.expenseAddSideBtnText}>{"Add Expense"}</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* 3. Dual Dropdowns: All Categories & All Payment Methods */}
                <View style={styles.expenseDualDropdownRow}>
                  {/* Category Dropdown Trigger */}
                  <TouchableOpacity
                    style={[
                      styles.expenseDropdownTrigger,
                      SHADOWS.card,
                      expenseCategoryFilter !== 'ALL' && styles.expenseDropdownTriggerActive,
                    ]}
                    onPress={() => setExpenseCategoryDropdownOpen(true)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.expenseDropdownIconCircle,
                        expenseCategoryFilter !== 'ALL' && {
                          backgroundColor: `${getCategoryColor(expenseCategoryFilter)}18`,
                        },
                      ]}
                    >
                      <Feather
                        name={
                          expenseCategoryFilter !== 'ALL'
                            ? getCategoryIcon(expenseCategoryFilter)
                            : 'tag'
                        }
                        size={13}
                        color={
                          expenseCategoryFilter !== 'ALL'
                            ? getCategoryColor(expenseCategoryFilter)
                            : COLORS.textSecondary
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.expenseDropdownTriggerSublabel}>{"Category"}</Text>
                      <Text style={styles.expenseDropdownTriggerValue} numberOfLines={1}>
                        {expenseCategoryFilter === 'ALL' ? 'All Categories' : expenseCategoryFilter}
                      </Text>
                    </View>
                    <Feather name="chevron-down" size={14} color={COLORS.textSecondary} />
                  </TouchableOpacity>

                  {/* Payment Method Dropdown Trigger */}
                  <TouchableOpacity
                    style={[
                      styles.expenseDropdownTrigger,
                      SHADOWS.card,
                      expensePaymentFilter !== 'ALL' && styles.expenseDropdownTriggerActive,
                    ]}
                    onPress={() => setExpensePaymentDropdownOpen(true)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.expenseDropdownIconCircle,
                        expensePaymentFilter !== 'ALL' && {
                          backgroundColor: `${COLORS.primary}18`,
                        },
                      ]}
                    >
                      <Feather
                        name="credit-card"
                        size={13}
                        color={
                          expensePaymentFilter !== 'ALL' ? COLORS.primary : COLORS.textSecondary
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.expenseDropdownTriggerSublabel}>{"Payment"}</Text>
                      <Text style={styles.expenseDropdownTriggerValue} numberOfLines={1}>
                        {expensePaymentFilter === 'ALL' ? 'All Payments' : expensePaymentFilter}
                      </Text>
                    </View>
                    <Feather name="chevron-down" size={14} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* 4. Expense History Table / Card List (Matches sectionCard, cardTitleRow, menuPerfRow) */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <View style={styles.cardTitleRow}>
                    <View>
                      <Text style={styles.sectionTitle}>{"Expense History"}</Text>
                      <Text style={styles.sectionSubtitle}>
                        {filteredExpenses.length} records • {filterRange.label}
                      </Text>
                    </View>
                    <View style={styles.scopeBadge}>
                      <Text style={styles.scopeBadgeText}>{dateFilter}</Text>
                    </View>
                  </View>

                  {filteredExpenses.length === 0 ? (
                    <View style={{ alignItems: 'center', paddingVertical: 32, gap: 8 }}>
                      <Feather name="file-text" size={38} color={COLORS.textPlaceholder} />
                      <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.textPrimary }}>{"No Expenses Found"}</Text>
                      <Text style={{ fontSize: 11, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: 20 }}>{"No expense records match your current filters and date range."}</Text>
                      {!isReadOnly && (
                        <TouchableOpacity
                          style={[styles.scopeBadge, { backgroundColor: COLORS.primary, marginTop: 8, paddingHorizontal: 12, paddingVertical: 6 }]}
                          onPress={handleOpenAddExpense}
                        >
                          <Text style={[styles.scopeBadgeText, { color: '#FFFFFF' }]}>{"+ Add New Expense"}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    paginatedExpenses.map((item) => (
                      <View key={item.id} style={styles.menuPerfRow}>
                        {/* Category Icon Box matching other sections */}
                        <View style={[styles.pmIconBox, { backgroundColor: `${getCategoryColor(item.category)}18` }]}>
                          <Feather name={getCategoryIcon(item.category)} size={16} color={getCategoryColor(item.category)} />
                        </View>

                        {/* Info Column */}
                        <View style={styles.menuPerfInfo}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={styles.menuPerfName} numberOfLines={1}>{item.name}</Text>
                            <View style={styles.menuPerfTag}>
                              <Text style={styles.menuPerfTagText}>{item.id}</Text>
                            </View>
                          </View>

                          <View style={styles.menuPerfMetaRow}>
                            <View style={[styles.channelSharePill, { backgroundColor: `${getCategoryColor(item.category)}15`, paddingHorizontal: 6, paddingVertical: 1 }]}>
                              <Text style={{ fontSize: 9.5, fontWeight: '700', color: getCategoryColor(item.category) }}>
                                {item.category}
                              </Text>
                            </View>
                            <Text style={styles.itemRowSub}>•</Text>
                            <Text style={styles.itemRowSub}>{item.date}</Text>
                            {item.paidTo ? (
                              <>
                                <Text style={styles.itemRowSub}>•</Text>
                                <Text style={styles.itemRowSub} numberOfLines={1}>{item.paidTo}</Text>
                              </>
                            ) : null}
                            <Text style={styles.itemRowSub}>•</Text>
                            <View style={[styles.channelSharePill, { backgroundColor: '#E0E7FF', paddingHorizontal: 6, paddingVertical: 1 }]}>
                              <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#4338CA' }}>{item.paymentMethod}</Text>
                            </View>
                          </View>
                        </View>

                        {/* Revenue & Action Column */}
                        <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
                          <Text style={[styles.menuPerfRev, { color: COLORS.textPrimary }]}>
                            ₹{Number(item.amount).toLocaleString('en-IN')}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
                            <TouchableOpacity
                              style={styles.expenseActionBtn}
                              onPress={() => handleOpenViewExpense(item)}
                              activeOpacity={0.7}
                            >
                              <Feather name="eye" size={13} color={COLORS.primary} />
                            </TouchableOpacity>
                            {!isReadOnly && (
                              <>
                                <TouchableOpacity
                                  style={styles.expenseActionBtn}
                                  onPress={() => handleOpenEditExpense(item)}
                                  activeOpacity={0.7}
                                >
                                  <Feather name="edit-2" size={13} color={COLORS.info} />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[styles.expenseActionBtn, { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }]}
                                  onPress={() => handleDeleteExpense(item)}
                                  activeOpacity={0.7}
                                >
                                  <Feather name="trash-2" size={13} color="#DC2626" />
                                </TouchableOpacity>
                              </>
                            )}
                          </View>
                        </View>
                      </View>
                    ))
                  )}

                  {/* Pagination Controls */}
                  {totalExpensePages > 1 && (
                    <View style={styles.expensePaginationBar}>
                      <TouchableOpacity
                        style={[styles.paginationNavBtn, expensePage <= 1 && styles.paginationNavBtnDisabled]}
                        disabled={expensePage <= 1}
                        onPress={() => setExpensePage((p) => Math.max(1, p - 1))}
                      >
                        <Feather name="chevron-left" size={14} color={expensePage <= 1 ? COLORS.textPlaceholder : COLORS.primary} />
                        <Text style={[styles.paginationNavText, expensePage <= 1 && styles.paginationNavTextDisabled]}>{"Prev"}</Text>
                      </TouchableOpacity>

                      <Text style={styles.paginationPageIndicator}>
                        Page {expensePage} of {totalExpensePages}
                      </Text>

                      <TouchableOpacity
                        style={[styles.paginationNavBtn, expensePage >= totalExpensePages && styles.paginationNavBtnDisabled]}
                        disabled={expensePage >= totalExpensePages}
                        onPress={() => setExpensePage((p) => Math.min(totalExpensePages, p + 1))}
                      >
                        <Text style={[styles.paginationNavText, expensePage >= totalExpensePages && styles.paginationNavTextDisabled]}>Next</Text>
                        <Feather name="chevron-right" size={14} color={expensePage >= totalExpensePages ? COLORS.textPlaceholder : COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                {/* 6. Reconciliation Summary Card (Matches Payments tab) */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <Text style={styles.sectionTitle}>{"Expense Reconciliation"}</Text>
                  <View style={styles.reconRow}>
                    <Text style={styles.reconLabel}>Total Operating Expenses ({filterRange.label}):</Text>
                    <Text style={[styles.reconVal, { color: '#DC2626' }]}>
                      ₹{Math.round(totalPeriodExpenses).toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.reconRow}>
                    <Text style={styles.reconLabel}>{"Net Operating Balance (Revenue - Expenses):"}</Text>
                    <Text style={[styles.reconVal, { color: netOperatingSurplus >= 0 ? '#16A34A' : '#DC2626' }]}>
                      ₹{netOperatingSurplus.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.reconRow}>
                    <Text style={styles.reconLabel}>{"Status:"}</Text>
                    <View style={styles.statusPillGreen}>
                      <Feather name="check-circle" size={12} color="#16A34A" />
                      <Text style={styles.statusPillText}>{"Recorded & Logged"}</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* TAB 2: ORDER CHANNELS */}
            {activeTab === 'CHANNELS' && (
              <View style={styles.tabContent}>
                <View style={styles.channelCardsGrid}>
                  {channelData.map((ch) => (
                    <View key={ch.type} style={[styles.channelDetailCard, SHADOWS.card]}>
                      <View style={styles.channelHeader}>
                        <View style={[styles.channelIconBox, { backgroundColor: `${ch.color}18` }]}>
                          <Feather name={ch.icon} size={20} color={ch.color} />
                        </View>
                        <View style={styles.channelSharePill}>
                          <Text style={[styles.channelShareText, { color: ch.color }]}>{ch.percentage}% Share</Text>
                        </View>
                      </View>
                      <Text style={styles.channelTypeTitle}>{ch.type}</Text>
                      <Text style={styles.channelTypeSubtitle}>{ch.label}</Text>
                      <View style={styles.channelMetricRow}>
                        <View>
                          <Text style={styles.metricSub}>{"Orders"}</Text>
                          <Text style={styles.metricVal}>{ch.orders}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.metricSub}>{"Revenue"}</Text>
                          <Text style={[styles.metricVal, { color: ch.color }]}>
                            ₹{Math.round(ch.amount).toLocaleString()}
                          </Text>
                        </View>
                      </View>
                      {/* Channel Visual Progress Bar */}
                      <View style={styles.channelProgressBarBg}>
                        <View style={[styles.channelProgressBarFill, { width: `${ch.percentage}%`, backgroundColor: ch.color }]} />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* TAB 3: PAYMENTS & TENDERS */}
            {activeTab === 'PAYMENTS' && (
              <View style={styles.tabContent}>
                <View style={styles.tenderCardsGrid}>
                  {paymentBreakdown.allMethods.map((m) => (
                    <View key={m.method} style={[styles.paymentMethodCard, SHADOWS.card]}>
                      <View style={styles.pmHeaderRow}>
                        <View style={[styles.pmIconBox, { backgroundColor: `${m.color}15` }]}>
                          <Feather name={m.icon} size={18} color={m.color} />
                        </View>
                        <View style={styles.pmPctBadge}>
                          <Text style={[styles.pmPctText, { color: m.color }]}>{m.percentage}%</Text>
                        </View>
                      </View>
                      <Text style={styles.pmLabel}>{m.label}</Text>
                      <Text style={styles.pmCount}>{m.count} Transactions</Text>
                      <Text style={[styles.pmAmt, { color: m.color }]}>₹{Math.round(m.amount).toLocaleString()}</Text>
                    </View>
                  ))}
                </View>

                {/* Reconciliation Summary Card */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <Text style={styles.sectionTitle}>{"Tender Reconciliation"}</Text>
                  <View style={styles.reconRow}>
                    <Text style={styles.reconLabel}>{"Total Collections Recorded:"}</Text>
                    <Text style={styles.reconVal}>₹{Math.round(paymentBreakdown.totalCollected).toLocaleString()}</Text>
                  </View>
                  <View style={styles.reconRow}>
                    <Text style={styles.reconLabel}>{"Status:"}</Text>
                    <View style={styles.statusPillGreen}>
                      <Feather name="check-circle" size={12} color="#16A34A" />
                      <Text style={styles.statusPillText}>{"Settled & Verified"}</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* TAB 4: MENU PERFORMANCE */}
            {activeTab === 'ITEMS' && (
              <View style={styles.tabContent}>
                {/* Search & Category Filter */}
                <View style={[styles.searchBarWrap, SHADOWS.card]}>
                  <Feather name="search" size={17} color={COLORS.textPlaceholder} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search dishes or categories..."
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={itemSearchQuery}
                    onChangeText={setItemSearchQuery}
                  />
                  {itemSearchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setItemSearchQuery('')}>
                      <Feather name="x" size={16} color={COLORS.textPlaceholder} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Categories Selector */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                  {itemCategories.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setSelectedCategory(cat)}
                        style={[styles.catPill, active && styles.catPillActive]}
                      >
                        <Text style={[styles.catPillText, active && styles.catPillTextActive]}>{cat}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Menu Performance Table */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.sectionTitle}>{"Dishes Velocity & Revenue"}</Text>
                    <Text style={styles.itemCountText}>{filteredItemRows.length} items</Text>
                  </View>

                  {filteredItemRows.length === 0 ? (
                    <Text style={styles.emptyText}>{"No menu items found for this query."}</Text>
                  ) : (
                    filteredItemRows.map((it, idx) => {
                      const sharePct = metrics.revenue > 0 ? Math.round((it.revenue / metrics.revenue) * 100) : 0;
                      return (
                        <View key={idx} style={styles.menuPerfRow}>
                          <View style={styles.rankBadge}>
                            <Text style={styles.rankText}>#{idx + 1}</Text>
                          </View>
                          <View style={styles.menuPerfInfo}>
                            <Text style={styles.menuPerfName}>{it.name}</Text>
                            <View style={styles.menuPerfMetaRow}>
                              <View style={styles.menuPerfTag}>
                                <Text style={styles.menuPerfTagText}>{it.category}</Text>
                              </View>
                              <Text style={styles.menuPerfQty}>{it.quantity} portions sold</Text>
                            </View>
                          </View>
                          <View style={styles.menuPerfRevenueCol}>
                            <Text style={styles.menuPerfRev}>₹{Math.round(it.revenue).toLocaleString()}</Text>
                            <Text style={styles.menuPerfAvg}>Avg ₹{Math.round(it.avgUnitPrice)} ({sharePct}%)</Text>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              </View>
            )}

            {/* TAB 5: GST COMPLIANCE (GSTR-1 & 3B) */}
            {activeTab === 'GST' && (
              <View style={styles.tabContent}>
                {/* Restaurant GST Profile Header */}
                <View style={[styles.gstProfileCard, SHADOWS.card]}>
                  <View style={styles.gstProfileHeader}>
                    <Feather name="file-text" size={20} color={COLORS.primary} />
                    <View style={{ marginLeft: 8 }}>
                      <Text style={styles.gstProfileName}>{settings?.restaurantName || 'Ajalkar Boutique Café'}</Text>
                      <Text style={styles.gstProfileNumber}>GSTIN: {settings?.gstin || '27AADCB2230M1ZP'}</Text>
                    </View>
                  </View>
                  <View style={styles.gstPeriodBadge}>
                    <Text style={styles.gstPeriodText}>Filing Period: {dateFilter}</Text>
                  </View>
                </View>

                {/* GSTR-1 Restaurant Sales (B2CS Table) */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <Text style={styles.sectionTitle}>{"GSTR-1 Tax Reconciliation (Table 7 B2CS)"}</Text>

                  <View style={styles.gstGridTable}>
                    <View style={styles.gstTableRow}>
                      <Text style={styles.gstRowLabel}>{"Gross Sales Value:"}</Text>
                      <Text style={styles.gstRowVal}>₹{Math.round(metrics.revenue).toLocaleString()}</Text>
                    </View>
                    <View style={styles.gstTableRow}>
                      <Text style={styles.gstRowLabel}>{"Net Taxable Value:"}</Text>
                      <Text style={styles.gstRowVal}>₹{Math.round(metrics.taxableSales).toLocaleString()}</Text>
                    </View>
                    <View style={styles.gstTableRow}>
                      <Text style={styles.gstRowLabel}>Central GST (CGST @ 2.5%):</Text>
                      <Text style={styles.gstRowVal}>₹{Math.round(metrics.cgst).toLocaleString()}</Text>
                    </View>
                    <View style={styles.gstTableRow}>
                      <Text style={styles.gstRowLabel}>State GST (SGST @ 2.5%):</Text>
                      <Text style={styles.gstRowVal}>₹{Math.round(metrics.sgst).toLocaleString()}</Text>
                    </View>
                    <View style={[styles.gstTableRow, styles.gstTotalRow]}>
                      <Text style={styles.gstTotalLabel}>Total GST Payable (5%):</Text>
                      <Text style={styles.gstTotalVal}>₹{Math.round(metrics.totalGst).toLocaleString()}</Text>
                    </View>
                  </View>
                </View>

                {/* Table 12 HSN Summary */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <Text style={styles.sectionTitle}>{"Table 12: HSN-wise Summary"}</Text>
                  <View style={styles.hsnBox}>
                    <View style={styles.hsnLeft}>
                      <View style={styles.hsnBadge}>
                        <Text style={styles.hsnBadgeText}>{"HSN 996331"}</Text>
                      </View>
                      <Text style={styles.hsnQty}>{totalItemsSold} portions dispensed</Text>
                    </View>
                    <View style={styles.hsnRight}>
                      <Text style={styles.hsnTaxable}>Taxable: ₹{Math.round(metrics.taxableSales).toLocaleString()}</Text>
                      <Text style={styles.hsnTaxAmt}>Tax (5%): ₹{Math.round(metrics.totalGst).toLocaleString()}</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        )}
      </GsapScreenWrapper>

      {/* Date Filter Dropdown Modal (Left-Aligned) */}
      <Modal
        visible={dateDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDateDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.dateModalBackdrop}
          activeOpacity={1}
          onPress={() => setDateDropdownOpen(false)}
        >
          <View style={styles.dropdownPopoverCard}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>{"Select Date Range"}</Text>
              <TouchableOpacity onPress={() => setDateDropdownOpen(false)}>
                <Feather name="x" size={15} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {DATE_FILTER_OPTIONS.map((opt) => {
              const isSelected = dateFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                  onPress={() => {
                    if (opt.key === 'Custom Range') {
                      setDateDropdownOpen(false);
                      setTempStartDate(customStartDate);
                      setTempEndDate(customEndDate);
                      setCustomDateModalVisible(true);
                    } else {
                      setDateFilter(opt.key);
                      setDateDropdownOpen(false);
                    }
                  }}
                  activeOpacity={0.75}
                >
                  <View style={styles.dropdownItemLeft}>
                    <View
                      style={[
                        styles.dropdownItemIconWrap,
                        isSelected && { backgroundColor: COLORS.primary },
                      ]}
                    >
                      <Feather
                        name={opt.icon}
                        size={13}
                        color={isSelected ? '#FFFFFF' : COLORS.textSecondary}
                      />
                    </View>
                    <View>
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isSelected && styles.dropdownItemTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                      <Text style={styles.dropdownItemSub}>{opt.subtitle}</Text>
                    </View>
                  </View>

                  {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Custom Date Range Picker Modal */}
      <Modal
        visible={customDateModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomDateModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.customDateBackdrop}
          activeOpacity={1}
          onPress={() => setCustomDateModalVisible(false)}
        >
          <View style={styles.customDateCard} onStartShouldSetResponder={() => true}>
            <View style={styles.customDateHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.customDateTitle}>{"Select Custom Date Range"}</Text>
                <Text style={styles.customDateSubtitle}>{"Filter report records between starting and ending dates"}</Text>
              </View>
              <TouchableOpacity onPress={() => setCustomDateModalVisible(false)} style={styles.customDateCloseBtn}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Quick Presets */}
            <Text style={styles.customDateSectionTitle}>{"Quick Presets"}</Text>
            <View style={styles.customDatePresetsRow}>
              {[
                { label: 'Past 3 Days', days: 3 },
                { label: 'Past 7 Days', days: 7 },
                { label: 'Past 15 Days', days: 15 },
                { label: 'Past 30 Days', days: 30 },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={styles.customDatePresetBtn}
                  onPress={() => handleApplyPresetDays(preset.days)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.customDatePresetText}>{preset.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Inputs for Start Date & End Date */}
            <View style={styles.customDateInputsRow}>
              <View style={styles.customDateFieldWrap}>
                <Text style={styles.customDateInputLabel}>{"Starting Date"}</Text>
                <View style={styles.customDateInputBox}>
                  <Feather name="calendar" size={14} color={COLORS.primary} />
                  <TextInput
                    style={styles.customDateTextInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={tempStartDate}
                    onChangeText={setTempStartDate}
                    maxLength={10}
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <View style={styles.customDateArrowCol}>
                <Feather name="arrow-right" size={16} color={COLORS.textSecondary} />
              </View>

              <View style={styles.customDateFieldWrap}>
                <Text style={styles.customDateInputLabel}>{"Ending Date"}</Text>
                <View style={styles.customDateInputBox}>
                  <Feather name="calendar" size={14} color={COLORS.primary} />
                  <TextInput
                    style={styles.customDateTextInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={tempEndDate}
                    onChangeText={setTempEndDate}
                    maxLength={10}
                    autoCapitalize="none"
                  />
                </View>
              </View>
            </View>

            {/* Actions */}
            <View style={styles.customDateActionsRow}>
              <TouchableOpacity
                style={styles.customDateCancelBtn}
                onPress={() => setCustomDateModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.customDateCancelText}>{"Cancel"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.customDateApplyBtn}
                onPress={handleApplyCustomDates}
                activeOpacity={0.8}
              >
                <Feather name="check" size={16} color="#FFFFFF" />
                <Text style={styles.customDateApplyText}>{"Apply Range"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Section Tabs Dropdown Modal (Right-Aligned) */}
      <Modal
        visible={sectionDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSectionDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.sectionModalBackdrop}
          activeOpacity={1}
          onPress={() => setSectionDropdownOpen(false)}
        >
          <View style={styles.dropdownPopoverCard}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>{"Report View"}</Text>
              <TouchableOpacity onPress={() => setSectionDropdownOpen(false)}>
                <Feather name="x" size={15} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {REPORT_SECTIONS.map((sec) => {
              const isSelected = activeTab === sec.key;
              return (
                <TouchableOpacity
                  key={sec.key}
                  style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                  onPress={() => {
                    setActiveTab(sec.key);
                    setSectionDropdownOpen(false);
                  }}
                  activeOpacity={0.75}
                >
                  <View style={styles.dropdownItemLeft}>
                    <View
                      style={[
                        styles.dropdownItemIconWrap,
                        isSelected && { backgroundColor: COLORS.primary },
                      ]}
                    >
                      <Feather
                        name={sec.icon}
                        size={13}
                        color={isSelected ? '#FFFFFF' : COLORS.textSecondary}
                      />
                    </View>
                    <View>
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isSelected && styles.dropdownItemTextActive,
                        ]}
                      >
                        {sec.label}
                      </Text>
                      <Text style={styles.dropdownItemSub}>{sec.subtitle}</Text>
                    </View>
                  </View>

                  {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Executive Audit Modal */}
      <Modal visible={auditModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{"Executive Audit Summary"}</Text>
                <Text style={styles.modalSubtitle}>{settings?.restaurantName || 'Ajalkar Boutique Café'} • {filterRange.label}</Text>
              </View>
              <TouchableOpacity onPress={() => setAuditModalVisible(false)} style={styles.modalCloseBtn}>
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              <View style={styles.auditBlock}>
                <Text style={styles.auditBlockTitle}>{"1. Financial Overview & Net Surplus"}</Text>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>{"Gross Revenue:"}</Text>
                  <Text style={styles.auditVal}>₹{Math.round(metrics.revenue).toLocaleString()}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>{"Operating Expenses:"}</Text>
                  <Text style={[styles.auditVal, { color: '#DC2626', fontWeight: '800' }]}>
                    -₹{Math.round(totalPeriodExpenses).toLocaleString()}
                  </Text>
                </View>
                <View style={[styles.auditRow, { borderTopWidth: 1, borderTopColor: COLORS.borderSubtle, paddingTop: 4, marginTop: 2 }]}>
                  <Text style={[styles.auditLabel, { fontWeight: '700' }]}>{"Net Operating Balance:"}</Text>
                  <Text style={[styles.auditVal, { color: netOperatingSurplus >= 0 ? '#16A34A' : '#DC2626', fontWeight: '800' }]}>
                    ₹{netOperatingSurplus.toLocaleString()}
                  </Text>
                </View>
                <View style={[styles.auditRow, { borderTopWidth: 1, borderTopColor: COLORS.borderSubtle, paddingTop: 4, marginTop: 2 }]}>
                  <Text style={styles.auditLabel}>{"Total Orders:"}</Text>
                  <Text style={styles.auditVal}>{metrics.totalOrders}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>{"Average Ticket (AOV):"}</Text>
                  <Text style={styles.auditVal}>₹{metrics.aov}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>{"Portions Dispensed:"}</Text>
                  <Text style={styles.auditVal}>{totalItemsSold} items</Text>
                </View>
              </View>

              <View style={styles.auditBlock}>
                <Text style={styles.auditBlockTitle}>2. GST Compliance (5% Food GST)</Text>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>{"Net Taxable Value:"}</Text>
                  <Text style={styles.auditVal}>₹{Math.round(metrics.taxableSales).toLocaleString()}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>CGST @ 2.5%:</Text>
                  <Text style={styles.auditVal}>₹{Math.round(metrics.cgst).toLocaleString()}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>SGST @ 2.5%:</Text>
                  <Text style={styles.auditVal}>₹{Math.round(metrics.sgst).toLocaleString()}</Text>
                </View>
                <View style={[styles.auditRow, { borderTopWidth: 1, borderTopColor: COLORS.borderSubtle, paddingTop: 4 }]}>
                  <Text style={[styles.auditLabel, { fontWeight: '700' }]}>{"Total Tax Payable:"}</Text>
                  <Text style={[styles.auditVal, { color: COLORS.primary, fontWeight: '800' }]}>
                    ₹{Math.round(metrics.totalGst).toLocaleString()}
                  </Text>
                </View>
              </View>

              <View style={styles.auditBlock}>
                <Text style={styles.auditBlockTitle}>{"3. Payment Reconciliation"}</Text>
                {paymentBreakdown.list.map((m) => (
                  <View key={m.method} style={styles.auditRow}>
                    <Text style={styles.auditLabel}>{m.label}:</Text>
                    <Text style={styles.auditVal}>₹{Math.round(m.amount).toLocaleString()} ({m.percentage}%)</Text>
                  </View>
                ))}
              </View>

              <View style={styles.auditBlock}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={styles.auditBlockTitle}>{"4. Operating Expenses Audit"}</Text>
                  <View style={[styles.scopeBadge, { paddingHorizontal: 7, paddingVertical: 1.5 }]}>
                    <Text style={styles.scopeBadgeText}>{dateFilteredExpenses.length} entries</Text>
                  </View>
                </View>

                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>{"Total Period Expenses:"}</Text>
                  <Text style={[styles.auditVal, { color: '#DC2626', fontWeight: '800' }]}>
                    ₹{Math.round(totalPeriodExpenses).toLocaleString()}
                  </Text>
                </View>

                <View style={[styles.auditRow, { borderBottomWidth: 1, borderBottomColor: COLORS.borderSubtle, paddingBottom: 5, marginBottom: 4 }]}>
                  <Text style={[styles.auditLabel, { fontWeight: '700' }]}>{"Net Cash Flow / Surplus:"}</Text>
                  <Text style={[styles.auditVal, { color: netOperatingSurplus >= 0 ? '#16A34A' : '#DC2626', fontWeight: '800' }]}>
                    ₹{netOperatingSurplus.toLocaleString()}
                  </Text>
                </View>

                {expenseCategoryBreakdown.length === 0 ? (
                  <Text style={[styles.auditLabel, { fontStyle: 'italic', marginTop: 4 }]}>{"No expenses recorded in this date period."}</Text>
                ) : (
                  expenseCategoryBreakdown.map((c) => (
                    <View key={c.category} style={styles.auditRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={[styles.tenderDot, { backgroundColor: getCategoryColor(c.category) }]} />
                        <Text style={styles.auditLabel}>{c.category} ({c.count}):</Text>
                      </View>
                      <Text style={styles.auditVal}>
                        ₹{Math.round(c.total).toLocaleString()} ({c.percentage}%)
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => { setAuditModalVisible(false); setDownloadModalVisible(true); }} style={styles.modalShareBtn}>
                <Feather name="download" size={16} color="#FFFFFF" />
                <Text style={styles.modalShareText}>{"Download Audit Report"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Dynamic Download Modal based on Section & Date Range */}
      <Modal
        visible={downloadModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setDownloadModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.downloadModalBackdrop}
          activeOpacity={1}
          onPress={() => setDownloadModalVisible(false)}
        >
          <View style={styles.downloadModalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.downloadModalHeader}>
              <View style={styles.downloadHeaderLeft}>
                <View style={styles.downloadHeaderIcon}>
                  <Feather name="download" size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.downloadModalTitle}>{"Download Date-Wise Sales Report"}</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setDownloadModalVisible(false)}
                style={styles.downloadCloseBtn}
              >
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Active Context Chips */}
            <View style={styles.downloadFilterChipsRow}>
              <View style={styles.downloadFilterChip}>
                <Feather name="calendar" size={12} color={COLORS.primary} />
                <Text style={styles.downloadFilterChipText}>{filterRange.label}</Text>
              </View>
              <View style={[styles.downloadFilterChip, { backgroundColor: '#EBF7EE' }]}>
                <Text style={[styles.downloadFilterChipText, { color: COLORS.success }]}>
                  ₹{Math.round(metrics.revenue).toLocaleString()}
                </Text>
              </View>
              <View style={styles.downloadFilterChip}>
                <Feather name="shopping-bag" size={12} color={COLORS.primary} />
                <Text style={styles.downloadFilterChipText}>{metrics.totalOrders} Orders</Text>
              </View>
            </View>

            {/* Download Options */}
            <View style={styles.downloadOptionsList}>
              {/* Option 1: PDF Document */}
              <TouchableOpacity
                style={styles.downloadOptionBtn}
                onPress={handleDownloadPdf}
                disabled={isGeneratingPdf}
                activeOpacity={0.75}
              >
                <View style={[styles.downloadOptionIconWrap, { backgroundColor: '#FEE2E2' }]}>
                  {isGeneratingPdf ? (
                    <ActivityIndicator size="small" color="#DC2626" />
                  ) : (
                    <Feather name="file-text" size={20} color="#DC2626" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.downloadOptionTitle}>{"Download Date-Wise PDF Report"}</Text>
                    <View style={[styles.formatBadge, { backgroundColor: '#FEE2E2' }]}>
                      <Text style={[styles.formatBadgeText, { color: '#DC2626' }]}>{"PDF"}</Text>
                    </View>
                  </View>
                  <Text style={styles.downloadOptionDesc}>{"Complete business sales, taxes, breakdown & invoices"}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>

              {/* Option 2: CSV Data */}
              <TouchableOpacity
                style={styles.downloadOptionBtn}
                onPress={handleDownloadCsv}
                activeOpacity={0.75}
              >
                <View style={[styles.downloadOptionIconWrap, { backgroundColor: '#DCFCE7' }]}>
                  <Feather name="file" size={20} color="#16A34A" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.downloadOptionTitle}>{"Export Date-Wise CSV Spreadsheet"}</Text>
                    <View style={[styles.formatBadge, { backgroundColor: '#DCFCE7' }]}>
                      <Text style={[styles.formatBadgeText, { color: '#16A34A' }]}>{"CSV"}</Text>
                    </View>
                  </View>
                  <Text style={styles.downloadOptionDesc}>{"Raw bill transactions for Excel and audit reconciliation"}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>

              {/* Option 3: Share Summary */}
              <TouchableOpacity
                style={styles.downloadOptionBtn}
                onPress={handleShareSummary}
                activeOpacity={0.75}
              >
                <View style={[styles.downloadOptionIconWrap, { backgroundColor: COLORS.subtle }]}>
                  <Feather name="share-2" size={19} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.downloadOptionTitle}>{"Share Date-Wise Text Summary"}</Text>
                  <Text style={styles.downloadOptionDesc}>{"Quick clipboard copy or messaging share"}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.downloadCancelBtn}
              onPress={() => setDownloadModalVisible(false)}
            >
              <Text style={styles.downloadCancelText}>{"Cancel"}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Add / Edit Expense Modal */}
      <Modal
        visible={expenseModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setExpenseModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdropCenter}
          activeOpacity={1}
          onPress={() => setExpenseModalVisible(false)}
        >
          <View style={styles.expenseFormModalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.expenseFormModalHeader}>
              <View>
                <Text style={styles.expenseFormModalTitle}>
                  {expenseModalMode === 'ADD' ? 'Add New Expense' : `Edit Expense (${formExpenseId})`}
                </Text>
                <Text style={styles.expenseFormModalSub}>
                  {expenseModalMode === 'ADD'
                    ? 'Record a daily cafe expense'
                    : 'Update expense details'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setExpenseModalVisible(false)}
                style={styles.modalCloseBtnCircle}
              >
                <Feather name="x" size={17} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 440 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Expense ID & Date Row */}
              <View style={styles.formRowTwoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>{"Expense ID"}</Text>
                  <View style={styles.formIdBox}>
                    <Feather name="hash" size={13} color={COLORS.primary} />
                    <Text style={styles.formIdText}>{formExpenseId}</Text>
                  </View>
                </View>

                <View style={{ flex: 1.2 }}>
                  <Text style={styles.formLabel}>{"Expense Date *"}</Text>
                  <View style={styles.formInputBox}>
                    <Feather name="calendar" size={13} color={COLORS.textSecondary} />
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={COLORS.textPlaceholder}
                      value={formExpenseDate}
                      onChangeText={setFormExpenseDate}
                      maxLength={10}
                    />
                  </View>
                </View>
              </View>

              {/* Expense Name & Amount */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formLabel}>{"Expense Name (optional)"}</Text>
                <View style={styles.formInputBox}>
                  <Feather name="tag" size={14} color={COLORS.textSecondary} />
                  <TextInput
                    style={styles.formTextInput}
                    placeholder="e.g. Light Bill (optional, defaults to category)"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formExpenseName}
                    onChangeText={setFormExpenseName}
                  />
                </View>
              </View>

              <View style={styles.formFieldGroup}>
                <Text style={styles.formLabel}>{"Amount (₹) *"}</Text>
                <View style={styles.formInputBox}>
                  <Text style={{ fontWeight: '700', color: COLORS.textPrimary, marginRight: 2 }}>{"₹"}</Text>
                  <TextInput
                    style={styles.formTextInput}
                    placeholder="e.g. 2500"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formExpenseAmount}
                    onChangeText={setFormExpenseAmount}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              {/* Category Selector */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formLabel}>{"Expense Category *"}</Text>
                <View style={styles.categoryChipsWrap}>
                  {[...EXPENSE_CATEGORIES, 'Custom'].map((cat) => {
                    const isSel = formExpenseCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.formSelectChip, isSel && styles.formSelectChipActive]}
                        onPress={() => setFormExpenseCategory(cat)}
                      >
                        <Text style={[styles.formSelectChipText, isSel && styles.formSelectChipTextActive]}>
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {formExpenseCategory === 'Custom' && (
                  <View style={[styles.formInputBox, { marginTop: 8 }]}>
                    <Feather name="edit-3" size={14} color={COLORS.textSecondary} />
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="Enter custom category name..."
                      placeholderTextColor={COLORS.textPlaceholder}
                      value={formExpenseCustomCategory}
                      onChangeText={setFormExpenseCustomCategory}
                    />
                  </View>
                )}
              </View>

              {/* Payment Method Selector */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formLabel}>{"Payment Method *"}</Text>
                <View style={styles.categoryChipsWrap}>
                  {EXPENSE_PAYMENT_METHODS.map((pm) => {
                    const isSel = formExpensePaymentMethod === pm;
                    return (
                      <TouchableOpacity
                        key={pm}
                        style={[styles.formSelectChip, isSel && styles.formSelectChipActive]}
                        onPress={() => setFormExpensePaymentMethod(pm)}
                      >
                        <Text style={[styles.formSelectChipText, isSel && styles.formSelectChipTextActive]}>
                          {pm}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Paid To */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formLabel}>{"Paid To (Vendor or Person - optional)"}</Text>
                <View style={styles.formInputBox}>
                  <Feather name="user" size={14} color={COLORS.textSecondary} />
                  <TextInput
                    style={styles.formTextInput}
                    placeholder="e.g. MSEDCL, CleanMart, Suresh..."
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formExpensePaidTo}
                    onChangeText={setFormExpensePaidTo}
                  />
                </View>
              </View>

              {/* Description */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formLabel}>{"Description (optional)"}</Text>
                <View style={[styles.formInputBox, { height: 60, alignItems: 'flex-start', paddingTop: 8 }]}>
                  <TextInput
                    style={[styles.formTextInput, { height: 44, textAlignVertical: 'top' }]}
                    placeholder="Details about the expense..."
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formExpenseDescription}
                    onChangeText={setFormExpenseDescription}
                    multiline
                  />
                </View>
              </View>

              {/* Notes */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formLabel}>{"Notes (optional)"}</Text>
                <View style={[styles.formInputBox, { height: 50, alignItems: 'flex-start', paddingTop: 6 }]}>
                  <TextInput
                    style={[styles.formTextInput, { height: 38, textAlignVertical: 'top' }]}
                    placeholder="Internal remarks or receipt info..."
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formExpenseNotes}
                    onChangeText={setFormExpenseNotes}
                    multiline
                  />
                </View>
              </View>
            </ScrollView>

            {/* Modal Actions */}
            <View style={styles.formModalActionsRow}>
              <TouchableOpacity
                style={styles.formCancelBtn}
                onPress={() => setExpenseModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.formCancelBtnText}>{"Cancel"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.formSaveBtn}
                onPress={handleSaveExpense}
                activeOpacity={0.8}
              >
                <Feather name="check" size={16} color="#FFFFFF" />
                <Text style={styles.formSaveBtnText}>
                  {expenseModalMode === 'ADD' ? 'Save Expense' : 'Update Expense'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* View Expense Details Modal */}
      <Modal
        visible={viewExpenseModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setViewExpenseModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdropCenter}
          activeOpacity={1}
          onPress={() => setViewExpenseModalVisible(false)}
        >
          <View style={styles.viewExpenseModalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.viewExpenseHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.expenseIdBadge}>
                  <Text style={styles.expenseIdText}>{selectedExpense?.id}</Text>
                </View>
                <View style={styles.expenseCategoryBadge}>
                  <Text style={styles.expenseCategoryBadgeText}>{selectedExpense?.category}</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setViewExpenseModalVisible(false)}
                style={styles.modalCloseBtnCircle}
              >
                <Feather name="x" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {selectedExpense && (
              <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                {/* Big Amount Card */}
                <View style={styles.viewExpenseAmountCard}>
                  <Text style={styles.viewExpenseAmountLabel}>{"Expense Amount"}</Text>
                  <Text style={styles.viewExpenseAmountVal}>
                    ₹{Number(selectedExpense.amount).toLocaleString('en-IN')}
                  </Text>
                  <Text style={styles.viewExpenseNameSub}>{selectedExpense.name}</Text>
                </View>

                {/* Details Grid */}
                <View style={styles.viewExpenseDetailsList}>
                  <View style={styles.viewExpenseRow}>
                    <Text style={styles.viewExpenseLabel}>{"Date:"}</Text>
                    <Text style={styles.viewExpenseVal}>{selectedExpense.date}</Text>
                  </View>
                  <View style={styles.viewExpenseRow}>
                    <Text style={styles.viewExpenseLabel}>{"Payment Method:"}</Text>
                    <Text style={styles.viewExpenseVal}>{selectedExpense.paymentMethod}</Text>
                  </View>
                  {selectedExpense.paidTo ? (
                    <View style={styles.viewExpenseRow}>
                      <Text style={styles.viewExpenseLabel}>{"Paid To:"}</Text>
                      <Text style={styles.viewExpenseVal}>{selectedExpense.paidTo}</Text>
                    </View>
                  ) : null}
                  {selectedExpense.description ? (
                    <View style={[styles.viewExpenseRow, { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }]}>
                      <Text style={styles.viewExpenseLabel}>{"Description:"}</Text>
                      <Text style={styles.viewExpenseTextDesc}>{selectedExpense.description}</Text>
                    </View>
                  ) : null}
                  {selectedExpense.notes ? (
                    <View style={[styles.viewExpenseRow, { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }]}>
                      <Text style={styles.viewExpenseLabel}>{"Notes:"}</Text>
                      <Text style={styles.viewExpenseTextDesc}>{selectedExpense.notes}</Text>
                    </View>
                  ) : null}
                </View>
              </ScrollView>
            )}

            {/* Actions: Edit, Delete, Close */}
            <View style={styles.viewExpenseActionsRow}>
              <TouchableOpacity
                style={styles.viewExpenseEditBtn}
                onPress={() => selectedExpense && handleOpenEditExpense(selectedExpense)}
                activeOpacity={0.8}
              >
                <Feather name="edit-2" size={14} color="#FFFFFF" />
                <Text style={styles.viewExpenseEditBtnText}>{"Edit"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.viewExpenseDeleteBtn}
                onPress={() => selectedExpense && handleDeleteExpense(selectedExpense)}
                activeOpacity={0.8}
              >
                <Feather name="trash-2" size={14} color="#DC2626" />
                <Text style={styles.viewExpenseDeleteBtnText}>{"Delete"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.viewExpenseCloseBtn}
                onPress={() => setViewExpenseModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.viewExpenseCloseBtnText}>{"Close"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Expense Category Dropdown Modal */}
      <Modal
        visible={expenseCategoryDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExpenseCategoryDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdropCenter}
          activeOpacity={1}
          onPress={() => setExpenseCategoryDropdownOpen(false)}
        >
          <View style={[styles.dropdownPopoverCard, { width: 280, maxHeight: 440 }]} onStartShouldSetResponder={() => true}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>{"Filter by Category"}</Text>
              <TouchableOpacity onPress={() => setExpenseCategoryDropdownOpen(false)}>
                <Feather name="x" size={15} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {['ALL', ...EXPENSE_CATEGORIES].map((cat) => {
                const isSelected = expenseCategoryFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                    onPress={() => {
                      setExpenseCategoryFilter(cat);
                      setExpensePage(1);
                      setExpenseCategoryDropdownOpen(false);
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={styles.dropdownItemLeft}>
                      <View
                        style={[
                          styles.dropdownItemIconWrap,
                          isSelected
                            ? { backgroundColor: COLORS.primary }
                            : cat !== 'ALL'
                            ? { backgroundColor: `${getCategoryColor(cat)}18` }
                            : { backgroundColor: COLORS.subtle },
                        ]}
                      >
                        <Feather
                          name={cat === 'ALL' ? 'grid' : getCategoryIcon(cat)}
                          size={13}
                          color={
                            isSelected
                              ? '#FFFFFF'
                              : cat !== 'ALL'
                              ? getCategoryColor(cat)
                              : COLORS.textSecondary
                          }
                        />
                      </View>
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isSelected && styles.dropdownItemTextActive,
                        ]}
                      >
                        {cat === 'ALL' ? 'All Categories' : cat}
                      </Text>
                    </View>

                    {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Expense Payment Method Dropdown Modal */}
      <Modal
        visible={expensePaymentDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExpensePaymentDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdropCenter}
          activeOpacity={1}
          onPress={() => setExpensePaymentDropdownOpen(false)}
        >
          <View style={[styles.dropdownPopoverCard, { width: 280 }]} onStartShouldSetResponder={() => true}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>{"Filter by Payment"}</Text>
              <TouchableOpacity onPress={() => setExpensePaymentDropdownOpen(false)}>
                <Feather name="x" size={15} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {['ALL', ...EXPENSE_PAYMENT_METHODS].map((pm) => {
                const isSelected = expensePaymentFilter === pm;
                const pmIcon =
                  pm === 'Cash'
                    ? 'dollar-sign'
                    : pm === 'UPI'
                    ? 'smartphone'
                    : pm === 'Card'
                    ? 'credit-card'
                    : pm === 'Bank Transfer'
                    ? 'send'
                    : 'credit-card';

                return (
                  <TouchableOpacity
                    key={pm}
                    style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                    onPress={() => {
                      setExpensePaymentFilter(pm);
                      setExpensePage(1);
                      setExpensePaymentDropdownOpen(false);
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={styles.dropdownItemLeft}>
                      <View
                        style={[
                          styles.dropdownItemIconWrap,
                          isSelected && { backgroundColor: COLORS.primary },
                        ]}
                      >
                        <Feather
                          name={pmIcon as any}
                          size={13}
                          color={isSelected ? '#FFFFFF' : COLORS.textSecondary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isSelected && styles.dropdownItemTextActive,
                        ]}
                      >
                        {pm === 'ALL' ? 'All Payment Methods' : pm}
                      </Text>
                    </View>

                    {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  headerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerBtn: {
    padding: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    minHeight: 280,
  },
  loadingText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  dropdownTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.canvas,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dropdownTriggerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTriggerSublabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dropdownTriggerValue: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  dateModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingTop: Platform.OS === 'ios' ? 140 : 120,
    paddingLeft: SPACING.md,
  },
  sectionModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'ios' ? 140 : 120,
    paddingRight: SPACING.md,
  },
  dropdownPopoverCard: {
    width: 250,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 8,
    ...SHADOWS.card,
    elevation: 8,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    marginBottom: 4,
  },
  dropdownHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
  },
  dropdownItemActive: {
    backgroundColor: COLORS.subtle,
  },
  dropdownItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownItemIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  dropdownItemTextActive: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  dropdownItemSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: 110,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: SPACING.md,
  },
  kpiCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  kpiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  kpiLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  kpiVal: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  kpiSub: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  tabContent: {
    gap: SPACING.md,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md - 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sectionSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scopeBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scopeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  chartWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 160,
    paddingTop: 16,
    paddingBottom: 4,
    gap: 6,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barAmt: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  barTrack: {
    width: 22,
    height: 100,
    backgroundColor: COLORS.subtle,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  barSublabel: {
    fontSize: 8,
    color: COLORS.textPlaceholder,
  },
  tenderList: {
    marginTop: SPACING.sm,
    gap: 8,
  },
  tenderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tenderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tenderDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  tenderName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  tenderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tenderAmt: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tenderPct: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  seeAllLink: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPlaceholder,
    textAlign: 'center',
    paddingVertical: SPACING.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rankText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  itemRowName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  itemRowSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  itemRowRev: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  itemRowUnit: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  channelCardsGrid: {
    gap: SPACING.sm,
  },
  channelDetailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  channelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  channelIconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelSharePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
  },
  channelShareText: {
    fontSize: 11,
    fontWeight: '800',
  },
  channelTypeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  channelTypeSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  channelMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metricSub: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  metricVal: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  channelProgressBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.subtle,
    overflow: 'hidden',
  },
  channelProgressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  tenderCardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  paymentMethodCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  pmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  pmIconBox: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pmPctBadge: {
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  pmPctText: {
    fontSize: 10,
    fontWeight: '800',
  },
  pmLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pmCount: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginBottom: 4,
  },
  pmAmt: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
  },
  reconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  reconLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  reconVal: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  statusPillGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDF5EE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
  },
  catScroll: {
    marginVertical: SPACING.xs,
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  catPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catPillText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  catPillTextActive: {
    color: COLORS.textOnPrimary,
  },
  itemCountText: {
    fontSize: 11,
    color: COLORS.textPlaceholder,
    fontWeight: '600',
  },
  menuPerfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  menuPerfInfo: {
    flex: 1,
    marginLeft: 10,
  },
  menuPerfName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  menuPerfMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  menuPerfTag: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  menuPerfTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.primary,
  },
  menuPerfQty: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  menuPerfRevenueCol: {
    alignItems: 'flex-end',
  },
  menuPerfRev: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  menuPerfAvg: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  gstProfileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gstProfileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gstProfileName: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  gstProfileNumber: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  gstPeriodBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  gstPeriodText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  gstGridTable: {
    marginTop: SPACING.sm,
    gap: 8,
  },
  gstTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  gstRowLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  gstRowVal: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  gstTotalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    marginTop: 4,
  },
  gstTotalLabel: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  gstTotalVal: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.primary,
  },
  hsnBox: {
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hsnLeft: {
    flex: 1,
  },
  hsnBadge: {
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  hsnBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  hsnDesc: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  hsnQty: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  hsnRight: {
    alignItems: 'flex-end',
  },
  hsnTaxable: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  hsnTaxAmt: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  exportBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xs,
  },
  exportBannerText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  taglineFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.lg,
    opacity: 0.85,
  },
  taglineText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '85%',
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  modalTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  modalContent: {
    paddingVertical: SPACING.md,
  },
  auditBlock: {
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  auditBlockTitle: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  auditLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  auditVal: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalActions: {
    paddingTop: SPACING.sm,
  },
  modalShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  modalShareText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
  downloadModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  downloadModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 18,
    ...SHADOWS.card,
    elevation: 10,
  },
  downloadModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  downloadHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  downloadHeaderIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  downloadModalSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  downloadCloseBtn: {
    padding: 4,
  },
  downloadFilterChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  downloadFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  downloadFilterChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  downloadOptionsList: {
    gap: 10,
    marginBottom: 12,
  },
  downloadOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  downloadOptionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  downloadOptionDesc: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 14,
  },
  formatBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  formatBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  downloadCancelBtn: {
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
  },
  downloadCancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },

  /* Custom Date Range Modal Styles */
  customDateBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  customDateCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 18,
    ...SHADOWS.card,
    elevation: 10,
  },
  customDateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  customDateTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  customDateSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  customDateCloseBtn: {
    padding: 4,
  },
  customDateSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  customDatePresetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
  },
  customDatePresetBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customDatePresetText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  customDateInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  customDateFieldWrap: {
    flex: 1,
  },
  customDateInputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  customDateInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    height: 40,
  },
  customDateTextInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    padding: 0,
  },
  customDateArrowCol: {
    paddingTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customDateActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  customDateCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customDateCancelText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  customDateApplyBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  customDateApplyText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Expense Management Styles */
  expenseSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  expenseSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  expenseSectionSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  addExpensePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  addExpensePrimaryBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  expenseCardsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  expenseSummaryCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  expenseCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  expenseCardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  expenseCardIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseCardValue: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 2,
  },
  expenseCardSub: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  expenseSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expenseSearchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  expenseSearchInput: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    padding: 0,
  },
  expenseAddSideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
  },
  expenseAddSideBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  expenseDualDropdownRow: {
    flexDirection: 'row',
    gap: 8,
  },
  expenseDropdownTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    height: 44,
  },
  expenseDropdownTriggerActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#FAF6F0',
  },
  expenseDropdownIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseDropdownTriggerSublabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  expenseDropdownTriggerValue: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  expenseTableCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 14,
  },
  expenseTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  expenseTableTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  expenseTableCountBadge: {
    fontSize: 10.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  expenseEmptyState: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 6,
  },
  expenseEmptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  expenseEmptySubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  expenseAddEmptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    marginTop: 8,
  },
  expenseAddEmptyBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  expenseListWrap: {
    gap: 0,
  },
  expenseItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  expenseItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  expenseIdBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    backgroundColor: COLORS.subtle,
  },
  expenseIdText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  expenseCategoryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    backgroundColor: '#FEF3C7',
  },
  expenseCategoryBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D97706',
  },
  expensePaymentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    backgroundColor: '#E0E7FF',
  },
  expensePaymentBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#4338CA',
  },
  expenseItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  expenseItemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expenseItemDate: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
  },
  expenseItemDot: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  expenseItemPaidTo: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    maxWidth: 120,
  },
  expenseItemAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  expenseActionButtonsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  expenseActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expensePaginationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  paginationNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paginationNavBtnDisabled: {
    opacity: 0.4,
  },
  paginationNavText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  paginationNavTextDisabled: {
    color: COLORS.textPlaceholder,
  },
  paginationPageIndicator: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalBackdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  expenseFormModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 16,
    ...SHADOWS.card,
    elevation: 10,
  },
  expenseFormModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  expenseFormModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  expenseFormModalSub: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  modalCloseBtnCircle: {
    padding: 4,
  },
  formRowTwoCol: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  formFieldGroup: {
    marginBottom: 10,
  },
  formLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  formIdBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    height: 38,
  },
  formIdText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  formInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    height: 38,
  },
  formTextInput: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    padding: 0,
  },
  categoryChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  formSelectChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formSelectChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  formSelectChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  formSelectChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  formModalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  formCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formCancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  formSaveBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  formSaveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  viewExpenseModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 16,
    ...SHADOWS.card,
    elevation: 10,
  },
  viewExpenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewExpenseAmountCard: {
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.lg,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  viewExpenseAmountLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  viewExpenseAmountVal: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginVertical: 3,
  },
  viewExpenseNameSub: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  viewExpenseDetailsList: {
    gap: 8,
    paddingHorizontal: 4,
    marginBottom: 14,
  },
  viewExpenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  viewExpenseLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  viewExpenseVal: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  viewExpenseTextDesc: {
    fontSize: 11,
    color: COLORS.textPrimary,
    lineHeight: 15,
    marginTop: 2,
  },
  viewExpenseActionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  viewExpenseEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.info,
  },
  viewExpenseEditBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  viewExpenseDeleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  viewExpenseDeleteBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  viewExpenseCloseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewExpenseCloseBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});


export const ReportsScreenView = ReportsScreen;
export default ReportsScreen;

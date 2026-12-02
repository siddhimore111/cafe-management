import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { cafeService } from '../services/cafeService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import {
  CafeTable,
  CafeOrder,
  CafeKOT,
  CafeBill,
  CafePayment,
  CafeMenuItem,
  CafeSettingsConfig,
} from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../hooks/useTenant';
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { Modal } from '../common/Modal';
import {
  Coffee,
  Grid,
  ShoppingBag,
  Clock,
  Users,
  ReceiptIndianRupee,
  TrendingUp,
  Layers,
  Flame,
  Printer,
  Download,
  RefreshCw,
  ArrowRight,
  CreditCard,
  QrCode,
  Banknote,
  Wallet,
  Calendar,
  CheckCircle2, AlertCircle,
  X,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
} from 'lucide-react';
import { CafePageHeader, CafeStatCard, CafeStatGrid } from './components';
import { exportZReportPdf } from '../utils/exportDownloadService';
import './CafeDashboard.css';
import './TableLayout.css';

/**
 * Format local date as YYYY-MM-DD
 */
const getLocalDateKey = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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

export const CafeDashboard: React.FC = () => {
  const { user, selectedBranchId } = useAuth();
  const businessId = useTenant();
  const { showToast } = useToast();

  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return undefined;
  }, [user?.branchId, selectedBranchId]);
  const navigate = useNavigate();
  const { language, t: dict } = useCafeLanguage();

  // Core Data State from cafeService (Single Source of Truth)
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [kots, setKots] = useState<CafeKOT[]>([]);
  const [bills, setBills] = useState<CafeBill[]>([]);
  const [payments, setPayments] = useState<CafePayment[]>([]);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  // Modals & Interactive Drawers
  const [isReserveModalOpen, setIsReserveModalOpen] = useState(false);
  const [isTablesDrawerOpen, setIsTablesDrawerOpen] = useState(false);
  const [isShiftReportOpen, setIsShiftReportOpen] = useState(false);

  // Privacy Mode State (Matching Mobile DashboardScreen.tsx)
  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPrivacyMode) {
        setIsPrivacyMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPrivacyMode]);

  // Table Reservation State (Matching TableLayout.tsx & TablesScreen.tsx)
  const [targetTable, setTargetTable] = useState<CafeTable | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestCount, setGuestCount] = useState('2');
  const [reserveTime, setReserveTime] = useState('07:30 PM');
  const [guestNameError, setGuestNameError] = useState<string | null>(null);
  const [guestPhoneError, setGuestPhoneError] = useState<string | null>(null);
  const [reserveTimeError, setReserveTimeError] = useState<string | null>(null);

  // Embedded Digital Time Picker State
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [selectedHour, setSelectedHour] = useState('07');
  const [selectedMinute, setSelectedMinute] = useState('30');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('PM');

  // Quick Time Slots generator matching TableLayout & mobile
  const quickTimeSlots = useMemo(() => {
    const slots: { label: string; value: string }[] = [];
    const now = new Date();

    const formatSlot = (d: Date) => {
      let h = d.getHours();
      let m = Math.ceil(d.getMinutes() / 15) * 15;
      if (m >= 60) {
        h += 1;
        m = 0;
      }
      const period = h >= 12 && h < 24 ? 'PM' : 'AM';
      let h12 = h % 12;
      if (h12 === 0) h12 = 12;
      return `${h12.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${period}`;
    };

    const addMins = (mins: number) => {
      const d = new Date(now.getTime() + mins * 60 * 1000);
      return formatSlot(d);
    };

    slots.push({ label: 'Now', value: formatSlot(now) });
    slots.push({ label: '+30m', value: addMins(30) });
    slots.push({ label: '+1h', value: addMins(60) });
    slots.push({ label: '+2h', value: addMins(120) });
    slots.push({ label: '1:00 PM', value: '01:00 PM' });
    slots.push({ label: '7:30 PM', value: '07:30 PM' });
    slots.push({ label: '8:30 PM', value: '08:30 PM' });
    slots.push({ label: '9:30 PM', value: '09:30 PM' });

    return slots;
  }, [isReserveModalOpen]);

  const syncTimePicker = useCallback((val: string) => {
    const trimmed = (val || '').trim();
    const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (match) {
      let h = parseInt(match[1], 10);
      const m = match[2];
      let p: 'AM' | 'PM' = 'PM';
      if (match[3]) {
        p = match[3].toUpperCase() as 'AM' | 'PM';
      } else if (h >= 12) {
        p = 'PM';
        if (h > 12) h -= 12;
      } else {
        p = 'AM';
        if (h === 0) h = 12;
      }
      setSelectedHour(h.toString().padStart(2, '0'));
      const minNum = parseInt(m, 10);
      let closestMin = '00';
      if (minNum >= 38) closestMin = '45';
      else if (minNum >= 23) closestMin = '30';
      else if (minNum >= 8) closestMin = '15';
      else closestMin = '00';
      setSelectedMinute(closestMin);
      setSelectedPeriod(p);
    } else {
      setSelectedHour('07');
      setSelectedMinute('30');
      setSelectedPeriod('PM');
    }
  }, []);

  const submitReservation = async () => {
    if (!targetTable) {
      showToast('warning', 'Please select a table to reserve.');
      return;
    }

    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setGuestNameError('Guest name is required');
      showToast('warning', 'Please enter guest name.');
      return;
    }
    if (trimmedName.length < 2) {
      setGuestNameError('Name must be at least 2 characters');
      showToast('warning', 'Guest name must be at least 2 characters.');
      return;
    }
    if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
      setGuestNameError('Name can only contain letters and spaces');
      showToast('warning', 'Please enter a valid guest name (letters only).');
      return;
    }
    setGuestNameError(null);

    const cleanPhone = guestPhone.replace(/\D/g, '');
    if (!cleanPhone) {
      setGuestPhoneError('Contact phone number is required');
      showToast('warning', 'Please enter customer phone number.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setGuestPhoneError('Must be a 10-digit mobile number');
      showToast('warning', 'Phone number must be exactly 10 digits.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setGuestPhoneError('Must start with 6, 7, 8, or 9');
      showToast('warning', 'Mobile number must start with 6, 7, 8, or 9.');
      return;
    }
    setGuestPhoneError(null);

    const guests = parseInt(guestCount, 10);
    if (isNaN(guests) || guests < 1 || guests > 50) {
      showToast('warning', 'Guest count must be between 1 and 50.');
      return;
    }
    const trimmedTime = reserveTime.trim();
    if (!trimmedTime) {
      setReserveTimeError('Reservation time is required');
      showToast('warning', 'Please select a reservation time.');
      return;
    }
    const is24Hr = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(trimmedTime);
    const is12Hr = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s*(AM|PM)?$/i.test(trimmedTime);
    if (!is24Hr && !is12Hr) {
      setReserveTimeError('Invalid time format (e.g. 07:30 PM)');
      showToast('warning', 'Please select a valid reservation time.');
      return;
    }
    setReserveTimeError(null);

    try {
      await cafeService.updateTableStatus(targetTable.id, 'RESERVED', {
        note: `Reserved for ${trimmedName} (${cleanPhone}) at ${reserveTime}`,
        guests,
        time: reserveTime,
      });
      showToast('success', `Table ${targetTable.tableNumber} reserved for ${trimmedName}`);
      setIsReserveModalOpen(false);
      setTimePickerVisible(false);
      setGuestName('');
      setGuestPhone('');
      setGuestNameError(null);
      setGuestPhoneError(null);
      setReserveTimeError(null);
      loadData();
    } catch (e: any) {
      showToast('error', e.message || 'Reservation Failed');
    }
  };

  // Load shared data from cafeService strictly without dummy fallbacks
  const loadData = async (includeStatic = true) => {
    try {
      const fetchPromises: Promise<any>[] = [
        cafeService.getTables(businessId, undefined, effectiveBranchId),
        cafeService.getOrders(businessId, undefined, effectiveBranchId),
        cafeService.getKOTs(undefined, effectiveBranchId),
        cafeService.getBills(undefined, effectiveBranchId),
        cafeService.getPayments(undefined, effectiveBranchId),
      ];
      if (includeStatic || menuItems.length === 0 || !settings) {
        fetchPromises.push(cafeService.getMenuItems(businessId));
        fetchPromises.push(cafeService.getSettings());
      }

      const results = await Promise.all(fetchPromises);
      const [tbls, ords, ktList, bList, pList] = results;

      setTables(Array.isArray(tbls) ? tbls : []);
      setOrders(Array.isArray(ords) ? ords : []);
      setKots(Array.isArray(ktList) ? ktList : []);
      setBills(Array.isArray(bList) ? bList : []);
      setPayments(Array.isArray(pList) ? pList : []);

      if (results[5]) setMenuItems(Array.isArray(results[5]) ? results[5] : []);
      if (results[6]) setSettings(results[6]);

      setBackendConnected(true);
      setBackendError(null);
      return true;
    } catch (err: any) {
      console.error('Failed to load cafe dashboard data from backend:', err);
      const msg = err?.message || 'Backend server is not reachable on http://localhost:8080/api. Please ensure backend is running.';
      setBackendConnected(false);
      setBackendError(msg);
      // Empty out data so dummy data is never displayed
      setTables([]);
      setOrders([]);
      setKots([]);
      setBills([]);
      setPayments([]);
      setMenuItems([]);
      showToast('error', 'Backend disconnected! ' + msg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const isRefreshingRef = useRef<boolean>(false);

  const handleRefresh = async () => {
    if (isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const ok = await loadData(true);
      if (!ok) {
        showToast('warning', backendError || 'Loaded cached dashboard data');
      }
    } catch (err: any) {
      console.error('Failed to refresh dashboard', err);
      showToast('error', err?.message || 'Failed to sync with backend');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadData(true);
  }, [effectiveBranchId]);

  useRealTimeSync(
    [
      'TABLE_UPDATED',
      'TABLES_SEEDED',
      'ORDER_CREATED',
      'ORDER_UPDATED',
      'KOT_CREATED',
      'KOT_UPDATED',
      'BILL_CREATED',
      'BILL_UPDATED',
      'PAYMENT_RECORDED',
      'MENU_UPDATED',
      'SETTINGS_UPDATED',
      'EXPENSE_CREATED',
      'EXPENSE_DELETED',
      'BRANCH_UPDATED',
      'BRANCH_STATUS_CHANGED',
    ],
    (event) => {
      if (!event.branchId || !effectiveBranchId || Number(event.branchId) === Number(effectiveBranchId)) {
        loadData(event.eventType === 'SETTINGS_UPDATED');
      }
    },
    [effectiveBranchId]
  );

  useEffect(() => {

    // Event-based real-time reactivity
    const handleUpdate = () => {
      loadData(false);
    };
    const handleSettingsUpdate = () => {
      loadData(true);
    };

    window.addEventListener('cafe_data_updated', handleUpdate);
    window.addEventListener('cafe_settings_updated', handleSettingsUpdate);

    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
      window.removeEventListener('cafe_settings_updated', handleSettingsUpdate);
    };
  }, []);

  // ---------------------------------------------------------------------------
  // 1. DATE HELPERS & CORE DATA CALCULATIONS
  // ---------------------------------------------------------------------------
  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);
  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  // UI Interactive Hover States
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredTenderKey, setHoveredTenderKey] = useState<string | null>(null);

  // Branch-isolated data collections:
  const branchOrders = useMemo(() => {
    return orders.filter((o) => {
      if (effectiveBranchId == null) return true;
      const bId = (o as any).branchId != null ? Number((o as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [orders, effectiveBranchId]);

  const branchPayments = useMemo(() => {
    return payments.filter((p) => {
      if (effectiveBranchId == null) return true;
      const bId = (p as any).branchId != null ? Number((p as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [payments, effectiveBranchId]);

  const branchBills = useMemo(() => {
    return bills.filter((b) => {
      if (effectiveBranchId == null) return true;
      const bId = (b as any).branchId != null ? Number((b as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [bills, effectiveBranchId]);

  const branchKots = useMemo(() => {
    return kots.filter((k) => {
      if (effectiveBranchId == null) return true;
      const bId = (k as any).branchId != null ? Number((k as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [kots, effectiveBranchId]);

  const branchTables = useMemo(() => {
    return tables.filter((t) => {
      if (effectiveBranchId == null) return true;
      const bId = (t as any).branchId != null ? Number((t as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [tables, effectiveBranchId]);

  // Active running tab total (active orders currently dining)
  const runningTabTotal = useMemo(() => {
    return branchOrders
      .filter((o) => ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status))
      .reduce((acc, o) => acc + (o.totalAmount || 0), 0);
  }, [branchOrders]);

  // Set of all orders or bills whose payment has already been collected (strictly identical to KitchenKOT.tsx)
  const paidOrderIdentifiers = useMemo(() => {
    const set = new Set<string>();

    // 1. From successful Payments
    branchPayments
      .filter((p) => p.status === 'SUCCESS')
      .forEach((p) => {
        if (p.orderId) set.add(String(p.orderId));
        if (p.orderNumber) set.add(p.orderNumber.toUpperCase());
        if (p.billId) set.add(p.billId.toUpperCase());
      });

    // 2. From paid Bills
    branchBills
      .filter((b) => b.status === 'PAID')
      .forEach((b) => {
        if (b.orderId) set.add(String(b.orderId));
        if (b.orderNumber) set.add(b.orderNumber.toUpperCase());
      });

    // 3. From orders marked COMPLETED, PAID, or CANCELLED
    branchOrders
      .filter((o) => ['COMPLETED', 'PAID', 'CANCELLED'].includes(o.status?.toUpperCase()))
      .forEach((o) => {
        set.add(String(o.id));
        if (o.orderNumber) set.add(o.orderNumber.toUpperCase());
      });

    return set;
  }, [branchPayments, branchBills, branchOrders]);

  // Map of table statuses by tableNumber and tableId (identical to KitchenKOT.tsx)
  const tableStatusMap = useMemo(() => {
    const map = new Map<string, string>();
    branchTables.forEach((t) => {
      if (t.id) map.set(String(t.id), t.status?.toUpperCase() || 'AVAILABLE');
      if (t.tableNumber) map.set(t.tableNumber.toUpperCase(), t.status?.toUpperCase() || 'AVAILABLE');
    });
    return map;
  }, [branchTables]);

  // Active kitchen KOTs only (strictly identical criteria to KitchenKOT.tsx)
  // 1. Not SERVED or CANCELLED
  // 2. Payment not collected (neither via payment, paid bill, nor completed order)
  // 3. For DINE_IN, the table MUST be OCCUPIED
  const activeKots = useMemo(() => {
    return branchKots.filter((kot) => {
      const s = kot.status?.toUpperCase();
      if (s === 'SERVED' || s === 'CANCELLED') return false;

      if (
        (kot.orderId && paidOrderIdentifiers.has(String(kot.orderId))) ||
        (kot.orderNumber && paidOrderIdentifiers.has(kot.orderNumber.toUpperCase()))
      ) {
        return false;
      }

      const normType = kot.orderType?.toUpperCase() || 'DINE_IN';
      if (normType === 'DINE_IN') {
        let currentTableStatus: string | undefined;
        if (kot.tableNumber) {
          currentTableStatus = tableStatusMap.get(kot.tableNumber.toUpperCase());
        }
        if (!currentTableStatus && kot.tableId) {
          currentTableStatus = tableStatusMap.get(String(kot.tableId));
        }

        if (currentTableStatus && currentTableStatus !== 'OCCUPIED') {
          return false;
        }
      }

      return true;
    });
  }, [kots, paidOrderIdentifiers, tableStatusMap]);

  // ---------------------------------------------------------------------------
  // 2. THE 8 REQUIRED ANALYTICS CALCULATIONS
  // ---------------------------------------------------------------------------

  // Metric 1: Today's Sales
  const todayPayments = useMemo(() => {
    return branchPayments.filter((p) => {
      if (p.status !== 'SUCCESS') return false;
      const raw = p.completedAt || p.createdAt;
      if (!raw) return false;
      const d = new Date(raw);
      return !isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });
  }, [branchPayments, todayKey]);

  const todaySales = useMemo(() => {
    const paymentSum = todayPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
    if (paymentSum > 0) return paymentSum;

    // Fallback to bills paid today if direct payment records are not separate
    const billSum = branchBills
      .filter((b) => b.status === 'PAID' && (b.paidAt || b.createdAt) && getLocalDateKey(new Date(b.paidAt || b.createdAt)) === todayKey)
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    return billSum;
  }, [todayPayments, branchBills, todayKey]);

  const totalRevenue = useMemo(() => {
    return todaySales;
  }, [todaySales]);

  // Metric 2: Today's Orders
  const todayOrders = useMemo(() => {
    return branchOrders.filter((o) => {
      if (o.status === 'CANCELLED') return false;
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);
      return !isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });
  }, [branchOrders, todayKey]);

  const todayOrdersCount = useMemo(() => {
    return Math.max(todayOrders.length, todayPayments.length);
  }, [todayOrders, todayPayments]);

  const todayCompletedOrdersCount = useMemo(() => {
    return todayOrders.filter((o) => ['COMPLETED', 'PAID'].includes(o.status?.toUpperCase())).length;
  }, [todayOrders]);

  const todayActiveOrdersCount = useMemo(() => {
    return todayOrders.filter((o) => ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status?.toUpperCase())).length;
  }, [todayOrders]);

  // Metric 3: Average Bill Value (Today's Sales ÷ Today's Orders)
  const averageBillValue = useMemo(() => {
    if (todayOrdersCount <= 0 || todaySales <= 0) return 0;
    return Math.round(todaySales / todayOrdersCount);
  }, [todaySales, todayOrdersCount]);

  // Metric 4: 7-Day Sales Trend
  const sevenDayTrend = useMemo(() => {
    const days: {
      dateKey: string;
      dayLabel: string;
      fullDate: string;
      sales: number;
      ordersCount: number;
    }[] = [];

    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const target = new Date(now);
      target.setDate(now.getDate() - i);
      const key = getLocalDateKey(target);
      const isCurrent = i === 0;
      const weekday = target.toLocaleDateString('en-IN', { weekday: 'short' });
      const dayOfMonth = target.getDate();

      // Sales for this day from payments
      const dayPayments = branchPayments.filter((p) => {
        if (p.status !== 'SUCCESS') return false;
        const raw = p.completedAt || p.createdAt;
        if (!raw) return false;
        const d = new Date(raw);
        return !isNaN(d.getTime()) && getLocalDateKey(d) === key;
      });

      let daySales = dayPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

      if (daySales === 0) {
        const dayBills = branchBills.filter((b) => {
          if (b.status !== 'PAID') return false;
          const raw = b.paidAt || b.createdAt;
          if (!raw) return false;
          const d = new Date(raw);
          return !isNaN(d.getTime()) && getLocalDateKey(d) === key;
        });
        daySales = dayBills.reduce((sum, b) => sum + (b.grandTotal || 0), 0);
      }

      const dayOrders = branchOrders.filter((o) => {
        if (o.status === 'CANCELLED') return false;
        if (!o.createdAt) return false;
        const d = new Date(o.createdAt);
        return !isNaN(d.getTime()) && getLocalDateKey(d) === key;
      });

      days.push({
        dateKey: key,
        dayLabel: isCurrent ? 'Today' : `${weekday} ${dayOfMonth}`,
        fullDate: target.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }),
        sales: daySales,
        ordersCount: dayOrders.length,
      });
    }

    return days;
  }, [branchPayments, branchBills, branchOrders]);

  const sevenDayTotalRevenue = useMemo(() => {
    return sevenDayTrend.reduce((sum, d) => sum + d.sales, 0);
  }, [sevenDayTrend]);

  // Metric 5: Top-Selling Items (TOP 5 - Strictly Today's Orders)
  const topSellingItems = useMemo(() => {
    const itemCounts: Record<string, { name: string; category: string; count: number; revenue: number }> = {};
    const validOrders = todayOrders.filter((o) => o.status !== 'CANCELLED');

    validOrders.forEach((ord) => {
      ord.items?.forEach((item) => {
        const name = item.itemName || 'Item';
        if (!itemCounts[name]) {
          const matchMenu = menuItems.find((m) => m.id === item.menuItemId || m.itemName === item.itemName);
          itemCounts[name] = {
            name,
            category: matchMenu?.categoryName || 'Beverages',
            count: 0,
            revenue: 0,
          };
        }
        itemCounts[name].count += (item.quantity || 1);
        itemCounts[name].revenue += (item.totalPrice || (item.unitPrice || 0) * (item.quantity || 1));
      });
    });

    const list = Object.values(itemCounts).sort((a, b) => b.count - a.count);
    return list.slice(0, 5);
  }, [todayOrders, menuItems]);

  const maxUnitsSold = useMemo(() => {
    return Math.max(topSellingItems[0]?.count || 1, 1);
  }, [topSellingItems]);

  // Metric 6: Payment Breakdown (Strictly Today's Settled Payments)
  const upiTotal = useMemo(() => {
    return todayPayments
      .filter((p) => (p.paymentMethod || '').toUpperCase().includes('UPI'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [todayPayments]);

  const cardTotal = useMemo(() => {
    return todayPayments
      .filter((p) => {
        const m = (p.paymentMethod || '').toUpperCase();
        return m.includes('CARD') || m.includes('POS');
      })
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [todayPayments]);

  const cashTotal = useMemo(() => {
    return todayPayments
      .filter((p) => (p.paymentMethod || '').toUpperCase().includes('CASH'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [todayPayments]);

  const paymentBreakdown = useMemo(() => {
    const total = upiTotal + cardTotal + cashTotal;
    const methods: {
      key: string;
      label: string;
      amount: number;
      percent: number;
      color: string;
      icon: typeof QrCode;
    }[] = [
      {
        key: 'UPI',
        label: 'UPI / QR',
        amount: upiTotal,
        percent: total > 0 ? (upiTotal / total) * 100 : 0,
        color: '#C18553',
        icon: QrCode,
      },
      {
        key: 'CARD',
        label: 'Card (POS)',
        amount: cardTotal,
        percent: total > 0 ? (cardTotal / total) * 100 : 0,
        color: '#8C5B3D',
        icon: CreditCard,
      },
      {
        key: 'CASH',
        label: 'Cash in Till',
        amount: cashTotal,
        percent: total > 0 ? (cashTotal / total) * 100 : 0,
        color: '#D97706',
        icon: Banknote,
      },
    ];

    return { methods, total };
  }, [upiTotal, cardTotal, cashTotal]);

  // Metric 7: Current Table Occupancy
  const totalTables = tables.length;
  const occupiedTables = tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length;
  const availableTables = tables.filter((t) => t.status === 'AVAILABLE' || t.status === 'CLEANING').length;
  const reservedTables = tables.filter((t) => t.status === 'RESERVED').length;
  const occupancyRate = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

  // Metric 8: Pending KOTs
  const pendingKOTCount = useMemo(() => {
    return activeKots.filter((k) => k.status === 'PENDING').length;
  }, [activeKots]);
  const activeKOTCount = activeKots.length;

  const todayKots = useMemo(() => {
    return branchKots.filter((k) => {
      if (!k.createdAt) return false;
      const d = new Date(k.createdAt);
      return !isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });
  }, [branchKots, todayKey]);

  const completedOrders = todayOrders.filter((o) => ['COMPLETED', 'PAID'].includes(o.status?.toUpperCase()));

  // Animated KPI numbers with smooth count-up
  const animatedTodaySales = useCountUp(todaySales, 750);
  const animatedTodayOrders = useCountUp(todayOrdersCount, 650);
  const animatedAvgBill = useCountUp(averageBillValue, 700);
  const animatedPendingKOTs = useCountUp(pendingKOTCount, 550);
  const animatedOccupancyRate = useCountUp(occupancyRate, 700);

  // Greeting based on time of day
  const hour = new Date().getHours();
  const greeting = hour < 12 ? dict.dashboard.goodMorning : hour < 17 ? dict.dashboard.goodAfternoon : dict.dashboard.goodEvening;
  const displayName = user?.fullName || settings?.restaurantName || 'Manager';

  // 7-Day Chart SVG Math
  const chartMath = useMemo(() => {
    const peak = Math.max(...sevenDayTrend.map((d) => d.sales), 0);
    const maxSales = peak > 0 ? Math.ceil((peak * 1.15) / 100) * 100 : 1000;
    const plotLeft = 52;
    const plotRight = 538;
    const plotWidth = plotRight - plotLeft;
    const plotTop = 24;
    const plotBottom = 160;
    const plotHeight = plotBottom - plotTop;

    const points = sevenDayTrend.map((d, i) => {
      const x = Number((plotLeft + (i / 6) * plotWidth).toFixed(1));
      const ratio = Math.max(0, Math.min(1, d.sales / maxSales));
      const y = Number((plotBottom - ratio * plotHeight).toFixed(1));
      return { x, y, day: d, index: i };
    });

    let curveD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = Number((p0.x + (p1.x - p0.x) / 2).toFixed(1));
      const cpY1 = p0.y;
      const cpX2 = Number((p0.x + (p1.x - p0.x) / 2).toFixed(1));
      const cpY2 = p1.y;
      curveD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }

    const areaD = `${curveD} L ${points[points.length - 1].x} ${plotBottom} L ${points[0].x} ${plotBottom} Z`;

    return { points, curveD, areaD, maxSales, plotTop, plotBottom, plotLeft, plotRight };
  }, [sevenDayTrend]);

  // Donut Chart SVG Math
  const donutMath = useMemo(() => {
    const radius = 62;
    const circumference = Number((2 * Math.PI * radius).toFixed(2)); // ~389.56
    const total = paymentBreakdown.total;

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

    return { radius, circumference, slices, total };
  }, [paymentBreakdown]);

  const handleDownloadZReport = () => {
    try {
      const filename = `ZReport_ShiftClose_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
      exportZReportPdf({
        settings,
        shiftData: {
          shiftId: `SHIFT-${new Date().toISOString().split('T')[0].replace(/-/g, '')}`,
          register: 'Main Terminal / Counter 1',
          cashier: user?.username || 'Store Admin',
          openedAt: '08:00 AM',
          closedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          totalGrossSales: totalRevenue,
          totalDiscount: 0,
          totalTax: Math.round(totalRevenue * 0.05),
          cashSales: cashTotal,
          upiSales: upiTotal,
          cardSales: cardTotal,
          ordersCount: completedOrders.length,
          openingCash: 2000,
          closingCashActual: 2000 + cashTotal,
        },
      });
      showToast('success', `📥 Day-End Z-Report PDF downloaded successfully! (${filename})`);
    } catch (err: any) {
      console.error('Failed to export Z-report PDF:', err);
      showToast('error', 'Failed to download Z-report PDF: ' + (err?.message || 'Error'));
    }
  };

  return (
    <div className="cafe-dashboard-container">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER & ACTIONS                                              */}
      {/* ========================================================================= */}
      <CafePageHeader
        eyebrow="CAFE & BISTRO MANAGEMENT • LIVE SYNC"
        badge={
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
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#059669' }} />
            Live Sync
          </span>
        }
        title={`${greeting}, ${displayName}`}
        subtitle="Monitor live dining floor seating, kitchen queue pace, sales trends, and payment settlements."
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="cafe-btn cafe-btn--icon"
              title={isRefreshing ? dict.dashboard.refreshing : (dict.dashboard.refreshData || 'Refresh')}
              aria-label="Refresh Dashboard"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            </button>

            <button
              type="button"
              onClick={() => setIsShiftReportOpen(true)}
              className="cafe-btn cafe-btn--icon"
              style={{
                backgroundColor: '#FAF0E4',
                borderColor: '#EEDFCF',
                color: '#8C5B3D',
              }}
              title={dict.dashboard.zReportBtn || 'Z-Report / Shift Close'}
              aria-label="Generate Day-End Z-Report Summary"
            >
              <ReceiptIndianRupee size={16} />
            </button>

            <button
              type="button"
              onClick={() => {
                const defaultTable = tables.find((t) => t.status === 'AVAILABLE') || tables[0] || null;
                setTargetTable(defaultTable);
                setGuestCount(String(defaultTable?.seatingCapacity || 2));
                setGuestName('');
                setGuestPhone('');
                setReserveTime('07:30 PM');
                setGuestNameError(null);
                setGuestPhoneError(null);
                setReserveTimeError(null);
                setIsReserveModalOpen(true);
              }}
              className="cafe-btn cafe-btn--icon"
              style={{
                backgroundColor: '#EFF6FF',
                borderColor: '#BFDBFE',
                color: '#2563EB',
              }}
              title={dict.dashboard.reserveTableBtn || 'Reserve Table'}
              aria-label="Reserve Table"
            >
              <Users size={16} />
            </button>

            {/* Privacy Mode Toggle Button */}
            <button
              type="button"
              onClick={() => setIsPrivacyMode((prev) => !prev)}
              className="cafe-btn cafe-btn--icon"
              style={{
                backgroundColor: isPrivacyMode ? '#C18553' : '#F8FAFC',
                borderColor: isPrivacyMode ? '#A86D3F' : '#CBD5E1',
                color: isPrivacyMode ? '#FFFFFF' : '#64748B',
                boxShadow: isPrivacyMode ? '0 2px 8px rgba(193, 133, 83, 0.35)' : 'none',
                transition: 'all 0.18s ease',
              }}
              title={isPrivacyMode ? dict.dashboard.exitPrivacyMode : dict.dashboard.privacyMode}
              aria-label="Privacy Mode"
            >
              {isPrivacyMode ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </>
        }
      />

      {/* Privacy Mode Active Notice Banner */}
      {isPrivacyMode && (
        <div className="cafe-privacy-active-banner">
          <div className="cafe-privacy-active-banner__left">
            <EyeOff size={16} color="#C18553" />
            <span>Privacy Mode Active • Revenue, sales trends, and financial metrics are protected.</span>
          </div>
          <button
            type="button"
            onClick={() => setIsPrivacyMode(false)}
            className="cafe-privacy-active-banner__btn"
          >
            Exit Privacy
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TOP: 4 KPI CARDS (Hidden in Privacy Mode)                                  */}
      {/* Today's Sales | Today's Orders | Average Bill Value | Pending KOTs         */}
      {/* ========================================================================= */}
      {!isPrivacyMode && (
        <CafeStatGrid minWidth="240px">
        {/* KPI 1: Today's Sales */}
        <CafeStatCard
          label={dict.dashboard.todaysSales || "Today's Sales"}
          value={`₹${animatedTodaySales.toLocaleString()}`}
          variant="blue"
          icon={<TrendingUp size={20} />}
          interactive
          onClick={() => setIsShiftReportOpen(true)}
          title="Click to inspect day-end Z-Report settlement"
          footer={
            <>
              <span>{todayPayments.length} {dict.dashboard.settledPayments || 'Settled Payments'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#C18553', fontWeight: 650 }}>
                <span>{dict.dashboard.viewZReport || 'View Z-Report'}</span>
                <ArrowRight size={12} />
              </span>
            </>
          }
        />

        {/* KPI 2: Today's Orders */}
        <CafeStatCard
          label={dict.dashboard.todaysOrders || "Today's Orders"}
          value={animatedTodayOrders.toLocaleString()}
          variant="green"
          icon={<ShoppingBag size={20} />}
          interactive
          onClick={() => navigate('/cafe/pos')}
          title="Click to launch Live POS"
          footer={
            <>
              <span>{todayCompletedOrdersCount} {dict.dashboard.completedCount || 'Completed'} • {todayActiveOrdersCount} {dict.dashboard.activeCount || 'Active'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#059669', fontWeight: 650 }}>
                <span>{dict.dashboard.openLivePosBtn || 'Open POS'}</span>
                <ArrowRight size={12} />
              </span>
            </>
          }
        />

        {/* KPI 3: Average Bill Value */}
        <CafeStatCard
          label={dict.dashboard.averageOrderValue || "Average Bill Value"}
          value={`₹${animatedAvgBill.toLocaleString()}`}
          variant="purple"
          icon={<ReceiptIndianRupee size={20} />}
          footer={
            <>
              <span>Today's Sales ÷ Today's Orders</span>
              <span style={{ color: 'var(--apple-text-secondary)', fontSize: '11px', fontWeight: 600 }}>{dict.dashboard.avgPerOrder || 'Avg / Order'}</span>
            </>
          }
        />

        {/* KPI 4: Pending KOTs */}
        <CafeStatCard
          label={dict.dashboard.pendingKots || "Pending KOTs"}
          value={animatedPendingKOTs.toLocaleString()}
          variant="amber"
          icon={<Flame size={20} />}
          interactive
          onClick={() => navigate('/cafe/kitchen')}
          title="Click to inspect kitchen tickets queue"
          footer={
            <>
              <span>{activeKOTCount} {dict.dashboard.activeKitchenTicket || 'Active Kitchen Tickets'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#D97706', fontWeight: 650 }}>
                <span>{dict.dashboard.viewAllKotsLink || 'Kitchen Queue'}</span>
                <ArrowRight size={12} />
              </span>
            </>
          }
        />
      </CafeStatGrid>
      )}

      {/* ========================================================================= */}
      {/* MIDDLE: 7-DAY SALES TREND | PAYMENT BREAKDOWN (Hidden in Privacy Mode)      */}
      {/* ========================================================================= */}
      {!isPrivacyMode && (
      <section className="cafe-overview-middle-grid">
        {/* Left: 7-Day Sales Trend Chart */}
        <div className="cafe-analytics-panel">
          <div className="cafe-analytics-panel__header">
            <div className="cafe-analytics-panel__title-wrap">
              <Calendar size={18} color="#C18553" />
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.salesTrend7Days || "7-Day Sales Trend"}</h3>
            </div>
            <span className="cafe-analytics-panel__tag">
              {dict.dashboard.sevenDayTotal || '7-Day Total'}: ₹{sevenDayTotalRevenue.toLocaleString()}
            </span>
          </div>

          <div className="cafe-trend-chart-wrapper">
            <svg
              viewBox="0 0 560 200"
              className="cafe-trend-svg"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <linearGradient id="cafeSalesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C18553" stopOpacity="0.28" />
                  <stop offset="90%" stopColor="#C18553" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#C18553" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines */}
              <line
                x1={chartMath.plotLeft}
                y1={chartMath.plotTop}
                x2={chartMath.plotRight}
                y2={chartMath.plotTop}
                stroke="rgba(55, 53, 47, 0.08)"
                strokeDasharray="3 3"
              />
              <text x={chartMath.plotLeft - 8} y={chartMath.plotTop + 4} textAnchor="end" fontSize="10.5" fill="#7B6252" fontWeight="600">
                ₹{chartMath.maxSales >= 1000 ? `${Math.round(chartMath.maxSales / 1000)}k` : chartMath.maxSales}
              </text>

              <line
                x1={chartMath.plotLeft}
                y1={chartMath.plotTop + (chartMath.plotBottom - chartMath.plotTop) / 2}
                x2={chartMath.plotRight}
                y2={chartMath.plotTop + (chartMath.plotBottom - chartMath.plotTop) / 2}
                stroke="rgba(55, 53, 47, 0.08)"
                strokeDasharray="3 3"
              />
              <text x={chartMath.plotLeft - 8} y={chartMath.plotTop + (chartMath.plotBottom - chartMath.plotTop) / 2 + 4} textAnchor="end" fontSize="10.5" fill="#7B6252" fontWeight="600">
                ₹{Math.round(chartMath.maxSales / 2) >= 1000 ? `${(chartMath.maxSales / 2000).toFixed(1)}k` : Math.round(chartMath.maxSales / 2)}
              </text>

              <line
                x1={chartMath.plotLeft}
                y1={chartMath.plotBottom}
                x2={chartMath.plotRight}
                y2={chartMath.plotBottom}
                stroke="rgba(55, 53, 47, 0.12)"
              />
              <text x={chartMath.plotLeft - 8} y={chartMath.plotBottom + 4} textAnchor="end" fontSize="10.5" fill="#7B6252" fontWeight="600">
                ₹0
              </text>

              {/* Gradient Area under curve */}
              <path
                d={chartMath.areaD}
                fill="url(#cafeSalesAreaGrad)"
                className="cafe-trend-area"
              />

              {/* Animated Curve Line */}
              <path
                d={chartMath.curveD}
                fill="none"
                stroke="#C18553"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="cafe-trend-line"
              />

              {/* Active Hover Guide Line */}
              {hoveredDayIdx !== null && chartMath.points[hoveredDayIdx] && (
                <line
                  x1={chartMath.points[hoveredDayIdx].x}
                  y1={chartMath.plotTop}
                  x2={chartMath.points[hoveredDayIdx].x}
                  y2={chartMath.plotBottom}
                  stroke="#C18553"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              )}

              {/* Data Points */}
              {chartMath.points.map((p) => {
                const isHovered = hoveredDayIdx === p.index;
                return (
                  <g key={p.index}>
                    {isHovered && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={9}
                        fill="rgba(193, 133, 83, 0.25)"
                      />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 5.5 : 4}
                      fill={isHovered ? '#C18553' : '#FFFFFF'}
                      stroke="#C18553"
                      strokeWidth={isHovered ? 2.5 : 2.2}
                      className="cafe-trend-point"
                    />
                    <text
                      x={p.x}
                      y={182}
                      textAnchor="middle"
                      fontSize={p.day.dayLabel === 'Today' ? '11.5' : '10.5'}
                      fontWeight={p.day.dayLabel === 'Today' ? '800' : '550'}
                      fill={p.day.dayLabel === 'Today' ? '#C18553' : '#7B6252'}
                    >
                      {p.day.dayLabel}
                    </text>
                  </g>
                );
              })}

              {/* Invisible Wide Hit-Test Columns for Hover */}
              {chartMath.points.map((p) => (
                <rect
                  key={p.index}
                  x={p.x - 35}
                  y={0}
                  width={70}
                  height={195}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredDayIdx(p.index)}
                  onMouseLeave={() => setHoveredDayIdx(null)}
                />
              ))}
            </svg>

            {/* Smooth Floating Tooltip */}
            {hoveredDayIdx !== null && chartMath.points[hoveredDayIdx] && (
              <div
                className="cafe-chart-floating-tooltip"
                style={{
                  left: `${(chartMath.points[hoveredDayIdx].x / 560) * 100}%`,
                  top: `${(chartMath.points[hoveredDayIdx].y / 200) * 100}%`,
                }}
              >
                <div className="cafe-chart-floating-tooltip__date">{chartMath.points[hoveredDayIdx].day.fullDate}</div>
                <div className="cafe-chart-floating-tooltip__sales">₹{chartMath.points[hoveredDayIdx].day.sales.toLocaleString()}</div>
                <div className="cafe-chart-floating-tooltip__orders">
                  {chartMath.points[hoveredDayIdx].day.ordersCount} order{chartMath.points[hoveredDayIdx].day.ordersCount === 1 ? '' : 's'}
                  {chartMath.points[hoveredDayIdx].day.ordersCount > 0 &&
                    ` • Avg ₹${Math.round(chartMath.points[hoveredDayIdx].day.sales / chartMath.points[hoveredDayIdx].day.ordersCount)}`}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Payment Breakdown Donut Chart */}
        <div className="cafe-analytics-panel">
          <div className="cafe-analytics-panel__header">
            <div className="cafe-analytics-panel__title-wrap">
              <CreditCard size={18} color="#C18553" />
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.paymentTenderSplit || "Payment Breakdown"}</h3>
            </div>
            <span className="cafe-analytics-panel__tag">
              Total: ₹{paymentBreakdown.total.toLocaleString()}
            </span>
          </div>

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
                {donutMath.total === 0 ? (
                  <circle
                    cx="85"
                    cy="85"
                    r={donutMath.radius}
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="12"
                    strokeDasharray="4 4"
                  />
                ) : (
                  donutMath.slices.map((slice) => {
                    if (slice.amount <= 0) return null;
                    const isHovered = hoveredTenderKey === slice.key;
                    const isAnyHovered = hoveredTenderKey !== null;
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
                        onMouseEnter={() => setHoveredTenderKey(slice.key)}
                        onMouseLeave={() => setHoveredTenderKey(null)}
                      />
                    );
                  })
                )}
              </svg>

              {/* Central Readout */}
              <div className="cafe-donut-center-readout">
                {(() => {
                  const activeSlice = donutMath.slices.find((s) => s.key === hoveredTenderKey);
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
                        {donutMath.total > 0 ? `${donutMath.slices.filter((s) => s.amount > 0).length} Methods` : 'No Sales Yet'}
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
                const isHovered = hoveredTenderKey === method.key;
                return (
                  <div
                    key={method.key}
                    className={`cafe-tender-row ${isHovered ? 'cafe-tender-row--active' : ''}`}
                    onMouseEnter={() => setHoveredTenderKey(method.key)}
                    onMouseLeave={() => setHoveredTenderKey(null)}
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
        </div>
      </section>
      )}

      {/* ========================================================================= */}
      {/* BOTTOM: TOP-SELLING ITEMS | CURRENT TABLE OCCUPANCY                       */}
      {/* ========================================================================= */}
      <section className="cafe-overview-bottom-grid">
        {/* Left: Top-Selling Items (TOP 5) */}
        <div className="cafe-analytics-panel">
          <div className="cafe-analytics-panel__header">
            <div className="cafe-analytics-panel__title-wrap">
              <Coffee size={18} color="#C18553" />
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.topSellingItems || "Top-Selling Items"}</h3>
            </div>
            <span className="cafe-analytics-panel__tag">
              By Units Sold
            </span>
          </div>

          <div className="cafe-topitems-list">
            {topSellingItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--apple-text-secondary)', fontSize: '13px' }}>
                No item sales recorded yet today. Completed orders will appear here automatically.
              </div>
            ) : (
              topSellingItems.map((item, idx) => {
                const percent = Math.min(100, Math.round((item.count / maxUnitsSold) * 100));
                const rankClass = idx === 0 ? 'cafe-topitem-rank--1' : idx === 1 ? 'cafe-topitem-rank--2' : idx === 2 ? 'cafe-topitem-rank--3' : 'cafe-topitem-rank--other';
                return (
                  <div key={item.name} className="cafe-topitem-row" style={{ animationDelay: `${idx * 70}ms` }}>
                    <div className={`cafe-topitem-rank ${rankClass}`}>
                      #{idx + 1}
                    </div>

                    <div className="cafe-topitem-main">
                      <div className="cafe-topitem-meta">
                        <span className="cafe-topitem-name">{translateDbText(item.name, language)}</span>
                        <span className="cafe-topitem-category">{translateDbText(item.category, language)}</span>
                      </div>
                      <div className="cafe-topitem-track">
                        <div
                          className="cafe-topitem-fill"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="cafe-topitem-figures">
                      <div className="cafe-topitem-rev">
                        {isPrivacyMode ? '••••' : `₹${item.revenue.toLocaleString()}`}
                      </div>
                      <span className="cafe-topitem-units">{item.count} unit{item.count === 1 ? '' : 's'}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Current Table Occupancy */}
        <div className="cafe-analytics-panel">
          <div className="cafe-analytics-panel__header">
            <div className="cafe-analytics-panel__title-wrap">
              <Grid size={18} color="#C18553" />
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.tableOccupancyRate || "Current Table Occupancy"}</h3>
            </div>
          </div>

          <div className="cafe-occupancy-body">
            {/* 3 Required Metrics Pills: Occupied, Available, Total */}
            <div className="cafe-occupancy-pills-col">
              <div className="cafe-occupancy-pill">
                <div className="cafe-occupancy-pill__label">
                  <span className="cafe-occupancy-pill__dot" style={{ backgroundColor: '#D97706' }} />
                  <span>{dict.dashboard.tableOccupied || 'Occupied Tables'}</span>
                </div>
                <div className="cafe-occupancy-pill__val" style={{ color: '#D97706' }}>
                  {occupiedTables}
                </div>
              </div>

              <div className="cafe-occupancy-pill">
                <div className="cafe-occupancy-pill__label">
                  <span className="cafe-occupancy-pill__dot" style={{ backgroundColor: '#10B981' }} />
                  <span>{dict.dashboard.tableAvailable || 'Available Tables'}</span>
                </div>
                <div className="cafe-occupancy-pill__val" style={{ color: '#047857' }}>
                  {availableTables}
                </div>
              </div>

              <div className="cafe-occupancy-pill">
                <div className="cafe-occupancy-pill__label">
                  <span className="cafe-occupancy-pill__dot" style={{ backgroundColor: '#C18553' }} />
                  <span>{dict.dashboard.tableTotal || "Total Tables"}</span>
                </div>
                <div className="cafe-occupancy-pill__val">
                  {totalTables}
                </div>
              </div>
            </div>
          </div>

          <div className="cafe-occupancy-action-row">
            <button
              type="button"
              onClick={() => setIsTablesDrawerOpen(true)}
              className="cafe-btn cafe-btn--primary"
              style={{ fontSize: '12.5px', height: '34px', flex: 1 }}
            >
              <Grid size={14} />
              <span>Live Seating Drawer</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/cafe/tables')}
              className="cafe-btn cafe-btn--outline"
              style={{ fontSize: '12.5px', height: '34px', flex: 1 }}
            >
              <span>Floor Plan</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MODAL 2: TABLE RESERVATION (Exact TableLayout.tsx UI & Component)           */}
      {/* ========================================================================= */}
      {isReserveModalOpen &&
        createPortal(
          <div
            className="cafe-mobile-modal-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100vw',
              height: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 99999,
              backgroundColor: 'rgba(40, 24, 16, 0.55)',
              backdropFilter: 'blur(3px)',
              padding: '16px',
              boxSizing: 'border-box',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsReserveModalOpen(false);
                setTimePickerVisible(false);
              }
            }}
          >
            <div
              className="cafe-mobile-modal-box"
              style={{
                margin: 'auto',
                maxHeight: '90vh',
                overflowY: 'auto',
                position: 'relative',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cafe-mobile-modal-header">
                <div>
                  <h3 className="cafe-mobile-modal-title">Reserve Table {targetTable?.tableNumber || ''}</h3>
                  <p className="cafe-mobile-modal-subtitle">
                    {targetTable?.seatingCapacity || 2} seats • {targetTable?.section || 'Main Hall'}
                  </p>
                </div>
                <button
                  type="button"
                  className="cafe-mobile-sheet-close-btn"
                  onClick={() => {
                    setIsReserveModalOpen(false);
                    setTimePickerVisible(false);
                    setGuestNameError(null);
                    setGuestPhoneError(null);
                    setReserveTimeError(null);
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Table Selector (when multiple tables exist) */}
              {tables.length > 1 && (
                <div className="cafe-mobile-input-group">
                  <label className="cafe-mobile-label">Select Table *</label>
                  <select
                    className="cafe-mobile-input"
                    value={targetTable?.id || ''}
                    onChange={(e) => {
                      const sel = tables.find((t) => t.id === e.target.value);
                      if (sel) {
                        setTargetTable(sel);
                        setGuestCount(String(sel.seatingCapacity || 2));
                      }
                    }}
                    style={{ cursor: 'pointer', fontWeight: 600 }}
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tableNumber} ({t.seatingCapacity} seats • {t.section}) [{t.status}]
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Guest Name */}
              <div className="cafe-mobile-input-group">
                <div className="cafe-mobile-label-row">
                  <label className="cafe-mobile-label">Guest Name *</label>
                  {guestNameError && <span className="cafe-mobile-error-text">{guestNameError}</span>}
                </div>
                <input
                  type="text"
                  className={`cafe-mobile-input ${guestNameError ? 'error' : ''}`}
                  placeholder="e.g. Rahul Sharma"
                  value={guestName}
                  onChange={(e) => {
                    const lettersOnly = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                    setGuestName(lettersOnly);
                    if (guestNameError && lettersOnly.trim().length >= 2) {
                      setGuestNameError(null);
                    }
                  }}
                />
              </div>

              {/* Contact Phone */}
              <div className="cafe-mobile-input-group">
                <div className="cafe-mobile-label-row">
                  <label className="cafe-mobile-label">Contact Phone *</label>
                  {guestPhoneError && <span className="cafe-mobile-error-text">{guestPhoneError}</span>}
                </div>
                <input
                  type="tel"
                  maxLength={10}
                  className={`cafe-mobile-input ${guestPhoneError ? 'error' : ''}`}
                  placeholder="10-digit mobile number"
                  value={guestPhone}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setGuestPhone(cleaned);
                    if (guestPhoneError && cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned)) {
                      setGuestPhoneError(null);
                    }
                  }}
                />
              </div>

              {/* Row: Guests & Time */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <div className="cafe-mobile-input-group" style={{ flex: 1 }}>
                  <label className="cafe-mobile-label">Guests *</label>
                  <input
                    type="text"
                    maxLength={2}
                    className="cafe-mobile-input"
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value.replace(/\D/g, ''))}
                  />
                </div>

                <div className="cafe-mobile-input-group" style={{ flex: 1.4 }}>
                  <div className="cafe-mobile-label-row">
                    <label className="cafe-mobile-label">Time *</label>
                    {reserveTimeError && <span className="cafe-mobile-error-text">{reserveTimeError}</span>}
                  </div>
                  <div
                    className={`cafe-mobile-time-selector ${reserveTimeError ? 'error' : ''}`}
                    onClick={() => {
                      syncTimePicker(reserveTime);
                      setTimePickerVisible(true);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Clock size={15} color="#C18553" />
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#332218' }}>
                        {reserveTime || 'Select Time'}
                      </span>
                    </div>
                    <ChevronDown size={14} color="#7B6252" />
                  </div>
                </div>
              </div>

              {/* Quick Time Slots */}
              <div className="cafe-mobile-quick-slots">
                <label className="cafe-mobile-label" style={{ display: 'block', marginBottom: '6px' }}>
                  Quick Slots:
                </label>
                <div className="cafe-mobile-quick-scroll">
                  {quickTimeSlots.map((slot) => {
                    const isSelected = reserveTime === slot.value;
                    return (
                      <button
                        key={slot.label}
                        type="button"
                        className={`cafe-mobile-time-chip ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          setReserveTime(slot.value);
                          setReserveTimeError(null);
                        }}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className="cafe-mobile-btn-primary"
                onClick={submitReservation}
              >
                Confirm Reservation
              </button>

              {/* Embedded Digital Time Picker Dialog */}
              {timePickerVisible && (
                <div className="cafe-mobile-time-dialog">
                  <div className="cafe-mobile-time-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={16} color="#C18553" />
                        <span style={{ fontSize: '14px', fontWeight: 800 }}>Select Time</span>
                      </div>
                      <button
                        type="button"
                        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                        onClick={() => setTimePickerVisible(false)}
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {/* Digital Clock Box */}
                    <div className="cafe-mobile-clock-row">
                      <div style={{ textAlign: 'center', minWidth: '40px' }}>
                        <div className="cafe-mobile-clock-digit">{selectedHour}</div>
                        <div style={{ fontSize: '9px', fontWeight: 700, color: '#7B6252' }}>HR</div>
                      </div>
                      <span style={{ fontSize: '20px', fontWeight: 800, color: '#C18553', marginBottom: '8px' }}>:</span>
                      <div style={{ textAlign: 'center', minWidth: '40px' }}>
                        <div className="cafe-mobile-clock-digit">{selectedMinute}</div>
                        <div style={{ fontSize: '9px', fontWeight: 700, color: '#7B6252' }}>MIN</div>
                      </div>

                      <div className="cafe-mobile-period-toggle">
                        <button
                          type="button"
                          className={`cafe-mobile-period-btn ${selectedPeriod === 'AM' ? 'active' : ''}`}
                          onClick={() => setSelectedPeriod('AM')}
                        >
                          AM
                        </button>
                        <button
                          type="button"
                          className={`cafe-mobile-period-btn ${selectedPeriod === 'PM' ? 'active' : ''}`}
                          onClick={() => setSelectedPeriod('PM')}
                        >
                          PM
                        </button>
                      </div>
                    </div>

                    {/* Hours Grid */}
                    <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: '#7B6252', marginBottom: '6px' }}>
                      Select Hour
                    </div>
                    <div className="cafe-mobile-hours-grid">
                      {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((h) => (
                        <button
                          key={h}
                          type="button"
                          className={`cafe-mobile-hour-chip ${selectedHour === h ? 'active' : ''}`}
                          onClick={() => setSelectedHour(h)}
                        >
                          {parseInt(h, 10)}
                        </button>
                      ))}
                    </div>

                    {/* Minutes Grid */}
                    <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: '#7B6252', marginBottom: '6px' }}>
                      Select Minutes
                    </div>
                    <div className="cafe-mobile-minutes-grid">
                      {['00', '15', '30', '45'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={`cafe-mobile-min-chip ${selectedMinute === m ? 'active' : ''}`}
                          onClick={() => setSelectedMinute(m)}
                        >
                          :{m}
                        </button>
                      ))}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="cafe-mobile-btn-secondary"
                        style={{ flex: 1, padding: '9px' }}
                        onClick={() => setTimePickerVisible(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="cafe-mobile-btn-primary"
                        style={{ flex: 1.5, padding: '9px' }}
                        onClick={() => {
                          const formatted = `${selectedHour}:${selectedMinute} ${selectedPeriod}`;
                          setReserveTime(formatted);
                          setReserveTimeError(null);
                          setTimePickerVisible(false);
                        }}
                      >
                        <Check size={16} />
                        <span>Confirm Time</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* ========================================================================= */}
      {/* MODAL 3: ACTIVE TABLE SEATING DRAWER                                      */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isTablesDrawerOpen}
        onClose={() => setIsTablesDrawerOpen(false)}
        title="Live Floor Table Seating & Active Tabs"
      >
        <div className="cafe-drawer-scroll">
          <div className="cafe-drawer-summary-box">
            <div>
              <span style={{ fontSize: '0.78rem', color: 'var(--cafe-text-muted)', fontWeight: 600 }}>Active Running Tabs</span>
              <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--cafe-espresso)' }}>
                ₹{runningTabTotal.toLocaleString()}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--cafe-text-muted)', fontWeight: 600 }}>Occupied Tables</span>
              <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--cafe-caramel)' }}>
                {occupiedTables} / {totalTables}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {tables
              .filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING')
              .map((table) => {
                const activeOrder = orders.find(
                  (o) =>
                    (o.tableId === table.id || (o.tableNumber && o.tableNumber.toUpperCase() === table.tableNumber.toUpperCase())) &&
                    ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status.toUpperCase())
                );

                return (
                  <div
                    key={table.id}
                    className={`cafe-drawer-card ${table.status === 'BILLING' ? 'cafe-drawer-card--highlight' : ''}`}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ fontSize: '1.1rem', color: 'var(--cafe-espresso)' }}>{table.tableNumber}</strong>
                          <span
                            className={`cafe-status-badge ${table.status === 'BILLING' ? 'cafe-status-badge--billed' : 'cafe-status-badge--occupied'}`}
                          >
                            {table.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--cafe-text-muted)', marginTop: '3px' }}>
                          {table.section} • {table.guests || table.seatingCapacity} Guests • {table.time || 'Seated'}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--cafe-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Current Tab</span>
                        <div style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--cafe-espresso)' }}>
                          ₹{activeOrder?.totalAmount || 0}
                        </div>
                      </div>
                    </div>

                    <div className="cafe-drawer-actions-grid">
                      <button
                        type="button"
                        onClick={() => {
                          setIsTablesDrawerOpen(false);
                          navigate(`/cafe/pos?table=${encodeURIComponent(table.tableNumber)}`);
                        }}
                        className="cafe-btn cafe-btn--primary"
                        style={{ padding: '8px', fontSize: '0.8rem' }}
                      >
                        <ShoppingBag size={14} />
                        Open Live POS
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsTablesDrawerOpen(false);
                          navigate(`/cafe/payments?table=${encodeURIComponent(table.tableNumber)}`);
                        }}
                        className="cafe-btn cafe-btn--outline"
                        style={{ padding: '8px', fontSize: '0.8rem', color: '#10B981', borderColor: '#A7F3D0' }}
                      >
                        <ReceiptIndianRupee size={14} />
                        Settle Payment
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsTablesDrawerOpen(false);
              navigate('/cafe/tables');
            }}
            className="cafe-btn cafe-btn--outline"
            style={{ width: '100%', marginTop: '4px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <span>Go to Visual Floor Plan View</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 5: DAY-END SHIFT CLOSE & Z-REPORT MODAL                              */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isShiftReportOpen}
        onClose={() => setIsShiftReportOpen(false)}
        title="Daily Settlement Z-Report"
        maxWidth="460px"
      >
        <div style={{ padding: '0 4px' }}>
          <div style={{ fontSize: '0.82rem', color: '#7B6252', marginTop: '-4px', marginBottom: '16px' }}>
            Date: {todayKey} • Shift Summary
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
            {/* 1. REVENUE SUMMARY */}
            <div
              style={{
                backgroundColor: '#FFF8F0',
                borderRadius: '12px',
                padding: '14px 16px',
                border: '1px solid #F6EDE2',
              }}
            >
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#8C5B3D',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: '8px',
                }}
              >
                REVENUE SUMMARY
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>Total Gross Sales</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>₹{totalRevenue.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>Total Orders Closed</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>{todayCompletedOrdersCount}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>Average Bill Size</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>₹{averageBillValue.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* 2. TENDER SETTLEMENT */}
            <div
              style={{
                backgroundColor: '#FFF8F0',
                borderRadius: '12px',
                padding: '14px 16px',
                border: '1px solid #F6EDE2',
              }}
            >
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#8C5B3D',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: '8px',
                }}
              >
                TENDER SETTLEMENT
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>UPI / QR Payments</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>₹{upiTotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>Card / POS Payments</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>₹{cardTotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>Cash Collected in Till</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>₹{cashTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* 3. KITCHEN PERFORMANCE */}
            <div
              style={{
                backgroundColor: '#FFF8F0',
                borderRadius: '12px',
                padding: '14px 16px',
                border: '1px solid #F6EDE2',
              }}
            >
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#8C5B3D',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: '8px',
                }}
              >
                KITCHEN PERFORMANCE
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>Total KOTs Generated</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>{todayKots.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.88rem' }}>
                <span style={{ color: '#7B6252' }}>Pending in Kitchen</span>
                <span style={{ fontWeight: 700, color: '#332218' }}>{pendingKOTCount}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setIsShiftReportOpen(false)}
              style={{
                width: '100%',
                padding: '13px 18px',
                borderRadius: '12px',
                backgroundColor: '#C18553',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '15px',
                fontWeight: 800,
                cursor: 'pointer',
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#A5663D')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#C18553')}
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CafeDashboard;
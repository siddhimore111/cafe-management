<<<<<<< HEAD
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cafeService } from '../services/cafeService';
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
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { Modal } from '../common/Modal';
import {
  Coffee,
  Grid,
  ShoppingBag,
  Clock,
  Users,
  Receipt,
  TrendingUp,
  Layers,
  Flame,
  Printer,
  RefreshCw,
  ArrowRight,
  CreditCard,
  QrCode,
  Banknote,
  Wallet,
  Calendar,
  CheckCircle2, AlertCircle,
} from 'lucide-react';
import { CafePageHeader, CafeStatCard, CafeStatGrid } from './components';
import './CafeDashboard.css';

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
  const { user } = useAuth();
  const { showToast } = useToast();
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
  // Table Reservation Form State
  const [reserveForm, setReserveForm] = useState({
    tableNumber: 'T3',
    guestName: '',
    guestPhone: '',
    guestCount: 2,
    time: '19:30',
    specialRequest: '',
  });
  const [reserveErrors, setReserveErrors] = useState<{ [key: string]: string }>({});
  const [reserveTouched, setReserveTouched] = useState<{ [key: string]: boolean }>({});

  const validateReserveField = (field: string, value: any) => {
    let error = '';
    if (field === 'guestName') {
      const name = (value || '').trim();
      if (!name) {
        error = 'Guest name is required.';
      } else if (name.length < 2) {
        error = 'Guest name must be at least 2 characters.';
      } else if (name.length > 60) {
        error = 'Guest name cannot exceed 60 characters.';
      }
    } else if (field === 'guestPhone') {
      const phone = (value || '').trim().replace(/\D/g, '');
      if (!phone) {
        error = 'Contact phone number is required.';
      } else if (phone.length !== 10 || !/^[6-9]\d{9}$/.test(phone)) {
        error = 'Enter a valid 10-digit mobile number (starts with 6-9).';
      }
    } else if (field === 'tableNumber') {
      if (!value) error = 'Please select a table.';
    } else if (field === 'time') {
      if (!value) error = 'Reservation time is required.';
    }
    setReserveErrors((prev) => {
      const updated = { ...prev };
      if (error) updated[field] = error;
      else delete updated[field];
      return updated;
    });
    return error;
  };

  const validateAllReserveFields = () => {
    const errors: Record<string, string> = {};
    const name = reserveForm.guestName.trim();
    if (!name) errors.guestName = 'Guest name is required.';
    else if (name.length < 2) errors.guestName = 'Guest name must be at least 2 characters.';

    const phone = reserveForm.guestPhone.trim().replace(/\D/g, '');
    if (!phone) errors.guestPhone = 'Contact phone number is required.';
    else if (phone.length !== 10 || !/^[6-9]\d{9}$/.test(phone)) errors.guestPhone = 'Enter a valid 10-digit mobile number (starts with 6-9).';

    if (!reserveForm.tableNumber) errors.tableNumber = 'Please select a table.';
    if (!reserveForm.time) errors.time = 'Reservation time is required.';

    setReserveErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Load shared data from cafeService strictly without dummy fallbacks
  const loadData = async (includeStatic = true) => {
    try {
      const fetchPromises: Promise<any>[] = [
        cafeService.getTables(1),
        cafeService.getOrders(1),
        cafeService.getKOTs(),
        cafeService.getBills(),
        cafeService.getPayments(),
      ];
      if (includeStatic || menuItems.length === 0 || !settings) {
        fetchPromises.push(cafeService.getMenuItems(1));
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
      if (ok) {
        showToast('success', 'Dashboard synced with live backend data');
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

    // Event-based real-time reactivity
    const handleUpdate = () => {
      loadData(false);
    };
    const handleSettingsUpdate = () => {
      loadData(true);
    };

    window.addEventListener('cafe_data_updated', handleUpdate);
    window.addEventListener('cafe_settings_updated', handleSettingsUpdate);

    // Polling safeguard to keep real-time live ticker in sync (only when tab is visible)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadData(false);
    }, 20000);

    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
      window.removeEventListener('cafe_settings_updated', handleSettingsUpdate);
      clearInterval(interval);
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

  // Active running tab total (active orders currently dining)
  const runningTabTotal = useMemo(() => {
    return orders
      .filter((o) => ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status))
      .reduce((acc, o) => acc + (o.totalAmount || 0), 0);
  }, [orders]);

  // Set of all orders or bills whose payment has already been collected (strictly identical to KitchenKOT.tsx)
  const paidOrderIdentifiers = useMemo(() => {
    const set = new Set<string>();

    // 1. From successful Payments
    payments
      .filter((p) => p.status === 'SUCCESS')
      .forEach((p) => {
        if (p.orderId) set.add(String(p.orderId));
        if (p.orderNumber) set.add(p.orderNumber.toUpperCase());
        if (p.billId) set.add(p.billId.toUpperCase());
      });

    // 2. From paid Bills
    bills
      .filter((b) => b.status === 'PAID')
      .forEach((b) => {
        if (b.orderId) set.add(String(b.orderId));
        if (b.orderNumber) set.add(b.orderNumber.toUpperCase());
      });

    // 3. From orders marked COMPLETED, PAID, or CANCELLED
    orders
      .filter((o) => ['COMPLETED', 'PAID', 'CANCELLED'].includes(o.status?.toUpperCase()))
      .forEach((o) => {
        set.add(String(o.id));
        if (o.orderNumber) set.add(o.orderNumber.toUpperCase());
      });

    return set;
  }, [payments, bills, orders]);

  // Map of table statuses by tableNumber and tableId (identical to KitchenKOT.tsx)
  const tableStatusMap = useMemo(() => {
    const map = new Map<string, string>();
    tables.forEach((t) => {
      if (t.id) map.set(String(t.id), t.status?.toUpperCase() || 'AVAILABLE');
      if (t.tableNumber) map.set(t.tableNumber.toUpperCase(), t.status?.toUpperCase() || 'AVAILABLE');
    });
    return map;
  }, [tables]);

  // Active kitchen KOTs only (strictly identical criteria to KitchenKOT.tsx)
  // 1. Not SERVED or CANCELLED
  // 2. Payment not collected (neither via payment, paid bill, nor completed order)
  // 3. For DINE_IN, the table MUST be OCCUPIED
  const activeKots = useMemo(() => {
    return kots.filter((kot) => {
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
    return payments.filter((p) => {
      if (p.status !== 'SUCCESS') return false;
      const raw = p.completedAt || p.createdAt;
      if (!raw) return false;
      const d = new Date(raw);
      return !isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });
  }, [payments, todayKey]);

  const todaySales = useMemo(() => {
    const paymentSum = todayPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
    if (paymentSum > 0) return paymentSum;

    // Fallback to bills paid today if direct payment records are not separate
    const billSum = bills
      .filter((b) => b.status === 'PAID' && (b.paidAt || b.createdAt) && getLocalDateKey(new Date(b.paidAt || b.createdAt)) === todayKey)
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    return billSum;
  }, [todayPayments, bills, todayKey]);

  const totalRevenue = useMemo(() => {
    const sum = payments
      .filter((p) => p.status === 'SUCCESS' && new Date(p.completedAt || p.createdAt).getTime() >= todayStart)
      .reduce((acc, p) => acc + (p.amount || 0), 0);
    return sum > 0 ? sum : todaySales;
  }, [payments, todayStart, todaySales]);

  // Metric 2: Today's Orders
  const todayOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status === 'CANCELLED') return false;
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);
      return !isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });
  }, [orders, todayKey]);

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
      const dayPayments = payments.filter((p) => {
        if (p.status !== 'SUCCESS') return false;
        const raw = p.completedAt || p.createdAt;
        if (!raw) return false;
        const d = new Date(raw);
        return !isNaN(d.getTime()) && getLocalDateKey(d) === key;
      });

      let daySales = dayPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

      if (daySales === 0) {
        const dayBills = bills.filter((b) => {
          if (b.status !== 'PAID') return false;
          const raw = b.paidAt || b.createdAt;
          if (!raw) return false;
          const d = new Date(raw);
          return !isNaN(d.getTime()) && getLocalDateKey(d) === key;
        });
        daySales = dayBills.reduce((sum, b) => sum + (b.grandTotal || 0), 0);
      }

      const dayOrders = orders.filter((o) => {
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
  }, [payments, bills, orders]);

  const sevenDayTotalRevenue = useMemo(() => {
    return sevenDayTrend.reduce((sum, d) => sum + d.sales, 0);
  }, [sevenDayTrend]);

  // Metric 5: Top-Selling Items (TOP 5)
  const topSellingItems = useMemo(() => {
    const itemCounts: Record<string, { name: string; category: string; count: number; revenue: number }> = {};
    const validOrders = orders.filter((o) => o.status !== 'CANCELLED');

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
  }, [orders, menuItems]);

  const maxUnitsSold = useMemo(() => {
    return Math.max(topSellingItems[0]?.count || 1, 1);
  }, [topSellingItems]);

  // Metric 6: Payment Breakdown (Cash, UPI, Card, Wallet if supported)
  const upiTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('UPI'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const cardTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && (p.paymentMethod?.toUpperCase().includes('CARD') || p.paymentMethod?.toUpperCase().includes('POS')))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const cashTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('CASH'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const walletTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('WALLET'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const paymentBreakdown = useMemo(() => {
    const total = upiTotal + cardTotal + cashTotal + walletTotal;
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
        color: '#0EA5E9',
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

    if (walletTotal > 0) {
      methods.push({
        key: 'WALLET',
        label: 'Digital Wallet',
        amount: walletTotal,
        percent: total > 0 ? (walletTotal / total) * 100 : 0,
        color: '#8B5CF6',
        icon: Wallet,
      });
    }

    return { methods, total };
  }, [upiTotal, cardTotal, cashTotal, walletTotal]);

  // Metric 7: Current Table Occupancy
  const totalTables = tables.length;
  const occupiedTables = tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length;
  const availableTables = tables.filter((t) => t.status === 'AVAILABLE').length;
  const reservedTables = tables.filter((t) => t.status === 'RESERVED').length;
  const cleaningTables = tables.filter((t) => t.status === 'CLEANING').length;
  const occupancyRate = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

  // Metric 8: Pending KOTs
  const pendingKOTCount = useMemo(() => {
    return activeKots.filter((k) => k.status === 'PENDING').length;
  }, [activeKots]);
  const activeKOTCount = activeKots.length;

  const completedOrders = orders.filter((o) => o.status === 'COMPLETED');

  // Animated KPI numbers with smooth count-up
  const animatedTodaySales = useCountUp(todaySales, 750);
  const animatedTodayOrders = useCountUp(todayOrdersCount, 650);
  const animatedAvgBill = useCountUp(averageBillValue, 700);
  const animatedPendingKOTs = useCountUp(pendingKOTCount, 550);
  const animatedOccupancyRate = useCountUp(occupancyRate, 700);

  // Handlers connected to cafeService
  const handleReserveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setReserveTouched({
      tableNumber: true,
      guestName: true,
      guestPhone: true,
      time: true,
    });
    if (!validateAllReserveFields()) {
      showToast('error', 'Please resolve highlighted errors before reserving table.');
      return;
    }
    try {
      await cafeService.updateTableStatus(reserveForm.tableNumber, 'RESERVED', {
        note: reserveForm.specialRequest || `Reserved for ${reserveForm.guestName} at ${reserveForm.time}`,
        guests: reserveForm.guestCount,
      });
      showToast('success', `Table ${reserveForm.tableNumber} reserved for ${reserveForm.guestName} at ${reserveForm.time}!`);
      setIsReserveModalOpen(false);
      setReserveErrors({});
      setReserveTouched({});
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reserve table');
    }
  };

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

  return (
    <div className="cafe-dashboard-container">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER & ACTIONS                                              */}
      {/* ========================================================================= */}
      <CafePageHeader
        title={`${greeting}, ${displayName}`}
        actions={
          <>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="cafe-btn cafe-btn--outline"
              title={dict.dashboard.refreshData}
            >
              <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
              <span>{isRefreshing ? dict.dashboard.refreshing : dict.dashboard.refreshData}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsShiftReportOpen(true)}
              className="cafe-btn cafe-btn--secondary"
              title="Generate Day-End Z-Report Summary"
            >
              <Receipt size={16} />
              <span>{dict.dashboard.zReportBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsReserveModalOpen(true)}
              className="cafe-btn cafe-btn--outline"
            >
              <Users size={16} />
              <span>{dict.dashboard.reserveTableBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/cafe/pos')}
              className="cafe-btn cafe-btn--pos"
            >
              <ShoppingBag size={16} strokeWidth={2.2} />
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>{dict.dashboard.openLivePosBtn} <ArrowRight size={14} /></span>
            </button>
          </>
        }
      />

      {/* ========================================================================= */}
      {/* TOP: 4 KPI CARDS                                                          */}
      {/* Today's Sales | Today's Orders | Average Bill Value | Pending KOTs         */}
      {/* ========================================================================= */}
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
              <span>{todayPayments.length} Settled Payment{todayPayments.length === 1 ? '' : 's'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#C18553', fontWeight: 650 }}>
                <span>View Z-Report</span>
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
              <span>{todayCompletedOrdersCount} Completed • {todayActiveOrdersCount} Active</span>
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
          icon={<Receipt size={20} />}
          footer={
            <>
              <span>Today's Sales ÷ Today's Orders</span>
              <span style={{ color: 'var(--apple-text-secondary)', fontSize: '11px', fontWeight: 600 }}>Avg / Order</span>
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
          badge={
            <div className={`cafe-kot-pulse-badge ${pendingKOTCount > 0 ? 'cafe-kot-pulse-badge--active' : 'cafe-kot-pulse-badge--idle'}`}>
              <span className={`cafe-kot-pulse-dot ${pendingKOTCount > 0 ? 'cafe-kot-pulse-dot--active' : 'cafe-kot-pulse-dot--idle'}`} />
              <span>{pendingKOTCount > 0 ? 'Needs Attention' : 'Queue Cleared'}</span>
            </div>
          }
          footer={
            <>
              <span>{activeKOTCount} Active Kitchen Ticket{activeKOTCount === 1 ? '' : 's'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#D97706', fontWeight: 650 }}>
                <span>{dict.dashboard.viewAllKotsLink || 'Kitchen Queue'}</span>
                <ArrowRight size={12} />
              </span>
            </>
          }
        />
      </CafeStatGrid>

      {/* ========================================================================= */}
      {/* MIDDLE: 7-DAY SALES TREND | PAYMENT BREAKDOWN                             */}
      {/* ========================================================================= */}
      <section className="cafe-overview-middle-grid">
        {/* Left: 7-Day Sales Trend Chart */}
        <div className="cafe-analytics-panel">
          <div className="cafe-analytics-panel__header">
            <div className="cafe-analytics-panel__title-wrap">
              <Calendar size={18} color="#C18553" />
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.salesTrend7Days || "7-Day Sales Trend"}</h3>
            </div>
            <span className="cafe-analytics-panel__tag">
              7-Day Total: ₹{sevenDayTotalRevenue.toLocaleString()}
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
                        fill="rgba(51, 102, 204, 0.2)"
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
                      <div className="cafe-topitem-rev">₹{item.revenue.toLocaleString()}</div>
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
            <span
              className="cafe-analytics-panel__tag"
              style={{
                color: occupancyRate > 80 ? '#B45309' : '#047857',
                background: occupancyRate > 80 ? '#FEF3C7' : '#ECFDF5',
                borderColor: occupancyRate > 80 ? '#FDE68A' : '#A7F3D0',
              }}
            >
              {occupancyRate}% Occupied
            </span>
          </div>

          <div className="cafe-occupancy-body">
            {/* Circular Gauge */}
            <div className="cafe-occupancy-gauge-box">
              <svg viewBox="0 0 120 120" className="cafe-occupancy-gauge-svg">
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  className="cafe-occupancy-gauge-bg"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  className="cafe-occupancy-gauge-fill"
                  stroke={occupancyRate > 85 ? '#E11D48' : occupancyRate > 50 ? '#D97706' : '#10B981'}
                  strokeDasharray="301.59"
                  strokeDashoffset={301.59 * (1 - occupancyRate / 100)}
                />
              </svg>
              <div className="cafe-occupancy-gauge-center">
                <div className="cafe-occupancy-gauge-pct">{animatedOccupancyRate}%</div>
                <span className="cafe-occupancy-gauge-sub">Occupied</span>
              </div>
            </div>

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
      {/* MODAL 2: TABLE RESERVATION                                                */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isReserveModalOpen}
        onClose={() => {
          setIsReserveModalOpen(false);
          setReserveErrors({});
          setReserveTouched({});
        }}
        title="Reserve Cafe Dining Table"
      >
        <form onSubmit={handleReserveTable} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Select Table <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <select
              className="form-control"
              value={reserveForm.tableNumber}
              onChange={(e) => {
                const val = e.target.value;
                setReserveForm({ ...reserveForm, tableNumber: val });
                if (reserveTouched.tableNumber) validateReserveField('tableNumber', val);
              }}
              onBlur={() => {
                setReserveTouched((prev) => ({ ...prev, tableNumber: true }));
                validateReserveField('tableNumber', reserveForm.tableNumber);
              }}
              style={{
                borderColor: reserveTouched.tableNumber && reserveErrors.tableNumber ? '#DC2626' : undefined,
                boxShadow: reserveTouched.tableNumber && reserveErrors.tableNumber ? '0 0 0 1px #DC2626' : undefined,
              }}
            >
              {tables.map((t) => (
                <option key={t.id} value={t.tableNumber}>
                  {t.tableNumber} ({t.seatingCapacity} Seats - {t.section}) - [{t.status}]
                </option>
              ))}
            </select>
            {reserveTouched.tableNumber && reserveErrors.tableNumber && (
              <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {reserveErrors.tableNumber}
              </span>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Guest Name <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <input
              type="text"
              required
              className="form-control"
              placeholder="e.g. Priya Sharma"
              value={reserveForm.guestName}
              onChange={(e) => {
                const val = e.target.value;
                setReserveForm({ ...reserveForm, guestName: val });
                if (reserveTouched.guestName) validateReserveField('guestName', val);
              }}
              onBlur={() => {
                setReserveTouched((prev) => ({ ...prev, guestName: true }));
                validateReserveField('guestName', reserveForm.guestName);
              }}
              aria-invalid={!!(reserveTouched.guestName && reserveErrors.guestName)}
              style={{
                borderColor: reserveTouched.guestName && reserveErrors.guestName ? '#DC2626' : undefined,
                boxShadow: reserveTouched.guestName && reserveErrors.guestName ? '0 0 0 1px #DC2626' : undefined,
              }}
            />
            {reserveTouched.guestName && reserveErrors.guestName && (
              <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {reserveErrors.guestName}
              </span>
            )}
          </div>

          <div className="cafe-form-grid-2col">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Contact Number <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. 9876543210"
                value={reserveForm.guestPhone}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setReserveForm({ ...reserveForm, guestPhone: digits });
                  if (reserveTouched.guestPhone) validateReserveField('guestPhone', digits);
                }}
                onBlur={() => {
                  setReserveTouched((prev) => ({ ...prev, guestPhone: true }));
                  validateReserveField('guestPhone', reserveForm.guestPhone);
                }}
                aria-invalid={!!(reserveTouched.guestPhone && reserveErrors.guestPhone)}
                style={{
                  borderColor: reserveTouched.guestPhone && reserveErrors.guestPhone ? '#DC2626' : undefined,
                  boxShadow: reserveTouched.guestPhone && reserveErrors.guestPhone ? '0 0 0 1px #DC2626' : undefined,
                }}
              />
              {reserveTouched.guestPhone && reserveErrors.guestPhone && (
                <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {reserveErrors.guestPhone}
                </span>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Reservation Time <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <input
                type="time"
                required
                className="form-control"
                value={reserveForm.time}
                onChange={(e) => {
                  const val = e.target.value;
                  setReserveForm({ ...reserveForm, time: val });
                  if (reserveTouched.time) validateReserveField('time', val);
                }}
                onBlur={() => {
                  setReserveTouched((prev) => ({ ...prev, time: true }));
                  validateReserveField('time', reserveForm.time);
                }}
                aria-invalid={!!(reserveTouched.time && reserveErrors.time)}
                style={{
                  borderColor: reserveTouched.time && reserveErrors.time ? '#DC2626' : undefined,
                  boxShadow: reserveTouched.time && reserveErrors.time ? '0 0 0 1px #DC2626' : undefined,
                }}
              />
              {reserveTouched.time && reserveErrors.time && (
                <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {reserveErrors.time}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
            <button
              type="button"
              onClick={() => {
                setIsReserveModalOpen(false);
                setReserveErrors({});
                setReserveTouched({});
              }}
              className="cafe-btn cafe-btn--outline"
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cafe-btn cafe-btn--primary"
              style={{ flex: 1 }}
            >
              Confirm Reservation
            </button>
          </div>
        </form>
      </Modal>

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
                        <Receipt size={14} />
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
        title="Day-End Shift Close & Z-Report"
      >
        <div className="cafe-drawer-scroll">
          <div className="printable-content" style={{ background: '#FFFFFF' }}>
            <div className="cafe-zreport-header">
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: 'var(--cafe-espresso)' }}>
                {settings?.restaurantName || 'Ajalkar Cafe & Bistro'}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--cafe-text-muted)' }}>
                Daily Shift Settlement Summary • {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>

            <div className="cafe-zreport-grid">
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Total Gross Revenue</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--cafe-espresso)', marginTop: '2px' }}>
                  ₹{totalRevenue.toLocaleString()}
                </div>
              </div>
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Orders Completed</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#10B981', marginTop: '2px' }}>
                  {completedOrders.length} Bills
                </div>
              </div>
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Outstanding Running Tab</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--cafe-caramel)', marginTop: '2px' }}>
                  ₹{runningTabTotal.toLocaleString()}
                </div>
              </div>
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Floor Seated</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--cafe-espresso)', marginTop: '2px' }}>
                  {occupiedTables} Tables
                </div>
              </div>
            </div>

            {/* Payment Tender Breakdown */}
            <div className="cafe-zreport-breakdown">
              <h4 style={{ margin: '0 0 10px', fontSize: '0.92rem', fontWeight: 800, color: 'var(--cafe-espresso)' }}>
                Payment Tender Breakdown
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div className="cafe-zreport-row">
                  <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <QrCode size={14} color="#C18553" />
                    <span>UPI Instant QR</span>
                  </span>
                  <strong>₹{upiTotal > 0 ? upiTotal.toLocaleString() : '0.00'}</strong>
                </div>
                <div className="cafe-zreport-row">
                  <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <CreditCard size={14} color="#C18553" />
                    <span>Card Terminal (POS)</span>
                  </span>
                  <strong>₹{cardTotal > 0 ? cardTotal.toLocaleString() : '0.00'}</strong>
                </div>
                <div className="cafe-zreport-row">
                  <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Banknote size={14} color="#059669" />
                    <span>Cash In Till</span>
                  </span>
                  <strong>₹{cashTotal > 0 ? cashTotal.toLocaleString() : '0.00'}</strong>
                </div>
                {walletTotal > 0 && (
                  <div className="cafe-zreport-row">
                    <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Wallet size={14} color="#7C3AED" />
                      <span>Digital Wallet</span>
                    </span>
                    <strong>₹{walletTotal.toLocaleString()}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }} className="no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="cafe-btn cafe-btn--outline"
              style={{ flex: 1 }}
            >
              <Printer size={16} />
              Print Z-Report
            </button>

            <button
              type="button"
              onClick={() => {
                showToast('success', 'Day-End shift reconciled and finalized');
                setIsShiftReportOpen(false);
              }}
              className="cafe-btn cafe-btn--primary"
              style={{ flex: 1 }}
            >
              Close Shift
            </button>
          </div>
        </div>
      </Modal>

          </div>
  );
};

=======
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cafeService } from '../services/cafeService';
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
import { useCafeLanguage } from './useCafeLanguage';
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
  RefreshCw,
  ArrowRight,
  CreditCard,
  QrCode,
  Banknote,
  Wallet,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import { CafePageHeader, CafeStatCard, CafeStatGrid } from './components';
import './CafeDashboard.css';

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
  const { user } = useAuth();
  const { showToast } = useToast();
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
  // Table Reservation Form State
  const [reserveForm, setReserveForm] = useState({
    tableNumber: 'T3',
    guestName: '',
    guestPhone: '',
    guestCount: 2,
    time: '19:30',
    specialRequest: '',
  });

  // Load shared data from cafeService strictly without dummy fallbacks
  const loadData = async (includeStatic = true) => {
    try {
      const fetchPromises: Promise<any>[] = [
        cafeService.getTables(1),
        cafeService.getOrders(1),
        cafeService.getKOTs(),
        cafeService.getBills(),
        cafeService.getPayments(),
      ];
      if (includeStatic || menuItems.length === 0 || !settings) {
        fetchPromises.push(cafeService.getMenuItems(1));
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
      if (ok) {
        showToast('success', 'Dashboard synced with live backend data');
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

    // Event-based real-time reactivity
    const handleUpdate = () => {
      loadData(false);
    };
    const handleSettingsUpdate = () => {
      loadData(true);
    };

    window.addEventListener('cafe_data_updated', handleUpdate);
    window.addEventListener('cafe_settings_updated', handleSettingsUpdate);

    // Polling safeguard to keep real-time live ticker in sync (only when tab is visible)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadData(false);
    }, 20000);

    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
      window.removeEventListener('cafe_settings_updated', handleSettingsUpdate);
      clearInterval(interval);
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

  // Active running tab total (active orders currently dining)
  const runningTabTotal = useMemo(() => {
    return orders
      .filter((o) => ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status))
      .reduce((acc, o) => acc + (o.totalAmount || 0), 0);
  }, [orders]);

  // Set of all orders or bills whose payment has already been collected (strictly identical to KitchenKOT.tsx)
  const paidOrderIdentifiers = useMemo(() => {
    const set = new Set<string>();

    // 1. From successful Payments
    payments
      .filter((p) => p.status === 'SUCCESS')
      .forEach((p) => {
        if (p.orderId) set.add(String(p.orderId));
        if (p.orderNumber) set.add(p.orderNumber.toUpperCase());
        if (p.billId) set.add(p.billId.toUpperCase());
      });

    // 2. From paid Bills
    bills
      .filter((b) => b.status === 'PAID')
      .forEach((b) => {
        if (b.orderId) set.add(String(b.orderId));
        if (b.orderNumber) set.add(b.orderNumber.toUpperCase());
      });

    // 3. From orders marked COMPLETED, PAID, or CANCELLED
    orders
      .filter((o) => ['COMPLETED', 'PAID', 'CANCELLED'].includes(o.status?.toUpperCase()))
      .forEach((o) => {
        set.add(String(o.id));
        if (o.orderNumber) set.add(o.orderNumber.toUpperCase());
      });

    return set;
  }, [payments, bills, orders]);

  // Map of table statuses by tableNumber and tableId (identical to KitchenKOT.tsx)
  const tableStatusMap = useMemo(() => {
    const map = new Map<string, string>();
    tables.forEach((t) => {
      if (t.id) map.set(String(t.id), t.status?.toUpperCase() || 'AVAILABLE');
      if (t.tableNumber) map.set(t.tableNumber.toUpperCase(), t.status?.toUpperCase() || 'AVAILABLE');
    });
    return map;
  }, [tables]);

  // Active kitchen KOTs only (strictly identical criteria to KitchenKOT.tsx)
  // 1. Not SERVED or CANCELLED
  // 2. Payment not collected (neither via payment, paid bill, nor completed order)
  // 3. For DINE_IN, the table MUST be OCCUPIED
  const activeKots = useMemo(() => {
    return kots.filter((kot) => {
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
    return payments.filter((p) => {
      if (p.status !== 'SUCCESS') return false;
      const raw = p.completedAt || p.createdAt;
      if (!raw) return false;
      const d = new Date(raw);
      return !isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });
  }, [payments, todayKey]);

  const todaySales = useMemo(() => {
    const paymentSum = todayPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
    if (paymentSum > 0) return paymentSum;

    // Fallback to bills paid today if direct payment records are not separate
    const billSum = bills
      .filter((b) => b.status === 'PAID' && (b.paidAt || b.createdAt) && getLocalDateKey(new Date(b.paidAt || b.createdAt)) === todayKey)
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    return billSum;
  }, [todayPayments, bills, todayKey]);

  const totalRevenue = useMemo(() => {
    const sum = payments
      .filter((p) => p.status === 'SUCCESS' && new Date(p.completedAt || p.createdAt).getTime() >= todayStart)
      .reduce((acc, p) => acc + (p.amount || 0), 0);
    return sum > 0 ? sum : todaySales;
  }, [payments, todayStart, todaySales]);

  // Metric 2: Today's Orders
  const todayOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status === 'CANCELLED') return false;
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);
      return !isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });
  }, [orders, todayKey]);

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
      const dayPayments = payments.filter((p) => {
        if (p.status !== 'SUCCESS') return false;
        const raw = p.completedAt || p.createdAt;
        if (!raw) return false;
        const d = new Date(raw);
        return !isNaN(d.getTime()) && getLocalDateKey(d) === key;
      });

      let daySales = dayPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

      if (daySales === 0) {
        const dayBills = bills.filter((b) => {
          if (b.status !== 'PAID') return false;
          const raw = b.paidAt || b.createdAt;
          if (!raw) return false;
          const d = new Date(raw);
          return !isNaN(d.getTime()) && getLocalDateKey(d) === key;
        });
        daySales = dayBills.reduce((sum, b) => sum + (b.grandTotal || 0), 0);
      }

      const dayOrders = orders.filter((o) => {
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
  }, [payments, bills, orders]);

  const sevenDayTotalRevenue = useMemo(() => {
    return sevenDayTrend.reduce((sum, d) => sum + d.sales, 0);
  }, [sevenDayTrend]);

  // Metric 5: Top-Selling Items (TOP 5)
  const topSellingItems = useMemo(() => {
    const itemCounts: Record<string, { name: string; category: string; count: number; revenue: number }> = {};
    const validOrders = orders.filter((o) => o.status !== 'CANCELLED');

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
  }, [orders, menuItems]);

  const maxUnitsSold = useMemo(() => {
    return Math.max(topSellingItems[0]?.count || 1, 1);
  }, [topSellingItems]);

  // Metric 6: Payment Breakdown (Cash, UPI, Card, Wallet if supported)
  const upiTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('UPI'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const cardTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && (p.paymentMethod?.toUpperCase().includes('CARD') || p.paymentMethod?.toUpperCase().includes('POS')))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const cashTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('CASH'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const walletTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('WALLET'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  const paymentBreakdown = useMemo(() => {
    const total = upiTotal + cardTotal + cashTotal + walletTotal;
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

    if (walletTotal > 0) {
      methods.push({
        key: 'WALLET',
        label: 'Digital Wallet',
        amount: walletTotal,
        percent: total > 0 ? (walletTotal / total) * 100 : 0,
        color: '#8B5CF6',
        icon: Wallet,
      });
    }

    return { methods, total };
  }, [upiTotal, cardTotal, cashTotal, walletTotal]);

  // Metric 7: Current Table Occupancy
  const totalTables = tables.length;
  const occupiedTables = tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length;
  const availableTables = tables.filter((t) => t.status === 'AVAILABLE').length;
  const reservedTables = tables.filter((t) => t.status === 'RESERVED').length;
  const cleaningTables = tables.filter((t) => t.status === 'CLEANING').length;
  const occupancyRate = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

  // Metric 8: Pending KOTs
  const pendingKOTCount = useMemo(() => {
    return activeKots.filter((k) => k.status === 'PENDING').length;
  }, [activeKots]);
  const activeKOTCount = activeKots.length;

  const completedOrders = orders.filter((o) => o.status === 'COMPLETED');

  // Animated KPI numbers with smooth count-up
  const animatedTodaySales = useCountUp(todaySales, 750);
  const animatedTodayOrders = useCountUp(todayOrdersCount, 650);
  const animatedAvgBill = useCountUp(averageBillValue, 700);
  const animatedPendingKOTs = useCountUp(pendingKOTCount, 550);
  const animatedOccupancyRate = useCountUp(occupancyRate, 700);

  // Handlers connected to cafeService
  const handleReserveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await cafeService.updateTableStatus(reserveForm.tableNumber, 'RESERVED', {
        note: reserveForm.specialRequest || `Reserved for ${reserveForm.guestName} at ${reserveForm.time}`,
        guests: reserveForm.guestCount,
      });
      showToast('success', `Table ${reserveForm.tableNumber} reserved for ${reserveForm.guestName} at ${reserveForm.time}!`);
      setIsReserveModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reserve table');
    }
  };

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

  return (
    <div className="cafe-dashboard-container">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER & ACTIONS                                              */}
      {/* ========================================================================= */}
      <CafePageHeader
        title={`${greeting}, ${displayName}`}
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="cafe-btn cafe-btn--outline"
              title={dict.dashboard.refreshData}
            >
              <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
              <span>{isRefreshing ? dict.dashboard.refreshing : dict.dashboard.refreshData}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsShiftReportOpen(true)}
              className="cafe-btn cafe-btn--secondary"
              title="Generate Day-End Z-Report Summary"
            >
              <ReceiptIndianRupee size={16} />
              <span>{dict.dashboard.zReportBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsReserveModalOpen(true)}
              className="cafe-btn cafe-btn--outline"
            >
              <Users size={16} />
              <span>{dict.dashboard.reserveTableBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/cafe/pos')}
              className="cafe-btn cafe-btn--pos"
            >
              <ShoppingBag size={16} strokeWidth={2.2} />
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>{dict.dashboard.openLivePosBtn} <ArrowRight size={14} /></span>
            </button>
          </>
        }
      />

      {/* ========================================================================= */}
      {/* TOP: 4 KPI CARDS                                                          */}
      {/* Today's Sales | Today's Orders | Average Bill Value | Pending KOTs         */}
      {/* ========================================================================= */}
      <CafeStatGrid minWidth="240px">
        {/* KPI 1: Today's Sales */}
        <CafeStatCard
          label={dict.dashboard.todaySales || "Today's Sales"}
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
          label={dict.dashboard.todayOrders || "Today's Orders"}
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
                <span>{dict.dashboard.openPOS || 'Open POS'}</span>
                <ArrowRight size={12} />
              </span>
            </>
          }
        />

        {/* KPI 3: Average Bill Value */}
        <CafeStatCard
          label={dict.dashboard.avgBillValue || "Average Bill Value"}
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
          label={dict.dashboard.pendingKOTs || "Pending KOTs"}
          value={animatedPendingKOTs.toLocaleString()}
          variant="amber"
          icon={<Flame size={20} />}
          interactive
          onClick={() => navigate('/cafe/kitchen')}
          title="Click to inspect kitchen tickets queue"
          badge={
            <div className={`cafe-kot-pulse-badge ${pendingKOTCount > 0 ? 'cafe-kot-pulse-badge--active' : 'cafe-kot-pulse-badge--idle'}`}>
              <span className={`cafe-kot-pulse-dot ${pendingKOTCount > 0 ? 'cafe-kot-pulse-dot--active' : 'cafe-kot-pulse-dot--idle'}`} />
              <span>{pendingKOTCount > 0 ? (dict.dashboard.needsAttention || 'Needs Attention') : (dict.dashboard.queueCleared || 'Queue Cleared')}</span>
            </div>
          }
          footer={
            <>
              <span>{activeKOTCount} {dict.dashboard.activeKitchenTicket || 'Active Kitchen Tickets'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#D97706', fontWeight: 650 }}>
                <span>{dict.dashboard.kitchenQueue || 'Kitchen Queue'}</span>
                <ArrowRight size={12} />
              </span>
            </>
          }
        />
      </CafeStatGrid>

      {/* ========================================================================= */}
      {/* MIDDLE: 7-DAY SALES TREND | PAYMENT BREAKDOWN                             */}
      {/* ========================================================================= */}
      <section className="cafe-overview-middle-grid">
        {/* Left: 7-Day Sales Trend Chart */}
        <div className="cafe-analytics-panel">
          <div className="cafe-analytics-panel__header">
            <div className="cafe-analytics-panel__title-wrap">
              <Calendar size={18} color="#C18553" />
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.salesTrend7Days || '7-Day Sales Trend'}</h3>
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
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.paymentBreakdown || 'Payment Breakdown'}</h3>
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

      {/* ========================================================================= */}
      {/* BOTTOM: TOP-SELLING ITEMS | CURRENT TABLE OCCUPANCY                       */}
      {/* ========================================================================= */}
      <section className="cafe-overview-bottom-grid">
        {/* Left: Top-Selling Items (TOP 5) */}
        <div className="cafe-analytics-panel">
          <div className="cafe-analytics-panel__header">
            <div className="cafe-analytics-panel__title-wrap">
              <Coffee size={18} color="#C18553" />
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.topSellingItems || 'Top-Selling Items'}</h3>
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
                        <span className="cafe-topitem-name">{item.name}</span>
                        <span className="cafe-topitem-category">{item.category}</span>
                      </div>
                      <div className="cafe-topitem-track">
                        <div
                          className="cafe-topitem-fill"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="cafe-topitem-figures">
                      <div className="cafe-topitem-rev">₹{item.revenue.toLocaleString()}</div>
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
              <h3 className="cafe-analytics-panel__title">{dict.dashboard.currentTableOccupancy || 'Current Table Occupancy'}</h3>
            </div>
            <span
              className="cafe-analytics-panel__tag"
              style={{
                color: occupancyRate > 80 ? '#B45309' : '#047857',
                background: occupancyRate > 80 ? '#FEF3C7' : '#ECFDF5',
                borderColor: occupancyRate > 80 ? '#FDE68A' : '#A7F3D0',
              }}
            >
              {occupancyRate}% Occupied
            </span>
          </div>

          <div className="cafe-occupancy-body">
            {/* Circular Gauge */}
            <div className="cafe-occupancy-gauge-box">
              <svg viewBox="0 0 120 120" className="cafe-occupancy-gauge-svg">
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  className="cafe-occupancy-gauge-bg"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  className="cafe-occupancy-gauge-fill"
                  stroke={occupancyRate > 85 ? '#E11D48' : occupancyRate > 50 ? '#D97706' : '#10B981'}
                  strokeDasharray="301.59"
                  strokeDashoffset={301.59 * (1 - occupancyRate / 100)}
                />
              </svg>
              <div className="cafe-occupancy-gauge-center">
                <div className="cafe-occupancy-gauge-pct">{animatedOccupancyRate}%</div>
                <span className="cafe-occupancy-gauge-sub">Occupied</span>
              </div>
            </div>

            {/* 3 Required Metrics Pills: Occupied, Available, Total */}
            <div className="cafe-occupancy-pills-col">
              <div className="cafe-occupancy-pill">
                <div className="cafe-occupancy-pill__label">
                  <span className="cafe-occupancy-pill__dot" style={{ backgroundColor: '#D97706' }} />
                  <span>Occupied Tables</span>
                </div>
                <div className="cafe-occupancy-pill__val" style={{ color: '#D97706' }}>
                  {occupiedTables}
                </div>
              </div>

              <div className="cafe-occupancy-pill">
                <div className="cafe-occupancy-pill__label">
                  <span className="cafe-occupancy-pill__dot" style={{ backgroundColor: '#10B981' }} />
                  <span>Available Tables</span>
                </div>
                <div className="cafe-occupancy-pill__val" style={{ color: '#047857' }}>
                  {availableTables}
                </div>
              </div>

              <div className="cafe-occupancy-pill">
                <div className="cafe-occupancy-pill__label">
                  <span className="cafe-occupancy-pill__dot" style={{ backgroundColor: '#C18553' }} />
                  <span>Total Tables</span>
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
      {/* MODAL 2: TABLE RESERVATION                                                */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isReserveModalOpen}
        onClose={() => setIsReserveModalOpen(false)}
        title="Reserve Cafe Dining Table"
      >
        <form onSubmit={handleReserveTable} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Select Table</label>
            <select
              className="form-control"
              value={reserveForm.tableNumber}
              onChange={(e) => setReserveForm({ ...reserveForm, tableNumber: e.target.value })}
            >
              {tables.map((t) => (
                <option key={t.id} value={t.tableNumber}>
                  {t.tableNumber} ({t.seatingCapacity} Seats - {t.section}) - [{t.status}]
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Guest Name</label>
            <input
              type="text"
              required
              className="form-control"
              placeholder="e.g. Priya Sharma"
              value={reserveForm.guestName}
              onChange={(e) => setReserveForm({ ...reserveForm, guestName: e.target.value })}
            />
          </div>

          <div className="cafe-form-grid-2col">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Contact Number</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. 9876543210"
                value={reserveForm.guestPhone}
                onChange={(e) => setReserveForm({ ...reserveForm, guestPhone: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Reservation Time</label>
              <input
                type="time"
                className="form-control"
                value={reserveForm.time}
                onChange={(e) => setReserveForm({ ...reserveForm, time: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
            <button
              type="button"
              onClick={() => setIsReserveModalOpen(false)}
              className="cafe-btn cafe-btn--outline"
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cafe-btn cafe-btn--primary"
              style={{ flex: 1 }}
            >
              Confirm Reservation
            </button>
          </div>
        </form>
      </Modal>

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
        title="Day-End Shift Close & Z-Report"
      >
        <div className="cafe-drawer-scroll">
          <div className="printable-content" style={{ background: '#FFFFFF' }}>
            <div className="cafe-zreport-header">
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: 'var(--cafe-espresso)' }}>
                {settings?.restaurantName || 'Ajalkar Cafe & Bistro'}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--cafe-text-muted)' }}>
                Daily Shift Settlement Summary • {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>

            <div className="cafe-zreport-grid">
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Total Gross Revenue</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--cafe-espresso)', marginTop: '2px' }}>
                  ₹{totalRevenue.toLocaleString()}
                </div>
              </div>
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Orders Completed</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#10B981', marginTop: '2px' }}>
                  {completedOrders.length} Bills
                </div>
              </div>
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Outstanding Running Tab</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--cafe-caramel)', marginTop: '2px' }}>
                  ₹{runningTabTotal.toLocaleString()}
                </div>
              </div>
              <div className="cafe-zreport-stat">
                <span className="cafe-kpi-card__label">Floor Seated</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--cafe-espresso)', marginTop: '2px' }}>
                  {occupiedTables} Tables
                </div>
              </div>
            </div>

            {/* Payment Tender Breakdown */}
            <div className="cafe-zreport-breakdown">
              <h4 style={{ margin: '0 0 10px', fontSize: '0.92rem', fontWeight: 800, color: 'var(--cafe-espresso)' }}>
                Payment Tender Breakdown
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div className="cafe-zreport-row">
                  <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <QrCode size={14} color="#C18553" />
                    <span>UPI Instant QR</span>
                  </span>
                  <strong>₹{upiTotal > 0 ? upiTotal.toLocaleString() : '0.00'}</strong>
                </div>
                <div className="cafe-zreport-row">
                  <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <CreditCard size={14} color="#C18553" />
                    <span>Card Terminal (POS)</span>
                  </span>
                  <strong>₹{cardTotal > 0 ? cardTotal.toLocaleString() : '0.00'}</strong>
                </div>
                <div className="cafe-zreport-row">
                  <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Banknote size={14} color="#059669" />
                    <span>Cash In Till</span>
                  </span>
                  <strong>₹{cashTotal > 0 ? cashTotal.toLocaleString() : '0.00'}</strong>
                </div>
                {walletTotal > 0 && (
                  <div className="cafe-zreport-row">
                    <span style={{ color: 'var(--cafe-text-body)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Wallet size={14} color="#7C3AED" />
                      <span>Digital Wallet</span>
                    </span>
                    <strong>₹{walletTotal.toLocaleString()}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }} className="no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="cafe-btn cafe-btn--outline"
              style={{ flex: 1 }}
            >
              <Printer size={16} />
              Print Z-Report
            </button>

            <button
              type="button"
              onClick={() => {
                showToast('success', 'Day-End shift reconciled and finalized');
                setIsShiftReportOpen(false);
              }}
              className="cafe-btn cafe-btn--primary"
              style={{ flex: 1 }}
            >
              Close Shift
            </button>
          </div>
        </div>
      </Modal>

          </div>
  );
};

>>>>>>> feature/report-analytics-module
export default CafeDashboard;
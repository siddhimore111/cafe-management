import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Dimensions,
  Platform,
  TextInput,
  Alert,
} from 'react-native';
import { BlurView, BlurTargetView } from 'expo-blur';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle, Rect, Pattern, Text as SvgText } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { getTrialInfo } from '../utils/trialUtils';
import {
  tableService,
  orderService,
  kotService,
  paymentService,
  settingsService,
  billService,
  menuService,
  dashboardService,
  addSettingsChangeListener,
  clearCafeApiCache,
  preloadDashboardCache,
} from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { toast } from '../services/cafeToastService';
import { CafeRefreshButton } from '../components/CafeRefreshButton';
import {
  CafeTable,
  CafeOrder,
  CafeKOT,
  CafePayment,
  CafeSettingsConfig,
  CafeBill,
  CafeMenuItem,
} from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { DashboardSkeleton } from '../components/CafeSkeleton';
import { CafeStatCard } from '../components/CafeStatCard';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING, TABLE_STATUS_COLOR } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';

import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable } from '../components/GsapScreenWrapper';
import { gsap } from 'gsap';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import { parseSafeDate, getLocalDateKey, isTodaySafe, formatSafeTime } from '../utils/dateUtils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const DashboardScreen: React.FC = () => {
  const { businessId, user, token, selectedBranchId, isOwner, isBranchUser } = useAuth();
  const navigation = useNavigation<any>();
  const { language, tr, t, tDb } = useCafeLanguage();
  const trial = getTrialInfo(businessId || user?.businessId);

  // Owner/Admin → null (see all branches). Branch staff → their branchId.
  const effectiveBranchId = useMemo(() => {
    if (isOwner) {
      // Owner selected a specific branch manually → respect it; otherwise null = all branches
      return selectedBranchId != null ? Number(selectedBranchId) : null;
    }
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return null;
  }, [isOwner, user?.branchId, selectedBranchId]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [kots, setKots] = useState<CafeKOT[]>([]);
  const [bills, setBills] = useState<CafeBill[]>([]);
  const [payments, setPayments] = useState<CafePayment[]>([]);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);

  // Z-Report Modal
  const [zReportModalVisible, setZReportModalVisible] = useState(false);

  // Table Reservation Modal State (Matching TablesScreen.tsx)
  const [reserveModalVisible, setReserveModalVisible] = useState(false);
  const [targetTable, setTargetTable] = useState<CafeTable | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestCount, setGuestCount] = useState('2');
  const [reserveTime, setReserveTime] = useState('07:30 PM');
  const [guestNameError, setGuestNameError] = useState<string | null>(null);
  const [guestPhoneError, setGuestPhoneError] = useState<string | null>(null);
  const [reserveTimeError, setReserveTimeError] = useState<string | null>(null);

  // Time Picker Dialog State
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [selectedHour, setSelectedHour] = useState('07');
  const [selectedMinute, setSelectedMinute] = useState('30');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('PM');

  // Privacy Mode Toggle & Blur Target Ref
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);
  const blurTargetRef = useRef<any>(null);
  const [serverMetrics, setServerMetrics] = useState<any>(null);

  // Analytics Animation Values
  const [chartAnim, setChartAnim] = useState(0);
  const [animOccupancy, setAnimOccupancy] = useState(0);
  const [barsAnim, setBarsAnim] = useState(0);

  // Interactive Hover / Active states
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);
  const [hoveredTender, setHoveredTender] = useState<string | null>(null);
  const [hoveredItemName, setHoveredItemName] = useState<string | null>(null);
  const hideHoverTimerRef = useRef<any>(null);
  const isFetchingDashboardRef = useRef<boolean>(false);
  const hasLoadedLiveRef = useRef<boolean>(false);

  const handleChartTouch = (locationX: number) => {
    if (hideHoverTimerRef.current) {
      clearTimeout(hideHoverTimerRef.current);
      hideHoverTimerRef.current = null;
    }
    const plotLeft = 20;
    const plotWidth = SCREEN_WIDTH - 64;
    const usableWidth = Math.max(1, plotWidth - 40);
    const relativeX = Math.max(0, Math.min(usableWidth, locationX - plotLeft));
    const index = Math.max(0, Math.min(6, Math.round((relativeX / usableWidth) * 6)));
    setHoveredDayIndex(index);
  };

  const handleChartRelease = () => {
    if (hideHoverTimerRef.current) clearTimeout(hideHoverTimerRef.current);
    hideHoverTimerRef.current = setTimeout(() => {
      setHoveredDayIndex(null);
    }, 1800);
  };

  // Instant cache-first hydration so Dashboard opens immediately without waiting on network
  useEffect(() => {
    let cancelled = false;
    hasLoadedLiveRef.current = false;
    preloadDashboardCache(businessId, effectiveBranchId ?? undefined)
      .then((snap) => {
        if (cancelled || hasLoadedLiveRef.current) return;
        if (snap.hasAnyCache) {
          setTables(snap.tables);
          setOrders(snap.orders);
          setKots(snap.kots);
          setBills(snap.bills);
          setMenuItems(snap.menuItems);
          if (snap.settings) setSettings(snap.settings);
          setLoading(false);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [businessId, effectiveBranchId]);

  const loadData = useCallback(async () => {
    if (isFetchingDashboardRef.current) return;
    isFetchingDashboardRef.current = true;
    try {
      const [tData, oData, kData, bData, pData, mData, sData, dMetrics] = await Promise.all([
        tableService.getTables(businessId, undefined, effectiveBranchId ?? undefined, true).catch(() => []),
        orderService.getOrders(businessId, undefined, undefined, effectiveBranchId ?? undefined, true).catch(() => []),
        kotService.getKOTs(businessId, undefined, undefined, effectiveBranchId ?? undefined, true).catch(() => []),
        billService.getBills(businessId, undefined, effectiveBranchId ?? undefined, true).catch(() => []),
        paymentService.getPayments(businessId, undefined, effectiveBranchId ?? undefined).catch(() => []),
        menuService.getMenuItems(businessId, undefined, effectiveBranchId ?? undefined, true).catch(() => []),
        settingsService.getSettings(businessId).catch(() => null),
        dashboardService.getMetrics(businessId).catch(() => null),
      ]);
<<<<<<< Updated upstream
=======
      hasLoadedLiveRef.current = true;
>>>>>>> Stashed changes
      setTables(Array.isArray(tData) ? tData : []);
      setOrders(oData);
      setKots(kData);
      setBills(bData);
      setPayments(pData);
      setMenuItems(mData);
      setSettings(sData);
      if (dMetrics) setServerMetrics(dMetrics);
    } catch (e) {
      console.warn('Dashboard data fetch error', e);
    } finally {
      isFetchingDashboardRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId]);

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
    loadData();
    const interval = setInterval(() => {
      loadData();
<<<<<<< Updated upstream
    }, 4000);
=======
    }, 15000);
>>>>>>> Stashed changes
    return () => clearInterval(interval);
  }, [loadData]);

  useEffect(() => {
    const unsub = addSettingsChangeListener((newSettings) => {
      setSettings(newSettings);
    });
    return unsub;
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      clearCafeApiCache(businessId);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to sync dashboard');
    } finally {
      setRefreshing(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 1. DATE HELPERS & CORE DATA CALCULATIONS (Exact 1:1 with CafeDashboard.tsx)
  // ---------------------------------------------------------------------------
  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);

  // Branch-isolated collections:
  const branchOrders = useMemo(() => {
    return orders.filter((o) => {
      if (effectiveBranchId == null) return true; // owner sees all branches
      const bId = (o as any).branchId != null ? Number((o as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [orders, effectiveBranchId]);

  const branchPayments = useMemo(() => {
    return payments.filter((p) => {
      if (effectiveBranchId == null) return true; // owner sees all branches
      const bId = (p as any).branchId != null ? Number((p as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [payments, effectiveBranchId]);

  const branchBills = useMemo(() => {
    return bills.filter((b) => {
      if (effectiveBranchId == null) return true; // owner sees all branches
      const bId = (b as any).branchId != null ? Number((b as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [bills, effectiveBranchId]);

  const branchKots = useMemo(() => {
    return kots.filter((k) => {
      if (effectiveBranchId == null) return true; // owner sees all branches
      const bId = (k as any).branchId != null ? Number((k as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });
  }, [kots, effectiveBranchId]);

  const branchTables = useMemo(() => {
    const list = tables.filter((t) => {
      if (effectiveBranchId == null) return true; // owner sees all branches
      const bId = (t as any).branchId != null ? Number((t as any).branchId) : null;
      return bId == null || bId === effectiveBranchId;
    });

    return list.map((t) => {
      const tblId = t.id ? Number(t.id) : null;
      const tblNum = t.tableNumber ? t.tableNumber.trim().toUpperCase() : null;

      // Check if this table has an active order
      const activeOrder = branchOrders.find(
        (o) =>
          (o.status === 'OPEN' || o.status === 'PREPARING' || o.status === 'READY' || o.status === 'SERVED' || o.status === 'BILL_REQUESTED') &&
          ((tblId != null && o.tableId != null && Number(o.tableId) === tblId) ||
           (tblNum && o.tableNumber && o.tableNumber.trim().toUpperCase() === tblNum))
      );

      // Check if this table has an unsettled bill
      const unsettledBill = branchBills.find(
        (b) =>
          b.status !== 'PAID' && b.status !== 'CANCELLED' &&
          ((tblId != null && b.tableId != null && Number(b.tableId) === tblId) ||
           (tblNum && b.tableNumber && b.tableNumber.trim().toUpperCase() === tblNum) ||
           (activeOrder && (b.orderId === activeOrder.id || b.orderNumber === activeOrder.orderNumber)))
      );

      if (activeOrder || unsettledBill) {
        return {
          ...t,
          status: (unsettledBill || activeOrder?.status === 'BILL_REQUESTED') ? ('BILLING' as const) : ('OCCUPIED' as const),
          currentOrderId: activeOrder?.id || (unsettledBill?.orderId ? Number(unsettledBill.orderId) : t.currentOrderId),
          currentOrderNumber: activeOrder?.orderNumber || unsettledBill?.orderNumber || t.currentOrderNumber,
        };
      }
      return t;
    });
  }, [tables, effectiveBranchId, branchOrders, branchBills]);

  const availableTableList = useMemo(() => {
    return branchTables.filter((t) => t.status === 'AVAILABLE');
  }, [branchTables]);

  // Quick Time Slots generator matching TablesScreen.tsx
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
  }, [reserveModalVisible]);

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
    const activeTable = targetTable || availableTableList[0] || branchTables[0];
    if (!activeTable) {
      toast.warning('Please select a table to reserve.');
      return;
    }

    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setGuestNameError('Guest name is required');
      toast.warning('Please enter guest name.');
      return;
    }
    if (trimmedName.length < 2) {
      setGuestNameError('Name must be at least 2 characters');
      toast.warning('Guest name must be at least 2 characters.');
      return;
    }
    if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
      setGuestNameError('Name can only contain letters and spaces');
      toast.warning('Please enter a valid guest name (letters only).');
      return;
    }
    setGuestNameError(null);

    const cleanPhone = guestPhone.replace(/\D/g, '');
    if (!cleanPhone) {
      setGuestPhoneError('Contact phone number is required');
      toast.warning('Please enter customer phone number.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setGuestPhoneError('Must be a 10-digit mobile number');
      toast.warning('Phone number must be exactly 10 digits.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setGuestPhoneError('Must start with 6, 7, 8, or 9');
      toast.warning('Mobile number must start with 6, 7, 8, or 9.');
      return;
    }
    setGuestPhoneError(null);

    const guests = parseInt(guestCount, 10);
    if (isNaN(guests) || guests < 1 || guests > 50) {
      toast.warning('Guest count must be between 1 and 50.');
      return;
    }
    const trimmedTime = reserveTime.trim();
    if (!trimmedTime) {
      setReserveTimeError('Reservation time is required');
      toast.warning('Please select a reservation time.');
      return;
    }
    const is24Hr = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(trimmedTime);
    const is12Hr = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s*(AM|PM)?$/i.test(trimmedTime);
    if (!is24Hr && !is12Hr) {
      setReserveTimeError('Invalid time format (e.g. 07:30 PM)');
      toast.warning('Please select a valid reservation time.');
      return;
    }
    setReserveTimeError(null);

    try {
      await tableService.updateTableStatus(activeTable.id, 'RESERVED', {
        note: `Reserved for ${trimmedName} (${cleanPhone}) at ${reserveTime}`,
        guests,
        time: reserveTime,
      });
      toast.saved(`Table ${activeTable.tableNumber} reserved for ${trimmedName}`);
      setReserveModalVisible(false);
      setTimePickerVisible(false);
      setGuestName('');
      setGuestPhone('');
      setGuestNameError(null);
      setGuestPhoneError(null);
      setReserveTimeError(null);
      await loadData();
    } catch (e: any) {
      toast.error(e?.message || 'Reservation Failed');
    }
  };

  // Today's Sales
  const todayPayments = useMemo(() => {
    return branchPayments.filter((p) => {
      if (p.status !== 'SUCCESS') return false;
      const raw = p.completedAt || p.createdAt;
      if (!raw) return false;
      return isTodaySafe(raw);
    });
  }, [branchPayments]);

  const todaySales = useMemo(() => {
    const paymentSum = todayPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
    if (paymentSum > 0) return paymentSum;
    const billSum = branchBills
      .filter((b) => b.status === 'PAID' && isTodaySafe(b.paidAt || b.createdAt))
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    return billSum;
  }, [todayPayments, branchBills]);

  // Today's Orders
  const todayOrders = useMemo(() => {
    return branchOrders.filter((o) => {
      if (o.status === 'CANCELLED') return false;
      if (!o.createdAt) return false;
      return isTodaySafe(o.createdAt);
    });
  }, [branchOrders]);

  const todayOrdersCount = useMemo(() => {
    return Math.max(todayOrders.length, todayPayments.length);
  }, [todayOrders, todayPayments]);

  // Average Bill Value
  const averageBillValue = useMemo(() => {
    if (todayOrdersCount <= 0 || todaySales <= 0) return 0;
    return Math.round(todaySales / todayOrdersCount);
  }, [todaySales, todayOrdersCount]);

  // Pending KOTs
  const pendingKOTCount = useMemo(() => {
    return branchKots.filter((k) => k.status === 'PENDING').length;
  }, [branchKots]);

  // Occupancy
  const totalTables = branchTables.length;
  const occupiedTables = branchTables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length;
  const availableTables = branchTables.filter((t) => t.status === 'AVAILABLE').length;
  const reservedTables = branchTables.filter((t) => t.status === 'RESERVED').length;
  const occupancyRate = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

  // ---------------------------------------------------------------------------
  // 7-DAY SALES TREND (Exact 1:1 with CafeDashboard.tsx)
  // ---------------------------------------------------------------------------
  const sevenDayTrend = useMemo(() => {
    const days: { dayLabel: string; sales: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const target = new Date(now);
      target.setDate(now.getDate() - i);
      const key = getLocalDateKey(target);
      const isCurrent = i === 0;
      const weekday = target.toLocaleDateString('en-IN', { weekday: 'short' });

      const dayPayments = branchPayments.filter((p) => {
        if (p.status !== 'SUCCESS') return false;
        const raw = p.completedAt || p.createdAt;
        if (!raw) return false;
        return getLocalDateKey(raw) === key;
      });

      let daySales = dayPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      if (daySales === 0) {
        const dayBills = branchBills.filter((b) => {
          if (b.status !== 'PAID') return false;
          const raw = b.paidAt || b.createdAt;
          if (!raw) return false;
          return getLocalDateKey(raw) === key;
        });
        daySales = dayBills.reduce((sum, b) => sum + (b.grandTotal || 0), 0);
      }

      days.push({
        dayLabel: isCurrent ? 'Today' : weekday,
        sales: daySales,
      });
    }
    return days;
  }, [branchPayments, branchBills]);

  const sevenDayTotalRevenue = useMemo(() => {
    return sevenDayTrend.reduce((sum, d) => sum + d.sales, 0);
  }, [sevenDayTrend]);

  const sevenDayAvgRevenue = useMemo(() => {
    return Math.round(sevenDayTotalRevenue / Math.max(sevenDayTrend.length, 1));
  }, [sevenDayTotalRevenue, sevenDayTrend]);

  // ---------------------------------------------------------------------------
  // 7-DAY SALES TREND (Exact 1:1 with CafeDashboard.tsx)
  // ---------------------------------------------------------------------------
  const chartMath = useMemo(() => {
    const peak = Math.max(...sevenDayTrend.map((d) => d.sales), 0);
    const maxSales = peak > 0 ? Math.ceil((peak * 1.15) / 100) * 100 : 1000;
    const plotWidth = SCREEN_WIDTH - 64;
    const plotHeight = 120;
    const plotLeft = 20;
    const plotTop = 15;
    const plotBottom = plotHeight;

    const points = sevenDayTrend.map((d, i) => {
      const x = plotLeft + (i / 6) * (plotWidth - 40);
      const ratio = Math.max(0, Math.min(1, d.sales / maxSales));
      const animatedRatio = ratio * chartAnim;
      const y = plotBottom - animatedRatio * (plotBottom - plotTop);
      return { x, y, day: d };
    });

    let curveD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = p0.x + (p1.x - p0.x) / 2;
      const cpY1 = p0.y;
      const cpX2 = p0.x + (p1.x - p0.x) / 2;
      const cpY2 = p1.y;
      curveD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }

    const areaD = `${curveD} L ${points[points.length - 1].x} ${plotBottom} L ${points[0].x} ${plotBottom} Z`;
    return { points, curveD, areaD, maxSales };
  }, [sevenDayTrend, chartAnim]);

  // ---------------------------------------------------------------------------
  // PAYMENT TENDER SPLIT (Strictly Today's Settled Payments)
  // ---------------------------------------------------------------------------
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

  const totalTender = upiTotal + cardTotal + cashTotal;

  // ---------------------------------------------------------------------------
  // ANALYTICS ANIMATION CONTROLLER (60fps GSAP Motion Engine)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (loading) return;

    // 1. 7-Day Sales Trend curve bloom
    const chartProxy = { p: 0 };
    setChartAnim(0);
    const chartTween = gsap.to(chartProxy, {
      p: 1,
      duration: 0.85,
      ease: 'power3.out',
      onUpdate: () => setChartAnim(chartProxy.p),
    });

    // 2. Table Occupancy circular gauge sweep & live counter
    const occProxy = { val: 0 };
    setAnimOccupancy(0);
    const occTween = gsap.to(occProxy, {
      val: occupancyRate,
      duration: 0.95,
      ease: 'power3.out',
      onUpdate: () => setAnimOccupancy(occProxy.val),
    });

    // 3. Analytics progress bars expansion
    const barsProxy = { b: 0 };
    setBarsAnim(0);
    const barsTween = gsap.to(barsProxy, {
      b: 1,
      duration: 0.75,
      ease: 'power2.out',
      onUpdate: () => setBarsAnim(barsProxy.b),
    });

    return () => {
      chartTween.kill();
      occTween.kill();
      barsTween.kill();
    };
  }, [loading, refreshing, occupancyRate, sevenDayTrend, totalTender]);

  // ---------------------------------------------------------------------------
  // TOP SELLING ITEMS (Strictly Today's Orders)
  // ---------------------------------------------------------------------------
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

  const todayKots = useMemo(() => {
    return branchKots.filter((k) => {
      if (!k.createdAt) return false;
      return isTodaySafe(k.createdAt);
    });
  }, [branchKots]);

  const maxUnitsSold = useMemo(() => {
    return Math.max(topSellingItems[0]?.count || 1, 1);
  }, [topSellingItems]);

  // Greeting
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? t.dashboard?.goodMorning || tr('Good Morning')
      : hour < 17
      ? t.dashboard?.goodAfternoon || tr('Good Afternoon')
      : t.dashboard?.goodEvening || tr('Good Evening');

  if (loading && !refreshing) {
    return <DashboardSkeleton />;
  }

  return (
    <View style={styles.container}>
      <CafeHeader
        title={`${greeting}, ${user?.fullName || 'Manager'}`}
        rightAction={
          <View style={styles.headerRightActions}>
            {/* Quick Reserve Table Button */}
            <TouchableOpacity
              onPress={() => {
                const defaultTable = availableTableList[0] || branchTables[0] || null;
                setTargetTable(defaultTable);
                setGuestCount(String(defaultTable?.seatingCapacity || 2));
                setGuestName('');
                setGuestPhone('');
                setReserveTime('07:30 PM');
                setGuestNameError(null);
                setGuestPhoneError(null);
                setReserveTimeError(null);
                setReserveModalVisible(true);
              }}
              style={styles.headerIconBtn}
              activeOpacity={0.8}
              accessibilityLabel={tr('Reserve Table')}
            >
              <Feather name="calendar" size={16} color={COLORS.primary} />
            </TouchableOpacity>

            {/* Live Refresh Button */}
            <CafeRefreshButton
              refreshing={refreshing}
              onRefresh={onRefresh}
              style={styles.headerIconBtn}
              accessibilityLabel="Refresh Dashboard Data"
            />

            {/* Day-End Settlement Z-Report Button */}
            <TouchableOpacity
              onPress={() => setZReportModalVisible(true)}
              style={styles.headerIconBtn}
              activeOpacity={0.7}
              accessibilityLabel={tr('Daily Settlement Z-Report')}
            >
              <Feather
                name="file-text"
                size={16}
                color={COLORS.primary}
              />
            </TouchableOpacity>

            {/* Privacy Mode Toggle Button */}
            <TouchableOpacity
              onPress={() => setIsPrivacyMode((prev) => !prev)}
              style={[styles.headerIconBtn, isPrivacyMode && styles.headerIconBtnActive]}
              activeOpacity={0.7}
              accessibilityLabel={tr('Privacy Mode')}
            >
              <Feather
                name={isPrivacyMode ? 'eye-off' : 'eye'}
                size={16}
                color={isPrivacyMode ? COLORS.textOnPrimary : COLORS.primary}
              />
            </TouchableOpacity>
          </View>
        }
      />

      <View style={styles.dashboardBodyWrap}>
        <BlurTargetView ref={blurTargetRef} style={styles.blurTargetWrap}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          >
          <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* Daily Free Trial Expiry Reminder Banner - Strictly for primary account users (never branch users) */}
        {!isBranchUser && trial.isExpiringSoon && (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => navigation.navigate('PlanUpgrade')}
            style={[styles.trialReminderCard, SHADOWS.card]}
          >
            <View style={styles.trialReminderIconBox}>
              <Feather name="zap" size={18} color="#D97706" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                <Text style={styles.trialReminderTitle}>
                  {trial.isExpired
                    ? tr('Free Trial Expired!')
                    : `${tr('Free Trial')}: ${trial.daysRemaining} ${tr('Days Left')}`}
                </Text>
                <View style={styles.trialReminderPill}>
                  <Text style={styles.trialReminderPillText}>{tr('Daily Reminder')}</Text>
                </View>
              </View>
              <Text style={styles.trialReminderDesc} numberOfLines={2}>
                {language === 'Marathi'
                  ? `तुमच्या २८ दिवसांच्या मोफत चाचणीचे फक्त ${trial.daysRemaining} दिवस शिल्लक आहेत. अखंड सेवेसाठी आजच अपग्रेड करा.`
                  : language === 'Hindi'
                  ? `आपकी २८ दिनों की फ्री ट्रायल में केवल ${trial.daysRemaining} दिन शेष हैं। अखंड सेवा के लिए अपग्रेड करें।`
                  : `Your 28-day free trial will expire in ${trial.daysRemaining} days. Upgrade your plan to avoid service interruption.`}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color="#92400E" />
          </TouchableOpacity>
        )}

        {/* ========================================================================= */}
        {/* 1. OVERVIEW KPI HERO CARD (Dark Coffee Aesthetic Gradient) - Hidden in Privacy */}
        {/* ========================================================================= */}
        {!isPrivacyMode && (
          <GsapAnimatedItem index={0}>
            <ExpoLinearGradient
              colors={['#2D1C13', '#1A0E08']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.overviewCard, SHADOWS.card]}
            >
              <View style={styles.overviewHeader}>
                <View style={styles.overviewTitleRow}>
                  <View style={styles.overviewTitleDot} />
                  <Text style={styles.overviewTitle}>{tr('Business Overview')}</Text>
                </View>
                <View style={styles.overviewBadge}>
                  <Text style={styles.overviewBadgeText}>{tr('Today')}</Text>
                </View>
              </View>

              <View style={styles.overviewMetricsRow}>
                {/* Metric 1: Today's Sales */}
                <TouchableOpacity
                  style={styles.metricColumn}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate('Payments')}
                >
                  <Text style={styles.metricLabel} numberOfLines={1}>{tr("Today's Sales")}</Text>
                  <Text style={styles.metricValue} numberOfLines={1}>
                    ₹{todaySales.toLocaleString('en-IN')}
                  </Text>
                  <View style={styles.metricFooter}>
                    <Text style={styles.metricUnit} numberOfLines={1}>{todayPayments.length} {tr('paid')}</Text>
                    <View style={[styles.metricIconCircle, { backgroundColor: 'rgba(33, 134, 83, 0.22)' }]}>
                      <Feather name="trending-up" size={13} color="#34D399" />
                    </View>
                  </View>
                </TouchableOpacity>

                <View style={styles.metricDivider} />

                {/* Metric 2: Completed Orders */}
                <TouchableOpacity
                  style={styles.metricColumn}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate('POS')}
                >
                  <Text style={styles.metricLabel} numberOfLines={1}>{tr('Orders')}</Text>
                  <Text style={styles.metricValue} numberOfLines={1}>
                    {todayOrdersCount}
                  </Text>
                  <View style={styles.metricFooter}>
<<<<<<< Updated upstream
                    <Text style={styles.metricUnit} numberOfLines={1}>{tr('total')}</Text>
=======
                    <Text style={styles.metricUnit} numberOfLines={1} />
>>>>>>> Stashed changes
                    <View style={[styles.metricIconCircle, { backgroundColor: 'rgba(193, 133, 83, 0.22)' }]}>
                      <Feather name="shopping-bag" size={13} color="#E5A672" />
                    </View>
                  </View>
                </TouchableOpacity>

                <View style={styles.metricDivider} />

                {/* Metric 3: Average Bill Value */}
                <View style={styles.metricColumn}>
                  <Text style={styles.metricLabel} numberOfLines={1}>{tr('Avg. Bill')}</Text>
                  <Text style={styles.metricValue} numberOfLines={1}>
                    ₹{averageBillValue.toLocaleString('en-IN')}
                  </Text>
                  <View style={styles.metricFooter}>
<<<<<<< Updated upstream
                    <Text style={styles.metricUnit} numberOfLines={1}>{tr('/ ticket')}</Text>
=======
                    <Text style={styles.metricUnit} numberOfLines={1} />
>>>>>>> Stashed changes
                    <View style={[styles.metricIconCircle, { backgroundColor: 'rgba(193, 133, 83, 0.22)' }]}>
                      <Feather name="credit-card" size={13} color="#F3C298" />
                    </View>
                  </View>
                </View>
              </View>
            </ExpoLinearGradient>
          </GsapAnimatedItem>
        )}

        {/* Privacy Mode Notice Banner */}
        {isPrivacyMode && (
          <View style={styles.privacyActiveBanner}>
            <View style={styles.privacyActiveBannerLeft}>
              <Feather name="eye-off" size={15} color="#C18553" />
              <Text style={styles.privacyActiveBannerText}>
                {tr('Privacy Mode Active • Revenue & financial metrics are hidden')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setIsPrivacyMode(false)} style={styles.privacyActiveBannerBtn}>
              <Text style={styles.privacyActiveBannerBtnText}>{tr('Reveal')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 2. CURRENT TABLE OCCUPANCY HERO CARD (Before Quick Access)                 */}
        {/* ========================================================================= */}
        <GsapAnimatedItem index={1}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Tables')}
            style={[styles.occupancyBannerCard, SHADOWS.card]}
          >
            {(() => {
              const displayOccupancy = Math.round(animOccupancy);
              const circumference = 2 * Math.PI * 38; // r = 38 => ~238.76
              const strokeOffset = circumference * (1 - Math.min(100, Math.max(0, animOccupancy)) / 100);

              return (
                <View style={styles.occupancyBannerInner}>
                  {/* Left Column: Pill Tag, Big Title, Subtitle / Status */}
                  <View style={styles.occupancyBannerLeft}>
                    <View style={styles.occupancyTagPill}>
                      <View style={styles.occupancyTagIconWrap}>
                        <Feather name="zap" size={11} color="#C18553" />
                      </View>
                      <Text style={styles.occupancyTagText}>{tr('Live Floor')}</Text>
                    </View>

                    <Text style={styles.occupancyBannerTitle}>{tr('Table Occupancy')}</Text>

                    <View style={styles.occupancyStatsRow}>
                      <Text style={styles.occupancyStatsMain}>
                        <Text style={styles.occupancyStatsBold}>{occupiedTables}</Text> {tr('of')} {totalTables} {tr('occupied')}
                      </Text>
                      <Text style={styles.occupancyStatsDot}>•</Text>
                      <Text style={styles.occupancyStatsAvail}>
                        {availableTables} {tr('available')}
                      </Text>
                    </View>
                  </View>

                  {/* Right Column: Reference Thick Progress Ring with Inner White Circle */}
                  <View style={styles.bannerGaugeWrap}>
                    <Svg width={94} height={94} viewBox="0 0 100 100">
                      {/* Background track circle */}
                      <Circle
                        cx="50"
                        cy="50"
                        r="38"
                        stroke="#F6EDE2"
                        strokeWidth="11"
                        fill="none"
                      />
                      {/* Progress Arc */}
                      <Circle
                        cx="50"
                        cy="50"
                        r="38"
                        stroke="#C18553"
                        strokeWidth="11"
                        fill="none"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeOffset}
                        strokeLinecap="round"
                        transform="rotate(-90 50 50)"
                      />
                    </Svg>

                    {/* Inner White Disc with Centered Metric and Subtitle */}
                    <View style={styles.bannerGaugeCenterDisc}>
                      <Text style={styles.bannerGaugeCenterValue}>{displayOccupancy}%</Text>
                      <Text style={styles.bannerGaugeCenterLabel}>{tr('active')}</Text>
                    </View>
                  </View>
                </View>
              );
            })()}
          </TouchableOpacity>
        </GsapAnimatedItem>

        {/* Quick Access / Operations Hub (Reference Circular Icon Action Card) */}
        <GsapAnimatedItem index={2}>
          <View style={[styles.quickAccessCard, SHADOWS.card]}>
            <Text style={styles.quickAccessTitle}>{tr('Quick Access')}</Text>
            <View style={styles.quickAccessRow}>
              {/* Action 1: Kitchen */}
              <TouchableOpacity
                style={styles.quickActionItem}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('Kitchen')}
              >
                <View style={[styles.quickIconCircle, { backgroundColor: '#F0F5FE' }]}>
                  <Feather name="zap" size={20} color="#2563EB" />
                </View>
                <Text style={styles.quickActionLabel} numberOfLines={2}>
                  {tr('Kitchen')}
                </Text>
              </TouchableOpacity>

              {/* Action 2: Menu & Pricing */}
              <TouchableOpacity
                style={styles.quickActionItem}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('MenuManagement')}
              >
                <View style={[styles.quickIconCircle, { backgroundColor: '#F8F9FA' }]}>
                  <Feather name="coffee" size={20} color="#475569" />
                </View>
                <Text style={styles.quickActionLabel} numberOfLines={2}>
                  {tr('Menu')}
                </Text>
              </TouchableOpacity>

              {/* Action 3: Reports */}
              <TouchableOpacity
                style={styles.quickActionItem}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('Reports')}
              >
                <View style={[styles.quickIconCircle, { backgroundColor: '#F8F9FA' }]}>
                  <Feather name="bar-chart-2" size={20} color="#475569" />
                </View>
                <Text style={styles.quickActionLabel} numberOfLines={2}>
                  {tr('Reports')}
                </Text>
              </TouchableOpacity>

              </View>
          </View>
        </GsapAnimatedItem>

        {/* ========================================================================= */}
        {/* 3. 7-DAY SALES TREND & PAYMENT BREAKDOWN (Hidden in Privacy Mode)          */}
        {/* ========================================================================= */}
        {!isPrivacyMode && (
          <>
            <GsapAnimatedItem index={3}>
              <View style={[styles.analyticsCard, SHADOWS.card]}>
            {(() => {
              const activeIndex = hoveredDayIndex;
              const activeDay = activeIndex !== null ? sevenDayTrend[activeIndex] : null;
              const peak = Math.max(...sevenDayTrend.map((d) => d.sales), 0);
              const maxSales = peak > 0 ? peak : 1000;
              const chartWidth = SCREEN_WIDTH - 64; // card padding accounted for
              const chartHeight = 160;
              const count = sevenDayTrend.length; // 7 days
              const barWidth = 24;
              const totalBarsWidth = count * barWidth;
              const availableSpacing = chartWidth - totalBarsWidth;
              const spacing = availableSpacing / (count + 1);

              return (
                <>
                  <View style={styles.analyticsHeader}>
                    <View>
                      <Text style={styles.analyticsTitle}>{tr('Sales Analytics')}</Text>
                      <Text style={styles.analyticsSubtitle}>
                        {tr('Average per day')}{' '}
                        <Text style={styles.analyticsSubtitleBold}>
                          ₹{sevenDayAvgRevenue.toLocaleString('en-IN')}
                        </Text>
                      </Text>
                    </View>
                    {activeDay ? (
                      <View style={styles.analyticsBadgeActive}>
                        <Text style={styles.analyticsBadgeActiveText}>
                          {activeDay.dayLabel}: ₹{activeDay.sales.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.analyticsBadge}>
                        <Text style={styles.analyticsBadgeText}>
                          ₹{sevenDayTotalRevenue.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View
                    style={styles.chartWrap}
                    onStartShouldSetResponder={() => true}
                    onMoveShouldSetResponder={() => true}
                    onResponderGrant={(e) => handleChartTouch(e.nativeEvent.locationX)}
                    onResponderMove={(e) => handleChartTouch(e.nativeEvent.locationX)}
                    onResponderRelease={handleChartRelease}
                    onResponderTerminate={handleChartRelease}
                  >
                    <Svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                      <Defs>
                        {/* Diagonal Cross-Hatch Texture matching reference */}
                        <Pattern
                          id="diagonalHatch"
                          width="6"
                          height="6"
                          patternTransform="rotate(45 0 0)"
                          patternUnits="userSpaceOnUse"
                        >
                          <Line x1="0" y1="0" x2="0" y2="6" stroke="#4A3427" strokeWidth="1.6" />
                        </Pattern>
                        <LinearGradient id="activeBarGrad" x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0%" stopColor="#C18553" stopOpacity="1" />
                          <Stop offset="100%" stopColor="#8C5B3D" stopOpacity="1" />
                        </LinearGradient>
                      </Defs>

                      {/* Subtle dotted horizontal guide lines */}
                      <Line x1="0" y1="20" x2={chartWidth} y2="20" stroke="#F1E3D4" strokeDasharray="3 4" strokeWidth="1" />
                      <Line x1="0" y1="65" x2={chartWidth} y2="65" stroke="#F1E3D4" strokeDasharray="3 4" strokeWidth="1" />
                      <Line x1="0" y1="110" x2={chartWidth} y2="110" stroke="#F1E3D4" strokeDasharray="3 4" strokeWidth="1" />
                      <Line x1="0" y1="156" x2={chartWidth} y2="156" stroke="#EEDFCF" strokeWidth="1" />

                      {/* Pill Bars */}
                      {sevenDayTrend.map((d, i) => {
                        const isHovered = activeIndex === i;
                        const isToday = i === sevenDayTrend.length - 1;
                        const ratio = Math.max(0.12, Math.min(1, d.sales / maxSales));
                        const animatedRatio = ratio * Math.min(1, Math.max(0.1, chartAnim));
                        const maxBarHeight = 130;
                        const barHeight = Math.max(barWidth, animatedRatio * maxBarHeight);
                        const x = spacing + i * (barWidth + spacing);
                        const y = 156 - barHeight;
                        const pillRadius = barWidth / 2;

                        return (
                          <React.Fragment key={i}>
                            {/* Base dark solid rounded pill */}
                            <Rect
                              x={x}
                              y={y}
                              width={barWidth}
                              height={barHeight}
                              rx={pillRadius}
                              ry={pillRadius}
                              fill={isHovered ? 'url(#activeBarGrad)' : '#2D2018'}
                            />
                            {/* Pattern overlay for diagonal hatch texture */}
                            <Rect
                              x={x}
                              y={y}
                              width={barWidth}
                              height={barHeight}
                              rx={pillRadius}
                              ry={pillRadius}
                              fill="url(#diagonalHatch)"
                              opacity={isHovered ? 0.35 : 0.75}
                            />
                            {/* Hover highlight border */}
                            {isHovered && (
                              <Rect
                                x={x - 1}
                                y={y - 1}
                                width={barWidth + 2}
                                height={barHeight + 2}
                                rx={pillRadius + 1}
                                ry={pillRadius + 1}
                                fill="none"
                                stroke="#C18553"
                                strokeWidth="1.8"
                              />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </Svg>

                    {/* X-Axis Day Labels aligned below bars */}
                    <View style={[styles.chartLabelsRow, { paddingHorizontal: spacing }]}>
                      {sevenDayTrend.map((d, i) => {
                        const isHovered = activeIndex === i;
                        const isToday = i === sevenDayTrend.length - 1;
                        return (
                          <TouchableOpacity
                            key={i}
                            activeOpacity={0.7}
                            onPress={() => setHoveredDayIndex(i)}
                            style={{ width: barWidth, alignItems: 'center' }}
                          >
                            <Text
                              style={[
                                styles.analyticsDayText,
                                (isHovered || isToday) && styles.analyticsDayTextActive,
                              ]}
                            >
                              {d.dayLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </>
              );
            })()}
          </View>
        </GsapAnimatedItem>

        {/* ========================================================================= */}
        {/* 3. PAYMENT BREAKDOWN (TENDER SPLIT)                                       */}
        {/* ========================================================================= */}
        <GsapAnimatedItem index={3}>
          <View style={[styles.panelCard, SHADOWS.card]}>
            <View style={styles.panelHeader}>
              <View style={styles.panelTitleRow}>
                <Feather name="pie-chart" size={16} color={COLORS.primary} />
                <Text style={styles.panelTitle}>{tr('Payment Breakdown')}</Text>
              </View>
              <Text style={styles.panelTag}>{tr('Total')}: ₹{totalTender.toLocaleString('en-IN')}</Text>
            </View>

            <View style={styles.tenderList}>
              {[
                { label: 'UPI / QR Code', amount: upiTotal, color: '#C18553', icon: 'smartphone' as const },
                { label: 'Card (POS)', amount: cardTotal, color: '#8C5B3D', icon: 'credit-card' as const },
                { label: 'Cash in Till', amount: cashTotal, color: '#D97706', icon: 'dollar-sign' as const },
              ].map((method) => {
                const pct = totalTender > 0 ? (method.amount / totalTender) * 100 : 0;
                const animatedWidth = Math.min(100, Math.max(0, pct * barsAnim));
                const isHovered = hoveredTender === method.label;
                return (
                  <TouchableOpacity
                    key={method.label}
                    activeOpacity={0.75}
                    onPress={() => setHoveredTender(isHovered ? null : method.label)}
                    style={[styles.tenderRow, isHovered && styles.tenderRowActive]}
                  >
                    <View style={styles.tenderLeft}>
                      <View style={[styles.tenderIconWrap, { backgroundColor: method.color + '15' }]}>
                        <Feather name={method.icon} size={15} color={method.color} />
                      </View>
                      <View>
                        <Text style={styles.tenderName}>{tr(method.label)}</Text>
                        <View style={styles.tenderTrack}>
                          <View style={[styles.tenderFill, { width: `${animatedWidth}%`, backgroundColor: method.color }]} />
                        </View>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.tenderAmount}>₹{method.amount.toLocaleString('en-IN')}</Text>
                      <Text style={styles.tenderPct}>{pct.toFixed(1)}%</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </GsapAnimatedItem>
        </>
        )}

        {/* ========================================================================= */}
        {/* 4. TOP SELLING ITEMS (TOP 5)                                              */}
        {/* ========================================================================= */}
        <GsapAnimatedItem index={4}>
          <View style={[styles.panelCard, SHADOWS.card]}>
            <View style={styles.panelHeader}>
              <View style={styles.panelTitleRow}>
                <Feather name="award" size={16} color={COLORS.primary} />
                <Text style={styles.panelTitle}>{tr('Top-Selling Items')}</Text>
              </View>
              <Text style={styles.panelTag}>{tr('By Units Sold')}</Text>
            </View>

            {topSellingItems.length === 0 ? (
              <View style={styles.emptyItemsBox}>
                <Feather name="coffee" size={32} color={COLORS.textPlaceholder} />
                <Text style={styles.emptyItemsText}>{tr('No items sold today yet.')}</Text>
              </View>
            ) : (
              topSellingItems.map((item, idx) => {
                const pct = Math.min(100, Math.round((item.count / maxUnitsSold) * 100));
                const animatedWidth = Math.min(100, Math.max(0, pct * barsAnim));
                const isHovered = hoveredItemName === item.name;
                return (
                  <TouchableOpacity
                    key={item.name}
                    activeOpacity={0.75}
                    onPress={() => setHoveredItemName(isHovered ? null : item.name)}
                    style={[styles.topItemRow, isHovered && styles.topItemRowActive]}
                  >
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankText}>#{idx + 1}</Text>
                    </View>
                    <View style={styles.topItemMain}>
                      <View style={styles.topItemMeta}>
                        <Text style={styles.topItemName}>{tDb(item.name)}</Text>
                        <Text style={styles.topItemCat}>{tDb(item.category)}</Text>
                      </View>
                      <View style={styles.topItemTrack}>
                        <View style={[styles.topItemFill, { width: `${animatedWidth}%` }]} />
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end', minWidth: 65 }}>
                      <Text style={styles.topItemRev}>
                        {isPrivacyMode ? '••••' : `₹${item.revenue.toLocaleString('en-IN')}`}
                      </Text>
                      <Text style={styles.topItemUnits}>{item.count} {tr('units')}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </GsapAnimatedItem>
        </GsapScreenWrapper>
      </ScrollView>
    </BlurTargetView>
    </View>

      {/* ========================================================================= */}
      {/* 6. DAY-END Z-REPORT MODAL (Direct 1:1 with Vite Z-Report)                   */}
      {/* ========================================================================= */}
      <Modal visible={zReportModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{tr('Daily Settlement Z-Report')}</Text>
                <Text style={styles.modalSubtitle}>{tr('Date')}: {todayKey} • {tr('Shift Summary')}</Text>
              </View>
              <TouchableOpacity onPress={() => setZReportModalVisible(false)}>
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380, marginVertical: SPACING.md }}>
              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>{tr('Revenue Summary')}</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('Total Gross Sales')}</Text>
                  <Text style={styles.zVal}>₹{todaySales.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('Total Orders Closed')}</Text>
                  <Text style={styles.zVal}>{todayOrdersCount}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('Average Bill Size')}</Text>
                  <Text style={styles.zVal}>₹{averageBillValue}</Text>
                </View>
              </View>

              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>{tr('Tender Settlement')}</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('UPI / QR Payments')}</Text>
                  <Text style={styles.zVal}>₹{upiTotal.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('Card / POS Payments')}</Text>
                  <Text style={styles.zVal}>₹{cardTotal.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('Cash Collected in Till')}</Text>
                  <Text style={styles.zVal}>₹{cashTotal.toLocaleString('en-IN')}</Text>
                </View>
              </View>

              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>{tr('Kitchen Performance')}</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('Total KOTs Generated')}</Text>
                  <Text style={styles.zVal}>{todayKots.length}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{tr('Pending in Kitchen')}</Text>
                  <Text style={styles.zVal}>{pendingKOTCount}</Text>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeZReportBtn}
              onPress={() => setZReportModalVisible(false)}
            >
              <Text style={styles.closeZReportText}>{tr('Close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 7. TABLE RESERVATION MODAL (Matching TablesScreen.tsx UI & Content)        */}
      {/* ========================================================================= */}
      <Modal visible={reserveModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Reserve Table {targetTable?.tableNumber || ''}</Text>
                <Text style={styles.modalSubtitle}>{targetTable?.seatingCapacity || 2} seats • {targetTable?.section || 'Main Hall'}</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setReserveModalVisible(false);
                  setTimePickerVisible(false);
                  setGuestNameError(null);
                  setGuestPhoneError(null);
                  setReserveTimeError(null);
                }}
              >
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Quick table selector if multiple tables exist */}
            {branchTables.length > 1 && (
              <View style={[styles.inputGroup, { marginBottom: 6 }]}>
                <View style={styles.inputLabelRow}>
                  <Text style={styles.inputLabel}>Select Table *</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
                  {branchTables.map((t) => {
                    const isSelected = targetTable?.id === t.id;
                    return (
                      <TouchableOpacity
                        key={t.id}
                        activeOpacity={0.7}
                        style={[
                          styles.quickTimeChip,
                          isSelected && styles.quickTimeChipActive,
                        ]}
                        onPress={() => {
                          setTargetTable(t);
                          setGuestCount(String(t.seatingCapacity || 2));
                        }}
                      >
                        <Text style={[styles.quickTimeChipText, isSelected && styles.quickTimeChipTextActive]}>
                          {t.tableNumber} ({t.seatingCapacity}p)
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>Guest Name *</Text>
                {guestNameError ? <Text style={styles.inlineErrorText}>{guestNameError}</Text> : null}
              </View>
              <TextInput
                style={[styles.textInput, !!guestNameError && styles.textInputError]}
                placeholder="e.g. Rahul Sharma"
                placeholderTextColor={COLORS.textPlaceholder}
                value={guestName}
                autoCapitalize="words"
                onChangeText={(text) => {
                  const lettersOnly = text.replace(/[^a-zA-Z\s]/g, '');
                  setGuestName(lettersOnly);
                  if (guestNameError) {
                    if (lettersOnly.trim().length >= 2 && /^[a-zA-Z\s]+$/.test(lettersOnly.trim())) {
                      setGuestNameError(null);
                    }
                  }
                }}
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>Contact Phone *</Text>
                {guestPhoneError ? <Text style={styles.inlineErrorText}>{guestPhoneError}</Text> : null}
              </View>
              <TextInput
                style={[styles.textInput, !!guestPhoneError && styles.textInputError]}
                placeholder="10-digit mobile number"
                placeholderTextColor={COLORS.textPlaceholder}
                keyboardType="phone-pad"
                maxLength={10}
                value={guestPhone}
                onChangeText={(text) => {
                  const cleaned = text.replace(/\D/g, '').slice(0, 10);
                  setGuestPhone(cleaned);
                  if (guestPhoneError) {
                    if (cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned)) {
                      setGuestPhoneError(null);
                    }
                  }
                }}
              />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <View style={styles.inputLabelRow}>
                  <Text style={styles.inputLabel}>Guests *</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  maxLength={2}
                  value={guestCount}
                  onChangeText={(text) => setGuestCount(text.replace(/\D/g, ''))}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1.4 }]}>
                <View style={styles.inputLabelRow}>
                  <Text style={styles.inputLabel}>Time *</Text>
                  {reserveTimeError ? <Text style={styles.inlineErrorText}>{reserveTimeError}</Text> : null}
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    syncTimePicker(reserveTime);
                    setTimePickerVisible(true);
                  }}
                  style={[
                    styles.timeSelectorInput,
                    !!reserveTimeError && styles.textInputError,
                  ]}
                >
                  <Feather name="clock" size={15} color={COLORS.primary} style={{ marginRight: 6 }} />
                  <Text style={[styles.timeSelectorText, !reserveTime && { color: COLORS.textPlaceholder }]}>
                    {reserveTime || 'Select Time'}
                  </Text>
                  <Feather name="chevron-down" size={14} color={COLORS.textSecondary} style={{ marginLeft: 'auto' }} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Time Slots */}
            <View style={styles.quickTimeSection}>
              <Text style={styles.quickTimeLabel}>Quick Slots:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickTimeScroll}
              >
                {quickTimeSlots.map((slot) => {
                  const isSelected = reserveTime === slot.value;
                  return (
                    <TouchableOpacity
                      key={slot.label}
                      activeOpacity={0.7}
                      style={[styles.quickTimeChip, isSelected && styles.quickTimeChipActive]}
                      onPress={() => {
                        setReserveTime(slot.value);
                        setReserveTimeError(null);
                      }}
                    >
                      <Text style={[styles.quickTimeChipText, isSelected && styles.quickTimeChipTextActive]}>
                        {slot.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <TouchableOpacity style={styles.saveReserveBtn} onPress={submitReservation}>
              <Text style={styles.saveReserveText}>Confirm Reservation</Text>
            </TouchableOpacity>

            {/* Embedded Time Picker Dialog */}
            {timePickerVisible && (
              <View style={styles.timePickerOverlay}>
                <View style={styles.timePickerCard}>
                  {/* Header */}
                  <View style={styles.timePickerHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Feather name="clock" size={18} color={COLORS.primary} />
                      <Text style={styles.timePickerTitle}>Select Time</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setTimePickerVisible(false)}
                      style={styles.timePickerCloseBtn}
                    >
                      <Feather name="x" size={18} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                  </View>

                  {/* Big Digital Clock Display with AM/PM */}
                  <View style={styles.clockDisplayRow}>
                    <View style={styles.clockDigitBox}>
                      <Text style={styles.clockDigitText}>{selectedHour}</Text>
                      <Text style={styles.clockDigitSub}>HR</Text>
                    </View>
                    <Text style={styles.clockColon}>:</Text>
                    <View style={styles.clockDigitBox}>
                      <Text style={styles.clockDigitText}>{selectedMinute}</Text>
                      <Text style={styles.clockDigitSub}>MIN</Text>
                    </View>

                    <View style={styles.periodToggleBox}>
                      <TouchableOpacity
                        style={[styles.periodBtn, selectedPeriod === 'AM' && styles.periodBtnActive]}
                        onPress={() => setSelectedPeriod('AM')}
                      >
                        <Text style={[styles.periodBtnText, selectedPeriod === 'AM' && styles.periodBtnTextActive]}>
                          AM
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.periodBtn, selectedPeriod === 'PM' && styles.periodBtnActive]}
                        onPress={() => setSelectedPeriod('PM')}
                      >
                        <Text style={[styles.periodBtnText, selectedPeriod === 'PM' && styles.periodBtnTextActive]}>
                          PM
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Hours Grid */}
                  <Text style={styles.pickerSectionLabel}>Select Hour</Text>
                  <View style={styles.hoursGrid}>
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((h) => {
                      const isSel = selectedHour === h;
                      return (
                        <TouchableOpacity
                          key={h}
                          style={[styles.hourChip, isSel && styles.hourChipActive]}
                          onPress={() => setSelectedHour(h)}
                        >
                          <Text style={[styles.hourChipText, isSel && styles.hourChipTextActive]}>
                            {parseInt(h, 10)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Minutes Grid */}
                  <Text style={styles.pickerSectionLabel}>Select Minutes</Text>
                  <View style={styles.minutesGrid}>
                    {['00', '15', '30', '45'].map((m) => {
                      const isSel = selectedMinute === m;
                      return (
                        <TouchableOpacity
                          key={m}
                          style={[styles.minChip, isSel && styles.minChipActive]}
                          onPress={() => setSelectedMinute(m)}
                        >
                          <Text style={[styles.minChipText, isSel && styles.minChipTextActive]}>
                            :{m}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.timePickerActionRow}>
                    <TouchableOpacity
                      style={styles.timePickerCancelBtn}
                      onPress={() => setTimePickerVisible(false)}
                    >
                      <Text style={styles.timePickerCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.timePickerApplyBtn}
                      onPress={() => {
                        const formatted = `${selectedHour}:${selectedMinute} ${selectedPeriod}`;
                        setReserveTime(formatted);
                        setReserveTimeError(null);
                        setTimePickerVisible(false);
                      }}
                    >
                      <Feather name="check" size={16} color={COLORS.textOnPrimary} />
                      <Text style={styles.timePickerApplyText}>Confirm Time</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.canvas,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.base,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  dashboardBodyWrap: {
    flex: 1,
    position: 'relative',
  },
  blurTargetWrap: {
    flex: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerIconBtn: {
    width: 33,
    height: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerIconBtnActive: {
    backgroundColor: COLORS.primary,
  },
  privacyActiveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#F3E4D5',
    borderLeftWidth: 4,
    borderLeftColor: '#C18553',
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
  },
  privacyActiveBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  privacyActiveBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8C5B3D',
    flex: 1,
  },
  privacyActiveBannerBtn: {
    backgroundColor: '#C18553',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
  },
  privacyActiveBannerBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  privacyOverlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyFrostedVeil: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  privacyCenterContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  privacyCenterIcon: {
    marginBottom: 20,
    opacity: 0.9,
  },
  privacyCenterTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 2.5,
    marginBottom: 16,
    textAlign: 'center',
  },
  privacyPillBadge: {
    backgroundColor: 'rgba(226, 232, 240, 0.55)',
    paddingHorizontal: 22,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyPillText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#94A3B8',
  },
  overviewCard: {
    borderRadius: RADIUS.xl,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 22,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#4A3326', // subtle dark coffee border
    overflow: 'hidden',
  },
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  overviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  overviewTitleDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#C18553',
  },
  overviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF8F0', // warm light cream text
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  overviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 248, 240, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(193, 133, 83, 0.35)',
  },
  overviewBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E8CFB8',
  },
  overviewMetricsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: 4,
  },
  metricColumn: {
    flex: 1,
    justifyContent: 'space-between',
  },
  metricDivider: {
    width: 1,
    backgroundColor: 'rgba(238, 223, 207, 0.12)',
    marginHorizontal: 12,
    alignSelf: 'stretch',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#BFA898', // soft muted warm cream
    marginBottom: 10,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF8F0', // crisp white-cream
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  metricFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  metricUnit: {
    fontSize: 11,
    color: '#8E7363', // warm secondary
    fontWeight: '500',
    flex: 1,
    paddingRight: 4,
  },
  metricIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  statGrid: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  quickAccessCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 18,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickAccessTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 16,
    letterSpacing: -0.2,
  },
  quickAccessRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  quickActionItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  quickIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 16,
  },
  analyticsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  analyticsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  analyticsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  analyticsSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  analyticsSubtitleBold: {
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  analyticsBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  analyticsBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  analyticsBadgeActive: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  analyticsBadgeActiveText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  analyticsDayText: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textPlaceholder,
    textAlign: 'center',
  },
  analyticsDayTextActive: {
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  panelCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  panelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  panelTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  panelTag: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  panelTagActive: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  panelTagActiveText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  chartWrap: {
    alignItems: 'center',
  },
  chartLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 12,
    marginTop: 6,
  },
  chartDayText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textPlaceholder,
  },
  chartDayTextActive: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tenderList: {
    gap: 8,
  },
  tenderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
  },
  tenderRowActive: {
    backgroundColor: COLORS.subtle,
  },
  tenderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  tenderIconWrap: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tenderName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tenderTrack: {
    height: 4,
    width: 120,
    backgroundColor: COLORS.subtle,
    borderRadius: 2,
    marginTop: 4,
  },
  tenderFill: {
    height: '100%',
    borderRadius: 2,
  },
  tenderAmount: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  tenderPct: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  emptyItemsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  emptyItemsText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
  topItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: RADIUS.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: 10,
  },
  topItemRowActive: {
    backgroundColor: COLORS.subtle,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  topItemMain: {
    flex: 1,
  },
  topItemMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  topItemName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  topItemCat: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  topItemTrack: {
    height: 4,
    backgroundColor: COLORS.subtle,
    borderRadius: 2,
  },
  topItemFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  topItemRev: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  topItemUnits: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  trialReminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFBEB',
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: SPACING.md,
  },
  trialReminderIconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  trialReminderTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#92400E',
  },
  trialReminderPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  trialReminderPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#B45309',
    textTransform: 'uppercase',
  },
  trialReminderDesc: {
    fontSize: 11,
    color: '#78350F',
    lineHeight: 15,
    marginTop: 2,
  },
  occupancyBannerCard: {
    backgroundColor: COLORS.surface, // Clean pure white like Quick Access
    borderRadius: RADIUS.xl,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  occupancyBannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  occupancyBannerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  occupancyTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    gap: 5,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  occupancyTagIconWrap: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  occupancyTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#332218',
  },
  occupancyBannerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#332218',
    letterSpacing: -0.4,
    marginBottom: 0,
  },
  occupancyStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  occupancyStatsMain: {
    fontSize: 12,
    color: '#7B6252',
  },
  occupancyStatsBold: {
    fontWeight: '800',
    color: '#C18553',
  },
  occupancyStatsDot: {
    fontSize: 12,
    color: '#9E8575',
  },
  occupancyStatsAvail: {
    fontSize: 12,
    fontWeight: '600',
    color: '#218653',
  },
  bannerGaugeWrap: {
    position: 'relative',
    width: 94,
    height: 94,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerGaugeCenterDisc: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F6EDE2',
    shadowColor: '#332218',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  bannerGaugeCenterValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#332218',
  },
  bannerGaugeCenterLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#9E8575',
    marginTop: -1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    paddingBottom: SPACING.sm,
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
  zReportSection: {
    marginBottom: SPACING.md,
    backgroundColor: COLORS.canvas,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  zReportSecTitle: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '800',
    color: COLORS.secondary,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  zRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  zLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  zVal: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeZReportBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
  },
  closeZReportText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: FONT_SIZES.base,
  },
  headerReserveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  headerReserveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  reserveIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    padding: 8,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.xs,
  },
  formErrorText: {
    color: COLORS.error,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  formGroup: {
    marginBottom: SPACING.sm,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  formInput: {
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  tablePickerPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    minWidth: 70,
  },
  tablePickerPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: COLORS.primary,
  },
  tablePickerPillOccupied: {
    opacity: 0.5,
  },
  tablePickerText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  tablePickerTextActive: {
    color: COLORS.primary,
  },
  tablePickerSub: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  tablePickerSubActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  capRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  capBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
  },
  capBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  capBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  capBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  btnCancelModal: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btnCancelModalText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  btnSubmitModal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  btnSubmitModalText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  inputGroup: {
    marginBottom: SPACING.sm,
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  inlineErrorText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.error,
  },
  inputLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
  },
  textInputError: {
    borderColor: COLORS.error,
    borderWidth: 1.5,
    backgroundColor: '#FEF2F2',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  saveReserveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  saveReserveText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: FONT_SIZES.base,
  },
  timeSelectorInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    backgroundColor: COLORS.canvas,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeSelectorText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  quickTimeSection: {
    marginVertical: SPACING.xs,
  },
  quickTimeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  quickTimeScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  quickTimeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickTimeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickTimeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  quickTimeChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  timePickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(28, 20, 16, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.sm,
    zIndex: 999,
  },
  timePickerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    width: '100%',
    ...SHADOWS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  timePickerTitle: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  timePickerCloseBtn: {
    padding: 4,
  },
  clockDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.canvas,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.sm,
    gap: 8,
  },
  clockDigitBox: {
    alignItems: 'center',
    minWidth: 44,
  },
  clockDigitText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  clockDigitSub: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: -2,
  },
  clockColon: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 8,
  },
  periodToggleBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    padding: 2,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  periodBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm - 2,
  },
  periodBtnActive: {
    backgroundColor: COLORS.primary,
  },
  periodBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  periodBtnTextActive: {
    color: COLORS.textOnPrimary,
  },
  pickerSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginTop: 2,
  },
  hoursGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.sm,
    justifyContent: 'center',
  },
  hourChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hourChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  hourChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  hourChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  minutesGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.sm,
  },
  minChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  minChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  minChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  minChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  timePickerActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  timePickerCancelBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timePickerCancelText: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  timePickerApplyBtn: {
    flex: 1.5,
    flexDirection: 'row',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  timePickerApplyText: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
});

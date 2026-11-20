import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  ScrollView,
  Platform,
  Share,
} from 'react-native';
import * as Print from 'expo-print';
import { useAuth } from '../context/AuthContext';
<<<<<<< HEAD
import { billService, settingsService, tableService, orderService, paymentService, addSettingsChangeListener } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
=======
import { billService, settingsService, tableService, orderService, paymentService, addSettingsChangeListener, clearCafeApiCache } from '../services/cafeApi';
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
import { CafeBill, CafeSettingsConfig, CafeTable, CafeOrder } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { CafeRefreshButton } from '../components/CafeRefreshButton';
import { toast } from '../services/cafeToastService';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable, GsapPulse } from '../components/GsapScreenWrapper';
import { SettleBillModal } from '../components/SettleBillModal';
import { ThermalReceiptModal } from '../components/ThermalReceiptModal';
import { PaymentsSkeleton } from '../components/CafeSkeleton';
import { useCafeLanguage } from '../utils/useCafeLanguage';

export type DateFilter = 'Today' | 'Week' | 'Month' | 'Custom Range';

const DATE_FILTER_OPTIONS: { key: DateFilter; label: string; subtitle: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: 'Today', label: 'Today', subtitle: "Current day's live billing", icon: 'clock' },
  { key: 'Week', label: 'Week', subtitle: 'Last 7 days records', icon: 'calendar' },
  { key: 'Month', label: 'Month', subtitle: 'This month records', icon: 'archive' },
  { key: 'Custom Range', label: 'Custom Range', subtitle: 'Select starting to ending date', icon: 'edit-3' },
];

export const PaymentsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token, user, selectedBranchId } = useAuth();
  const { language, tr, t, tDb } = useCafeLanguage();
  const effectiveBranchId = useMemo(() => {
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);
  const [bills, setBills] = useState<CafeBill[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Status & Search Filters
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PAID' | 'PENDING'>('PENDING');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const hasUserSelectedFilter = useRef(false);

  // Date Filter & Custom Range
  const [dateFilter, setDateFilter] = useState<DateFilter>('Today');
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [tempStartDate, setTempStartDate] = useState(customStartDate);
  const [tempEndDate, setTempEndDate] = useState(customEndDate);
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [customDateModalVisible, setCustomDateModalVisible] = useState(false);

  // Download & Export States
  const [downloadModalVisible, setDownloadModalVisible] = useState(false);
  const [downloadScope, setDownloadScope] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Settlement & Receipt Modal State
  const [selectedBillToPay, setSelectedBillToPay] = useState<CafeBill | null>(null);
  const [receiptBill, setReceiptBill] = useState<CafeBill | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<{
    method?: string;
    amount?: number;
    tendered?: number;
    change?: number;
    txnRef?: string;
  } | undefined>(undefined);

  const loadData = useCallback(async () => {
    try {
      const [billsData, settingsData, tablesData, ordersData] = await Promise.all([
        billService.getBills(businessId, undefined, effectiveBranchId).catch(() => []),
        settingsService.getSettings(businessId).catch(() => null),
        tableService.getTables(businessId, undefined, effectiveBranchId).catch(() => []),
        orderService.getOrders(businessId, undefined, undefined, effectiveBranchId).catch(() => []),
      ]);

      if (settingsData) setSettings(settingsData);

      const existingBills: CafeBill[] = Array.isArray(billsData) ? [...billsData] : [];
      const billOrderIdSet = new Set(existingBills.map((b) => String(b.orderId)));
      const billOrderNumSet = new Set(
        existingBills.map((b) => b.orderNumber?.toUpperCase()).filter(Boolean)
      );

      // Find all active orders not yet completed/paid
      const activeOrders = (ordersData || []).filter((ord: CafeOrder) => {
        const st = ord.status?.toUpperCase();
        return st !== 'PAID' && st !== 'COMPLETED' && st !== 'CANCELLED';
      });

      // Find all occupied or billing tables
      const occupiedTables = (tablesData || []).filter(
        (t: CafeTable) => t.status === 'OCCUPIED' || t.status === 'BILLING'
      );

      const invPrefix = settingsData?.invoicePrefix || settings?.invoicePrefix || 'INV';
      const syntheticBills: CafeBill[] = [];

      // 1. Process occupied tables so their bills always appear in pending
      for (const t of occupiedTables) {
        // Auto-reconcile check: if this table's order or bill is ALREADY settled/paid, free the table and skip!
        const isSettledInBills = existingBills.some(
          (b) =>
            b.status === 'PAID' &&
            ((t.currentOrderNumber && b.orderNumber && b.orderNumber.trim().toUpperCase() === t.currentOrderNumber.trim().toUpperCase()) ||
              (t.currentOrderId && String(b.orderId) === String(t.currentOrderId)) ||
              (b.tableNumber && b.tableNumber.trim().toUpperCase() === t.tableNumber.trim().toUpperCase()))
        );

        const isCompletedInOrders = (ordersData || []).some(
          (o: CafeOrder) =>
            (o.status === 'COMPLETED' || o.status === 'PAID' || o.status === 'CANCELLED') &&
            ((t.currentOrderNumber && o.orderNumber && o.orderNumber.trim().toUpperCase() === t.currentOrderNumber.trim().toUpperCase()) ||
              (t.currentOrderId && String(o.id) === String(t.currentOrderId)))
        );

        if (isSettledInBills || isCompletedInOrders) {
          tableService.freeTable(t.id).catch(() => null);
          continue;
        }

        // Find matching active order for this table
        const matchingOrder = activeOrders.find(
          (o) =>
            (t.currentOrderId && String(o.id) === String(t.currentOrderId)) ||
            (t.currentOrderNumber && o.orderNumber && o.orderNumber.trim().toUpperCase() === t.currentOrderNumber.trim().toUpperCase()) ||
            (o.tableId && String(o.tableId) === String(t.id)) ||
            (o.tableNumber && o.tableNumber.trim().toUpperCase() === t.tableNumber.trim().toUpperCase())
        );

        if (matchingOrder) {
          const existing = existingBills.find(
            (b) =>
              String(b.orderId) === String(matchingOrder.id) ||
              (b.orderNumber && matchingOrder.orderNumber && b.orderNumber.trim().toUpperCase() === matchingOrder.orderNumber.trim().toUpperCase()) ||
              (matchingOrder.billId && (String(b.id) === String(matchingOrder.billId) || b.billNumber === matchingOrder.billId))
          );

          if (existing) {
            if (!existing.tableNumber) existing.tableNumber = t.tableNumber;
            // If existing bill has 0 grandTotal, recalculate from items
            if ((existing.grandTotal || 0) <= 0) {
              const itemSum = (matchingOrder.items || existing.items || []).reduce(
                (acc, it) => acc + (Number(it.unitPrice || it.totalPrice || (it as any).price || 0) * (Number(it.quantity) || 1)),
                0
              );
              if (itemSum > 0) {
                const taxRate = settingsData?.taxRate || settings?.taxRate || 5;
                existing.subtotal = itemSum;
                existing.taxableAmount = itemSum;
                existing.gstRate = taxRate;
                existing.gstAmount = Number(((itemSum * taxRate) / 100).toFixed(2));
                existing.grandTotal = Number((existing.subtotal + existing.gstAmount).toFixed(2));
              }
            }
          } else {
            const itemSum = Array.isArray(matchingOrder.items) && matchingOrder.items.length > 0
              ? matchingOrder.items.reduce(
                  (acc, it) => acc + (Number(it.unitPrice || it.totalPrice || (it as any).price || 0) * (Number(it.quantity) || 1)),
                  0
                )
              : 0;
            const subtotal = matchingOrder.subtotal || itemSum || matchingOrder.totalAmount || 0;
            const taxRate = settingsData?.taxRate || settings?.taxRate || 5;
            const gstAmount = matchingOrder.taxAmount || Number(((subtotal * taxRate) / 100).toFixed(2));
            const grandTotal = matchingOrder.totalAmount && matchingOrder.totalAmount > 0
              ? matchingOrder.totalAmount
              : Number((subtotal + gstAmount).toFixed(2));

            // CRITICAL: A pending bill must have an actual amount! Never create a pending bill of 0!
            if (grandTotal > 0) {
              const resolvedBillNumber = matchingOrder.billId || `${invPrefix}-${matchingOrder.orderNumber ? matchingOrder.orderNumber.replace(/^ORD-/, '') : matchingOrder.id}`;

              syntheticBills.push({
                id: matchingOrder.billId || `pending_order_${matchingOrder.id}`,
                businessId,
                billNumber: resolvedBillNumber,
                orderId: matchingOrder.id,
                orderNumber: matchingOrder.orderNumber || `ORD-${matchingOrder.id}`,
                tableId: t.id,
                tableNumber: t.tableNumber,
                orderType: matchingOrder.orderType || 'DINE_IN',
                customerName: matchingOrder.customerName,
                customerPhone: matchingOrder.customerPhone,
                subtotal,
                taxableAmount: subtotal,
                gstRate: taxRate,
                gstAmount,
                serviceChargeRate: 0,
                serviceChargeAmount: 0,
                discountAmount: matchingOrder.discountAmount || 0,
                roundOff: 0,
                grandTotal,
                status: 'PENDING',
                createdAt: matchingOrder.createdAt || new Date().toISOString(),
                items: matchingOrder.items || [],
              });
              billOrderIdSet.add(String(matchingOrder.id));
            }
          }
        } else {
          // Table marked occupied/billing without separate active order record in activeOrders
          const existing = existingBills.find(
            (b) =>
              b.status !== 'PAID' &&
              ((b.tableNumber && b.tableNumber.trim().toUpperCase() === t.tableNumber.trim().toUpperCase()) ||
                (t.currentOrderId && String(b.orderId) === String(t.currentOrderId)) ||
                (t.currentOrderNumber && b.orderNumber && b.orderNumber.trim().toUpperCase() === t.currentOrderNumber.trim().toUpperCase()))
          );

          if (existing) {
            if (!existing.tableNumber) existing.tableNumber = t.tableNumber;
          } else {
            // Check if there is an order record anywhere in ordersData (even if status was completed/paid/cancelled)
            const anyOrder = (ordersData || []).find(
              (o: CafeOrder) =>
                (t.currentOrderId && String(o.id) === String(t.currentOrderId)) ||
                (t.currentOrderNumber && o.orderNumber && o.orderNumber.trim().toUpperCase() === t.currentOrderNumber.trim().toUpperCase()) ||
                (o.tableId && String(o.tableId) === String(t.id)) ||
                (o.tableNumber && o.tableNumber.trim().toUpperCase() === t.tableNumber.trim().toUpperCase())
            );

            if (!anyOrder || anyOrder.status === 'COMPLETED' || anyOrder.status === 'PAID' || anyOrder.status === 'CANCELLED') {
              // The table was left as OCCUPIED or BILLING without any active open order. Auto-free it!
              tableService.freeTable(t.id).catch(() => null);
              if (t.tableNumber) {
                tableService.freeTableByNumber(t.tableNumber, businessId).catch(() => null);
              }
            }
            // NEVER generate a synthetic bill with grandTotal = 0!
            // If there is no active order with items, there is NO pending bill.
          }
        }
      }

      // 2. Also check any other active takeaway/delivery orders without bills
      for (const ord of activeOrders) {
        if (!billOrderIdSet.has(String(ord.id)) && (!ord.orderNumber || !billOrderNumSet.has(ord.orderNumber.toUpperCase()))) {
          const itemSum = Array.isArray(ord.items) && ord.items.length > 0
            ? ord.items.reduce(
                (acc, it) => acc + (Number(it.unitPrice || it.totalPrice || (it as any).price || 0) * (Number(it.quantity) || 1)),
                0
              )
            : 0;
          const subtotal = ord.subtotal || itemSum || ord.totalAmount || 0;
          const taxRate = settingsData?.taxRate || settings?.taxRate || 5;
          const gstAmount = ord.taxAmount || Number(((subtotal * taxRate) / 100).toFixed(2));
          const grandTotal = ord.totalAmount && ord.totalAmount > 0
            ? ord.totalAmount
            : Number((subtotal + gstAmount).toFixed(2));

          // Only create pending bill if grandTotal > 0
          if (grandTotal > 0) {
            const resolvedBillNumber = ord.billId || `${invPrefix}-${ord.orderNumber ? ord.orderNumber.replace(/^ORD-/, '') : ord.id}`;

            syntheticBills.push({
              id: ord.billId || `pending_order_${ord.id}`,
              businessId,
              billNumber: resolvedBillNumber,
              orderId: ord.id,
              orderNumber: ord.orderNumber || `ORD-${ord.id}`,
              tableId: ord.tableId || null,
              tableNumber: ord.tableNumber || undefined,
              orderType: ord.orderType || 'TAKEAWAY',
              customerName: ord.customerName,
              customerPhone: ord.customerPhone,
              subtotal,
              taxableAmount: subtotal,
              gstRate: taxRate,
              gstAmount,
              serviceChargeRate: 0,
              serviceChargeAmount: 0,
              discountAmount: ord.discountAmount || 0,
              roundOff: 0,
              grandTotal,
              status: 'PENDING',
              createdAt: ord.createdAt || new Date().toISOString(),
              items: ord.items || [],
            });
          }
        }
      }

      const combinedBills = [...existingBills, ...syntheticBills];

      // DEDUPLICATION: Prevent duplicate payment receipt entries
      // For pending Dine-In bills on tables: keep only the latest/consolidated active bill per table
      const finalBillsMap = new Map<string, CafeBill>();
      const pendingTableMap = new Map<string, CafeBill>();

      for (const b of combinedBills) {
        const isPending = b.status !== 'PAID';
        if (isPending && b.orderType === 'DINE_IN' && b.tableNumber) {
          const tableKey = String(b.tableNumber).trim().toUpperCase();
          const existingPending = pendingTableMap.get(tableKey);
          if (!existingPending) {
            pendingTableMap.set(tableKey, b);
          } else {
            if ((b.grandTotal || 0) >= (existingPending.grandTotal || 0)) {
              pendingTableMap.set(tableKey, b);
            }
          }
        }
      }

      for (const b of combinedBills) {
        const isPending = b.status !== 'PAID';
        if (isPending && b.orderType === 'DINE_IN' && b.tableNumber) {
          const tableKey = String(b.tableNumber).trim().toUpperCase();
          const chosen = pendingTableMap.get(tableKey);
          if (chosen && chosen.id === b.id) {
            finalBillsMap.set(String(b.id), b);
          }
        } else {
          const uniqueKey = b.orderId ? `order_${b.orderId}` : String(b.id);
          if (!finalBillsMap.has(uniqueKey)) {
            finalBillsMap.set(uniqueKey, b);
          }
        }
      }

      setBills(Array.from(finalBillsMap.values()));
    } catch (e) {
      console.warn('Failed to load bills', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId]);

  useRealTimeSync(
    ['BILL_CREATED', 'BILL_UPDATED', 'ORDER_CREATED', 'ORDER_UPDATED', 'PAYMENT_RECORDED', 'TABLE_UPDATED', 'BRANCH_UPDATED'],
    () => {
      loadData();
    },
    [loadData]
  );

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3500);
    return () => clearInterval(interval);
  }, [loadData, token]);

  useFocusEffect(
    useCallback(() => {
      hasUserSelectedFilter.current = false;
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const unsub = addSettingsChangeListener((newCfg) => {
      setSettings(newCfg);
    });
    return unsub;
  }, []);

  const onRefresh = async () => {
    hasUserSelectedFilter.current = false;
    setRefreshing(true);
    toast.info('Refreshing payments & bills...');
    try {
      clearCafeApiCache(businessId);
      await loadData();
      toast.success('Payments & bills refreshed');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to refresh payments');
    } finally {
      setRefreshing(false);
    }
  };

  // Date Range Calculation for Filters & Exports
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
    if (dateFilter === 'Week') {
      const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000);
      return { start: startOfDay(sevenDaysAgo), end: endOfDay(now), label: 'Last 7 Days' };
    }
    if (dateFilter === 'Month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: startOfDay(firstDay), end: endOfDay(now), label: 'This Month' };
    }
    // Custom Range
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
  }, [dateFilter, customStartDate, customEndDate]);

  const isDateInRange = useCallback(
    (dateStr?: string | null, isPending = false): boolean => {
      // Pending / Unpaid bills MUST ALWAYS be visible on Today / Pending views so cashier can collect payment!
      if (isPending && (dateFilter === 'Today' || filterStatus === 'PENDING')) {
        return true;
      }
      if (!dateStr) return true;
      const t = new Date(dateStr).getTime();
      if (isNaN(t)) return true;
      return t >= filterRange.start && t <= filterRange.end;
    },
    [dateFilter, filterStatus, filterRange]
  );

  const dateFilteredBills = useMemo(() => {
    return bills.filter((b) => {
      const isPending = b.status !== 'PAID';
      if (isPending && (dateFilter === 'Today' || filterStatus === 'PENDING')) {
        return true;
      }
      return isDateInRange(b.createdAt, isPending);
    });
  }, [bills, dateFilter, filterStatus, isDateInRange]);

  // KPI Calculations based on active date range
  const metrics = useMemo(() => {
    const paidBills = dateFilteredBills.filter((b) => b.status === 'PAID');
    const totalCollected = paidBills.reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    const cashTotal = paidBills
      .filter((b) => b.paymentMethod?.toUpperCase().includes('CASH'))
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    const upiTotal = paidBills
      .filter((b) => b.paymentMethod?.toUpperCase().includes('UPI') || b.paymentMethod?.toUpperCase().includes('QR'))
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    const allPendingBills = bills.filter((b) => b.status !== 'PAID' && (b.grandTotal || 0) > 0);
    const pendingCount = (dateFilter === 'Today' || filterStatus === 'PENDING')
      ? allPendingBills.length
      : dateFilteredBills.filter((b) => b.status !== 'PAID' && (b.grandTotal || 0) > 0).length;
    const paidCount = paidBills.length;

    return { totalCollected, cashTotal, upiTotal, pendingCount, paidCount };
  }, [bills, dateFilteredBills, dateFilter, filterStatus]);

  // Auto-default: Fix pending bills as default if pending bills exist; if not pending then open all bills
  useEffect(() => {
    if (!loading) {
      if (metrics.pendingCount > 0) {
        if (!hasUserSelectedFilter.current) {
          setFilterStatus('PENDING');
        }
      } else {
        // If bills are NOT pending, open all bills
        if (!hasUserSelectedFilter.current || filterStatus === 'PENDING') {
          setFilterStatus('ALL');
        }
      }
    }
  }, [loading, metrics.pendingCount]);

  // Filtered Bills for List Display
  const filteredBills = useMemo(() => {
    return dateFilteredBills.filter((b) => {
      const isPaid = b.status === 'PAID';
      // In PENDING filter: only show pending bills that have a real pending amount (> 0)
      if (filterStatus === 'PENDING' && (isPaid || (b.grandTotal || 0) <= 0)) {
        return false;
      }
      const matchStatus =
        filterStatus === 'ALL' ||
        (filterStatus === 'PAID' && isPaid) ||
        (filterStatus === 'PENDING' && !isPaid);

      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        b.billNumber?.toLowerCase().includes(q) ||
        b.orderNumber?.toLowerCase().includes(q) ||
        (b.tableNumber && String(b.tableNumber).toLowerCase().includes(q));

      return matchStatus && matchSearch;
    });
  }, [dateFilteredBills, filterStatus, searchQuery]);

  // Custom Date Presets
  const handleApplyPresetDays = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    const sStr = start.toISOString().split('T')[0];
    const eStr = end.toISOString().split('T')[0];
    setTempStartDate(sStr);
    setTempEndDate(eStr);
    setCustomStartDate(sStr);
    setCustomEndDate(eStr);
    setDateFilter('Custom Range');
    setCustomDateModalVisible(false);
    setDateDropdownOpen(false);
  };

  const handleApplyCustomDates = () => {
    const s = tempStartDate.trim();
    const e = tempEndDate.trim();
    if (!s || !e) {
      Alert.alert('Required', 'Please enter both starting date and ending date (YYYY-MM-DD)');
      return;
    }
    setCustomStartDate(s);
    setCustomEndDate(e);
    setDateFilter('Custom Range');
    setCustomDateModalVisible(false);
    setDateDropdownOpen(false);
  };

  // Report HTML generator for PDF download
  const generatePaymentReportHtml = () => {
    const cafeName = settings?.restaurantName || 'CAFE MANAGEMENT';
    const address = settings?.address ? `${settings.address}, ${settings.city || ''}` : '';
    const phone = settings?.phone || '';
    const gstin = settings?.gstin || '';
    const rangeLabel = dateFilter === 'Custom Range' ? filterRange.label : dateFilter;
    const recordsToExport = dateFilteredBills.filter((b) => {
      if (downloadScope === 'PAID') return b.status === 'PAID';
      if (downloadScope === 'PENDING') return b.status !== 'PAID';
      return true;
    });

    const rowsHtml = recordsToExport
      .map((b, idx) => {
        const isPaid = b.status === 'PAID';
        const dateStr = b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '-';
        const timeStr = b.createdAt ? new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
        const orderInfo = b.orderNumber || (b.orderId ? `#${b.orderId}` : '-');
        const tableOrType = b.tableNumber ? `Tbl ${b.tableNumber}` : b.orderType || 'DINE_IN';
        const method = b.paymentMethod || (isPaid ? 'PAID' : 'PENDING');
        const statusColor = isPaid ? '#166534' : '#991B1B';
        const statusBg = isPaid ? '#DCFCE7' : '#FEE2E2';

        return `
          <tr style="border-bottom: 1px solid #E2E8F0;">
            <td style="padding: 8px 6px; font-size: 11px; text-align: center;">${idx + 1}</td>
            <td style="padding: 8px 6px; font-size: 11px; font-weight: 700; color: #1E293B;">${b.billNumber || b.id || `INV-${idx + 1}`}</td>
            <td style="padding: 8px 6px; font-size: 11px; color: #475569;">${orderInfo}</td>
            <td style="padding: 8px 6px; font-size: 11px; color: #475569;">${tableOrType}</td>
            <td style="padding: 8px 6px; font-size: 11px; color: #64748B;">${dateStr} ${timeStr}</td>
            <td style="padding: 8px 6px; font-size: 11px; color: #475569;">${method}</td>
            <td style="padding: 8px 6px; font-size: 10px; text-align: center;">
              <span style="background-color: ${statusBg}; color: ${statusColor}; padding: 3px 6px; border-radius: 4px; font-weight: 700;">
                ${isPaid ? 'PAID' : 'PENDING'}
              </span>
            </td>
            <td style="padding: 8px 6px; font-size: 11px; font-weight: 800; text-align: right; color: #0F172A;">₹${Math.round(b.grandTotal || 0).toLocaleString()}</td>
          </tr>
        `;
      })
      .join('');

    const totalAmt = recordsToExport.reduce((sum, b) => sum + (b.grandTotal || 0), 0);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Payment Records - ${rangeLabel}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 20px; color: #1E293B; background: #FFF; }
          .header { text-align: center; border-bottom: 2px solid #8C5B3D; padding-bottom: 12px; margin-bottom: 16px; }
          .cafe-title { font-size: 20px; font-weight: 900; color: #8C5B3D; text-transform: uppercase; margin: 0; }
          .cafe-sub { font-size: 11px; color: #64748B; margin-top: 2px; }
          .badge-row { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 12px; background: #F8FAFC; padding: 10px; border-radius: 6px; border: 1px solid #E2E8F0; }
          .summary-grid { display: flex; gap: 8px; margin-bottom: 16px; }
          .summary-card { flex: 1; background: #F1F5F9; padding: 10px; border-radius: 6px; text-align: center; }
          .summary-val { font-size: 15px; font-weight: 800; color: #0F172A; margin-top: 3px; }
          .summary-lbl { font-size: 10px; text-transform: uppercase; color: #64748B; font-weight: 700; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th { background: #8C5B3D; color: #FFF; font-size: 11px; font-weight: 700; padding: 8px 6px; text-align: left; }
          th.right, td.right { text-align: right; }
          th.center, td.center { text-align: center; }
          .footer { margin-top: 24px; font-size: 10px; color: #94A3B8; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 8px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="cafe-title">${cafeName}</h1>
          <div class="cafe-sub">${address ? address + ' • ' : ''}${phone ? 'Phone: ' + phone : ''}</div>
          ${gstin ? `<div class="cafe-sub"><strong>GSTIN:</strong> ${gstin}</div>` : ''}
          <div style="font-size: 13px; font-weight: 700; color: #1E293B; margin-top: 8px;">PAYMENT RECORDS REPORT</div>
        </div>

        <div class="badge-row">
          <div><strong>Date Range:</strong> ${rangeLabel}</div>
          <div><strong>Scope:</strong> ${downloadScope === 'ALL' ? 'All Records (Paid + Pending)' : downloadScope === 'PAID' ? 'Paid Bills Only' : 'Pending Bills Only'}</div>
          <div><strong>Generated:</strong> ${new Date().toLocaleString('en-IN')}</div>
        </div>

        <div class="summary-grid">
          <div class="summary-card">
            <div class="summary-lbl">Collected</div>
            <div class="summary-val" style="color: #166534;">₹${Math.round(metrics.totalCollected).toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-lbl">Cash Total</div>
            <div class="summary-val">₹${Math.round(metrics.cashTotal).toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-lbl">UPI Total</div>
            <div class="summary-val">₹${Math.round(metrics.upiTotal).toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-lbl">Pending Bills</div>
            <div class="summary-val" style="color: #DC2626;">${metrics.pendingCount}</div>
          </div>
          <div class="summary-card">
            <div class="summary-lbl">Total Records</div>
            <div class="summary-val">${recordsToExport.length}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th class="center" style="width: 25px;">#</th>
              <th>Bill Number</th>
              <th>Order #</th>
              <th>Table/Type</th>
              <th>Date & Time</th>
              <th>Payment Mode</th>
              <th class="center">Status</th>
              <th class="right">Grand Total</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="8" style="text-align: center; padding: 20px; color: #94A3B8;">No records found for this period.</td></tr>'}
          </tbody>
          <tfoot>
            <tr style="background: #F8FAFC; border-top: 2px solid #CBD5E1;">
              <td colspan="7" style="padding: 10px 6px; font-weight: 800; text-align: right; font-size: 12px;">Total Sum (${recordsToExport.length} Bills):</td>
              <td style="padding: 10px 6px; font-weight: 900; text-align: right; font-size: 13px; color: #8C5B3D;">₹${Math.round(totalAmt).toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>

        <div class="footer">
          Generated automatically by Cafe Management System • Strictly Confidential
        </div>
      </body>
      </html>
    `;
  };

  // CSV generator for Download
  const generatePaymentReportCsv = () => {
    const recordsToExport = dateFilteredBills.filter((b) => {
      if (downloadScope === 'PAID') return b.status === 'PAID';
      if (downloadScope === 'PENDING') return b.status !== 'PAID';
      return true;
    });

    let csv = `Bill Number,Order Number,Table,Order Type,Date,Time,Payment Method,Status,Subtotal,GST Amount,Grand Total\n`;
    for (const b of recordsToExport) {
      const isPaid = b.status === 'PAID';
      const dt = b.createdAt ? new Date(b.createdAt) : new Date();
      const datePart = dt.toISOString().split('T')[0];
      const timePart = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const tablePart = b.tableNumber ? `Table ${b.tableNumber}` : 'N/A';
      const row = [
        `"${b.billNumber || b.id}"`,
        `"${b.orderNumber || ''}"`,
        `"${tablePart}"`,
        `"${b.orderType || 'DINE_IN'}"`,
        `"${datePart}"`,
        `"${timePart}"`,
        `"${b.paymentMethod || (isPaid ? 'PAID' : 'PENDING')}"`,
        `"${isPaid ? 'PAID' : 'PENDING'}"`,
        b.subtotal || 0,
        b.gstAmount || 0,
        b.grandTotal || 0,
      ].join(',');
      csv += row + '\n';
    }
    return csv;
  };

  // Download PDF Action Handler
  const handleDownloadPdf = async () => {
    try {
      setDownloadModalVisible(false);
      setIsGeneratingPdf(true);
      await new Promise((r) => setTimeout(r, 200));

      const html = generatePaymentReportHtml();
      const cleanRange = filterRange.label.replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `Cafe_Payment_Records_${cleanRange}`;

      if (Platform.OS === 'web') {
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
          const blob = new Blob([html], { type: 'text/html' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${fileName}.html`;
          a.click();
          URL.revokeObjectURL(url);
          toast.success('Report downloaded');
        }
      } else {
        await Print.printAsync({ html });
        toast.info('Select "Save as PDF" in print preview');
      }
    } catch (err: any) {
      if (err?.message?.includes?.('cancel') || err?.message?.includes?.('dismissed')) return;
      Alert.alert('Download Error', err?.message || 'Could not generate PDF report');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Download CSV Action Handler
  const handleDownloadCsv = async () => {
    try {
      setDownloadModalVisible(false);
      await new Promise((r) => setTimeout(r, 200));

      const csvContent = generatePaymentReportCsv();
      const cleanRange = filterRange.label.replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `Cafe_Payment_Records_${cleanRange}.csv`;

      if (Platform.OS === 'web') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('CSV dataset downloaded');
      } else {
        await Share.share({
          message: csvContent,
          title: fileName,
        });
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Could not export CSV');
    }
  };

  // Handle Settle Click
  const handleOpenSettle = (bill: CafeBill) => {
    setSelectedBillToPay(bill);
  };

  const handleSettlementSuccess = (settledBill: CafeBill, payInfo: any) => {
    setSelectedBillToPay(null);
    setPaymentInfo(payInfo);

    // 1. Immediately optimistically update bills state in React for instant 0ms UI reflection
    setBills((prevBills) =>
      prevBills.map((b) =>
        b.id === settledBill.id ||
        (settledBill.billNumber && b.billNumber === settledBill.billNumber) ||
        (settledBill.orderNumber && b.orderNumber === settledBill.orderNumber)
          ? { ...b, ...settledBill, status: 'PAID' as const, paidAt: new Date().toISOString() }
          : b
      )
    );

    // Ensure the table status is freed across memory and backend immediately
    if (settledBill.tableId) {
      tableService.freeTable(settledBill.tableId).catch(() => null);
    }
    if (settledBill.tableNumber) {
      tableService.freeTableByNumber(settledBill.tableNumber, businessId).catch(() => null);
    }

    // Also match any table in instant memory cache by order reference
    try {
      const instant = tableService.getInstantTables(businessId);
      const matchingTbl = instant.find(
        (t) =>
          (settledBill.orderNumber && t.currentOrderNumber === settledBill.orderNumber) ||
          (settledBill.orderId && Number(t.currentOrderId) === Number(settledBill.orderId)) ||
          (settledBill.tableNumber && t.tableNumber === settledBill.tableNumber)
      );
      if (matchingTbl) {
        tableService.freeTable(matchingTbl.id).catch(() => null);
        if (matchingTbl.tableNumber) {
          tableService.freeTableByNumber(matchingTbl.tableNumber, businessId).catch(() => null);
        }
      }
    } catch (e) {}

    // Automatically switch to ALL tab after settlement
    if (filterStatus === 'PENDING') {
      setFilterStatus('ALL');
    }

    loadData();

    // Check if receipt modal should be shown after settling bill
    const shouldShowReceipt = settings?.showReceiptOnPayment ?? true;
    if (shouldShowReceipt) {
      setReceiptBill(settledBill);
    } else {
      setReceiptBill(null);
      toast.saved(`Bill ${settledBill.billNumber || settledBill.orderNumber || ''} settled successfully`);
    }
  };

  const handleViewReceipt = (bill: CafeBill) => {
    setReceiptBill(bill);
    setPaymentInfo({
      method: bill.paymentMethod || 'CASH',
      amount: bill.grandTotal,
    });
  };

  return (
    <View style={styles.container}>
      <CafeHeader
<<<<<<< HEAD
        title={tr('Payments')}
        subtitle={`${tr('Total')}: ₹${Math.round(metrics.totalCollected).toLocaleString()} • ${metrics.pendingCount} ${tr('Pending')}`}
=======
        title="Billing & Payments"
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
        showPaymentBtn={false}
        rightAction={
          <View style={styles.headerRightActions}>
            <TouchableOpacity
              onPress={() => setDownloadModalVisible(true)}
              style={styles.headerBtn}
              activeOpacity={0.7}
              accessibilityLabel={tr('Export')}
            >
              <Feather name="download" size={17} color={COLORS.primary} />
            </TouchableOpacity>
            <CafeRefreshButton
              refreshing={refreshing}
              onRefresh={onRefresh}
              accessibilityLabel="Refresh Payments & Bills"
            />
          </View>
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* KPI Stats Bar */}
        <View style={styles.kpiBar}>
          <View style={styles.kpiCard}>
<<<<<<< HEAD
            <Text style={styles.kpiLabel}>{tr('Total')}</Text>
            <Text style={styles.kpiValue}>₹{Math.round(metrics.totalCollected)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{tr('Cash')}</Text>
            <Text style={[styles.kpiValue, { color: COLORS.success }]}>₹{Math.round(metrics.cashTotal)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{tr('UPI')}</Text>
=======
            <Text style={styles.kpiLabel}>Collected</Text>
            <Text style={styles.kpiValue}>₹{Math.round(metrics.totalCollected)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Cash</Text>
            <Text style={[styles.kpiValue, { color: COLORS.success }]}>₹{Math.round(metrics.cashTotal)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>UPI</Text>
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
            <Text style={[styles.kpiValue, { color: COLORS.info }]}>₹{Math.round(metrics.upiTotal)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{tr('Pending')}</Text>
            <Text style={[styles.kpiValue, { color: COLORS.error }]}>{metrics.pendingCount}</Text>
          </View>
        </View>

        {/* Filter Controls Bar: Period / Date Filter (Left) & Status (Right) */}
        <View style={styles.filterControlsBar}>
          {/* Date Filter Dropdown Trigger */}
          <TouchableOpacity
            style={styles.dateDropdownTrigger}
            onPress={() => setDateDropdownOpen(true)}
            activeOpacity={0.8}
          >
            <View style={styles.dropdownIconCircle}>
              <Feather
                name={
                  dateFilter === 'Today'
                    ? 'clock'
                    : dateFilter === 'Week'
                    ? 'calendar'
                    : dateFilter === 'Month'
                    ? 'archive'
                    : 'edit-3'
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
            <Feather name="chevron-down" size={14} color={COLORS.textSecondary} />
          </TouchableOpacity>

          {/* Status Filter Dropdown Trigger */}
          <TouchableOpacity
            style={[
              styles.statusDropdownTrigger,
              filterStatus !== 'ALL' && styles.dropdownTriggerActive,
            ]}
            onPress={() => setFilterDropdownOpen(true)}
            activeOpacity={0.8}
          >
            <View style={styles.dropdownIconCircle}>
              {filterStatus === 'PENDING' && (
                <View style={[styles.statusDot, { backgroundColor: COLORS.error }]} />
              )}
              {filterStatus === 'PAID' && (
                <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
              )}
              {filterStatus === 'ALL' && (
                <Feather name="filter" size={13} color={COLORS.primary} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.dropdownTriggerSublabel}>{tr('Status')}</Text>
              <Text
                style={[
                  styles.dropdownTriggerValue,
                  filterStatus !== 'ALL' && { color: COLORS.primary },
                ]}
                numberOfLines={1}
              >
                {filterStatus === 'ALL' ? tr('All') : filterStatus === 'PENDING' ? tr('Pending') : tr('Paid')}
              </Text>
            </View>
            <Feather
              name="chevron-down"
              size={14}
              color={filterStatus !== 'ALL' ? COLORS.primary : COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Full-width Search Bar Row */}
        <View style={styles.searchBarWrap}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={COLORS.textPlaceholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Bill #, Order #, Table..."
              placeholderTextColor={COLORS.textPlaceholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Feather name="x" size={15} color={COLORS.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

      {/* Bills List */}
      {loading && !refreshing ? (
        <PaymentsSkeleton />
      ) : (
        <FlatList
          data={filteredBills}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="file-text" size={44} color={COLORS.textPlaceholder} />
              <Text style={styles.emptyTitle}>
                {filterStatus === 'PENDING' ? 'No Pending Bills' : 'No Bills Found'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {filterStatus === 'PENDING'
                  ? 'All bills are settled! Tap below to view all bills.'
                  : 'No matching billing records.'}
              </Text>
              {filterStatus !== 'ALL' && (
                <TouchableOpacity
                  style={{
                    marginTop: SPACING.md,
                    paddingVertical: 9,
                    paddingHorizontal: 18,
                    backgroundColor: COLORS.primary,
                    borderRadius: RADIUS.md,
                  }}
                  onPress={() => {
                    hasUserSelectedFilter.current = true;
                    setFilterStatus('ALL');
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                    View All Bills
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item, index }) => {
            const isPaid = item.status === 'PAID';

            return (
              <GsapAnimatedItem index={index}>
                <View style={[styles.billCard, SHADOWS.card]}>
                  <View style={styles.billCardHeader}>
                    <View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.billNumber}>{item.billNumber || item.id || `INV-${item.orderId || index + 1}`}</Text>
                        <View
                          style={[
                            styles.statusBadge,
                            { backgroundColor: isPaid ? COLORS.successBg : COLORS.warningBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBadgeText,
                              { color: isPaid ? COLORS.success : COLORS.warning },
                            ]}
                          >
                            {isPaid ? 'PAID' : 'PENDING'}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.billMeta}>
                        Order: {item.orderNumber} •{' '}
                        {item.tableNumber ? `Table ${item.tableNumber}` : item.orderType || 'Order'} •{' '}
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.billGrandTotal}>₹{Math.round(item.grandTotal)}</Text>
                      {item.gstAmount ? (
                        <Text style={styles.billTaxSub}>Incl. GST: ₹{Math.round(item.gstAmount)}</Text>
                      ) : null}
                    </View>
                  </View>

                  {/* Actions Row */}
                  <View style={styles.billActionRow}>
                    <GsapPressable
                      style={styles.btnSecondary}
                      onPress={() => handleViewReceipt(item)}
                    >
                      <Feather name="printer" size={15} color={COLORS.textSecondary} />
                      <Text style={styles.btnSecondaryText}>View Receipt</Text>
                    </GsapPressable>

                    {!isPaid ? (
                      <GsapPressable
                        style={styles.btnSettle}
                        onPress={() => handleOpenSettle(item)}
                      >
                        <Feather name="credit-card" size={15} color={COLORS.textOnPrimary} />
                        <Text style={styles.btnSettleText}>Collect Payment</Text>
                      </GsapPressable>
                    ) : (
                      <View style={styles.paidMethodBadge}>
                        <Feather
                          name={
                            item.paymentMethod?.toUpperCase().includes('UPI') || item.paymentMethod?.toUpperCase().includes('QR')
                              ? 'smartphone'
                              : item.paymentMethod?.toUpperCase().includes('CASH')
                              ? 'dollar-sign'
                              : item.paymentMethod?.toUpperCase().includes('CARD')
                              ? 'credit-card'
                              : item.paymentMethod?.toUpperCase().includes('WALLET')
                              ? 'briefcase'
                              : item.paymentMethod?.toUpperCase().includes('DUE')
                              ? 'clock'
                              : 'tag'
                          }
                          size={13}
                          color={COLORS.success}
                        />
                        <Text style={styles.paidMethodText}>{item.paymentMethod || 'PAID'}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </GsapAnimatedItem>
            );
          }}
        />
      )}
      </GsapScreenWrapper>

      {/* Settle Bill Modal */}
      {selectedBillToPay ? (
        <SettleBillModal
          visible={!!selectedBillToPay}
          bill={selectedBillToPay}
          settings={settings}
          businessId={businessId}
          onClose={() => setSelectedBillToPay(null)}
          onSuccess={handleSettlementSuccess}
        />
      ) : null}

      {/* Official Thermal Receipt & Tax Invoice Modal */}
      {receiptBill ? (
        <ThermalReceiptModal
          visible={!!receiptBill}
          bill={receiptBill}
          settings={settings}
          paymentInfo={paymentInfo}
          onClose={() => setReceiptBill(null)}
        />
      ) : null}

      {/* Filter Status Dropdown Modal */}
      <Modal
        visible={filterDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.dropdownModalBackdrop}
          activeOpacity={1}
          onPress={() => setFilterDropdownOpen(false)}
        >
          <View style={styles.dropdownPopoverCard}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>Filter Bills</Text>
              <TouchableOpacity onPress={() => setFilterDropdownOpen(false)}>
                <Feather name="x" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Option: ALL */}
            <TouchableOpacity
              style={[
                styles.dropdownItem,
                filterStatus === 'ALL' && styles.dropdownItemActive,
              ]}
              onPress={() => {
                hasUserSelectedFilter.current = true;
                setFilterStatus('ALL');
                setFilterDropdownOpen(false);
              }}
              activeOpacity={0.75}
            >
              <View style={styles.dropdownItemLeft}>
                <View
                  style={[
                    styles.dropdownItemIconWrap,
                    filterStatus === 'ALL' && { backgroundColor: COLORS.primary },
                  ]}
                >
                  <Feather
                    name="layers"
                    size={13}
                    color={filterStatus === 'ALL' ? '#FFFFFF' : COLORS.textSecondary}
                  />
                </View>
                <Text
                  style={[
                    styles.dropdownItemText,
                    filterStatus === 'ALL' && styles.dropdownItemTextActive,
                  ]}
                >All Bills</Text>
              </View>

              <View style={styles.dropdownItemRight}>
                <View style={styles.dropdownCountBadge}>
                  <Text style={styles.dropdownCountText}>{bills.length}</Text>
                </View>
                {filterStatus === 'ALL' && (
                  <Feather name="check" size={16} color={COLORS.primary} />
                )}
              </View>
            </TouchableOpacity>

            {/* Option: PENDING */}
            <TouchableOpacity
              style={[
                styles.dropdownItem,
                filterStatus === 'PENDING' && styles.dropdownItemActive,
              ]}
              onPress={() => {
                hasUserSelectedFilter.current = true;
                setFilterStatus('PENDING');
                setFilterDropdownOpen(false);
              }}
              activeOpacity={0.75}
            >
              <View style={styles.dropdownItemLeft}>
                <View style={[styles.dropdownItemIconWrap, { backgroundColor: '#FDF0EE' }]}>
                  <View style={[styles.statusDot, { backgroundColor: COLORS.error }]} />
                </View>
                <Text
                  style={[
                    styles.dropdownItemText,
                    filterStatus === 'PENDING' && styles.dropdownItemTextActive,
                  ]}
                >Pending Bills</Text>
              </View>

              <View style={styles.dropdownItemRight}>
                <View style={[styles.dropdownCountBadge, { backgroundColor: '#FDF0EE' }]}>
                  <Text style={[styles.dropdownCountText, { color: COLORS.error }]}>
                    {metrics.pendingCount}
                  </Text>
                </View>
                {filterStatus === 'PENDING' && (
                  <Feather name="check" size={16} color={COLORS.primary} />
                )}
              </View>
            </TouchableOpacity>

            {/* Option: PAID */}
            <TouchableOpacity
              style={[
                styles.dropdownItem,
                filterStatus === 'PAID' && styles.dropdownItemActive,
              ]}
              onPress={() => {
                hasUserSelectedFilter.current = true;
                setFilterStatus('PAID');
                setFilterDropdownOpen(false);
              }}
              activeOpacity={0.75}
            >
              <View style={styles.dropdownItemLeft}>
                <View style={[styles.dropdownItemIconWrap, { backgroundColor: '#EDF5EE' }]}>
                  <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
                </View>
                <Text
                  style={[
                    styles.dropdownItemText,
                    filterStatus === 'PAID' && styles.dropdownItemTextActive,
                  ]}
                >Paid Bills</Text>
              </View>

              <View style={styles.dropdownItemRight}>
                <View style={[styles.dropdownCountBadge, { backgroundColor: '#EDF5EE' }]}>
                  <Text style={[styles.dropdownCountText, { color: COLORS.success }]}>
                    {metrics.paidCount}
                  </Text>
                </View>
                {filterStatus === 'PAID' && (
                  <Feather name="check" size={16} color={COLORS.primary} />
                )}
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Date Filter Dropdown Modal */}
      <Modal
        visible={dateDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDateDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.dropdownModalBackdropLeft}
          activeOpacity={1}
          onPress={() => setDateDropdownOpen(false)}
        >
          <View style={styles.dropdownPopoverCard}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderTitle}>Select Date Range</Text>
              <TouchableOpacity onPress={() => setDateDropdownOpen(false)}>
                <Feather name="x" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {DATE_FILTER_OPTIONS.map((opt) => {
              const isActive = dateFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.dropdownItem, isActive && styles.dropdownItemActive]}
                  onPress={() => {
                    if (opt.key === 'Custom Range') {
                      setDateDropdownOpen(false);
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
                        isActive && { backgroundColor: COLORS.primary },
                      ]}
                    >
                      <Feather
                        name={opt.icon}
                        size={13}
                        color={isActive ? '#FFFFFF' : COLORS.textSecondary}
                      />
                    </View>
                    <View>
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isActive && styles.dropdownItemTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                      <Text style={styles.dropdownItemSub}>{opt.subtitle}</Text>
                    </View>
                  </View>

                  {isActive && <Feather name="check" size={16} color={COLORS.primary} />}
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
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setCustomDateModalVisible(false)}
        >
          <View style={styles.customDateCard} onStartShouldSetResponder={() => true}>
            <View style={styles.customDateHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.customDateTitle}>Select Custom Date Range</Text>
                <Text style={styles.customDateSubtitle}>Filter billing records between starting and ending dates</Text>
              </View>
              <TouchableOpacity onPress={() => setCustomDateModalVisible(false)} style={styles.closeBtn}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Quick Presets */}
            <Text style={styles.customDateSectionTitle}>Quick Presets</Text>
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

            {/* Inputs for Starting Date & Ending Date */}
            <View style={styles.customDateInputsRow}>
              <View style={styles.customDateFieldWrap}>
                <Text style={styles.inputLabel}>Starting Date</Text>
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
                <Text style={styles.inputLabel}>Ending Date</Text>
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
                style={styles.btnSecondary}
                onPress={() => setCustomDateModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnSettle}
                onPress={handleApplyCustomDates}
                activeOpacity={0.8}
              >
                <Feather name="check" size={15} color="#FFFFFF" />
                <Text style={styles.btnSettleText}>Apply Date Range</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Download Payment Records Modal */}
      <Modal
        visible={downloadModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDownloadModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setDownloadModalVisible(false)}
        >
          <View style={styles.downloadModalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.downloadHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <View style={styles.downloadIconWrap}>
                  <Feather name="download" size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.downloadTitle}>Download Payment Records</Text>
                  <Text style={styles.downloadSubtitle}>Export records for: {filterRange.label}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setDownloadModalVisible(false)} style={styles.closeBtn}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Scope Selection */}
            <Text style={styles.downloadSectionLabel}>Select Record Scope:</Text>
            <View style={styles.scopeTabsRow}>
              {[
                { key: 'ALL', label: 'All Records', count: dateFilteredBills.length },
                { key: 'PAID', label: 'Paid Bills', count: metrics.paidCount },
                { key: 'PENDING', label: 'Pending Bills', count: metrics.pendingCount },
              ].map((scope) => (
                <TouchableOpacity
                  key={scope.key}
                  style={[
                    styles.scopeTabBtn,
                    downloadScope === scope.key && styles.scopeTabBtnActive,
                  ]}
                  onPress={() => setDownloadScope(scope.key as any)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.scopeTabText,
                      downloadScope === scope.key && styles.scopeTabTextActive,
                    ]}
                  >
                    {scope.label} ({scope.count})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Summary preview */}
            <View style={styles.downloadSummaryCard}>
              <View style={styles.downloadSummaryRow}>
                <Text style={styles.downloadSummaryLabel}>Selected Date Range:</Text>
                <Text style={styles.downloadSummaryVal}>{dateFilter === 'Custom Range' ? filterRange.label : dateFilter}</Text>
              </View>
              <View style={styles.downloadSummaryRow}>
                <Text style={styles.downloadSummaryLabel}>Records to Include:</Text>
                <Text style={styles.downloadSummaryVal}>
                  {downloadScope === 'ALL'
                    ? `All ${dateFilteredBills.length} Records`
                    : downloadScope === 'PAID'
                    ? `${metrics.paidCount} Paid Bills`
                    : `${metrics.pendingCount} Pending Bills`}
                </Text>
              </View>
              <View style={styles.downloadSummaryRow}>
                <Text style={styles.downloadSummaryLabel}>Collected Total:</Text>
                <Text style={[styles.downloadSummaryVal, { color: COLORS.success }]}>
                  ₹{Math.round(metrics.totalCollected).toLocaleString()}
                </Text>
              </View>
            </View>

            {/* Download Buttons */}
            <View style={styles.downloadActionGroup}>
              <TouchableOpacity
                style={styles.downloadPrimaryBtn}
                onPress={handleDownloadPdf}
                disabled={isGeneratingPdf}
                activeOpacity={0.8}
              >
                {isGeneratingPdf ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="file-text" size={17} color="#FFFFFF" />
                    <Text style={styles.downloadPrimaryBtnText}>Download PDF Report</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.downloadSecondaryBtn}
                onPress={handleDownloadCsv}
                activeOpacity={0.8}
              >
                <Feather name="grid" size={17} color={COLORS.primary} />
                <Text style={styles.downloadSecondaryBtnText}>Export Excel / CSV</Text>
              </TouchableOpacity>
            </View>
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
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  filterControlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.md,
    paddingTop: 10,
    paddingBottom: 4,
    backgroundColor: COLORS.surface,
  },
  dateDropdownTrigger: {
    flex: 1,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  statusDropdownTrigger: {
    flex: 1,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  dropdownIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTriggerSublabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  dropdownTriggerValue: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  dropdownItemSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  dropdownModalBackdropLeft: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingTop: Platform.OS === 'ios' ? 175 : 155,
    paddingLeft: SPACING.md,
  },
  customDateCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  customDateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  customDateTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  customDateSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  customDateSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  customDatePresetsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.md,
  },
  customDatePresetBtn: {
    flex: 1,
    backgroundColor: COLORS.subtle,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  customDatePresetText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  customDateInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.lg,
  },
  customDateFieldWrap: {
    flex: 1,
  },
  customDateArrowCol: {
    paddingTop: 16,
  },
  customDateInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    height: 40,
  },
  customDateTextInput: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  customDateActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  downloadModalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  downloadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  downloadIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  downloadSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  downloadSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  scopeTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.md,
  },
  scopeTabBtn: {
    flex: 1,
    paddingVertical: 8,
    backgroundColor: COLORS.canvas,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  scopeTabBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.subtle,
  },
  scopeTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  scopeTabTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  downloadSummaryCard: {
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  downloadSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  downloadSummaryLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  downloadSummaryVal: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  downloadActionGroup: {
    gap: 8,
  },
  downloadPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  downloadPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  downloadSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  downloadSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  refreshBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  kpiBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.subtle,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  kpiValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  searchBarWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
  },
  dropdownTrigger: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  dropdownTriggerActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.subtle,
  },
  dropdownTriggerText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dropdownTriggerTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dropdownModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'ios' ? 175 : 155,
    paddingRight: SPACING.md,
  },
  dropdownPopoverCard: {
    width: 235,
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
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
  },
  dropdownItemActive: {
    backgroundColor: COLORS.subtle,
  },
  dropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dropdownItemIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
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
  dropdownCountBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  dropdownCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 110,
  },
  billCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  billCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    paddingBottom: SPACING.sm,
  },
  billNumber: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  billMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  billGrandTotal: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  billTaxSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  billActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
  },
  btnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
  },
  btnSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  btnSettle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
  },
  btnSettleText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  paidMethodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  paidMethodText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.success,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  /* Settle Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  settleModal: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  settleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  settleTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  settleSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  settleAmountBox: {
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.md,
  },
  settleAmountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  settleAmountVal: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  methodTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.md,
  },
  methodBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
  },
  methodBtnActive: {
    backgroundColor: COLORS.primary,
  },
  methodText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  methodTextActive: {
    color: COLORS.textOnPrimary,
  },
  cashBox: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  cashInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
  },
  quickTenderRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  quickTenderBtn: {
    flex: 1,
    backgroundColor: COLORS.subtle,
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  quickTenderText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  changeReturnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  changeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  changeVal: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.success,
  },
  upiBox: {
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  upiText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  upiVpa: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.info,
    marginTop: 4,
  },
  btnConfirmSettle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xs,
  },
  btnConfirmSettleText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  /* Receipt Slip Styling */
  receiptPaper: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFDF9',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: '#E6D7C8',
    ...SHADOWS.card,
  },
  receiptCafeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 4,
  },
  receiptSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dashedDivider: {
    width: '100%',
    borderStyle: 'dashed',
    borderBottomWidth: 1,
    borderBottomColor: '#B09A87',
    marginVertical: 8,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  receiptLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  receiptVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  receiptModalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  btnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  btnPrimaryText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
});

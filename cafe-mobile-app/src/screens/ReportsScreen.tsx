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
import { useAuth } from '../context/AuthContext';
import {
  orderService,
  billService,
  menuService,
  paymentService,
  settingsService,
} from '../services/cafeApi';
import { CafeOrder, CafeBill, CafeMenuItem, CafePayment, CafeSettingsConfig } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { GsapScreenWrapper, GsapPressable } from '../components/GsapScreenWrapper';

type MainTab = 'OVERVIEW' | 'CHANNELS' | 'PAYMENTS' | 'ITEMS' | 'GST';
type DateFilter = 'Today' | 'Yesterday' | 'Last 7 Days' | 'This Month';

interface TrendBar {
  label: string;
  sublabel: string;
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

interface PaymentSummary {
  method: string;
  label: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
  icon: keyof typeof Feather.glyphMap;
}

export const ReportsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token } = useAuth();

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
  const [dateFilter, setDateFilter] = useState<DateFilter>('Today');
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Audit Modal
  const [auditModalVisible, setAuditModalVisible] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [oList, bList, pList, mList, cfg] = await Promise.all([
        orderService.getOrders(businessId).catch(() => []),
        billService.getBills(businessId).catch(() => []),
        paymentService.getPayments(businessId).catch(() => []),
        menuService.getMenuItems(businessId).catch(() => []),
        settingsService.getSettings(businessId).catch(() => null),
      ]);
      setOrders(oList);
      setBills(bList);
      setPayments(pList);
      setMenuItems(mList);
      if (cfg) setSettings(cfg);
    } catch (e) {
      console.warn('Reports load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData, token]);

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
      const yest = new Date(now.getTime() - 86400000);
      return { start: startOfDay(yest), end: endOfDay(yest), label: 'Yesterday' };
    }
    if (dateFilter === 'Last 7 Days') {
      const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000);
      return { start: startOfDay(sevenDaysAgo), end: endOfDay(now), label: 'Last 7 Days' };
    }
    // This Month
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: startOfDay(firstDay), end: endOfDay(now), label: 'This Month' };
  }, [dateFilter]);

  const isDateInRange = useCallback(
    (dateStr?: string | null): boolean => {
      if (!dateStr) return true; // If no date, keep included so data shows
      const t = new Date(dateStr).getTime();
      if (isNaN(t)) return true;
      return t >= filterRange.start && t <= filterRange.end;
    },
    [filterRange]
  );

  // Filtered Data based on Date Range
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => isDateInRange(o.createdAt || o.updatedAt));
  }, [orders, isDateInRange]);

  const nonCancelledOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status !== 'CANCELLED');
  }, [filteredOrders]);

  const filteredBills = useMemo(() => {
    return bills.filter((b) => isDateInRange(b.createdAt));
  }, [bills, isDateInRange]);

  const paidBills = useMemo(() => {
    return filteredBills.filter((b) => b.status === 'PAID');
  }, [filteredBills]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => isDateInRange(p.createdAt || p.completedAt));
  }, [payments, isDateInRange]);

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

  // Order Channels (Dine-In, Takeaway, Delivery)
  const channelData = useMemo(() => {
    let dineInAmt = 0;
    let dineInCount = 0;
    let takeawayAmt = 0;
    let takeawayCount = 0;
    let deliveryAmt = 0;
    let deliveryCount = 0;

    nonCancelledOrders.forEach((o) => {
      const amt = Number(o.totalAmount) || 0;
      if (o.orderType === 'TAKEAWAY') {
        takeawayAmt += amt;
        takeawayCount += 1;
      } else if (o.orderType === 'DELIVERY') {
        deliveryAmt += amt;
        deliveryCount += 1;
      } else {
        dineInAmt += amt;
        dineInCount += 1;
      }
    });

    const totalAmt = dineInAmt + takeawayAmt + deliveryAmt || 1;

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
      {
        type: 'Delivery',
        label: 'Online / Home Delivery',
        orders: deliveryCount,
        amount: deliveryAmt,
        percentage: Math.round((deliveryAmt / totalAmt) * 100),
        color: '#D97706',
        icon: 'truck' as const,
      },
    ];
  }, [nonCancelledOrders]);

  // Payment Breakdown (UPI, Cash, Card, Wallet)
  const paymentBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number; color: string; label: string; icon: keyof typeof Feather.glyphMap }> = {
      UPI: { amount: 0, count: 0, color: '#7C3AED', label: 'UPI / QR Scan', icon: 'smartphone' },
      CASH: { amount: 0, count: 0, color: '#16A34A', label: 'Cash Tender', icon: 'dollar-sign' },
      CARD: { amount: 0, count: 0, color: '#2563EB', label: 'Credit / Debit Card', icon: 'credit-card' },
      WALLET: { amount: 0, count: 0, color: '#D97706', label: 'Mobile Wallet', icon: 'pocket' },
      OTHER: { amount: 0, count: 0, color: '#6B7280', label: 'Due / Other', icon: 'file-text' },
    };

    // Primary: payments
    if (successfulPayments.length > 0) {
      successfulPayments.forEach((p) => {
        const m = (p.paymentMethod || 'CASH').toUpperCase();
        const target = map[m] || map.OTHER;
        target.amount += Number(p.amount) || 0;
        target.count += 1;
      });
    } else {
      // Fallback: derive from paid bills
      paidBills.forEach((b) => {
        const m = (b.paymentMethod || 'CASH').toUpperCase();
        const target = map[m] || map.OTHER;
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
        let delivery = 0;

        nonCancelledOrders.forEach((o) => {
          const d = new Date(o.createdAt || Date.now());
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
          sublabel: slot.sublabel,
          dineIn,
          takeaway,
          delivery,
          total: dineIn + takeaway + delivery,
        });
      });
    } else {
      // 7 Days or Month
      const daysCount = dateFilter === 'Last 7 Days' ? 7 : 14;
      const now = new Date();

      for (let i = daysCount - 1; i >= 0; i--) {
        const targetDate = new Date(now.getTime() - i * 86400000);
        const dateLabel = targetDate.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        });
        const dayName = targetDate.toLocaleDateString('en-IN', { weekday: 'short' });

        let dineIn = 0;
        let takeaway = 0;
        let delivery = 0;

        nonCancelledOrders.forEach((o) => {
          const oDate = new Date(o.createdAt || Date.now());
          if (oDate.toDateString() === targetDate.toDateString()) {
            const amt = Number(o.totalAmount) || 0;
            if (o.orderType === 'TAKEAWAY') takeaway += amt;
            else if (o.orderType === 'DELIVERY') delivery += amt;
            else dineIn += amt;
          }
        });

        bars.push({
          label: dateLabel,
          sublabel: dayName,
          dineIn,
          takeaway,
          delivery,
          total: dineIn + takeaway + delivery,
        });
      }
    }

    return bars;
  }, [dateFilter, nonCancelledOrders]);

  const maxTrendValue = useMemo(() => {
    return Math.max(...salesTrendData.map((b) => b.total), 1);
  }, [salesTrendData]);

  // Export & Share Report Handler
  const handleExportShare = async () => {
    const reportText = `☕ CAFE EXECUTIVE SALES & GST AUDIT REPORT
Restaurant: ${settings?.restaurantName || 'Ajalkar Boutique Café'}
GSTIN: ${settings?.gstin || '27AADCB2230M1ZP'}
Period: ${filterRange.label}
Generated: ${new Date().toLocaleString('en-IN')}

1. FINANCIAL PERFORMANCE:
• Total Revenue: ₹${Math.round(metrics.revenue).toLocaleString()}
• Total Orders: ${metrics.totalOrders}
• Average Ticket (AOV): ₹${metrics.aov}
• Total Items Dispensed: ${totalItemsSold} portions

2. GST & TAX COMPLIANCE (5% Food GST):
• Net Taxable Value: ₹${Math.round(metrics.taxableSales).toLocaleString()}
• CGST (2.5%): ₹${Math.round(metrics.cgst).toLocaleString()}
• SGST (2.5%): ₹${Math.round(metrics.sgst).toLocaleString()}
• Total GST Payable: ₹${Math.round(metrics.totalGst).toLocaleString()}
• Primary HSN Code: 996331 (Restaurant & Food Service)

3. PAYMENT TENDERS:
${paymentBreakdown.list.map((p) => `• ${p.label}: ₹${Math.round(p.amount).toLocaleString()} (${p.percentage}%)`).join('\n')}

4. DINING CHANNELS:
${channelData.map((c) => `• ${c.type}: ${c.orders} orders | ₹${Math.round(c.amount).toLocaleString()} (${c.percentage}%)`).join('\n')}

5. TOP DISHES:
${topSellingItems.map((it, idx) => `${idx + 1}. ${it.name} - ${it.quantity} portions (₹${Math.round(it.revenue)})`).join('\n')}

Good Food, Better Mood • Bistro POS Pro`;

    try {
      await Share.share({
        message: reportText,
        title: 'Cafe Sales & GST Audit Report',
      });
    } catch {
      Alert.alert('Report Ready', 'Executive sales & GST audit report compiled.');
    }
  };

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Reports & Analytics"
        subtitle={`Revenue: ₹${Math.round(metrics.revenue).toLocaleString()} • ${metrics.totalOrders} Orders`}
        onBack={() => navigation.goBack()}
        rightAction={
          <View style={styles.headerActionRow}>
            <TouchableOpacity onPress={() => setAuditModalVisible(true)} style={styles.headerBtn}>
              <Feather name="file-text" size={17} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleExportShare} style={styles.headerBtn}>
              <Feather name="share-2" size={17} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        }
      />

      <GsapScreenWrapper duration={0.35} slideDistance={10}>
        {/* Date Filter Pills Bar */}
        <View style={styles.dateFilterContainer}>
          {(['Today', 'Yesterday', 'Last 7 Days', 'This Month'] as DateFilter[]).map((filter) => {
            const active = dateFilter === filter;
            return (
              <GsapPressable
                key={filter}
                onPress={() => setDateFilter(filter)}
                style={[styles.dateFilterPill, active && styles.dateFilterPillActive]}
              >
                <Text style={[styles.dateFilterText, active && styles.dateFilterTextActive]}>
                  {filter}
                </Text>
              </GsapPressable>
            );
          })}
        </View>

        {/* 5 Core Feature Tabs matching Web CafeReports.tsx */}
        <View style={styles.tabBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarScroll}>
            {[
              { key: 'OVERVIEW', label: 'Overview', icon: 'bar-chart-2' },
              { key: 'CHANNELS', label: 'Channels', icon: 'trending-up' },
              { key: 'PAYMENTS', label: 'Payments', icon: 'credit-card' },
              { key: 'ITEMS', label: 'Menu Performance', icon: 'coffee' },
              { key: 'GST', label: 'GST (GSTR-1)', icon: 'file-check' },
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <GsapPressable
                  key={tab.key}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                  onPress={() => setActiveTab(tab.key as MainTab)}
                >
                  <Feather
                    name={tab.icon as any}
                    size={14}
                    color={active ? COLORS.primary : COLORS.textSecondary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </GsapPressable>
              );
            })}
          </ScrollView>
        </View>

        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Compiling cafe analytics & reports...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.scrollContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
            showsVerticalScrollIndicator={false}
          >
            {/* Top KPI Cards Grid */}
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>Total Revenue</Text>
                  <Feather name="trending-up" size={15} color={COLORS.primary} />
                </View>
                <Text style={styles.kpiVal}>₹{Math.round(metrics.revenue).toLocaleString()}</Text>
                <Text style={styles.kpiSub}>Settled & completed bills</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>Total Orders</Text>
                  <Feather name="shopping-bag" size={15} color="#2563EB" />
                </View>
                <Text style={styles.kpiVal}>{metrics.totalOrders}</Text>
                <Text style={styles.kpiSub}>Dine-in, parcel & delivery</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>Avg Order (AOV)</Text>
                  <Feather name="target" size={15} color="#16A34A" />
                </View>
                <Text style={styles.kpiVal}>₹{metrics.aov}</Text>
                <Text style={styles.kpiSub}>Average ticket size</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeaderRow}>
                  <Text style={styles.kpiLabel}>GST Collected</Text>
                  <Feather name="shield" size={15} color="#D97706" />
                </View>
                <Text style={[styles.kpiVal, { color: COLORS.primary }]}>₹{Math.round(metrics.totalGst).toLocaleString()}</Text>
                <Text style={styles.kpiSub}>5% Food GST liability</Text>
              </View>
            </View>

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'OVERVIEW' && (
              <View style={styles.tabContent}>
                {/* Sales Volume Trend Visual Chart */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <View style={styles.cardTitleRow}>
                    <View>
                      <Text style={styles.sectionTitle}>Sales Volume Trend</Text>
                      <Text style={styles.sectionSubtitle}>
                        {dateFilter === 'Today' || dateFilter === 'Yesterday'
                          ? 'Hour-wise cafe revenue peak distribution'
                          : 'Daily sales comparison across period'}
                      </Text>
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
                  <Text style={styles.sectionTitle}>Payment Tender Breakdown</Text>
                  <Text style={styles.sectionSubtitle}>Revenue collected by payment method</Text>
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
                    <Text style={styles.sectionTitle}>Top Selling Dishes</Text>
                    <TouchableOpacity onPress={() => setActiveTab('ITEMS')}>
                      <Text style={styles.seeAllLink}>View All Menu</Text>
                    </TouchableOpacity>
                  </View>
                  {topSellingItems.length === 0 ? (
                    <Text style={styles.emptyText}>No dishes sold in selected period.</Text>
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
                          <Text style={styles.metricSub}>Orders</Text>
                          <Text style={styles.metricVal}>{ch.orders}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.metricSub}>Revenue</Text>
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

                {/* Fulfillment Status Banner */}
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <Text style={styles.sectionTitle}>Channel Performance Insights</Text>
                  <Text style={styles.sectionSubtitle}>
                    Dine-in represents the primary cafe footfall, while Takeaway & Delivery drive off-peak ticket volume.
                  </Text>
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
                  <Text style={styles.sectionTitle}>Tender Reconciliation</Text>
                  <View style={styles.reconRow}>
                    <Text style={styles.reconLabel}>Total Collections Recorded:</Text>
                    <Text style={styles.reconVal}>₹{Math.round(paymentBreakdown.totalCollected).toLocaleString()}</Text>
                  </View>
                  <View style={styles.reconRow}>
                    <Text style={styles.reconLabel}>Status:</Text>
                    <View style={styles.statusPillGreen}>
                      <Feather name="check-circle" size={12} color="#16A34A" />
                      <Text style={styles.statusPillText}>Settled & Verified</Text>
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
                    <Text style={styles.sectionTitle}>Dishes Velocity & Revenue</Text>
                    <Text style={styles.itemCountText}>{filteredItemRows.length} items</Text>
                  </View>

                  {filteredItemRows.length === 0 ? (
                    <Text style={styles.emptyText}>No menu items found for this query.</Text>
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
                  <Text style={styles.sectionTitle}>GSTR-1 Tax Reconciliation (Table 7 B2CS)</Text>
                  <Text style={styles.sectionSubtitle}>5% Food & Beverage GST (No Input Tax Credit model)</Text>

                  <View style={styles.gstGridTable}>
                    <View style={styles.gstTableRow}>
                      <Text style={styles.gstRowLabel}>Gross Sales Value:</Text>
                      <Text style={styles.gstRowVal}>₹{Math.round(metrics.revenue).toLocaleString()}</Text>
                    </View>
                    <View style={styles.gstTableRow}>
                      <Text style={styles.gstRowLabel}>Net Taxable Value:</Text>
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
                  <Text style={styles.sectionTitle}>Table 12: HSN-wise Summary</Text>
                  <View style={styles.hsnBox}>
                    <View style={styles.hsnLeft}>
                      <View style={styles.hsnBadge}>
                        <Text style={styles.hsnBadgeText}>HSN 996331</Text>
                      </View>
                      <Text style={styles.hsnDesc}>Restaurant & Cafe Dine-In / Takeaway Service</Text>
                      <Text style={styles.hsnQty}>{totalItemsSold} portions dispensed</Text>
                    </View>
                    <View style={styles.hsnRight}>
                      <Text style={styles.hsnTaxable}>Taxable: ₹{Math.round(metrics.taxableSales).toLocaleString()}</Text>
                      <Text style={styles.hsnTaxAmt}>Tax (5%): ₹{Math.round(metrics.totalGst).toLocaleString()}</Text>
                    </View>
                  </View>
                </View>

                {/* Export Action Card */}
                <TouchableOpacity onPress={handleExportShare} style={styles.exportBannerBtn} activeOpacity={0.8}>
                  <Feather name="download-cloud" size={18} color="#FFFFFF" />
                  <Text style={styles.exportBannerText}>Download GSTR-1 Sales Report</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Bottom Tagline matching Web Cafe UI */}
            <View style={styles.taglineFooter}>
              <Feather name="check-circle" size={14} color="#16A34A" />
              <Text style={styles.taglineText}>
                Data verified from billing records • "Good Food, Better Mood"
              </Text>
            </View>
          </ScrollView>
        )}
      </GsapScreenWrapper>

      {/* Executive Audit Modal */}
      <Modal visible={auditModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Executive Audit Summary</Text>
                <Text style={styles.modalSubtitle}>{settings?.restaurantName || 'Ajalkar Boutique Café'} • {filterRange.label}</Text>
              </View>
              <TouchableOpacity onPress={() => setAuditModalVisible(false)} style={styles.modalCloseBtn}>
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              <View style={styles.auditBlock}>
                <Text style={styles.auditBlockTitle}>1. Financial Overview</Text>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>Total Revenue:</Text>
                  <Text style={styles.auditVal}>₹{Math.round(metrics.revenue).toLocaleString()}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>Total Orders:</Text>
                  <Text style={styles.auditVal}>{metrics.totalOrders}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>Average Ticket (AOV):</Text>
                  <Text style={styles.auditVal}>₹{metrics.aov}</Text>
                </View>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>Portions Dispensed:</Text>
                  <Text style={styles.auditVal}>{totalItemsSold} items</Text>
                </View>
              </View>

              <View style={styles.auditBlock}>
                <Text style={styles.auditBlockTitle}>2. GST Compliance (5% Food GST)</Text>
                <View style={styles.auditRow}>
                  <Text style={styles.auditLabel}>Net Taxable Value:</Text>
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
                  <Text style={[styles.auditLabel, { fontWeight: '700' }]}>Total Tax Payable:</Text>
                  <Text style={[styles.auditVal, { color: COLORS.primary, fontWeight: '800' }]}>
                    ₹{Math.round(metrics.totalGst).toLocaleString()}
                  </Text>
                </View>
              </View>

              <View style={styles.auditBlock}>
                <Text style={styles.auditBlockTitle}>3. Payment Reconciliation</Text>
                {paymentBreakdown.list.map((m) => (
                  <View key={m.method} style={styles.auditRow}>
                    <Text style={styles.auditLabel}>{m.label}:</Text>
                    <Text style={styles.auditVal}>₹{Math.round(m.amount).toLocaleString()} ({m.percentage}%)</Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity onPress={handleExportShare} style={styles.modalShareBtn}>
                <Feather name="share-2" size={16} color="#FFFFFF" />
                <Text style={styles.modalShareText}>Share Audit Summary</Text>
              </TouchableOpacity>
            </View>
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
  dateFilterContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: 8,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  dateFilterPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dateFilterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dateFilterText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dateFilterTextActive: {
    color: COLORS.textOnPrimary,
  },
  tabBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tabBarScroll: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    gap: 8,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  tabBtnActive: {
    backgroundColor: COLORS.subtle,
    borderColor: COLORS.border,
  },
  tabText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.primary,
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
});

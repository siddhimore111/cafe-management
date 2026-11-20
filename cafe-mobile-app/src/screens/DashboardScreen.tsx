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
} from 'react-native';
import { BlurView, BlurTargetView } from 'expo-blur';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle, Rect, Pattern, Text as SvgText } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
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
} from '../services/cafeApi';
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

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const getLocalDateKey = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const DashboardScreen: React.FC = () => {
  const { businessId, user, token, selectedBranchId } = useAuth();
  const navigation = useNavigation<any>();

  const effectiveBranchId = useMemo(() => {
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);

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

  const loadData = useCallback(async () => {
    try {
      const [tData, oData, kData, bData, pData, mData, sData, dMetrics] = await Promise.all([
        tableService.getTables(businessId, undefined, effectiveBranchId).catch(() => []),
        orderService.getOrders(businessId, undefined, undefined, effectiveBranchId).catch(() => []),
        kotService.getKOTs(businessId, undefined, undefined, effectiveBranchId).catch(() => []),
        billService.getBills(businessId, undefined, effectiveBranchId).catch(() => []),
        paymentService.getPayments(businessId, undefined, effectiveBranchId).catch(() => []),
        menuService.getMenuItems(businessId).catch(() => []),
        settingsService.getSettings(businessId).catch(() => null),
        dashboardService.getMetrics(businessId).catch(() => null),
      ]);
      setTables(tData);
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
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const unsub = addSettingsChangeListener((newSettings) => {
      setSettings(newSettings);
    });
    return unsub;
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    toast.info('Refreshing dashboard data...');
    try {
      clearCafeApiCache(businessId);
      await loadData();
      toast.success('Dashboard synced with live backend data');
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
      const bId = (o as any).branchId != null ? Number((o as any).branchId) : 1;
      return bId === effectiveBranchId;
    });
  }, [orders, effectiveBranchId]);

  const branchPayments = useMemo(() => {
    return payments.filter((p) => {
      const bId = (p as any).branchId != null ? Number((p as any).branchId) : 1;
      return bId === effectiveBranchId;
    });
  }, [payments, effectiveBranchId]);

  const branchBills = useMemo(() => {
    return bills.filter((b) => {
      const bId = (b as any).branchId != null ? Number((b as any).branchId) : 1;
      return bId === effectiveBranchId;
    });
  }, [bills, effectiveBranchId]);

  const branchKots = useMemo(() => {
    return kots.filter((k) => {
      const bId = (k as any).branchId != null ? Number((k as any).branchId) : 1;
      return bId === effectiveBranchId;
    });
  }, [kots, effectiveBranchId]);

  const branchTables = useMemo(() => {
    return tables.filter((t) => {
      const bId = (t as any).branchId != null ? Number((t as any).branchId) : 1;
      return bId === effectiveBranchId;
    });
  }, [tables, effectiveBranchId]);

  // Today's Sales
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
    const billSum = branchBills
      .filter((b) => b.status === 'PAID' && (b.paidAt || b.createdAt) && getLocalDateKey(new Date(b.paidAt || b.createdAt)) === todayKey)
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    return billSum;
  }, [todayPayments, branchBills, todayKey]);

  // Today's Orders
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
  // PAYMENT TENDER SPLIT (UPI, Card, Cash)
  // ---------------------------------------------------------------------------
  const upiTotal = useMemo(() => {
    return branchPayments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('UPI'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [branchPayments]);

  const cardTotal = useMemo(() => {
    return branchPayments
      .filter((p) => p.status === 'SUCCESS' && (p.paymentMethod?.toUpperCase().includes('CARD') || p.paymentMethod?.toUpperCase().includes('POS')))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [branchPayments]);

  const cashTotal = useMemo(() => {
    return branchPayments
      .filter((p) => p.status === 'SUCCESS' && p.paymentMethod?.toUpperCase().includes('CASH'))
      .reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [branchPayments]);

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
  // TOP SELLING ITEMS (Exact 1:1 with CafeDashboard.tsx)
  // ---------------------------------------------------------------------------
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

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  if (loading && !refreshing) {
    return <DashboardSkeleton />;
  }

  return (
    <View style={styles.container}>
      <CafeHeader
        title={`${greeting}, ${user?.fullName || 'Manager'}`}
        rightAction={
          <View style={styles.headerRightActions}>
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
              accessibilityLabel="Daily Settlement Z-Report"
            >
              <Feather
                name="file-text"
                size={17}
                color={COLORS.primary}
              />
            </TouchableOpacity>

            {/* Privacy Mode Toggle Button */}
            <TouchableOpacity
              onPress={() => setIsPrivacyMode((prev) => !prev)}
              style={[styles.headerIconBtn, isPrivacyMode && styles.headerIconBtnActive]}
              activeOpacity={0.7}
            >
              <Feather
                name={isPrivacyMode ? 'eye' : 'eye-off'}
                size={17}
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
        {/* ========================================================================= */}
        {/* 1. OVERVIEW KPI HERO CARD (Dark Coffee Aesthetic Gradient)                   */}
        {/* ========================================================================= */}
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
                <Text style={styles.overviewTitle}>Business Overview</Text>
              </View>
              <View style={styles.overviewBadge}>
                <Text style={styles.overviewBadgeText}>Today</Text>
              </View>
            </View>

            <View style={styles.overviewMetricsRow}>
              {/* Metric 1: Today's Sales */}
              <TouchableOpacity
                style={styles.metricColumn}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('Payments')}
              >
                <Text style={styles.metricLabel} numberOfLines={1}>Today's Sales</Text>
                <Text style={styles.metricValue} numberOfLines={1}>
                  ₹{todaySales.toLocaleString('en-IN')}
                </Text>
                <View style={styles.metricFooter}>
                  <Text style={styles.metricUnit} numberOfLines={1}>{todayPayments.length} paid</Text>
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
                <Text style={styles.metricLabel} numberOfLines={1}>Orders</Text>
                <Text style={styles.metricValue} numberOfLines={1}>
                  {todayOrdersCount}
                </Text>
                <View style={styles.metricFooter}>
                  <Text style={styles.metricUnit} numberOfLines={1}>total</Text>
                  <View style={[styles.metricIconCircle, { backgroundColor: 'rgba(193, 133, 83, 0.22)' }]}>
                    <Feather name="shopping-bag" size={13} color="#E5A672" />
                  </View>
                </View>
              </TouchableOpacity>

              <View style={styles.metricDivider} />

              {/* Metric 3: Average Bill Value */}
              <View style={styles.metricColumn}>
                <Text style={styles.metricLabel} numberOfLines={1}>Avg. Bill</Text>
                <Text style={styles.metricValue} numberOfLines={1}>
                  ₹{averageBillValue.toLocaleString('en-IN')}
                </Text>
                <View style={styles.metricFooter}>
                  <Text style={styles.metricUnit} numberOfLines={1}>/ ticket</Text>
                  <View style={[styles.metricIconCircle, { backgroundColor: 'rgba(193, 133, 83, 0.22)' }]}>
                    <Feather name="credit-card" size={13} color="#F3C298" />
                  </View>
                </View>
              </View>
            </View>
          </ExpoLinearGradient>
        </GsapAnimatedItem>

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
                      <Text style={styles.occupancyTagText}>Live Floor</Text>
                    </View>

                    <Text style={styles.occupancyBannerTitle}>Table Occupancy</Text>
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
                      <Text style={styles.bannerGaugeCenterLabel}>active</Text>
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
            <Text style={styles.quickAccessTitle}>Quick Access</Text>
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
                  Kitchen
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
                  Menu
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
                  Reports
                </Text>
              </TouchableOpacity>

              </View>
          </View>
        </GsapAnimatedItem>

        {/* ========================================================================= */}
        {/* 3. 7-DAY SALES TREND ANALYTICS PILL BAR CHART                             */}
        {/* ========================================================================= */}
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
                      <Text style={styles.analyticsTitle}>Sales Analytics</Text>
                      <Text style={styles.analyticsSubtitle}>
                        Average per day{' '}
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
                <Text style={styles.panelTitle}>Payment Breakdown</Text>
              </View>
              <Text style={styles.panelTag}>Total: ₹{totalTender.toLocaleString('en-IN')}</Text>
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
                        <Text style={styles.tenderName}>{method.label}</Text>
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

        {/* ========================================================================= */}
        {/* 4. TOP SELLING ITEMS (TOP 5)                                              */}
        {/* ========================================================================= */}
        <GsapAnimatedItem index={4}>
          <View style={[styles.panelCard, SHADOWS.card]}>
            <View style={styles.panelHeader}>
              <View style={styles.panelTitleRow}>
                <Feather name="award" size={16} color={COLORS.primary} />
                <Text style={styles.panelTitle}>Top-Selling Items</Text>
              </View>
              <Text style={styles.panelTag}>By Units Sold</Text>
            </View>

            {topSellingItems.length === 0 ? (
              <View style={styles.emptyItemsBox}>
                <Feather name="coffee" size={32} color={COLORS.textPlaceholder} />
                <Text style={styles.emptyItemsText}>No items sold today yet.</Text>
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
                        <Text style={styles.topItemName}>{item.name}</Text>
                        <Text style={styles.topItemCat}>{item.category}</Text>
                      </View>
                      <View style={styles.topItemTrack}>
                        <View style={[styles.topItemFill, { width: `${animatedWidth}%` }]} />
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end', minWidth: 65 }}>
                      <Text style={styles.topItemRev}>₹{item.revenue.toLocaleString('en-IN')}</Text>
                      <Text style={styles.topItemUnits}>{item.count} units</Text>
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

      {/* Privacy Blurry Overlay (Matches preview design 1:1) */}
      {isPrivacyMode && (
        <TouchableOpacity
          activeOpacity={1}
          style={styles.privacyOverlayContainer}
          onPress={() => setIsPrivacyMode(false)}
        >
          <BlurView
            blurTarget={blurTargetRef}
            blurMethod="dimezisBlurView"
            blurReductionFactor={1}
            intensity={100}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.privacyFrostedVeil} />

          <View style={styles.privacyCenterContent}>
            <Feather name="eye-off" size={105} color="#B0BCCD" style={styles.privacyCenterIcon} />
            <Text style={styles.privacyCenterTitle}>PRIVACY MODE ON</Text>
            <View style={styles.privacyPillBadge}>
              <Text style={styles.privacyPillText}>Click anywhere here to reveal</Text>
            </View>
          </View>
        </TouchableOpacity>
      )}
    </View>

      {/* ========================================================================= */}
      {/* 6. DAY-END Z-REPORT MODAL (Direct 1:1 with Vite Z-Report)                   */}
      {/* ========================================================================= */}
      <Modal visible={zReportModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Daily Settlement Z-Report</Text>
                <Text style={styles.modalSubtitle}>Date: {todayKey} • Shift Summary</Text>
              </View>
              <TouchableOpacity onPress={() => setZReportModalVisible(false)}>
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380, marginVertical: SPACING.md }}>
              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>Revenue Summary</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>Total Gross Sales</Text>
                  <Text style={styles.zVal}>₹{todaySales.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>Total Orders Closed</Text>
                  <Text style={styles.zVal}>{todayOrdersCount}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>Average Bill Size</Text>
                  <Text style={styles.zVal}>₹{averageBillValue}</Text>
                </View>
              </View>

              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>Tender Settlement</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>UPI / QR Payments</Text>
                  <Text style={styles.zVal}>₹{upiTotal.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>Card / POS Payments</Text>
                  <Text style={styles.zVal}>₹{cardTotal.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>Cash Collected in Till</Text>
                  <Text style={styles.zVal}>₹{cashTotal.toLocaleString('en-IN')}</Text>
                </View>
              </View>

              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>Kitchen Performance</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>Total KOTs Generated</Text>
                  <Text style={styles.zVal}>{kots.length}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>Pending in Kitchen</Text>
                  <Text style={styles.zVal}>{pendingKOTCount}</Text>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeZReportBtn}
              onPress={() => setZReportModalVisible(false)}
            >
              <Text style={styles.closeZReportText}>Close Summary</Text>
            </TouchableOpacity>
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
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  headerIconBtnActive: {
    backgroundColor: COLORS.primary,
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
});

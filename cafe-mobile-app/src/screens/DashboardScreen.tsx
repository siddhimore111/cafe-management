import { useAppTranslation } from '../i18n';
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
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle, Rect, Text as SvgText } from 'react-native-svg';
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
} from '../services/cafeApi';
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
  const { businessId, user, token } = useAuth();
  const navigation = useNavigation<any>();
  const { t } = useAppTranslation();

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
        tableService.getTables(businessId).catch(() => []),
        orderService.getOrders(businessId).catch(() => []),
        kotService.getKOTs(businessId).catch(() => []),
        billService.getBills(businessId).catch(() => []),
        paymentService.getPayments(businessId).catch(() => []),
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
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData, token]);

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

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // ---------------------------------------------------------------------------
  // 1. DATE HELPERS & CORE DATA CALCULATIONS (Exact 1:1 with CafeDashboard.tsx)
  // ---------------------------------------------------------------------------
  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);

  // Today's Sales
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
    const billSum = bills
      .filter((b) => b.status === 'PAID' && (b.paidAt || b.createdAt) && getLocalDateKey(new Date(b.paidAt || b.createdAt)) === todayKey)
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    return billSum;
  }, [todayPayments, bills, todayKey]);

  // Today's Orders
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

  // Average Bill Value
  const averageBillValue = useMemo(() => {
    if (todayOrdersCount <= 0 || todaySales <= 0) return 0;
    return Math.round(todaySales / todayOrdersCount);
  }, [todaySales, todayOrdersCount]);

  // Pending KOTs
  const pendingKOTCount = useMemo(() => {
    return kots.filter((k) => k.status === 'PENDING').length;
  }, [kots]);

  // Occupancy
  const totalTables = tables.length;
  const occupiedTables = tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length;
  const availableTables = tables.filter((t) => t.status === 'AVAILABLE').length;
  const reservedTables = tables.filter((t) => t.status === 'RESERVED').length;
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

      days.push({
        dayLabel: isCurrent ? 'Today' : weekday,
        sales: daySales,
      });
    }
    return days;
  }, [payments, bills]);

  const sevenDayTotalRevenue = useMemo(() => {
    return sevenDayTrend.reduce((sum, d) => sum + d.sales, 0);
  }, [sevenDayTrend]);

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
        subtitle="Live Sales & Floor Overview"
        rightAction={
          <View style={styles.headerRightActions}>
            {/* Privacy Mode Toggle Button */}
            <TouchableOpacity
              onPress={() => setIsPrivacyMode((prev) => !prev)}
              style={[styles.headerIconBtn, isPrivacyMode && styles.headerIconBtnActive]}
              activeOpacity={0.7}
            >
              <Feather
                name={isPrivacyMode ? 'eye-off' : 'eye'}
                size={17}
                color={isPrivacyMode ? COLORS.textOnPrimary : COLORS.primary}
              />
            </TouchableOpacity>

            {/* Day Z-Report Button */}
            <TouchableOpacity
              onPress={() => setZReportModalVisible(true)}
              style={styles.headerIconBtn}
              activeOpacity={0.7}
              accessibilityLabel="Day Z-Report"
            >
              <Feather name="file-text" size={17} color={COLORS.primary} />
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
        {/* 1. TOP 4 STAT KPI CARDS                                                    */}
        {/* ========================================================================= */}
        <GsapAnimatedItem index={0}>
          <View style={styles.statGrid}>
            <CafeStatCard
              label={t('dashboard.todaySales')}
              value={`₹${todaySales.toLocaleString('en-IN')}`}
              iconName="trending-up"
              subtitle={`${todayPayments.length} ${t('Settled Payments')}`}
              variant="success"
              onPress={() => setZReportModalVisible(true)}
            />
            <CafeStatCard
              label={t('dashboard.completedOrders')}
              value={todayOrdersCount}
              iconName="shopping-bag"
              subtitle={`${orders.length} ${t('Total orders')}`}
              variant="primary"
              onPress={() => navigation.navigate('POS')}
            />
          </View>

          <View style={styles.statGrid}>
            <CafeStatCard
              label={t('reports.avgBill')}
              value={`₹${averageBillValue.toLocaleString('en-IN')}`}
              iconName="credit-card"
              subtitle={t('Per customer order')}
              variant="info"
            />
            <CafeStatCard
              label={t('dashboard.pendingKots')}
              value={pendingKOTCount}
              iconName="clock"
              subtitle={t('Live kitchen queue')}
              variant="warning"
              onPress={() => navigation.navigate('Kitchen')}
            />
          </View>
        </GsapAnimatedItem>

        {/* Quick Operations Hub */}
        <GsapAnimatedItem index={1}>
          <View style={styles.hubContainer}>
            <Text style={styles.hubTitle}>{t('dashboard.quickActions')}</Text>
            <View style={styles.hubGrid}>
              <GsapPressable
                style={[styles.hubCard, SHADOWS.card]}
                onPress={() => navigation.navigate('Kitchen')}
              >
                <View style={[styles.hubIconWrap, { backgroundColor: COLORS.warningBg }]}>
                  <Feather name="zap" size={20} color={COLORS.warning} />
                </View>
                <Text style={styles.hubCardTitle}>{t('nav.kitchen') || 'Kitchen'}</Text>
                <Text style={styles.hubCardSub}>{kots.length} active KOTs</Text>
              </GsapPressable>

              <GsapPressable
                style={[styles.hubCard, SHADOWS.card]}
                onPress={() => navigation.navigate('MenuManagement')}
              >
                <View style={[styles.hubIconWrap, { backgroundColor: COLORS.subtle }]}>
                  <Feather name="coffee" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.hubCardTitle}>{t('nav.menu')}</Text>
                <Text style={styles.hubCardSub}>{menuItems.length} items</Text>
              </GsapPressable>

              <GsapPressable
                style={[styles.hubCard, SHADOWS.card]}
                onPress={() => navigation.navigate('Reports')}
              >
                <View style={[styles.hubIconWrap, { backgroundColor: COLORS.infoBg }]}>
                  <Feather name="bar-chart-2" size={20} color={COLORS.info} />
                </View>
                <Text style={styles.hubCardTitle}>{t('nav.reports')}</Text>
                <Text style={styles.hubCardSub}>{t("GST & Sales")}</Text>
              </GsapPressable>
            </View>
          </View>
        </GsapAnimatedItem>

        {/* ========================================================================= */}
        {/* 2. 7-DAY SALES TREND SVG CHART (With Touch Scrub & Hover Callout)          */}
        {/* ========================================================================= */}
        <GsapAnimatedItem index={2}>
          <View style={[styles.panelCard, SHADOWS.card]}>
            {(() => {
              const activePoint = hoveredDayIndex !== null ? chartMath.points[hoveredDayIndex] : null;
              return (
                <>
                  <View style={styles.panelHeader}>
                    <View style={styles.panelTitleRow}>
                      <Feather name="calendar" size={16} color={COLORS.primary} />
                      <Text style={styles.panelTitle}>{t("7-Day Sales Trend")}</Text>
                    </View>
                    {activePoint ? (
                      <View style={styles.panelTagActive}>
                        <Text style={styles.panelTagActiveText}>
                          {activePoint.day.dayLabel}: ₹{activePoint.day.sales.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.panelTag}>₹{sevenDayTotalRevenue.toLocaleString('en-IN')}</Text>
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
                    <Svg width={SCREEN_WIDTH - 64} height={130} viewBox={`0 0 ${SCREEN_WIDTH - 64} 130`}>
                      <Defs>
                        <LinearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0%" stopColor={COLORS.primary} stopOpacity="0.35" />
                          <Stop offset="90%" stopColor={COLORS.primary} stopOpacity="0.02" />
                          <Stop offset="100%" stopColor={COLORS.primary} stopOpacity="0.0" />
                        </LinearGradient>
                      </Defs>

                      {/* Gridlines */}
                      <Line x1="10" y1="20" x2={SCREEN_WIDTH - 74} y2="20" stroke={COLORS.subtle} strokeDasharray="3 3" />
                      <Line x1="10" y1="70" x2={SCREEN_WIDTH - 74} y2="70" stroke={COLORS.subtle} strokeDasharray="3 3" />
                      <Line x1="10" y1="120" x2={SCREEN_WIDTH - 74} y2="120" stroke={COLORS.border} />

                      {/* Area & Line */}
                      <Path d={chartMath.areaD} fill="url(#salesGrad)" />
                      <Path d={chartMath.curveD} fill="none" stroke={COLORS.primary} strokeWidth="2.8" />

                      {/* Interactive Vertical Guide Line on Hover / Scrub */}
                      {activePoint && (
                        <Line
                          x1={activePoint.x}
                          y1={14}
                          x2={activePoint.x}
                          y2={120}
                          stroke={COLORS.primary}
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                          opacity={0.8}
                        />
                      )}

                      {/* Data Dots with dynamic scale */}
                      {chartMath.points.map((pt, i) => {
                        const isHovered = hoveredDayIndex === i;
                        return (
                          <React.Fragment key={i}>
                            {isHovered && (
                              <Circle
                                cx={pt.x}
                                cy={pt.y}
                                r={9}
                                fill={COLORS.primary}
                                opacity={0.25}
                              />
                            )}
                            <Circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isHovered ? 5.2 : 3.5 * Math.min(1, Math.max(0, chartAnim))}
                              fill={COLORS.primary}
                              stroke={COLORS.surface}
                              strokeWidth={isHovered ? 2 : 1.5}
                            />
                          </React.Fragment>
                        );
                      })}

                      {/* Floating Tooltip Bubble on Hover / Scrub */}
                      {activePoint && (
                        <>
                          <Rect
                            x={Math.max(6, Math.min(SCREEN_WIDTH - 146, activePoint.x - 38))}
                            y={Math.max(2, activePoint.y - 30)}
                            width={76}
                            height={22}
                            rx={11}
                            fill={COLORS.primary}
                            stroke={COLORS.surface}
                            strokeWidth="1.5"
                          />
                          <SvgText
                            x={Math.max(6, Math.min(SCREEN_WIDTH - 146, activePoint.x - 38)) + 38}
                            y={Math.max(2, activePoint.y - 30) + 15}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="800"
                            fill={COLORS.textOnPrimary}
                          >
                            {`₹${activePoint.day.sales.toLocaleString('en-IN')}`}
                          </SvgText>
                        </>
                      )}
                    </Svg>

                    {/* X-Axis Day Labels */}
                    <View style={styles.chartLabelsRow}>
                      {sevenDayTrend.map((d, i) => {
                        const isHovered = hoveredDayIndex === i;
                        return (
                          <Text
                            key={i}
                            style={[
                              styles.chartDayText,
                              isHovered && styles.chartDayTextActive,
                            ]}
                          >
                            {d.dayLabel}
                          </Text>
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
                <Text style={styles.panelTitle}>{t("Payment Breakdown")}</Text>
              </View>
              <Text style={styles.panelTag}>{t("Total")}: ₹{totalTender.toLocaleString('en-IN')}</Text>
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
                        <Text style={styles.tenderName}>{t(method.label)}</Text>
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
                <Text style={styles.panelTitle}>{t("Top-Selling Items")}</Text>
              </View>
              <Text style={styles.panelTag}>{t("By Units Sold")}</Text>
            </View>

            {topSellingItems.length === 0 ? (
              <View style={styles.emptyItemsBox}>
                <Feather name="coffee" size={32} color={COLORS.textPlaceholder} />
                <Text style={styles.emptyItemsText}>{t("No items sold today yet.")}</Text>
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

        {/* ========================================================================= */}
        {/* 5. CURRENT TABLE OCCUPANCY GAUGE & METRICS                                 */}
        {/* ========================================================================= */}
        <GsapAnimatedItem index={5}>
          <View style={[styles.panelCard, SHADOWS.card]}>
            {(() => {
              const displayOccupancy = Math.round(animOccupancy);
              const currentGaugeColor =
                displayOccupancy > 80
                  ? COLORS.error
                  : displayOccupancy > 50
                  ? COLORS.warning
                  : COLORS.success;
              const strokeOffset = 251.2 * (1 - Math.min(100, Math.max(0, animOccupancy)) / 100);

              return (
                <>
                  <View style={styles.panelHeader}>
                    <View style={styles.panelTitleRow}>
                      <Feather name="grid" size={16} color={COLORS.primary} />
                      <Text style={styles.panelTitle}>{t("Table Occupancy")}</Text>
                    </View>
                    <Text
                      style={[
                        styles.panelTag,
                        {
                          color: currentGaugeColor,
                        },
                      ]}
                    >
                      {displayOccupancy}% Occupied
                    </Text>
                  </View>

                  <View style={styles.occupancyRow}>
                    {/* Circular Gauge */}
                    <View style={styles.gaugeBox}>
                      <Svg width={96} height={96} viewBox="0 0 100 100">
                        <Circle cx="50" cy="50" r="40" stroke={COLORS.subtle} strokeWidth="10" fill="none" />
                        <Circle
                          cx="50"
                          cy="50"
                          r="40"
                          stroke={currentGaugeColor}
                          strokeWidth="10"
                          fill="none"
                          strokeDasharray="251.2"
                          strokeDashoffset={strokeOffset}
                          strokeLinecap="round"
                        />
                      </Svg>
                      <View style={styles.gaugeCenter}>
                        <Text style={styles.gaugePct}>{displayOccupancy}%</Text>
                        <Text style={styles.gaugeSub}>{t("Floor")}</Text>
                      </View>
                    </View>

                    {/* Metrics Breakdown Pills */}
                    <View style={styles.occupancyPills}>
                      <View style={styles.occPill}>
                        <View style={[styles.occDot, { backgroundColor: COLORS.warning }]} />
                        <Text style={styles.occLabel}>{t("Occupied:")}</Text>
                        <Text style={[styles.occVal, { color: COLORS.warning }]}>{occupiedTables} tables</Text>
                      </View>
                      <View style={styles.occPill}>
                        <View style={[styles.occDot, { backgroundColor: COLORS.success }]} />
                        <Text style={styles.occLabel}>{t("Available:")}</Text>
                        <Text style={[styles.occVal, { color: COLORS.success }]}>{availableTables} tables</Text>
                      </View>
                      <View style={styles.occPill}>
                        <View style={[styles.occDot, { backgroundColor: COLORS.info }]} />
                        <Text style={styles.occLabel}>{t("Reserved:")}</Text>
                        <Text style={[styles.occVal, { color: COLORS.info }]}>{reservedTables} tables</Text>
                      </View>
                      <View style={styles.occPill}>
                        <View style={[styles.occDot, { backgroundColor: COLORS.secondary }]} />
                        <Text style={styles.occLabel}>{t("Total Capacity:")}</Text>
                        <Text style={styles.occVal}>{totalTables} tables</Text>
                      </View>
                    </View>
                  </View>
                </>
              );
            })()}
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
            <Text style={styles.privacyCenterTitle}>{t("PRIVACY MODE ON")}</Text>
            <View style={styles.privacyPillBadge}>
              <Text style={styles.privacyPillText}>{t("Click anywhere here to reveal")}</Text>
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
                <Text style={styles.modalTitle}>{t("Daily Settlement Z-Report")}</Text>
                <Text style={styles.modalSubtitle}>{t("Date")}: {todayKey} • {t("Shift Summary")}</Text>
              </View>
              <TouchableOpacity onPress={() => setZReportModalVisible(false)}>
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380, marginVertical: SPACING.md }}>
              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>{t("Revenue Summary")}</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("Total Gross Sales")}</Text>
                  <Text style={styles.zVal}>₹{todaySales.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("Total Orders Closed")}</Text>
                  <Text style={styles.zVal}>{todayOrdersCount}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("Average Bill Size")}</Text>
                  <Text style={styles.zVal}>₹{averageBillValue}</Text>
                </View>
              </View>

              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>{t("Tender Settlement")}</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("UPI / QR Payments")}</Text>
                  <Text style={styles.zVal}>₹{upiTotal.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("Card / POS Payments")}</Text>
                  <Text style={styles.zVal}>₹{cardTotal.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("Cash Collected in Till")}</Text>
                  <Text style={styles.zVal}>₹{cashTotal.toLocaleString('en-IN')}</Text>
                </View>
              </View>

              <View style={styles.zReportSection}>
                <Text style={styles.zReportSecTitle}>{t("Kitchen Performance")}</Text>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("Total KOTs Generated")}</Text>
                  <Text style={styles.zVal}>{kots.length}</Text>
                </View>
                <View style={styles.zRow}>
                  <Text style={styles.zLabel}>{t("Pending in Kitchen")}</Text>
                  <Text style={styles.zVal}>{pendingKOTCount}</Text>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeZReportBtn}
              onPress={() => setZReportModalVisible(false)}
            >
              <Text style={styles.closeZReportText}>{t("Close Summary")}</Text>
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
  statGrid: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  hubContainer: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  hubTitle: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.xs,
  },
  hubGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  hubCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.sm + 2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hubIconWrap: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  hubCardTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  hubCardSub: {
    fontSize: 9,
    color: COLORS.textPlaceholder,
    textAlign: 'center',
    marginTop: 2,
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
  occupancyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  gaugeBox: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  gaugePct: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  gaugeSub: {
    fontSize: 9,
    color: COLORS.textPlaceholder,
  },
  occupancyPills: {
    flex: 1,
    gap: 6,
  },
  occPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  occDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  occLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    flex: 1,
  },
  occVal: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textPrimary,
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

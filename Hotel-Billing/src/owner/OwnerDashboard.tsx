import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { branchService } from '../services/branchService';
import { ownerService, DashboardOverview, BranchSalesSummary } from '../services/ownerService';
import { cafeService } from '../services/cafeService';
import { CafeBranch, CafeBill } from '../types';
import { useRealTimeSync } from '../services/realTimeSyncService';
import {
  LayoutDashboard,
  TrendingUp,
  ReceiptIndianRupee,
  ShoppingBag,
  RefreshCw,
  Plus,
  ArrowRight,
  Coffee,
  GitBranch,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  BarChart3,
  Power,
  PowerOff,
  Eye,
  X,
  CreditCard,
  QrCode,
  Banknote,
  DollarSign,
  Activity,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import './ownerStyles.css';

interface DailyTrend {
  day: string;
  sales: number;
  orders: number;
  heightPercent: number;
}

interface PeakHourItem {
  label: string;
  title: string;
  share: string;
  color: string;
  cups: string;
}

interface StarItemDisplay {
  name: string;
  category: string;
  sales: string;
  revenue: string;
  pct: number;
}

export const OwnerDashboard: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;
  const navigate = useNavigate();
  const { tr, tDb } = useCafeLanguage();

  const [branches, setBranches] = useState<CafeBranch[]>([]);
  const selectedBranchScope = 'ALL';
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accentColor, setAccentColor] = useState<string>('#C18553');
  const [brandName, setBrandName] = useState<string>('AJALKAR Cafe & Bistro');
  const [dashboardData, setDashboardData] = useState<DashboardOverview | null>(null);
  const [branchSalesMap, setBranchSalesMap] = useState<Record<number, { sales: number; orders: number }>>({});
  const [weeklyTrends, setWeeklyTrends] = useState<DailyTrend[]>([]);
  const [weeklyPace, setWeeklyPace] = useState<number>(0);
  const [peakHours, setPeakHours] = useState<PeakHourItem[]>([]);
  const [peakInsight, setPeakInsight] = useState<string>('Real-time footfall from customer bills');
  const [starItems, setStarItems] = useState<StarItemDisplay[]>([]);
  const [allRecentBills, setAllRecentBills] = useState<CafeBill[]>([]);
  const [liveAlert, setLiveAlert] = useState<string | null>(null);

  // Load real data from backend
  const loadData = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      else setIsRefreshing(true);

      // 1. Fetch real branches from centralized database
      let fetchedBranches: CafeBranch[] = [];
      try {
        const res = await branchService.getBranches(businessId);
        if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
          fetchedBranches = res.data;
          setBranches(fetchedBranches);
        } else {
          // If empty in API, check local fallback
          const raw = localStorage.getItem('ajalkar_cafe_branches');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              fetchedBranches = parsed;
              setBranches(parsed);
            }
          }
        }
      } catch (e) {
        console.warn('Could not fetch branches from API:', e);
      }

      // 2. Fetch Owner Dashboard Analytics
      const salesMap: Record<number, { sales: number; orders: number }> = {};
      let liveTodaySales = 0;
      let liveTodayOrders = 0;

      try {
        const dashRes = await ownerService.getDashboard(businessId);
        const dash = (dashRes as any)?.data || dashRes;
        if (dash) {
          setDashboardData(dash);
          liveTodaySales = Number(dash.todayTotalSales || 0);
          liveTodayOrders = Number(dash.todayTotalOrders || 0);
          if (Array.isArray(dash.branchRankings)) {
            dash.branchRankings.forEach((r: BranchSalesSummary) => {
              salesMap[r.branchId] = {
                sales: Number(r.totalSales || 0),
                orders: Number(r.totalOrders || 0),
              };
            });
          }
        }
      } catch (dashErr) {
        console.warn('Owner dashboard analytics endpoint warning:', dashErr);
      }

      // 3. Fetch real bills from central database
      let realBills: CafeBill[] = [];
      try {
        const bills = await cafeService.getBills();
        if (Array.isArray(bills)) {
          realBills = bills;
          // Sort bills by creation date descending so newest bills show up first
          const sorted = [...bills].sort(
            (a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          );
          setAllRecentBills(sorted.slice(0, 8));

          // If dashboard rankings not populated, aggregate accurately from bills
          if (Object.keys(salesMap).length === 0) {
            bills.forEach((b: any) => {
              if (b.status !== 'CANCELLED') {
                const bId = Number((b as any).branchId || 1);
                if (!salesMap[bId]) {
                  salesMap[bId] = { sales: 0, orders: 0 };
                }
                salesMap[bId].sales += Number(b.grandTotal || b.totalAmount || 0);
                salesMap[bId].orders += 1;
              }
            });
          }
        }
      } catch (billsErr) {
        console.warn('Bills lookup error:', billsErr);
      }

      setBranchSalesMap(salesMap);

      // Compute 7-day velocity chart
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const todayDate = new Date();
      const dailyBuckets: { dateStr: string; dayLabel: string; isToday: boolean }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(todayDate);
        d.setDate(d.getDate() - i);
        dailyBuckets.push({
          dateStr: d.toISOString().split('T')[0],
          dayLabel: days[d.getDay()],
          isToday: i === 0,
        });
      }

      const trends: DailyTrend[] = dailyBuckets.map((bkt) => {
        let s = 0;
        let o = 0;
        realBills.forEach((b: any) => {
          if (b.status !== 'CANCELLED' && b.createdAt) {
            const bDateStr = new Date(b.createdAt).toISOString().split('T')[0];
            if (bDateStr === bkt.dateStr) {
              s += Number(b.grandTotal || b.totalAmount || 0);
              o += 1;
            }
          }
        });
        return {
          day: bkt.dayLabel,
          sales: s,
          orders: o,
          heightPercent: 4,
        };
      });

      const maxTrendSales = Math.max(...trends.map((t) => t.sales), 1);
      trends.forEach((t) => {
        t.heightPercent = t.sales > 0 ? Math.max(12, Math.round((t.sales / maxTrendSales) * 100)) : 4;
      });
      setWeeklyTrends(trends);
      setWeeklyPace(trends.reduce((sum, t) => sum + t.sales, 0));

      // Compute Peak Rush Hours dynamically
      let morningOrders = 0;
      let lunchOrders = 0;
      let eveningOrders = 0;
      let lateOrders = 0;

      realBills.forEach((b: any) => {
        if (b.status !== 'CANCELLED') {
          const d = b.createdAt ? new Date(b.createdAt) : new Date();
          const hr = d.getHours();
          if (hr >= 8 && hr < 11) morningOrders++;
          else if (hr >= 11 && hr < 17) lunchOrders++;
          else if (hr >= 17 && hr < 20) eveningOrders++;
          else lateOrders++;
        }
      });

      const totalShiftOrders = morningOrders + lunchOrders + eveningOrders + lateOrders;
      const getShiftPct = (cnt: number) =>
        totalShiftOrders > 0 ? `${Math.round((cnt / totalShiftOrders) * 100)}%` : '0%';

      setPeakHours([
        { label: '8 AM - 11 AM', title: tr('Morning Coffee Rush'), share: getShiftPct(morningOrders), color: '#2563EB', cups: `${morningOrders} ${tr('Orders')}` },
        { label: '11 AM - 4 PM', title: tr('Lunch & Quick Meals'), share: getShiftPct(lunchOrders), color: '#059669', cups: `${lunchOrders} ${tr('Orders')}` },
        { label: '5 PM - 8 PM', title: tr('Evening Bistro Snacks'), share: getShiftPct(eveningOrders), color: accentColor, cups: `${eveningOrders} ${tr('Orders')}` },
        { label: '8 PM - 11 PM', title: tr('Late Chill & Desserts'), share: getShiftPct(lateOrders), color: '#7C3AED', cups: `${lateOrders} ${tr('Orders')}` },
      ]);

      if (totalShiftOrders > 0) {
        setPeakInsight(`Active footfall recorded across outlets today (${totalShiftOrders} total orders).`);
      } else {
        setPeakInsight('Ready to log customer orders across all active branch POS terminals.');
      }

      // 4. Fetch Star Menu Items
      try {
        const orders = await cafeService.getOrders(businessId);
        if (Array.isArray(orders) && orders.length > 0) {
          const itemMap: Record<string, { name: string; category: string; qty: number; revenue: number }> = {};
          orders.forEach((o: any) => {
            if (o.status !== 'CANCELLED' && Array.isArray(o.items)) {
              o.items.forEach((it: any) => {
                const name = it.itemName || 'Item';
                const q = Number(it.quantity || 1);
                const price = Number(it.unitPrice || it.price || it.rate || 0);
                const total = Number(it.totalPrice || price * q);
                if (!itemMap[name]) {
                  itemMap[name] = { name, category: it.category || 'Cafe Special', qty: 0, revenue: 0 };
                }
                itemMap[name].qty += q;
                itemMap[name].revenue += total;
              });
            }
          });

          const sortedItems = Object.values(itemMap).sort((a, b) => b.revenue - a.revenue);
          const topRev = sortedItems[0]?.revenue || 1;
          const displayStarItems = sortedItems.slice(0, 5).map((it) => ({
            name: it.name,
            category: it.category,
            sales: `${it.qty} sold`,
            revenue: `₹${Math.round(it.revenue).toLocaleString('en-IN')}`,
            pct: Math.max(12, Math.round((it.revenue / topRev) * 100)),
          }));
          setStarItems(displayStarItems);
        } else {
          setStarItems([]);
        }
      } catch {
        setStarItems([]);
      }
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(true);

    const rawTheme = localStorage.getItem('ajalkar_owner_theme');
    if (rawTheme) {
      try {
        const parsed = JSON.parse(rawTheme);
        if (parsed.accentColor) setAccentColor(parsed.accentColor);
      } catch {}
    }

    const rawProfile = localStorage.getItem('ajalkar_owner_profile');
    if (rawProfile) {
      try {
        const parsed = JSON.parse(rawProfile);
        if (parsed.brandName) setBrandName(parsed.brandName);
      } catch {}
    }
  }, [businessId]);

  // Real-Time Event Subscription: Updates dashboard automatically without page refresh!
  useRealTimeSync(
    [
      'BILL_CREATED',
      'BILL_UPDATED',
      'PAYMENT_RECORDED',
      'ORDER_CREATED',
      'ORDER_UPDATED',
      'KOT_CREATED',
      'KOT_UPDATED',
      'TABLE_UPDATED',
      'EXPENSE_CREATED',
      'BRANCH_UPDATED',
      'BRANCH_STATUS_CHANGED',
    ],
    (event) => {
      console.log('[RealTime Dashboard] Live event arrived:', event);
      const bName = event.branchName || `Branch #${event.branchId || 'HQ'}`;
      const alertMsg = event.message || `Activity synchronized from ${bName}`;
      setLiveAlert(alertMsg);

      setTimeout(() => {
        setLiveAlert((prev) => (prev === alertMsg ? null : prev));
      }, 5000);

      loadData(false);
    }
  );

  // Branch map
  const branchMap = useMemo(() => {
    const map: Record<number, string> = { 1: 'Main Branch (HQ)' };
    branches.forEach((b) => {
      map[b.id] = b.branchName;
    });
    return map;
  }, [branches]);

  // Scope-aware KPI totals
  const scopedStats = useMemo(() => {
    if (selectedBranchScope === 'ALL') {
      const sumSales = Object.values(branchSalesMap).reduce((acc, curr) => acc + curr.sales, 0);
      const sumOrders = Object.values(branchSalesMap).reduce((acc, curr) => acc + curr.orders, 0);
      const sales = (dashboardData?.todayTotalSales || 0) > 0 ? Number(dashboardData?.todayTotalSales) : sumSales;
      const orders = (dashboardData?.todayTotalOrders || 0) > 0 ? Number(dashboardData?.todayTotalOrders) : sumOrders;
      const aov = orders > 0 ? Math.round(sales / orders) : 0;
      return { sales, orders, aov, name: 'All Outlets Combined' };
    } else {
      const brId = Number(selectedBranchScope);
      const brData = branchSalesMap[brId] || { sales: 0, orders: 0 };
      const aov = brData.orders > 0 ? Math.round(brData.sales / brData.orders) : 0;
      const brName = branchMap[brId] || `Branch #${brId}`;
      return { sales: brData.sales, orders: brData.orders, aov, name: brName };
    }
  }, [selectedBranchScope, branchSalesMap, dashboardData, branchMap]);

  // 1-Click Toggle Branch Status directly from Central Admin
  const handleToggleBranchStatus = async (branch: CafeBranch) => {
    const nextStatus = branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      // Optimistic update
      setBranches((prev) =>
        prev.map((b) => (b.id === branch.id ? { ...b, status: nextStatus } : b))
      );
      await branchService.toggleBranchStatus(branch.id, nextStatus, businessId);
      loadData(false);
    } catch (err: any) {
      alert(err.message || 'Failed to update branch status');
      loadData(false);
    }
  };

  const activeBranchesCount = branches.filter((b) => b.status === 'ACTIVE').length;
  const formatINR = (val: number) => `₹${Math.round(val || 0).toLocaleString('en-IN')}`;

  return (
    <div className="owner-dashboard-wrapper">
      {/* Real-time live banner */}
      {liveAlert && (
        <div
          style={{
            position: 'sticky',
            top: '12px',
            zIndex: 99,
            backgroundColor: '#064E3B',
            color: '#A7F3D0',
            border: '1px solid #059669',
            padding: '12px 18px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 4px 14px rgba(5, 150, 105, 0.25)',
            marginBottom: '16px',
            animation: 'fadeIn 0.25s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: '#10B981',
                boxShadow: '0 0 10px #10B981',
                display: 'inline-block',
              }}
            />
            <span style={{ fontWeight: 650, fontSize: '0.90rem' }}>
              ⚡ Real-Time Synchronized: {liveAlert}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLiveAlert(null)}
            style={{ background: 'none', border: 'none', color: '#A7F3D0', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 1. Header Box */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div
            className="owner-icon-badge"
            style={{
              backgroundColor: `${accentColor}18`,
              borderColor: `${accentColor}40`,
              color: accentColor,
            }}
          >
            <LayoutDashboard size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 750, color: '#0F172A', letterSpacing: '-0.02em' }}>
                {brandName ? `${brandName} Central Overview` : 'Multi-Branch Central Overview'}
              </h1>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.70rem',
                  color: '#10B981',
                  fontWeight: 700,
                  background: '#ECFDF5',
                  padding: '2px 8px',
                  borderRadius: '12px',
                }}
              >
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10B981' }} />
                Live Sync Active
              </span>
            </div>
            <p style={{ margin: '3px 0 0', fontSize: '0.84rem', color: '#64748B' }}>
              {tr(
                'Consolidated operational pulse, two-way multi-branch management, and real-time transaction intelligence'
              )}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => loadData(false)}
            className="btn-owner-secondary"
            disabled={isRefreshing}
            title={isRefreshing ? 'Syncing...' : 'Refresh overview'}
            aria-label="Refresh Overview"
            style={{
              width: '38px',
              height: '38px',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '9px',
            }}
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={() => navigate('/owner/branches')}
            className="btn-owner-primary"
            style={{
              background: `linear-gradient(135deg, ${accentColor} 0%, #18181B 100%)`,
              boxShadow: `0 2px 8px ${accentColor}40`,
              padding: '9px 16px',
              borderRadius: '9px',
              fontSize: '0.84rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Plus size={15} />
            <span>{tr('Add New Branch')}</span>
          </button>
        </div>
      </div>

      {/* 2. TOP 4 REAL-TIME EXECUTIVE METRIC CARDS */}
      <div className="owner-stat-grid" style={{ marginBottom: '24px' }}>
        <div className="owner-stat-card" style={{ borderLeft: '4px solid #059669' }}>
          <div className="owner-stat-header">
            <span className="owner-stat-label">
              {selectedBranchScope === 'ALL' ? tr("Today's Chain Sales") : `${scopedStats.name} ${tr('Sales')}`}
            </span>
            <ReceiptIndianRupee size={20} style={{ color: '#059669' }} />
          </div>
          <div className="owner-stat-value">{formatINR(scopedStats.sales)}</div>
          <div className="owner-stat-footer">
            <span style={{ color: '#059669', fontWeight: 700 }}>● {tr('Live Streamed')}</span>
            <span className="stat-subtext">{scopedStats.orders} {tr('across customer orders')}</span>
          </div>
        </div>

        <div className="owner-stat-card" style={{ borderLeft: '4px solid #2563EB' }}>
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Total Customer Orders')}</span>
            <ShoppingBag size={20} style={{ color: '#2563EB' }} />
          </div>
          <div className="owner-stat-value">{scopedStats.orders}</div>
          <div className="owner-stat-footer">
            <span style={{ color: '#2563EB', fontWeight: 700 }}>AOV: {formatINR(scopedStats.aov)}</span>
            <span className="stat-subtext">{tr('average ticket size')}</span>
          </div>
        </div>

        <div className="owner-stat-card" style={{ borderLeft: '4px solid #D97706' }}>
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Active Branch Outlets')}</span>
            <Building2 size={20} style={{ color: accentColor }} />
          </div>
          <div className="owner-stat-value">
            {activeBranchesCount} <span style={{ fontSize: '1rem', color: '#64748B', fontWeight: 500 }}>/ {branches.length}</span>
          </div>
          <div className="owner-stat-footer">
            <span style={{ color: '#059669', fontWeight: 700 }}>{branches.length - activeBranchesCount === 0 ? tr('100% Operational') : `${branches.length - activeBranchesCount} ${tr('Deactivated')}`}</span>
            <span className="stat-subtext">{tr('Central Master')}</span>
          </div>
        </div>

        <div className="owner-stat-card" style={{ borderLeft: '4px solid #7C3AED' }}>
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Multi-Branch Real-Time Sync')}</span>
            <Activity size={20} style={{ color: '#7C3AED' }} />
          </div>
          <div className="owner-stat-value" style={{ fontSize: '1.25rem', color: '#059669', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#10B981', boxShadow: '0 0 10px #10B981' }} />
            <span>{tr('Connected')}</span>
          </div>
          <div className="owner-stat-footer">
            <span style={{ color: '#7C3AED', fontWeight: 700 }}>Bidirectional</span>
            <span className="stat-subtext">SSE + Central SQL DB</span>
          </div>
        </div>
      </div>

      {/* 3. CHARTS ROW */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        {/* Chart 1: Revenue Velocity */}
        <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 className="owner-panel-title" style={{ fontSize: '0.96rem', margin: 0 }}>
                {tr('7-Day Multi-Branch Revenue Velocity')}
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                {tr('Daily sales trajectory across all cafe outlets (Mon to Sun)')}
              </p>
            </div>
            <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#059669', background: '#ECFDF5', padding: '3px 8px', borderRadius: '6px' }}>
              {tr('Weekly Pace')}: {formatINR(weeklyPace)}
            </span>
          </div>

          <div style={{ height: '180px', display: 'flex', alignItems: 'flex-end', gap: '12px', paddingTop: '10px' }}>
            {weeklyTrends.map((t, idx) => {
              const isToday = idx === weeklyTrends.length - 1;
              return (
                <div
                  key={t.day}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}
                  tabIndex={0}
                  aria-label={`${t.day}: ${formatINR(t.sales)} across ${t.orders} orders`}
                >
                  <div style={{ fontSize: '0.70rem', fontWeight: 700, color: isToday ? accentColor : '#64748B', marginBottom: '6px' }}>
                    {formatINR(t.sales)}
                  </div>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '38px',
                      height: `${t.heightPercent}%`,
                      background: isToday
                        ? `linear-gradient(180deg, ${accentColor} 0%, #18181B 100%)`
                        : 'linear-gradient(180deg, #E2E8F0 0%, #CBD5E1 100%)',
                      borderRadius: '6px 6px 2px 2px',
                      transition: 'all 0.2s ease',
                      boxShadow: isToday ? `0 4px 12px ${accentColor}44` : 'none',
                    }}
                  />
                  <div style={{ fontSize: '0.74rem', fontWeight: isToday ? 750 : 500, color: isToday ? '#0F172A' : '#64748B', marginTop: '8px' }}>
                    {t.day}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Peak Hours Rush Heatmap */}
        <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 className="owner-panel-title" style={{ fontSize: '0.96rem', margin: 0 }}>
                {tr('Peak Rush Hours Heatmap')}
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                {tr('Hourly footfall distribution across dining shifts')}
              </p>
            </div>
            <Clock size={16} color="#64748B" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {peakHours.map((h, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.80rem', fontWeight: 600, marginBottom: '4px' }}>
                  <span style={{ color: '#0F172A' }}>{h.title} <span style={{ color: '#64748B', fontWeight: 400 }}>({h.label})</span></span>
                  <span style={{ color: h.color, fontWeight: 750 }}>{h.share} · {h.cups}</span>
                </div>
                <div style={{ height: '7px', background: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: h.share, height: '100%', background: h.color, borderRadius: '4px' }} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '16px', padding: '10px 12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.76rem', color: '#64748B' }}>
            <strong>{tr('Staffing Insight')}:</strong> {peakInsight}
          </div>
        </div>
      </div>

      {/* 4. REAL-TIME BRANCH CONTROL & OPERATIONS GRID */}
      <div className="owner-panel" style={{ padding: '22px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 className="owner-panel-title" style={{ fontSize: '1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>{tr('Centralized Branch Control')}</span>
              <span style={{ fontSize: '0.74rem', padding: '2px 8px', borderRadius: '12px', background: '#ECFDF5', color: '#065F46', fontWeight: 700 }}>
                {branches.length} {tr('Connected Outlets')}
              </span>
            </h3>
            <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
              {tr('Real-time monitoring and 1-click administrative control over branch operations')}
            </p>
          </div>

          <button
            onClick={() => navigate('/owner/branches')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              background: 'none',
              border: 'none',
              color: accentColor,
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span>{tr('Branch Settings')}</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#64748B' }}>
                <th style={{ padding: '10px 14px', fontWeight: 650 }}>{tr('Branch Outlet')}</th>
                <th style={{ padding: '10px 14px', fontWeight: 650 }}>{tr('Code & Location')}</th>
                <th style={{ padding: '10px 14px', fontWeight: 650 }}>{tr('Branch Manager')}</th>
                <th style={{ padding: '10px 14px', fontWeight: 650, textAlign: 'right' }}>{tr("Today's Sales")}</th>
                <th style={{ padding: '10px 14px', fontWeight: 650, textAlign: 'center' }}>{tr('Orders')}</th>
                <th style={{ padding: '10px 14px', fontWeight: 650, textAlign: 'center' }}>{tr('Operational Status')}</th>
                <th style={{ padding: '10px 14px', fontWeight: 650, textAlign: 'center' }}>{tr('Admin Controls')}</th>
              </tr>
            </thead>
            <tbody>
              {branches.map((b) => {
                const bStat = branchSalesMap[b.id] || { sales: 0, orders: 0 };
                const isActive = b.status === 'ACTIVE';

                return (
                  <tr
                    key={b.id}
                    style={{ borderBottom: '1px solid #F1F5F9', transition: 'background-color 0.15s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '6px',
                            background: `${accentColor}18`,
                            color: accentColor,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Coffee size={15} />
                        </div>
                        <span>{b.branchName}</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#64748B' }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{b.branchCode || `BR-${b.id}`}</div>
                      <div style={{ fontSize: '0.72rem' }}>{b.city || 'Pune'}, {b.state || 'Maharashtra'}</div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#64748B' }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{b.managerName || 'General Manager'}</div>
                      <div style={{ fontSize: '0.72rem' }}>{b.phone || '9876543210'}</div>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 800, color: '#0F172A', fontSize: '0.90rem' }}>
                      {formatINR(bStat.sales)}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center', color: '#64748B', fontWeight: 600 }}>
                      {bStat.orders}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '0.72rem',
                          fontWeight: 750,
                          background: isActive ? '#ECFDF5' : '#FEF2F2',
                          color: isActive ? '#065F46' : '#991B1B',
                          border: `1px solid ${isActive ? '#A7F3D0' : '#FECACA'}`,
                        }}
                      >
                        {isActive ? `● ${tr('Active')}` : `○ ${tr('Inactive')}`}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleBranchStatus(b)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: `1px solid ${isActive ? '#FECACA' : '#A7F3D0'}`,
                            background: isActive ? '#FFF1F2' : '#F0FDF4',
                            color: isActive ? '#DC2626' : '#16A34A',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                          title={isActive ? 'Deactivate Branch' : 'Activate Branch'}
                        >
                          {isActive ? <PowerOff size={13} /> : <Power size={13} />}
                          <span>{isActive ? tr('Deactivate') : tr('Activate')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => navigate('/owner/reports')}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: '1px solid #CBD5E1',
                            background: '#FFFFFF',
                            color: '#0F172A',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                          title="View Branch Reports"
                        >
                          Reports
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. BOTTOM GRID: Real-Time Live Feed + Top Star Items */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Module 1: Live Transactions Stream */}
        <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 className="owner-panel-title" style={{ fontSize: '0.96rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block' }} />
                <span>{tr('Live Chain Activity Stream')}</span>
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                {tr('Real-time invoices created across all branches')}
              </p>
            </div>

            <button
              onClick={() => navigate('/owner/reports')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                background: 'none',
                border: 'none',
                color: accentColor,
                fontSize: '0.80rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>{tr('View Reports')}</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {allRecentBills.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '28px 10px', color: '#94A3B8' }}>
                <ReceiptIndianRupee size={28} style={{ margin: '0 auto 6px', opacity: 0.4 }} />
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#64748B' }}>{tr('No Bills Logged Yet')}</div>
                <div style={{ fontSize: '0.72rem' }}>{tr('Invoices generated at branches will stream here live.')}</div>
              </div>
            ) : (
              allRecentBills.map((b) => {
                const bId = (b as any).branchId != null ? Number((b as any).branchId) : 1;
                const bName = branchMap[bId] || `Branch #${bId}`;
                const dt = b.createdAt ? new Date(b.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-';

                return (
                  <div
                    key={b.id || b.billNumber}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      background: '#FFFFFF',
                      fontSize: '0.80rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <span
                        style={{
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: bId === 1 ? '#EEF2FF' : '#ECFDF5',
                          color: bId === 1 ? '#4338CA' : '#047857',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {bName}
                      </span>
                      <span style={{ fontWeight: 700, color: '#0F172A' }}>{b.billNumber || b.id}</span>
                      <span style={{ color: '#64748B', fontSize: '0.72rem' }}>
                        {b.tableNumber ? `Table ${b.tableNumber}` : b.orderType}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{dt}</span>
                      <span style={{ fontWeight: 800, color: '#059669' }}>
                        ₹{Number(b.grandTotal || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Module 2: Star Items */}
        <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 className="owner-panel-title" style={{ fontSize: '0.96rem', margin: 0 }}>
                {tr('Top Menu Performers')}
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                {tr('Star items driving chain sales today')}
              </p>
            </div>

            <button
              onClick={() => navigate('/owner/reports')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                background: 'none',
                border: 'none',
                color: accentColor,
                fontSize: '0.80rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>{tr('Full Reports')}</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {starItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '28px 10px', color: '#94A3B8' }}>
                <Coffee size={28} style={{ margin: '0 auto 6px', opacity: 0.4 }} />
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#64748B' }}>{tr('No Menu Items Sold Yet Today')}</div>
                <div style={{ fontSize: '0.72rem' }}>{tr('Punched items will dynamically appear here in real-time.')}</div>
              </div>
            ) : (
              starItems.map((item, idx) => (
                <div key={idx}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontWeight: 700, color: '#94A3B8', fontSize: '0.74rem' }}>#{idx + 1}</span>
                      <span style={{ fontWeight: 650, color: '#0F172A' }}>{tDb(item.name)}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '0.74rem', color: '#64748B' }}>{item.sales}</span>
                      <span style={{ fontWeight: 750, color: '#0F172A' }}>{item.revenue}</span>
                    </div>
                  </div>
                  <div style={{ height: '5px', background: '#F1F5F9', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${item.pct}%`, height: '100%', background: accentColor, borderRadius: '3px' }} />
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid #F1F5F9' }}>
            <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
              {tr('Want Day, Week & Month exports?')}
            </span>
            <button
              onClick={() => navigate('/owner/reports')}
              className="btn-owner-secondary"
              style={{ fontSize: '0.74rem', padding: '4px 10px' }}
            >
              <BarChart3 size={13} />
              <span>{tr('Detailed Analytics')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

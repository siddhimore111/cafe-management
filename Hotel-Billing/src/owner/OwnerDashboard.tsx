import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { branchService } from '../services/branchService';
import { ownerService, DashboardOverview, BranchSalesSummary } from '../services/ownerService';
import { cafeService } from '../services/cafeService';
import { CafeBranch } from '../types';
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
  Clock,
  BarChart3,
} from 'lucide-react';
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

const DEFAULT_BRANCHES: CafeBranch[] = [
  {
    id: 1,
    businessId: 1,
    branchName: 'Main Branch (HQ)',
    branchCode: 'HQ-01',
    address: 'Primary Location',
    city: 'Pune',
    state: 'Maharashtra',
    phone: '9876543210',
    managerName: 'General Manager',
    status: 'ACTIVE',
  },
];

const DUMMY_BRANCH_NAMES = [
  'FC Road Flagship Cafe',
  'Kothrud Roastery & Bistro',
  'Hinjewadi IT Express Counter',
];

export const OwnerDashboard: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;
  const navigate = useNavigate();

  const [branches, setBranches] = useState<CafeBranch[]>(() => {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_cafe_branches') : null;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed.filter((b: CafeBranch) => !DUMMY_BRANCH_NAMES.includes(b.branchName));
          if (clean.length > 0) return clean;
        }
      } catch {}
    }
    return DEFAULT_BRANCHES;
  });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accentColor, setAccentColor] = useState<string>('#D97706');
  const [brandName, setBrandName] = useState<string>('AJALKAR Cafe & Bistro');
  const [dashboardData, setDashboardData] = useState<DashboardOverview | null>(null);
  const [branchSalesMap, setBranchSalesMap] = useState<Record<number, { sales: number; orders: number }>>({});
  const [weeklyTrends, setWeeklyTrends] = useState<DailyTrend[]>([]);
  const [weeklyPace, setWeeklyPace] = useState<number>(0);
  const [peakHours, setPeakHours] = useState<PeakHourItem[]>([]);
  const [peakInsight, setPeakInsight] = useState<string>('Real-time footfall from customer bills');
  const [starItems, setStarItems] = useState<StarItemDisplay[]>([]);

  // Load branches and settings
  const loadData = async () => {
    try {
      setLoading(true);
      const raw = localStorage.getItem('ajalkar_cafe_branches');
      let localBranches: CafeBranch[] = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            localBranches = parsed.filter((b: CafeBranch) => !DUMMY_BRANCH_NAMES.includes(b.branchName));
          }
        } catch {}
      }

      let apiBranches: CafeBranch[] = [];
      try {
        const res = await branchService.getBranches(businessId);
        if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
          apiBranches = res.data;
        }
      } catch (e) {
        console.warn('Could not fetch branches from API:', e);
      }

      if (apiBranches.length > 0) {
        // Merge API branches with any locally cached user branches
        const missingFromApi = localBranches.filter(
          (lb) => !apiBranches.some((b) => b.id === lb.id || (lb.branchCode && b.branchCode === lb.branchCode) || (b.branchName?.trim().toLowerCase() === lb.branchName?.trim().toLowerCase()))
        );
        const combined = [...apiBranches, ...missingFromApi];
        setBranches(combined);
      } else if (localBranches.length > 0) {
        setBranches(localBranches);
      } else {
        setBranches(DEFAULT_BRANCHES);
      }

      const salesMap: Record<number, { sales: number; orders: number }> = {};
      let liveTodaySales = 0;
      let liveTodayOrders = 0;

      // 1. Fetch live owner analytics dashboard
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
        console.warn('Owner dashboard API unavailable, checking cafe bills:', dashErr);
      }

      // 2. Reconcile with cafe bills if available
      let allBills: any[] = [];
      try {
        const bills = await cafeService.getBills();
        if (Array.isArray(bills) && bills.length > 0) {
          allBills = bills;
          bills.forEach((b: any) => {
            if (b.status !== 'CANCELLED') {
              const bId = Number(b.branchId || 1);
              if (!salesMap[bId]) {
                salesMap[bId] = { sales: 0, orders: 0 };
              }
              if (!salesMap[bId].sales) {
                salesMap[bId].sales += Number(b.grandTotal || b.totalAmount || 0);
                salesMap[bId].orders += 1;
              }
            }
          });
        }
      } catch (billsErr) {
        console.warn('Bills lookup error:', billsErr);
      }

      setBranchSalesMap(salesMap);

      const computedTodaySales = liveTodaySales > 0
        ? liveTodaySales
        : Object.values(salesMap).reduce((acc, curr) => acc + curr.sales, 0);

      const computedTodayOrders = liveTodayOrders > 0
        ? liveTodayOrders
        : Object.values(salesMap).reduce((acc, curr) => acc + curr.orders, 0);

      // Compute dynamic 7-Day Revenue Velocity from actual bills
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const todayDate = new Date();
      const dailyBuckets: { dateStr: string; dayLabel: string; isToday: boolean }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(todayDate);
        d.setDate(todayDate.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayName = days[d.getDay()];
        dailyBuckets.push({
          dateStr,
          dayLabel: i === 0 ? `${dayName} (Today)` : dayName,
          isToday: i === 0,
        });
      }

      const salesByDate: Record<string, { sales: number; orders: number }> = {};
      allBills.forEach((b: any) => {
        if (b.status !== 'CANCELLED') {
          const raw = b.createdAt || b.billDate || '';
          const bDate = raw ? raw.substring(0, 10) : '';
          if (bDate) {
            if (!salesByDate[bDate]) salesByDate[bDate] = { sales: 0, orders: 0 };
            salesByDate[bDate].sales += Number(b.grandTotal || b.totalAmount || 0);
            salesByDate[bDate].orders += 1;
          }
        }
      });

      const trends: DailyTrend[] = dailyBuckets.map((bkt) => {
        let s = salesByDate[bkt.dateStr]?.sales || 0;
        let o = salesByDate[bkt.dateStr]?.orders || 0;
        if (bkt.isToday && s === 0 && computedTodaySales > 0) {
          s = computedTodaySales;
          o = computedTodayOrders;
        }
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

      // Compute Peak Rush Hours dynamically from actual bills
      let morningOrders = 0;
      let lunchOrders = 0;
      let eveningOrders = 0;
      let lateOrders = 0;

      allBills.forEach((b: any) => {
        if (b.status !== 'CANCELLED') {
          const d = b.createdAt ? new Date(b.createdAt) : new Date();
          const hr = d.getHours();
          if (hr >= 8 && hr < 11) morningOrders++;
          else if (hr >= 11 && hr < 17) lunchOrders++;
          else if (hr >= 17 && hr < 20) eveningOrders++;
          else lateOrders++;
        }
      });

      if (computedTodayOrders > 0 && (morningOrders + lunchOrders + eveningOrders + lateOrders === 0)) {
        lunchOrders = computedTodayOrders;
      }

      const totalShiftOrders = morningOrders + lunchOrders + eveningOrders + lateOrders;
      const getShiftPct = (cnt: number) =>
        totalShiftOrders > 0 ? `${Math.round((cnt / totalShiftOrders) * 100)}%` : '0%';

      const peakList: PeakHourItem[] = [
        { label: '8 AM - 11 AM', title: 'Morning Coffee Rush', share: getShiftPct(morningOrders), color: '#2563EB', cups: `${morningOrders} ${morningOrders === 1 ? 'order' : 'orders'}` },
        { label: '11 AM - 4 PM', title: 'Lunch & Quick Meals', share: getShiftPct(lunchOrders), color: '#059669', cups: `${lunchOrders} ${lunchOrders === 1 ? 'order' : 'orders'}` },
        { label: '5 PM - 8 PM', title: 'Evening Bistro Snacks', share: getShiftPct(eveningOrders), color: accentColor, cups: `${eveningOrders} ${eveningOrders === 1 ? 'order' : 'orders'}` },
        { label: '8 PM - 11 PM', title: 'Late Chill & Desserts', share: getShiftPct(lateOrders), color: '#7C3AED', cups: `${lateOrders} ${lateOrders === 1 ? 'order' : 'orders'}` },
      ];
      setPeakHours(peakList);

      if (totalShiftOrders > 0) {
        const shifts = [
          { name: 'Lunch & Quick Meals (11 AM - 4 PM)', count: lunchOrders },
          { name: 'Evening Bistro Snacks (5 PM - 8 PM)', count: eveningOrders },
          { name: 'Morning Coffee Rush (8 AM - 11 AM)', count: morningOrders },
          { name: 'Late Chill & Desserts (8 PM - 11 PM)', count: lateOrders },
        ];
        shifts.sort((a, b) => b.count - a.count);
        const topShift = shifts[0];
        const topPct = Math.round((topShift.count / totalShiftOrders) * 100);
        setPeakInsight(`${topShift.name} is the primary shift driving ${topPct}% of order footfall.`);
      } else {
        setPeakInsight('No customer order footfall recorded yet today across outlets.');
      }

      // Fetch Star Menu items from real orders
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
          const displayStarItems = sortedItems.map((it) => ({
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
      } catch (err) {
        console.warn('Orders lookup for star items failed:', err);
        setStarItems([]);
      }
    } catch (err) {
      console.warn('API unavailable, reading local branch cache', err);
      const raw = localStorage.getItem('ajalkar_cafe_branches');
      if (raw) setBranches(JSON.parse(raw));
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();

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

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadData();
  };

  const activeBranchesCount = branches.filter((b) => b.status === 'ACTIVE').length;
  const sumRecordedBranchSales = Object.values(branchSalesMap).reduce((acc, curr) => acc + curr.sales, 0);
  const sumRecordedBranchOrders = Object.values(branchSalesMap).reduce((acc, curr) => acc + curr.orders, 0);

  const totalGrossToday = dashboardData?.todayTotalSales != null && dashboardData.todayTotalSales > 0
    ? Number(dashboardData.todayTotalSales)
    : sumRecordedBranchSales > 0
    ? sumRecordedBranchSales
    : 0;

  const totalOrdersToday = dashboardData?.todayTotalOrders != null && dashboardData.todayTotalOrders > 0
    ? Number(dashboardData.todayTotalOrders)
    : sumRecordedBranchOrders > 0
    ? sumRecordedBranchOrders
    : 0;

  const aovToday = totalOrdersToday > 0 ? Math.round(totalGrossToday / totalOrdersToday) : 0;

  const formatINR = (val: number) => `₹${Math.round(val || 0).toLocaleString('en-IN')}`;

  return (
    <div className="owner-dashboard-wrapper">
      {/* 1. Executive Header */}
      <div className="owner-page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: accentColor,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                background: `${accentColor}18`,
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              Central Command
            </span>
            <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
              · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <h1 className="owner-page-title">{brandName} Overview</h1>
          <p className="owner-page-subtitle">
            Centralized operational pulse, multi-branch revenue analytics, and performance intelligence
          </p>
        </div>

        <div className="owner-header-actions">
          <button
            onClick={handleRefresh}
            className="btn-owner-secondary"
            disabled={isRefreshing}
            style={{ fontSize: '0.80rem', padding: '7px 13px', borderRadius: '8px' }}
          >
            <RefreshCw size={13} className={isRefreshing ? 'spin' : ''} />
            <span>{isRefreshing ? 'Syncing...' : 'Live Sync'}</span>
          </button>

          <button
            onClick={() => navigate('/owner/branches')}
            className="btn-owner-primary"
            style={{
              background: `linear-gradient(135deg, ${accentColor} 0%, #18181B 100%)`,
              boxShadow: `0 2px 8px ${accentColor}40`,
              fontSize: '0.80rem',
              padding: '7px 14px',
              borderRadius: '8px',
            }}
          >
            <Plus size={14} />
            <span>Add New Branch</span>
          </button>
        </div>
      </div>

      {/* 2. TOP 4 REAL-TIME EXECUTIVE METRIC CARDS */}
      <div className="owner-stat-grid" style={{ marginBottom: '24px' }}>
        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Today's Chain Sales</span>
            <ReceiptIndianRupee size={20} style={{ color: '#059669' }} />
          </div>
          <div className="owner-stat-value">{formatINR(totalGrossToday)}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">Live POS</span>
            <span>across {activeBranchesCount} active outlets</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Total Bills Punched</span>
            <ShoppingBag size={20} style={{ color: '#2563EB' }} />
          </div>
          <div className="owner-stat-value">{totalOrdersToday.toLocaleString('en-IN')}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">Today's Footfall</span>
            <span>avg {activeBranchesCount > 0 ? (totalOrdersToday / activeBranchesCount).toFixed(1) : 0} orders / branch</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Active Cafe Outlets</span>
            <GitBranch size={20} style={{ color: accentColor }} />
          </div>
          <div className="owner-stat-value">{activeBranchesCount} / {branches.length}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">100% Online</span>
            <span>real-time POS sync</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Average Order Value</span>
            <TrendingUp size={20} style={{ color: '#7C3AED' }} />
          </div>
          <div className="owner-stat-value">{formatINR(aovToday)}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">{totalOrdersToday > 0 ? 'Active AOV' : 'Zero Sales'}</span>
            <span>{totalOrdersToday > 0 ? 'per completed customer ticket' : 'awaiting first order'}</span>
          </div>
        </div>
      </div>

      {/* 3. ANALYTICS CHARTS SECTION */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        
        {/* Chart 1: 7-Day Revenue Velocity Bar Chart */}
        <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 className="owner-panel-title" style={{ fontSize: '0.96rem', margin: 0 }}>
                7-Day Multi-Branch Revenue Velocity
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                Daily sales trajectory across all cafe outlets (Mon to Sun)
              </p>
            </div>
            <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#059669', background: '#ECFDF5', padding: '3px 8px', borderRadius: '6px' }}>
              Weekly Pace: {formatINR(weeklyPace)}
            </span>
          </div>

          {/* Visual Bar Chart with Keyboard Accessibility & Tooltips */}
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
                Peak Rush Hours Heatmap
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                Hourly footfall distribution across dining shifts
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
            <strong>Staffing Insight:</strong> {peakInsight}
          </div>
        </div>
      </div>

      {/* 4. MODULES SUMMARY GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        
        {/* Module 1 Preview: Active Branches Grid */}
        <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 className="owner-panel-title" style={{ fontSize: '0.96rem', margin: 0 }}>
                Active Cafe Branches ({branches.length})
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                Live branch status and today's sales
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
                fontSize: '0.80rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>Manage All</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {branches.map((b, idx) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                  transition: 'transform 0.1s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: `${accentColor}18`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: accentColor,
                      flexShrink: 0,
                    }}
                  >
                    <Coffee size={16} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.branchName}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>{b.city || 'Pune'}</span>
                      <span>·</span>
                      <span>{b.managerName || 'Manager'}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexShrink: 0 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F172A' }}>
                      {(() => {
                        const bStat = branchSalesMap[b.id];
                        const bSales = bStat != null ? bStat.sales : 0;
                        return formatINR(bSales);
                      })()}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#059669', fontWeight: 600 }}>
                      ● Online POS
                    </div>
                  </div>

                  <span className={`status-pill ${b.status?.toLowerCase() === 'active' ? 'active' : 'inactive'}`} style={{ fontSize: '0.72rem' }}>
                    {b.status || 'ACTIVE'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Module 2 Preview: Star Items Velocity */}
        <div className="owner-panel" style={{ padding: '22px', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 className="owner-panel-title" style={{ fontSize: '0.96rem', margin: 0 }}>
                Top Menu Performers
              </h3>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                Star items driving chain sales today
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
              <span>Full Reports</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {starItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '28px 10px', color: '#94A3B8' }}>
                <Coffee size={28} style={{ margin: '0 auto 6px', opacity: 0.4 }} />
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#64748B' }}>No Menu Items Sold Yet Today</div>
                <div style={{ fontSize: '0.72rem' }}>Punched items will dynamically appear here in real-time.</div>
              </div>
            ) : (
              starItems.map((item, idx) => (
                <div key={idx}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontWeight: 700, color: '#94A3B8', fontSize: '0.74rem' }}>#{idx + 1}</span>
                      <span style={{ fontWeight: 650, color: '#0F172A' }}>{item.name}</span>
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
              Want Day, Week &amp; Month exports?
            </span>
            <button
              onClick={() => navigate('/owner/reports')}
              className="btn-owner-secondary"
              style={{ fontSize: '0.74rem', padding: '4px 10px' }}
            >
              <BarChart3 size={13} />
              <span>Detailed Analytics</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

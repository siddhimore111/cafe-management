import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Building2,
  GitBranch,
  CreditCard,
  Clock,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Coffee,
  Crown,
  XCircle,
} from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { useToast } from '../../../context/ToastContext';
import { SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn } from '../components/SuperAdminUI';

const PLAN_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#7C3AED'];

const PERIOD_PILLS = [
  { key: 'TODAY', label: 'Today' },
  { key: 'LAST_7_DAYS', label: 'Last 7 days' },
  { key: 'LAST_30_DAYS', label: 'Last 30 days' },
  { key: 'THIS_MONTH', label: 'This month' },
  { key: 'THIS_YEAR', label: 'This year' },
  { key: 'CUSTOM', label: 'Custom date range' },
];

const fmtMoney = (v: any) =>
  `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const toIsoDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const DashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [range, setRange] = useState('THIS_MONTH');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<any>(null);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (selectedRange = range, silent = false, isManual = false) => {
    if (!silent) setLoading(true);
    if (isManual) setRefreshing(true);
    setError('');
    try {
      const params: any = { range: selectedRange, _t: Date.now() };
      if (selectedRange === 'LAST_30_DAYS') {
        const now = new Date();
        const s = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
        params.range = 'CUSTOM';
        params.startDate = toIsoDate(s);
        params.endDate = toIsoDate(now);
      } else if (selectedRange === 'CUSTOM' && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }

      const [dashRes, bizRes, subRes, payRes] = await Promise.all([
        superAdminApi.get('/superadmin/dashboard', { params }),
        superAdminApi.get('/superadmin/businesses', { params: { page: 0, size: 500, _t: Date.now() } }).catch(() => null),
        superAdminApi.get('/superadmin/subscriptions', { params: { page: 0, size: 500, _t: Date.now() } }).catch(() => null),
        superAdminApi.get('/superadmin/payments', { params: { page: 0, size: 500, _t: Date.now() } }).catch(() => null),
      ]);
      setData(dashRes.data?.data);
      if (bizRes) setBusinesses(bizRes.data?.data?.content || []);
      if (subRes) setSubscriptions(subRes.data?.data?.content || []);
      if (payRes) setPayments(payRes.data?.data?.content || []);
      if (isManual) showToast('success', 'Dashboard data refreshed');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to load dashboard analytics';
      if (!silent) setError(msg);
      if (isManual) showToast('error', msg);
    } finally {
      if (!silent) setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, [range, startDate, endDate, showToast]);

  useEffect(() => {
    void fetchDashboard('THIS_MONTH');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useSuperAdminLiveSync(() => {
    void fetchDashboard(range, true);
  }, [range, startDate, endDate, fetchDashboard]);

  const cafeDonutData = useMemo(() => {
    const counts = {
      Yearly: Number(data?.yearlyPlanCount ?? 0),
      '3-Year': Number(data?.threeYearPlanCount ?? 0),
      Lifetime: Number(data?.lifetimePlanCount ?? 0),
      '28-Day Trial': Number(data?.activeTrials ?? 0),
    };
    const entries = Object.entries(counts).map(([name, value]) => ({ name, value }));
    const total = entries.reduce((s, e) => s + e.value, 0);
    return total > 0 ? entries : [{ name: 'Cafe System', value: 1 }];
  }, [data]);

  const failedTxnsCount = useMemo(
    () => payments.filter((p) => String(p.status || '').toUpperCase() === 'FAILED').length,
    [payments]
  );

  const lifetimeCount = useMemo(() => {
    if (data?.lifetimePlanCount != null) return data.lifetimePlanCount;
    return subscriptions.filter((s) => String(s.planType || '').toUpperCase() === 'LIFETIME').length;
  }, [data, subscriptions]);

  // Cafe-only KPI Cards
  const kpis = data
    ? [
        {
          label: 'Total Businesses',
          value: data.totalBusinesses ?? 0,
          sub: `${data.activeBusinesses ?? 0} active`,
          icon: Building2,
          color: '#4F46E5',
        },
        {
          label: 'Cafe System',
          value: businesses.length || (data.totalBusinesses ?? 0),
          sub: 'Cafe POS & KOT',
          icon: Coffee,
          color: '#F59E0B',
        },
        {
          label: 'Total Branches',
          value: data.totalBranches ?? 0,
          sub: `${data.activeBranches ?? 0} active outlets`,
          icon: GitBranch,
          color: '#0284C7',
        },
        {
          label: 'Active Subs',
          value: data.activePaidSubscriptions ?? 0,
          sub: `Y:${data.yearlyPlanCount ?? 0} | 3Y:${data.threeYearPlanCount ?? 0}`,
          icon: CreditCard,
          color: '#059669',
        },
        {
          label: '28-Day Trials',
          value: data.activeTrials ?? 0,
          sub: 'Active free trials',
          icon: Clock,
          color: '#2563EB',
        },
        {
          label: 'Expired Subs',
          value: data.expiredSubscriptions ?? 0,
          sub: `${data.expiringSoon7Days ?? 0} expiring in 7d`,
          icon: XCircle,
          color: '#DC2626',
        },
        {
          label: 'Lifetime Plans',
          value: lifetimeCount,
          sub: 'Perpetual licenses',
          icon: Crown,
          color: '#7C3AED',
        },
        {
          label: 'Gross Revenue (Filtered)',
          value: fmtMoney(
            range === 'TODAY'
              ? data.todayRevenue
              : range === 'THIS_MONTH'
              ? data.monthlyRevenue
              : data.totalRevenue
          ),
          sub: `All-time: ${fmtMoney(data.totalRevenue)}`,
          icon: TrendingUp,
          color: '#4F46E5',
        },
        {
          label: 'Pending / Failed Txns',
          value: `${data.pendingPaymentsCount ?? 0} / ${failedTxnsCount}`,
          sub: `Refunds: ${fmtMoney(data.totalRefundsAmount)}`,
          icon: AlertTriangle,
          color: '#D97706',
        },
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header + Interactive Period Pills */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
            Super Admin Command Center
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <style>{`@keyframes saSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
          <button
            type="button"
            title="Refresh"
            aria-label="Refresh"
            disabled={refreshing}
            style={{ ...saPrimaryBtn, padding: '9px 11px', opacity: refreshing ? 0.75 : 1 }}
            onClick={() => void fetchDashboard(range, true, true)}
          >
            <RefreshCw size={16} style={{ animation: refreshing ? 'saSpin 0.8s linear infinite' : undefined }} />
          </button>
        </div>
      </div>

      {/* Interactive Filter Bar */}
      <div style={{ ...saCardStyle, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {PERIOD_PILLS.map((p) => {
            const active = range === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => {
                  setRange(p.key);
                  if (p.key !== 'CUSTOM') void fetchDashboard(p.key);
                }}
                style={{
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: active ? '1px solid #4F46E5' : '1px solid #E2E8F0',
                  background: active ? '#4F46E5' : '#F8FAFC',
                  color: active ? '#FFFFFF' : '#334155',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {range === 'CUSTOM' && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="date" style={{ ...saInputStyle, width: '150px' }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <input type="date" style={{ ...saInputStyle, width: '150px' }} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            <button type="button" style={saPrimaryBtn} onClick={() => fetchDashboard('CUSTOM')}>Apply</button>
          </div>
        )}
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '14px' }}>
          {error}
        </div>
      )}

      {loading && !data ? (
        <div style={{ ...saCardStyle, padding: '40px', textAlign: 'center', color: '#475569', fontSize: '15px' }}>
          Loading live platform metrics...
        </div>
      ) : data ? (
        <>
          {/* 11 KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 215px), 1fr))', gap: '14px' }}>
            {kpis.map((k, idx) => {
              const Icon = k.icon;
              return (
                <div
                  key={idx}
                  style={{
                    ...saCardStyle,
                    padding: '16px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '10px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                      {k.label}
                    </div>
                    <div style={{ fontSize: '23px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>
                      {k.value}
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '4px' }}>{k.sub}</div>
                  </div>
                  <div style={{ padding: '10px', borderRadius: '10px', background: `${k.color}15`, color: k.color, flexShrink: 0 }}>
                    <Icon size={20} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* 2 Primary Charts from Image 1 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '16px' }}>
            <ChartCard title="Revenue Trend (Smooth Indigo Curve)">
              <ResponsiveContainer width="100%" height={270}>
                <AreaChart data={data.dailyRevenueTrend || []}>
                  <defs>
                    <linearGradient id="indigoRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip formatter={(val: any) => fmtMoney(val)} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    name="Revenue"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    fill="url(#indigoRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Cafe Subscription Plan Share">
              <ResponsiveContainer width="100%" height={270}>
                <PieChart>
                  <Pie
                    data={cafeDonutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={4}
                    label
                  >
                    {cafeDonutData.map((_, i) => (
                      <Cell key={i} fill={PLAN_COLORS[i % PLAN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Live Operational Tables */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '16px' }}>
            <MiniTable
              title="Recent Businesses"
              headers={['Business', 'City', 'Status']}
              rows={(data.recentBusinesses || []).map((b: any) => [b.businessName, b.city || '—', <SaStatusBadge status={b.status} />])}
            />
            <MiniTable
              title="Recent Subscription Payments"
              headers={['Ref', 'Business', 'Amount', 'Status']}
              rows={(data.recentPayments || []).map((p: any) => [p.paymentRef, p.businessName, fmtMoney(p.totalAmount), <SaStatusBadge status={p.status} />])}
            />
            <MiniTable
              title="Upcoming Expirations"
              headers={['Business / Branch', 'Plan', 'Expires']}
              rows={(data.expiringSubscriptions || []).map((s: any) => [
                `${s.businessName} (${s.branchName})`,
                s.planType,
                s.expiresAtUtc ? new Date(s.expiresAtUtc).toLocaleDateString() : 'LIFETIME',
              ])}
            />
            <MiniTable
              title="Recent Support Tickets"
              headers={['Ticket #', 'Business', 'Priority', 'Status']}
              rows={(data.recentOpenTickets || []).map((t: any) => [
                t.ticketNumber,
                t.businessName,
                <SaStatusBadge status={t.priority} />,
                <SaStatusBadge status={t.status} />,
              ])}
            />
          </div>
        </>
      ) : null}
    </div>
  );
};

const ChartCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ ...saCardStyle, padding: '18px 20px' }}>
    <h3 style={{ margin: '0 0 14px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>{title}</h3>
    {children}
  </div>
);

const MiniTable: React.FC<{ title: string; headers: string[]; rows: React.ReactNode[][] }> = ({
  title,
  headers,
  rows,
}) => (
  <div style={saCardStyle}>
    <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', fontWeight: 700, fontSize: '16px', color: '#0F172A' }}>
      {title}
    </div>
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
        <thead>
          <tr style={{ background: '#F8FAFC', textAlign: 'left', color: '#475569', fontSize: '13.5px' }}>
            {headers.map((h, i) => (
              <th key={i} style={{ padding: '10px 12px' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} style={{ padding: '18px', textAlign: 'center', color: '#475569' }}>
                No records yet.
              </td>
            </tr>
          ) : (
            rows.map((r, rIdx) => (
              <tr key={rIdx} style={{ borderTop: '1px solid #F1F5F9' }}>
                {r.map((cell, cIdx) => (
                  <td key={cIdx} style={{ padding: '10px 12px', color: '#334155' }}>{cell}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

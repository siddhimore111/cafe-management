import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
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
} from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn } from '../components/SuperAdminUI';

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

const RANGES = [
  { key: 'TODAY', label: 'Today' },
  { key: 'YESTERDAY', label: 'Yesterday' },
  { key: 'LAST_7_DAYS', label: 'Last 7 Days' },
  { key: 'THIS_MONTH', label: 'This Month' },
  { key: 'LAST_MONTH', label: 'Last Month' },
  { key: 'LAST_3_MONTHS', label: 'Last 3 Months' },
  { key: 'THIS_YEAR', label: 'This Year' },
  { key: 'CUSTOM', label: 'Custom Range' },
];

const fmtMoney = (v: any) =>
  `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const DashboardPage: React.FC = () => {
  const [range, setRange] = useState('THIS_MONTH');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async (selectedRange = range, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const params: any = { range: selectedRange };
      if (selectedRange === 'CUSTOM' && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const res = await superAdminApi.get('/superadmin/dashboard', { params });
      setData(res.data?.data);
    } catch (err: any) {
      if (!silent) setError(err?.response?.data?.message || 'Failed to load dashboard analytics');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard('THIS_MONTH');
  }, []);

  useSuperAdminLiveSync(() => {
    void fetchDashboard(range, true);
  }, [range, startDate, endDate]);

  const kpis = data
    ? [
        { label: 'Total Businesses', value: data.totalBusinesses, sub: `${data.activeBusinesses} active`, icon: Building2, color: '#4F46E5' },
        { label: 'Suspended Businesses', value: data.suspendedBusinesses, sub: 'Restricted access', icon: AlertTriangle, color: '#DC2626' },
        { label: 'Total Branches', value: data.totalBranches, sub: `${data.activeBranches} active`, icon: GitBranch, color: '#0284C7' },
        { label: 'Paid Subscriptions', value: data.activePaidSubscriptions, sub: `Y:${data.yearlyPlanCount} | 3Y:${data.threeYearPlanCount} | LT:${data.lifetimePlanCount}`, icon: CreditCard, color: '#059669' },
        { label: 'Active Free Trials', value: data.activeTrials, sub: '28-day trial outlets', icon: Clock, color: '#2563EB' },
        { label: 'Expiring in 7 Days', value: data.expiringSoon7Days, sub: `${data.expiredSubscriptions} expired`, icon: AlertTriangle, color: '#D97706' },
        { label: 'Today Revenue', value: fmtMoney(data.todayRevenue), sub: 'Collected today', icon: TrendingUp, color: '#059669' },
        { label: 'Monthly Revenue', value: fmtMoney(data.monthlyRevenue), sub: `${data.pendingPaymentsCount} pending payments`, icon: TrendingUp, color: '#4F46E5' },
        { label: 'Total Platform Revenue', value: fmtMoney(data.totalRevenue), sub: `Refunds: ${fmtMoney(data.totalRefundsAmount)}`, icon: TrendingUp, color: '#0F172A' },
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
            Super Admin Command Center
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            style={{ ...saInputStyle, width: '170px' }}
            value={range}
            onChange={(e) => {
              const next = e.target.value;
              setRange(next);
              if (next !== 'CUSTOM') fetchDashboard(next);
            }}
          >
            {RANGES.map((r) => (
              <option key={r.key} value={r.key}>{r.label}</option>
            ))}
          </select>
          {range === 'CUSTOM' && (
            <>
              <input type="date" style={{ ...saInputStyle, width: '150px' }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <input type="date" style={{ ...saInputStyle, width: '150px' }} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              <button type="button" style={saPrimaryBtn} onClick={() => fetchDashboard('CUSTOM')}>Apply</button>
            </>
          )}
          <button type="button" style={saPrimaryBtn} onClick={() => fetchDashboard(range)}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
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
          {/* KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px' }}>
            {kpis.map((k, idx) => {
              const Icon = k.icon;
              return (
                <div key={idx} style={{ ...saCardStyle, padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{k.label}</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>{k.value}</div>
                    <div style={{ fontSize: '13px', color: '#475569', marginTop: '4px' }}>{k.sub}</div>
                  </div>
                  <div style={{ padding: '10px', borderRadius: '10px', background: `${k.color}15`, color: k.color, flexShrink: 0 }}>
                    <Icon size={20} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Charts Grid (8 Charts) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '16px' }}>
            <ChartCard title="Daily Subscription Revenue">
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={data.dailyRevenueTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val: any) => fmtMoney(val)} />
                  <Area type="monotone" dataKey="value" name="Revenue" stroke="#4F46E5" fill="#C7D2FE" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Monthly Revenue (Last 6 Months)">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.monthlyRevenueTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val: any) => fmtMoney(val)} />
                  <Bar dataKey="revenue" name="Revenue" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Subscription Plan Distribution">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={data.planDistribution || []} dataKey="count" nameKey="label" outerRadius={85} label>
                    {(data.planDistribution || []).map((_: any, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Subscription Status Breakdown">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.subscriptionStatusBreakdown || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Subscriptions" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Business Onboarding Trend">
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={data.businessSignupTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" name="New Businesses" stroke="#0284C7" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Branch Expansion Trend">
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={data.branchGrowthTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" name="New Branches" stroke="#F59E0B" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Payment Status Distribution">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.paymentSuccessVsFailure || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Top Businesses by Cafe Operational Sales">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.topBusinessesBySales || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="businessName" width={130} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val: any) => fmtMoney(val)} />
                  <Bar dataKey="salesAmount" name="Cafe Sales" fill="#06B6D4" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* 6 Live Tables */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '16px' }}>
            <MiniTable
              title="Recent Businesses"
              headers={['Business', 'City', 'Status']}
              rows={(data.recentBusinesses || []).map((b: any) => [b.businessName, b.city || '—', <SaStatusBadge status={b.status} />])}
            />
            <MiniTable
              title="Recent Branches"
              headers={['Branch', 'Business', 'Status']}
              rows={(data.recentBranches || []).map((b: any) => [b.branchName, b.businessName, <SaStatusBadge status={b.status} />])}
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
            <MiniTable
              title="Recent Audit Trail"
              headers={['Actor', 'Module', 'Action', 'Result']}
              rows={(data.recentAuditEvents || []).map((a: any) => [
                a.username || 'system',
                a.module,
                a.action,
                <SaStatusBadge status={a.result} />,
              ])}
            />
          </div>
        </>
      ) : null}
    </div>
  );
};

const ChartCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ ...saCardStyle, padding: '16px 18px' }}>
    <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>{title}</h3>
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

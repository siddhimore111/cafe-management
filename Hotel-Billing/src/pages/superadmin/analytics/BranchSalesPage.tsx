import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { RefreshCw, IndianRupee, Info } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn } from '../components/SuperAdminUI';

const fmtMoney = (v: any) =>
  `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const isInRange = (isoStr: string | null | undefined, startDate: string, endDate: string) => {
  if (!startDate && !endDate) return true;
  if (!isoStr) return false;
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return false;
  if (startDate) {
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const s = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
    if (d < s) return false;
  }
  if (endDate) {
    const [ey, em, ed] = endDate.split('-').map(Number);
    const e = new Date(ey, em - 1, ed, 23, 59, 59, 999);
    if (d > e) return false;
  }
  return true;
};

export const BranchSalesPage: React.FC = () => {
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [profitAnalysis, setProfitAnalysis] = useState<any>(null);

  const [businessId, setBusinessId] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPlatformProfit = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const paParams: any = {};
      if (startDate) paParams.startDate = startDate;
      if (endDate) paParams.endDate = endDate;

      const [bizRes, brRes, payRes, planRes, paRes] = await Promise.all([
        superAdminApi.get('/superadmin/businesses', { params: { page: 0, size: 500 } }),
        superAdminApi.get('/superadmin/branches', { params: { page: 0, size: 500 } }),
        superAdminApi.get('/superadmin/payments', { params: { page: 0, size: 500 } }),
        superAdminApi.get('/superadmin/plans'),
        superAdminApi.get('/superadmin/profit-analysis', { params: paParams }),
      ]);

      setBusinesses(bizRes.data?.data?.content || []);
      setBranches(brRes.data?.data?.content || []);
      setPayments(payRes.data?.data?.content || []);
      setPlans(planRes.data?.data || []);
      setProfitAnalysis(paRes.data?.data || null);
    } catch (err: any) {
      if (!silent) setError(err?.message || 'Failed to load branch-wise platform profit');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void fetchPlatformProfit();
  }, [fetchPlatformProfit]);

  useSuperAdminLiveSync(() => {
    void fetchPlatformProfit(true);
  }, [fetchPlatformProfit]);

  const planPriceByName = useMemo(() => {
    const map = new Map<string, number>();
    plans.forEach((p) => {
      if (p.name) map.set(String(p.name).toLowerCase(), Number(p.basePrice || p.finalPrice || 0));
    });
    return map;
  }, [plans]);

  const filteredBranches = useMemo(() => {
    const qCity = city.trim().toLowerCase();
    return branches.filter((br) => {
      if (businessId && String(br.businessId) !== businessId) return false;
      if (status && String(br.status || '').toUpperCase() !== status) return false;
      if (qCity && !String(br.city || '').toLowerCase().includes(qCity)) return false;
      return true;
    });
  }, [branches, businessId, status, city]);

  const branchRows = useMemo(() => {
    const validPayments = payments.filter((p) => {
      const st = String(p.status || '').toUpperCase();
      if (!['SUCCESS', 'PAID', 'REFUNDED', 'PARTIALLY_REFUNDED'].includes(st)) return false;
      return isInRange(p.paidAtUtc || p.createdAt, startDate, endDate);
    });

    return filteredBranches.map((br) => {
      const brPayments = validPayments.filter((p) => Number(p.branchId) === Number(br.id));
      const paidCount = brPayments.filter((p) => ['SUCCESS', 'PAID'].includes(String(p.status || '').toUpperCase())).length;
      const grossCollected = brPayments.reduce((s, p) => s + Number(p.totalAmount || 0), 0);
      const gstAmount = brPayments.reduce(
        (s, p) => s + Number(p.cgstAmount || 0) + Number(p.sgstAmount || 0) + Number(p.igstAmount || 0),
        0
      );
      const refunds = brPayments.reduce((s, p) => s + Number(p.refundedAmount || 0), 0);
      const netExGst = brPayments.reduce((s, p) => {
        const taxable = p.taxableAmount != null ? Number(p.taxableAmount) : Number(p.totalAmount || 0) - (Number(p.cgstAmount || 0) + Number(p.sgstAmount || 0) + Number(p.igstAmount || 0));
        return s + taxable;
      }, 0);
      const branchProfit = Math.max(0, netExGst - refunds);
      const planValue = br.subscriptionPlanName
        ? (planPriceByName.get(String(br.subscriptionPlanName).toLowerCase()) || 0)
        : 0;

      return {
        ...br,
        paidCount,
        grossCollected,
        gstAmount,
        refunds,
        branchProfit,
        planValue,
      };
    });
  }, [filteredBranches, payments, startDate, endDate, planPriceByName]);

  const totals = useMemo(() => {
    const grossCollected = branchRows.reduce((s, r) => s + r.grossCollected, 0);
    const gstAmount = branchRows.reduce((s, r) => s + r.gstAmount, 0);
    const refunds = branchRows.reduce((s, r) => s + r.refunds, 0);
    const netRevenueExGst = branchRows.reduce((s, r) => s + r.branchProfit, 0);
    const expenses = Number(profitAnalysis?.totalExpenses || 0);
    const netPlatformProfit = netRevenueExGst - expenses;
    return { grossCollected, gstAmount, refunds, netRevenueExGst, expenses, netPlatformProfit };
  }, [branchRows, profitAnalysis]);

  const businessProfitChart = useMemo(() => {
    const map = new Map<string, number>();
    branchRows.forEach((r) => {
      const name = r.businessName || `Biz #${r.businessId}`;
      map.set(name, (map.get(name) || 0) + r.branchProfit);
    });
    return Array.from(map.entries()).map(([businessName, profit]) => ({ businessName, profit }));
  }, [branchRows]);

  const cityProfitChart = useMemo(() => {
    const map = new Map<string, number>();
    branchRows.forEach((r) => {
      const c = r.city || 'Unknown';
      map.set(c, (map.get(c) || 0) + r.branchProfit);
    });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [branchRows]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <IndianRupee size={24} color="#059669" /> Branch-Wise Platform Profit
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#475569' }}>
          Our SaaS subscription revenue, GST, refunds, and net platform profit per branch.
        </p>
      </div>

      <div style={{
        padding: '10px 14px',
        borderRadius: '10px',
        background: '#ECFDF5',
        border: '1px solid #A7F3D0',
        color: '#065F46',
        fontSize: '13.5px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}>
        <Info size={16} color="#059669" style={{ flexShrink: 0 }} />
        <span>
          <strong>Platform Profit Only:</strong> Cafe customer orders, POS bills, and cafe operational sales are excluded here. Only our subscription earnings & profit are shown.
        </span>
      </div>

      {error && <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEF2F2', color: '#B91C1C', fontSize: '14px' }}>{error}</div>}

      <div style={{ ...saCardStyle, padding: '14px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '10px' }}>
        <select style={saInputStyle} value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
          <option value="">All Businesses</option>
          {businesses.map((b) => (
            <option key={b.id} value={String(b.id)}>{b.businessName}</option>
          ))}
        </select>
        <input style={saInputStyle} placeholder="Filter by city..." value={city} onChange={(e) => setCity(e.target.value)} />
        <select style={saInputStyle} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Branch Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="SUSPENDED">SUSPENDED</option>
        </select>
        <input type="date" style={saInputStyle} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <input type="date" style={saInputStyle} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <button type="button" style={saPrimaryBtn} onClick={() => void fetchPlatformProfit()}>
          <RefreshCw size={15} /> Apply
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))', gap: '12px' }}>
        <SummaryTile label="Gross Collected (Incl. GST)" value={fmtMoney(totals.grossCollected)} color="#0F172A" />
        <SummaryTile label="Our Revenue (Ex-GST)" value={fmtMoney(totals.netRevenueExGst)} color="#4F46E5" />
        <SummaryTile label="Platform GST" value={fmtMoney(totals.gstAmount)} color="#475569" />
        <SummaryTile label="Refunds Deducted" value={fmtMoney(totals.refunds)} color="#D97706" />
        <SummaryTile label="Platform Expenses" value={fmtMoney(totals.expenses)} color="#DC2626" />
        <SummaryTile label="Our Net Platform Profit" value={fmtMoney(totals.netPlatformProfit)} color={totals.netPlatformProfit >= 0 ? '#059669' : '#DC2626'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: '16px' }}>
        <div style={{ ...saCardStyle, padding: '16px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>Our Profit by Business (Ex-GST)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={businessProfitChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="businessName" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: any) => fmtMoney(v)} />
              <Bar dataKey="profit" name="Platform Profit" fill="#4F46E5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ ...saCardStyle, padding: '16px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>City-Wise Platform Profit (Ex-GST)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={cityProfitChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: any) => fmtMoney(v)} />
              <Bar dataKey="value" name="City Profit" fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={saCardStyle}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', textAlign: 'left', color: '#475569', borderBottom: '1px solid #E2E8F0', fontSize: '13px' }}>
                <th style={{ padding: '12px 14px' }}>Business / Branch</th>
                <th style={{ padding: '12px 14px' }}>City</th>
                <th style={{ padding: '12px 14px' }}>Plan / Trial</th>
                <th style={{ padding: '12px 14px' }}>Plan Value</th>
                <th style={{ padding: '12px 14px' }}>Payments</th>
                <th style={{ padding: '12px 14px' }}>Gross Collected</th>
                <th style={{ padding: '12px 14px' }}>GST</th>
                <th style={{ padding: '12px 14px' }}>Refunds</th>
                <th style={{ padding: '12px 14px' }}>Our Profit (Ex-GST)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>Loading...</td></tr>
              ) : branchRows.length === 0 ? (
                <tr><td colSpan={9} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>No matching branches found.</td></tr>
              ) : (
                branchRows.map((r: any) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.branchName}</div>
                      <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>{r.businessName} ({r.branchCode})</div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>{r.city || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <SaStatusBadge status={r.subscriptionStatus || 'NONE'} />{' '}
                      <span style={{ fontSize: '13px', color: '#334155', marginLeft: '4px', fontWeight: 600 }}>
                        {r.subscriptionPlanName || 'None'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{fmtMoney(r.planValue)}</td>
                    <td style={{ padding: '12px 14px' }}>{r.paidCount}</td>
                    <td style={{ padding: '12px 14px' }}>{fmtMoney(r.grossCollected)}</td>
                    <td style={{ padding: '12px 14px' }}>{fmtMoney(r.gstAmount)}</td>
                    <td style={{ padding: '12px 14px', color: '#D97706' }}>{fmtMoney(r.refunds)}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#059669' }}>{fmtMoney(r.branchProfit)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const SummaryTile: React.FC<{ label: string; value: React.ReactNode; color?: string }> = ({ label, value, color = '#0F172A' }) => (
  <div style={{ ...saCardStyle, padding: '16px 18px' }}>
    <div style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>{label}</div>
    <div style={{ fontSize: '22px', fontWeight: 800, color, marginTop: '4px' }}>{value}</div>
  </div>
);

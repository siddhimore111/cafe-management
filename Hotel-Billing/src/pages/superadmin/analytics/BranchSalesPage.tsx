import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn } from '../components/SuperAdminUI';

const fmtMoney = (v: any) =>
  `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const BranchSalesPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [businessId, setBusinessId] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchSales = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const params: any = {};
      if (businessId) params.businessId = Number(businessId);
      if (city.trim()) params.city = city.trim();
      if (status) params.status = status;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await superAdminApi.get('/superadmin/branch-sales', { params });
      setData(res.data?.data);
    } catch (err: any) {
      if (!silent) setError(err?.response?.data?.message || 'Failed to load branch operational sales');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadBusinesses = () => {
    superAdminApi.get('/superadmin/businesses', { params: { page: 0, size: 200 } })
      .then((res) => setBusinesses(res.data?.data?.content || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadBusinesses();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchSales();
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, city, status, startDate, endDate]);

  useSuperAdminLiveSync(() => {
    loadBusinesses();
    void fetchSales(true);
  }, [businessId, city, status, startDate, endDate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
          Branch-Wise Operational Cafe Sales
        </h1>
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
        <button type="button" style={saPrimaryBtn} onClick={() => fetchSales()}>
          <RefreshCw size={15} /> Apply
        </button>
      </div>

      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '12px' }}>
            <SummaryTile label="Gross Cafe Sales" value={fmtMoney(data.totalGrossSales)} />
            <SummaryTile label="Net Sales (Excl. GST)" value={fmtMoney(data.totalNetSales)} />
            <SummaryTile label="Cafe GST Collected" value={fmtMoney(data.totalGstCollected)} />
            <SummaryTile label="Total Orders" value={data.totalOrders} />
            <SummaryTile label="Paid Bills" value={data.totalPaidBills} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: '16px' }}>
            <div style={{ ...saCardStyle, padding: '16px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>Sales by Business</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.businessRollup || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="businessName" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: any) => fmtMoney(v)} />
                  <Bar dataKey="salesAmount" name="Gross Sales" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ ...saCardStyle, padding: '16px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>City-Wise Cafe Sales</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.cityBreakdown || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: any) => fmtMoney(v)} />
                  <Bar dataKey="value" name="City Sales" fill="#10B981" radius={[6, 6, 0, 0]} />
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
                    <th style={{ padding: '12px 14px' }}>Subscription</th>
                    <th style={{ padding: '12px 14px' }}>Orders</th>
                    <th style={{ padding: '12px 14px' }}>Paid Bills</th>
                    <th style={{ padding: '12px 14px' }}>Gross Sales</th>
                    <th style={{ padding: '12px 14px' }}>GST</th>
                    <th style={{ padding: '12px 14px' }}>Net Sales</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>Loading...</td></tr>
                  ) : (data.branches || []).length === 0 ? (
                    <tr><td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>No matching branches found.</td></tr>
                  ) : (
                    data.branches.map((r: any) => (
                      <tr key={r.branchId} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.branchName}</div>
                          <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.businessName} ({r.branchCode})</div>
                        </td>
                        <td style={{ padding: '12px 14px' }}>{r.city || '—'}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <SaStatusBadge status={r.subscriptionStatus} /> <span style={{ fontSize: '13.5px', color: '#475569', marginLeft: '4px' }}>{r.planType}</span>
                        </td>
                        <td style={{ padding: '12px 14px' }}>{r.ordersCount}</td>
                        <td style={{ padding: '12px 14px' }}>{r.paidBillsCount}</td>
                        <td style={{ padding: '12px 14px', fontWeight: 700 }}>{fmtMoney(r.grossSales)}</td>
                        <td style={{ padding: '12px 14px' }}>{fmtMoney(r.gstCollected)}</td>
                        <td style={{ padding: '12px 14px' }}>{fmtMoney(r.netSales)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const SummaryTile: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div style={{ ...saCardStyle, padding: '16px 18px' }}>
    <div style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>{label}</div>
    <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{value}</div>
  </div>
);

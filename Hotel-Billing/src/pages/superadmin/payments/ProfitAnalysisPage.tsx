import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  IndianRupee,
  Download,
  RefreshCw,
  TrendingUp,
  Percent,
  Receipt,
  Wallet,
  CreditCard,
  Plus,
  Trash2,
  Coffee,
} from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaConfirmModal, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

const PERIODS = [
  { key: 'TODAY', label: 'Today' },
  { key: '7D', label: '7D' },
  { key: '30D', label: '30D' },
  { key: 'THIS_MONTH', label: 'This Month' },
  { key: 'THIS_YEAR', label: 'This Year' },
  { key: 'CUSTOM', label: 'Custom Range' },
];

const fmtMoney = (v: any) =>
  `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const toIsoDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getWindow = (period: string, cs: string, ce: string) => {
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), 1);
  let end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'TODAY') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === '7D') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  } else if (period === '30D') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
  } else if (period === 'THIS_YEAR') {
    start = new Date(now.getFullYear(), 0, 1);
  } else if (period === 'CUSTOM') {
    if (cs) start = new Date(cs);
    if (ce) end = new Date(ce);
  }
  return { startDate: toIsoDate(start), endDate: toIsoDate(end) };
};

export const ProfitAnalysisPage: React.FC = () => {
  const { showToast } = useToast();
  const [period, setPeriod] = useState('THIS_MONTH');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [expForm, setExpForm] = useState({ category: 'INFRASTRUCTURE', title: '', amount: '', expenseDate: toIsoDate(new Date()), notes: '' });

  const windowRange = useMemo(() => getWindow(period, customStart, customEnd), [period, customStart, customEnd]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [paRes, payRes, expRes] = await Promise.all([
        superAdminApi.get('/superadmin/profit-analysis', { params: windowRange }),
        superAdminApi.get('/superadmin/payments', { params: { page: 0, size: 500 } }).catch(() => null),
        superAdminApi.get('/superadmin/platform-expenses').catch(() => null),
      ]);
      setAnalysis(paRes.data?.data || null);
      if (payRes) setPayments(payRes.data?.data?.content || []);
      if (expRes) setExpenses(expRes.data?.data || []);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load profit analysis');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [windowRange, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useSuperAdminLiveSync(() => {
    void loadData(true);
  }, [loadData]);

  const metrics = useMemo(() => {
    const gross = Number(analysis?.grossSubscriptionRevenue ?? 0);
    const gatewayFee = Number((gross * 0.02).toFixed(2));
    const gstTax = Number(analysis?.gstCollected ?? Number((gross * (18 / 118)).toFixed(2)));
    const netRevenue = Math.max(0, Number((gross - gatewayFee - gstTax).toFixed(2)));
    const opExpenses = Number(analysis?.platformExpensesTotal ?? 0);
    const ebitda = Number((netRevenue - opExpenses).toFixed(2));
    const marginPct = netRevenue > 0 ? ((ebitda / netRevenue) * 100).toFixed(1) : '0.0';
    return { gross, gatewayFee, gstTax, netRevenue, opExpenses, ebitda, marginPct };
  }, [analysis]);

  const productContributions = useMemo(() => {
    const cafeTotal = payments
      .filter((p) => String(p.status || '').toUpperCase() === 'SUCCESS')
      .reduce((s, p) => s + Number(p.totalAmount || 0), 0) || metrics.gross;
    return [
      { key: 'CAFE', label: 'Cafe System', amount: cafeTotal, share: cafeTotal > 0 ? '100.0' : '0.0', color: '#F59E0B', icon: Coffee },
    ];
  }, [payments, metrics.gross]);

  const chartData = useMemo(() => {
    const trend = analysis?.monthlyTrend || [];
    if (trend.length > 0) {
      return trend.map((m: any) => {
        const col = Number(m.revenue || m.collections || 0);
        const exp = Number(m.expenses || m.operatingExpenses || 0);
        const net = Number(m.netProfit ?? (col - exp));
        return {
          period: m.month || m.label || 'Period',
          collections: col,
          expenses: exp,
          netProfit: net,
        };
      });
    }
    return [
      {
        period: windowRange.startDate + ' → ' + windowRange.endDate,
        collections: metrics.gross,
        expenses: metrics.opExpenses,
        netProfit: metrics.ebitda,
      },
    ];
  }, [analysis, windowRange, metrics]);

  const exportCsv = () => {
    const rows = [
      ['Metric', 'Amount (INR)'],
      ['Gross Collections', metrics.gross.toFixed(2)],
      ['Gateway Fee (2%)', metrics.gatewayFee.toFixed(2)],
      ['GST Tax (18%)', metrics.gstTax.toFixed(2)],
      ['Net Revenue', metrics.netRevenue.toFixed(2)],
      ['Operating Expenses', metrics.opExpenses.toFixed(2)],
      ['Operating EBITDA', metrics.ebitda.toFixed(2)],
      ['Net Margin (%)', `${metrics.marginPct}%`],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profit-analysis-${windowRange.startDate}-to-${windowRange.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await superAdminApi.post('/superadmin/platform-expenses', {
        ...expForm,
        amount: Number(expForm.amount),
      });
      showToast('success', 'Operating expense recorded');
      setExpModalOpen(false);
      setExpForm({ category: 'INFRASTRUCTURE', title: '', amount: '', expenseDate: toIsoDate(new Date()), notes: '' });
      void loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to add expense');
    }
  };

  const handleDeleteExpense = (id: number) => {
    setConfirmDeleteId(id);
  };

  const confirmDeleteExpense = async () => {
    if (!confirmDeleteId) return;
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    try {
      await superAdminApi.delete(`/superadmin/platform-expenses/${id}`);
      showToast('success', 'Expense removed');
      void loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to delete expense');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <IndianRupee size={24} color="#4F46E5" /> Profit Analysis &amp; Unit Economics
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={exportCsv} style={saSecondaryBtn}>
            <Download size={15} /> CSV Export
          </button>
          <button type="button" onClick={() => setExpModalOpen(true)} style={saSecondaryBtn}>
            <Plus size={15} /> Add Expense
          </button>
          <button
            type="button"
            title="Refresh"
            aria-label="Refresh"
            onClick={() => { void loadData(); showToast('success', 'Profit analysis refreshed'); }}
            style={{ ...saPrimaryBtn, padding: '9px 11px' }}
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Period Filters */}
      <div style={{ ...saCardStyle, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {PERIODS.map((p) => {
            const active = period === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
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
        {period === 'CUSTOM' && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="date" style={{ ...saInputStyle, width: '150px' }} value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
            <input type="date" style={{ ...saInputStyle, width: '150px' }} value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
          </div>
        )}
      </div>

      {/* 6 Financial KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '14px' }}>
        {[
          { label: 'Gross Collections', value: fmtMoney(metrics.gross), sub: 'Total settled inflows', icon: IndianRupee, color: '#4F46E5' },
          { label: 'Gateway Fee (2%)', value: fmtMoney(metrics.gatewayFee), sub: 'Razorpay / PG charges', icon: CreditCard, color: '#64748B' },
          { label: 'GST Tax (F&B / 18%)', value: fmtMoney(metrics.gstTax), sub: 'Tax liability', icon: Receipt, color: '#D97706' },
          { label: 'Net Revenue', value: fmtMoney(metrics.netRevenue), sub: 'After PG fee & GST', icon: TrendingUp, color: '#0284C7' },
          { label: 'Operating Expenses', value: fmtMoney(metrics.opExpenses), sub: `${expenses.length} logged items`, icon: Wallet, color: '#DC2626' },
          { label: 'Operating EBITDA', value: fmtMoney(metrics.ebitda), sub: `Net Margin: ${metrics.marginPct}%`, icon: Percent, color: '#059669' },
        ].map((k, idx) => {
          const Icon = k.icon;
          return (
            <div key={idx} style={{ ...saCardStyle, padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{k.label}</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>{loading ? '—' : k.value}</div>
                <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '4px' }}>{k.sub}</div>
              </div>
              <div style={{ padding: '10px', borderRadius: '10px', background: `${k.color}15`, color: k.color }}>
                <Icon size={19} />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3 Product Contribution Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '14px' }}>
        {productContributions.map((pc) => {
          const Icon = pc.icon;
          return (
            <div key={pc.key} style={{ ...saCardStyle, padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>{pc.label} Contribution</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{fmtMoney(pc.amount)}</div>
                <div style={{ fontSize: '12.5px', color: pc.color, fontWeight: 700, marginTop: '2px' }}>{pc.share}% of collections</div>
              </div>
              <div style={{ padding: '11px', borderRadius: '12px', background: `${pc.color}18`, color: pc.color }}>
                <Icon size={22} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grouped BarChart: Real Revenue Collections vs Operating Expenses */}
      <div style={{ ...saCardStyle, padding: '18px 20px' }}>
        <h3 style={{ margin: '0 0 14px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
          Real Revenue Collections vs Operating Expenses
        </h3>
        <ResponsiveContainer width="100%" height={290}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748B' }} />
            <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
            <Tooltip formatter={(val: any) => fmtMoney(val)} />
            <Legend />
            <Bar dataKey="collections" name="Collections" fill="#4F46E5" radius={[6, 6, 0, 0]} />
            <Bar dataKey="expenses" name="Expenses" fill="#F59E0B" radius={[6, 6, 0, 0]} />
            <Bar dataKey="netProfit" name="Net Profit" fill="#10B981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Operating Expenses Table */}
      <div style={saCardStyle}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', fontWeight: 700, fontSize: '16px', color: '#0F172A' }}>
          Platform Operating Expenses
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                <th style={{ padding: '12px' }}>Date</th>
                <th style={{ padding: '12px' }}>Category</th>
                <th style={{ padding: '12px' }}>Title</th>
                <th style={{ padding: '12px' }}>Amount</th>
                <th style={{ padding: '12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr><td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>No operating expenses recorded yet.</td></tr>
              ) : expenses.map((ex) => (
                <tr key={ex.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px' }}>{ex.expenseDate}</td>
                  <td style={{ padding: '12px', fontWeight: 600 }}>{ex.category}</td>
                  <td style={{ padding: '12px' }}>{ex.title}</td>
                  <td style={{ padding: '12px', fontWeight: 700 }}>{fmtMoney(ex.amount)}</td>
                  <td style={{ padding: '12px' }}>
                    <button type="button" onClick={() => handleDeleteExpense(ex.id)} style={{ ...saSecondaryBtn, padding: '5px 10px', color: '#DC2626' }}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <SaModal open={expModalOpen} title="Add Platform Operating Expense" onClose={() => setExpModalOpen(false)} maxWidth="460px">
        <form onSubmit={handleAddExpense}>
          <div style={{ display: 'grid', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Category</label>
              <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} style={saInputStyle}>
                <option value="INFRASTRUCTURE">Cloud / Infrastructure</option>
                <option value="MARKETING">Marketing &amp; Ads</option>
                <option value="SUPPORT">Support &amp; Operations</option>
                <option value="PAYROLL">Payroll</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Title *</label>
              <input required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} style={saInputStyle} placeholder="e.g. AWS RDS Monthly Hosting" />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Amount (₹) *</label>
              <input required type="number" step="0.01" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Date</label>
              <input required type="date" value={expForm.expenseDate} onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })} style={saInputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setExpModalOpen(false)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" style={saPrimaryBtn}>Save Expense</button>
          </div>
        </form>
      </SaModal>
      <SaConfirmModal
        open={Boolean(confirmDeleteId)}
        title="Remove Operating Expense"
        danger
        confirmLabel="Remove"
        message="Are you sure you want to remove this operating expense?"
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => void confirmDeleteExpense()}
      />
    </div>
  );
};

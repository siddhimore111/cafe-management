import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, RefreshCw } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

const REPORT_TYPES = [
  { key: 'REVENUE', label: 'Platform Subscription Revenue' },
  { key: 'SUBSCRIPTIONS', label: 'Subscriptions & Expirations' },
  { key: 'BRANCH_SALES', label: 'Branch Operational Cafe Sales' },
  { key: 'GST_TAX', label: 'GST & Tax Breakdown' },
  { key: 'PROFIT_LOSS', label: 'Profit & Loss Statement' },
];

export const ReportsAnalyticsPage: React.FC = () => {
  const [type, setType] = useState('REVENUE');
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [businessId, setBusinessId] = useState('');
  const [planType, setPlanType] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState<{ columns: string[]; rows: string[][]; summary: Record<string, any> } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const buildParams = () => {
    const params: any = { type };
    if (businessId) params.businessId = Number(businessId);
    if (planType) params.planType = planType;
    if (status) params.status = status;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return params;
  };

  const fetchReport = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await superAdminApi.get('/superadmin/reports', { params: buildParams() });
      setReport(res.data?.data);
    } catch (err: any) {
      if (!silent) setError(err?.response?.data?.message || 'Failed to generate report');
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
      void fetchReport();
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, businessId, planType, status, startDate, endDate]);

  useSuperAdminLiveSync(() => {
    loadBusinesses();
    void fetchReport(true);
  }, [type, businessId, planType, status, startDate, endDate]);

  const handleExport = async (format: 'CSV' | 'XLSX' | 'PDF') => {
    try {
      const res = await superAdminApi.get('/superadmin/reports/export', {
        params: { ...buildParams(), format },
        responseType: 'blob',
      });
      const ext = format === 'XLSX' ? 'xlsx' : format === 'PDF' ? 'pdf' : 'csv';
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `ajalkar-${type.toLowerCase()}-report.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to export ${format}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
            Reports & Exports
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" style={saSecondaryBtn} onClick={() => handleExport('CSV')}>
            <Download size={15} /> CSV
          </button>
          <button type="button" style={saSecondaryBtn} onClick={() => handleExport('XLSX')}>
            <FileSpreadsheet size={15} /> Excel (.xlsx)
          </button>
          <button type="button" style={saPrimaryBtn} onClick={() => handleExport('PDF')}>
            <FileText size={15} /> PDF
          </button>
        </div>
      </div>

      {error && <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEF2F2', color: '#B91C1C', fontSize: '14px' }}>{error}</div>}

      <div style={{ ...saCardStyle, padding: '14px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', gap: '10px' }}>
        <select style={saInputStyle} value={type} onChange={(e) => setType(e.target.value)}>
          {REPORT_TYPES.map((rt) => (
            <option key={rt.key} value={rt.key}>{rt.label}</option>
          ))}
        </select>
        <select style={saInputStyle} value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
          <option value="">All Businesses</option>
          {businesses.map((b) => (
            <option key={b.id} value={String(b.id)}>{b.businessName}</option>
          ))}
        </select>
        <select style={saInputStyle} value={planType} onChange={(e) => setPlanType(e.target.value)}>
          <option value="">All Plan Types</option>
          <option value="TRIAL">TRIAL</option>
          <option value="YEARLY">YEARLY</option>
          <option value="THREE_YEAR">THREE_YEAR</option>
          <option value="LIFETIME">LIFETIME</option>
        </select>
        <input style={saInputStyle} placeholder="Status (optional)" value={status} onChange={(e) => setStatus(e.target.value)} />
        <input type="date" style={saInputStyle} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <input type="date" style={saInputStyle} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <button type="button" style={saPrimaryBtn} onClick={() => fetchReport()}>
          <RefreshCw size={15} /> Run Report
        </button>
      </div>

      {report && (
        <div style={saCardStyle}>
          {report.summary && Object.keys(report.summary).length > 0 && (
            <div style={{ padding: '12px 16px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '14px' }}>
              {Object.entries(report.summary).map(([k, v]) => (
                <div key={k}>
                  <span style={{ color: '#475569' }}>{k}: </span>
                  <strong style={{ color: '#0F172A' }}>{String(v)}</strong>
                </div>
              ))}
            </div>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', textAlign: 'left', color: '#475569', borderBottom: '1px solid #E2E8F0', fontSize: '13px' }}>
                  {report.columns.map((col, idx) => (
                    <th key={idx} style={{ padding: '11px 14px', whiteSpace: 'nowrap' }}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={report.columns.length} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>Running report...</td></tr>
                ) : report.rows.length === 0 ? (
                  <tr><td colSpan={report.columns.length} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>No rows match the selected filters.</td></tr>
                ) : (
                  report.rows.map((row, rIdx) => (
                    <tr key={rIdx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      {row.map((val, cIdx) => (
                        <td key={cIdx} style={{ padding: '11px 14px', color: '#334155' }}>{val}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

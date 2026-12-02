import React, { useState, useEffect } from 'react';
import { ownerService, ProfitAnalysisResponse } from '../services/ownerService';
import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';
import {
  PieChart,
  TrendingUp,
  ReceiptIndianRupee,
  ShoppingCart,
  Percent,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import './ownerStyles.css';

export const ProfitAnalysisModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || getActiveBusinessId();
  const { tr } = useCafeLanguage();

  const [data, setData] = useState<ProfitAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await ownerService.getProfitAnalysis(businessId);
        if (res?.data) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Error fetching profit analysis', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [businessId]);

  return (
    <div className="owner-container">
      {/* Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge">
            <PieChart size={22} />
          </div>
          <div>
            <h1>{tr('Profit & Loss Analysis')}</h1>
            <p>{tr('Defensible gross profit estimation comparing billed revenues against recorded material purchases')}</p>
          </div>
        </div>
      </div>

      {/* Compliance Notice */}
      <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '12px', padding: '14px 18px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <AlertCircle size={20} color="#D97706" style={{ flexShrink: 0 }} />
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#92400E', lineHeight: 1.4 }}>
          <strong>Defensible Estimation Notice:</strong> Gross Profit is calculated strictly as <em>(Invoiced Sales Revenue - Material Purchases)</em>. Fixed operational overheads (such as rent, electricity, depreciation, and off-book wages) are excluded per the financial data scope rules.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="owner-stat-grid">
        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Invoiced Revenue')}</span>
            <ReceiptIndianRupee size={18} color="#059669" />
          </div>
          <div className="owner-stat-value">
            ₹{(data?.totalRevenue ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">{tr('Turnover')}</span>
            <span>{tr('settled & closed tables')}</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Recorded Purchases')}</span>
            <ShoppingCart size={18} color="#EA580C" />
          </div>
          <div className="owner-stat-value">
            ₹{(data?.totalPurchases ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">{tr('COGS Baseline')}</span>
            <span>{tr('supplier invoices')}</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Estimated Gross Profit')}</span>
            <TrendingUp size={18} color="#2563EB" />
          </div>
          <div className="owner-stat-value" style={{ color: (data?.estimatedGrossProfit ?? 0) >= 0 ? '#059669' : '#DC2626' }}>
            ₹{(data?.estimatedGrossProfit ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">{tr('Operating Margin')}</span>
            <span>{tr('revenue minus purchases')}</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Gross Margin %')}</span>
            <Percent size={18} color="#7C3AED" />
          </div>
          <div className="owner-stat-value">
            {data?.grossMarginPercent ?? 0}%
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">Target &gt; 40%</span>
            <span>{tr('healthy hospitality margin')}</span>
          </div>
        </div>
      </div>

      {/* Outlet Breakdown Table */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <h3 className="owner-panel-title">{tr('Branch-by-Branch Margin Breakdown')}</h3>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>{tr('Branch Outlet')}</th>
                <th>{tr('Invoiced Sales')}</th>
                <th>{tr('Purchases / Supplies')}</th>
                <th>{tr('Gross Margin')}</th>
                <th>{tr('Profit Margin %')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    {tr('Computing defensible profit calculations...')}
                  </td>
                </tr>
              ) : !data?.branchBreakdown || data.branchBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    {tr('No records found')}
                  </td>
                </tr>
              ) : (
                data.branchBreakdown.map((b) => {
                  const marginPct = b.sales > 0 ? Math.round((b.estimatedProfit / b.sales) * 100) : 0;
                  return (
                    <tr key={b.branchId}>
                      <td style={{ fontWeight: 600, color: '#0F172A' }}>{b.branchName}</td>
                      <td style={{ fontWeight: 600, color: '#059669' }}>
                        ₹{b.sales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ fontWeight: 600, color: '#EA580C' }}>
                        ₹{b.purchaseCost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ fontWeight: 700, color: b.estimatedProfit >= 0 ? '#059669' : '#DC2626' }}>
                        ₹{b.estimatedProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td>
                        <span className={`status-pill ${marginPct >= 35 ? 'active' : 'inactive'}`}>
                          {marginPct}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

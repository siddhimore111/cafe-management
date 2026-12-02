import React, { useState, useEffect } from 'react';
import { ownerService, ProfitAnalysisResponse } from '../services/ownerService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';
import {
  PieChart,
  DollarSign,
  TrendingUp,
  Percent,
  ShoppingCart,
  AlertCircle,
} from 'lucide-react';

export const ProfitAnalysisModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || getActiveBusinessId();

  const [data, setData] = useState<ProfitAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfitAnalysis = async () => {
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

  useEffect(() => {
    loadProfitAnalysis();
  }, [businessId]);

  useRealTimeSync(
    ['BILL_CREATED', 'BILL_UPDATED', 'PAYMENT_RECORDED', 'EXPENSE_CREATED', 'EXPENSE_DELETED', 'BRANCH_UPDATED'],
    () => {
      loadProfitAnalysis();
    },
    [businessId]
  );

  return (
    <div className="cafe-page-container" style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FAF0E4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PieChart size={20} color="#C18553" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#332218', margin: 0 }}>
              Profit & Loss Analysis
            </h1>
            <p style={{ fontSize: '0.86rem', color: '#7B6252', margin: '3px 0 0' }}>
              Defensible gross profit estimation comparing billing revenues against material purchases
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #EEDFCF', padding: '18px' }}>
          <span style={{ fontSize: '0.82rem', color: '#7B6252', fontWeight: 600 }}>Total Collected Revenue</span>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#332218', margin: '6px 0 0' }}>
            ₹{data?.totalRevenue ? data.totalRevenue.toLocaleString('en-IN') : '0'}
          </h2>
          <span style={{ fontSize: '0.76rem', color: '#7B6252', marginTop: '4px', display: 'block' }}>All branch invoices</span>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #EEDFCF', padding: '18px' }}>
          <span style={{ fontSize: '0.82rem', color: '#7B6252', fontWeight: 600 }}>Total Purchase / Food Cost</span>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#C74646', margin: '6px 0 0' }}>
            ₹{data?.totalPurchases ? data.totalPurchases.toLocaleString('en-IN') : '0'}
          </h2>
          <span style={{ fontSize: '0.76rem', color: '#7B6252', marginTop: '4px', display: 'block' }}>Raw supplies & inventory</span>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #EEDFCF', padding: '18px' }}>
          <span style={{ fontSize: '0.82rem', color: '#7B6252', fontWeight: 600 }}>Estimated Gross Profit</span>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#218653', margin: '6px 0 0' }}>
            ₹{data?.estimatedGrossProfit ? data.estimatedGrossProfit.toLocaleString('en-IN') : '0'}
          </h2>
          <span style={{ fontSize: '0.76rem', color: '#218653', fontWeight: 700, marginTop: '4px', display: 'block' }}>
            {data?.grossMarginPercent || 0}% Gross Margin
          </span>
        </div>
      </div>

      {/* Branch Breakdown Table */}
      <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #EEDFCF', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #F6EDE2', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#332218', margin: 0 }}>Branch Gross Margins</h3>
          <span style={{ fontSize: '0.78rem', color: '#8C5B3D', background: '#FAF0E4', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
            Estimated Standard Food Cost Ratio
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9E8575' }}>Loading profit breakdown...</div>
        ) : !data || data.branchBreakdown.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9E8575' }}>No branch data recorded yet.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#FAF0E4', borderBottom: '1px solid #EEDFCF', color: '#7B6252', fontWeight: 600, fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 20px' }}>Outlet Name</th>
                  <th style={{ padding: '12px 16px' }}>Sales (₹)</th>
                  <th style={{ padding: '12px 16px' }}>Cost / Purchases (₹)</th>
                  <th style={{ padding: '12px 20px' }}>Estimated Profit (₹)</th>
                </tr>
              </thead>
              <tbody>
                {data.branchBreakdown.map((item) => (
                  <tr key={item.branchId} style={{ borderBottom: '1px solid #F6EDE2' }}>
                    <td style={{ padding: '14px 20px', fontWeight: 700, color: '#332218' }}>{item.branchName}</td>
                    <td style={{ padding: '14px 16px', color: '#332218' }}>₹{item.sales.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '14px 16px', color: '#C74646' }}>₹{item.purchaseCost.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '14px 20px', fontWeight: 800, color: '#218653' }}>
                      ₹{item.estimatedProfit.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

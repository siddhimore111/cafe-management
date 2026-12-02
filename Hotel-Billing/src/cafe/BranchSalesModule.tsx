import React, { useState, useEffect } from 'react';
import { ownerService, BranchSalesSummary } from '../services/ownerService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';
import {
  TrendingUp,
  MapPin,
  Calendar,
  Filter,
  ArrowUpRight,
  ShoppingBag,
  Award,
} from 'lucide-react';

export const BranchSalesModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || getActiveBusinessId();

  const [sales, setSales] = useState<BranchSalesSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPeriod, setFilterPeriod] = useState<'today' | 'week' | 'month'>('today');

  const loadSales = async () => {
    try {
      setLoading(true);
      const res = await ownerService.getSales(businessId);
      if (res?.data) {
        setSales(res.data);
      }
    } catch (err) {
      console.error('Error fetching branch sales', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSales();
  }, [businessId]);

  useRealTimeSync(
    ['BILL_CREATED', 'BILL_UPDATED', 'ORDER_CREATED', 'ORDER_UPDATED', 'PAYMENT_RECORDED', 'BRANCH_UPDATED', 'BRANCH_STATUS_CHANGED'],
    () => {
      loadSales();
    },
    [businessId]
  );

  const totalRevenue = sales.reduce((acc, s) => acc + (s.totalSales || 0), 0);
  const totalOrders = sales.reduce((acc, s) => acc + (s.totalOrders || 0), 0);

  return (
    <div className="cafe-page-container" style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FAF0E4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={20} color="#C18553" />
            </div>
            <div>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#332218', margin: 0 }}>
                Branch-Wise Sales Performance
              </h1>
              <p style={{ fontSize: '0.86rem', color: '#7B6252', margin: '3px 0 0' }}>
                Comparative revenue, ticket volumes, and market share across outlets
              </p>
            </div>
          </div>
        </div>

        {/* Date Filter Pills */}
        <div style={{ display: 'flex', background: '#FFFFFF', padding: '4px', borderRadius: '10px', border: '1px solid #EEDFCF' }}>
          {(['today', 'week', 'month'] as const).map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => setFilterPeriod(period)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                background: filterPeriod === period ? '#C18553' : 'transparent',
                color: filterPeriod === period ? '#FFFFFF' : '#7B6252',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {period === 'today' ? 'Today' : period === 'week' ? 'This Week' : 'This Month'}
            </button>
          ))}
        </div>
      </div>

      {/* Top Aggregated KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #EEDFCF', padding: '18px' }}>
          <span style={{ fontSize: '0.82rem', color: '#7B6252', fontWeight: 600 }}>Total Consolidated Revenue</span>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#332218', margin: '6px 0 0' }}>
            ₹{totalRevenue.toLocaleString('en-IN')}
          </h2>
          <span style={{ fontSize: '0.76rem', color: '#218653', fontWeight: 700, marginTop: '4px', display: 'block' }}>
            Live settled billing across all branches
          </span>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #EEDFCF', padding: '18px' }}>
          <span style={{ fontSize: '0.82rem', color: '#7B6252', fontWeight: 600 }}>Total Customer Tickets</span>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#332218', margin: '6px 0 0' }}>
            {totalOrders}
          </h2>
          <span style={{ fontSize: '0.76rem', color: '#7B6252', marginTop: '4px', display: 'block' }}>
            Completed dining and takeaway orders
          </span>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #EEDFCF', padding: '18px' }}>
          <span style={{ fontSize: '0.82rem', color: '#7B6252', fontWeight: 600 }}>Leading Outlet</span>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#C18553', margin: '8px 0 0' }}>
            {sales[0]?.branchName || 'HQ Main'}
          </h2>
          <span style={{ fontSize: '0.76rem', color: '#8C5B3D', marginTop: '4px', display: 'block' }}>
            {sales[0] ? `${sales[0].salesSharePercent}% of total revenue` : 'No data yet'}
          </span>
        </div>
      </div>

      {/* Sales Comparison Table */}
      <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #EEDFCF', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #F6EDE2', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Award size={18} color="#C18553" />
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#332218', margin: 0 }}>Outlet Performance Leaderboard</h3>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9E8575' }}>Loading sales...</div>
        ) : sales.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9E8575' }}>No sales data available.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#FAF0E4', borderBottom: '1px solid #EEDFCF', color: '#7B6252', fontWeight: 600, fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 20px' }}>Rank & Outlet</th>
                  <th style={{ padding: '12px 16px' }}>City</th>
                  <th style={{ padding: '12px 16px' }}>Orders</th>
                  <th style={{ padding: '12px 16px' }}>Revenue (₹)</th>
                  <th style={{ padding: '12px 20px' }}>Revenue Share</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((item, idx) => (
                  <tr key={item.branchId} style={{ borderBottom: '1px solid #F6EDE2' }}>
                    <td style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ width: '24px', height: '24px', borderRadius: '12px', background: idx === 0 ? '#C18553' : '#FAF0E4', color: idx === 0 ? '#FFFFFF' : '#8C5B3D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem' }}>
                        #{idx + 1}
                      </span>
                      <strong style={{ color: '#332218' }}>{item.branchName}</strong>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#7B6252' }}>{item.city || 'Pune'}</td>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: '#332218' }}>{item.totalOrders}</td>
                    <td style={{ padding: '14px 16px', fontWeight: 800, color: '#332218' }}>
                      ₹{item.totalSales.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '6px', background: '#F6EDE2', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ width: `${item.salesSharePercent}%`, height: '100%', background: '#C18553', borderRadius: '3px' }} />
                        </div>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7B6252', minWidth: '38px' }}>
                          {item.salesSharePercent}%
                        </span>
                      </div>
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

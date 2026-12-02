import React, { useState, useEffect } from 'react';
import { ownerService, BranchSalesSummary } from '../services/ownerService';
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
  Building2,
  ReceiptIndianRupee,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import './ownerStyles.css';

export const BranchSalesModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || getActiveBusinessId();
  const { tr } = useCafeLanguage();

  const [sales, setSales] = useState<BranchSalesSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPeriod, setFilterPeriod] = useState<'today' | 'week' | 'month' | 'year'>('today');

  useEffect(() => {
    const load = async () => {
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
    load();
  }, [businessId]);

  const totalRevenue = sales.reduce((acc, s) => acc + (s.totalSales || 0), 0);
  const totalOrders = sales.reduce((acc, s) => acc + (s.totalOrders || 0), 0);
  const avgTicketValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return (
    <div className="owner-container">
      {/* Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge">
            <TrendingUp size={22} />
          </div>
          <div>
            <h1>{tr('Branch Sales & Performance Analytics')}</h1>
            <p>{tr('Comparative invoice revenues, order volumes, and average ticket sizes across outlets')}</p>
          </div>
        </div>

        <div className="filter-button-group">
          <button
            className={`filter-btn ${filterPeriod === 'today' ? 'active' : ''}`}
            onClick={() => setFilterPeriod('today')}
          >
            Today
          </button>
          <button
            className={`filter-btn ${filterPeriod === 'week' ? 'active' : ''}`}
            onClick={() => setFilterPeriod('week')}
          >
            This Week
          </button>
          <button
            className={`filter-btn ${filterPeriod === 'month' ? 'active' : ''}`}
            onClick={() => setFilterPeriod('month')}
          >
            This Month
          </button>
          <button
            className={`filter-btn ${filterPeriod === 'year' ? 'active' : ''}`}
            onClick={() => setFilterPeriod('year')}
          >
            Full Year
          </button>
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="owner-stat-grid">
        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Total Chain Revenue')}</span>
            <ReceiptIndianRupee size={18} color="#059669" />
          </div>
          <div className="owner-stat-value">
            ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">Consolidated</span>
            <span>across all active outlets</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Total Invoiced Orders')}</span>
            <ShoppingBag size={18} color="#2563EB" />
          </div>
          <div className="owner-stat-value">{totalOrders}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">{tr('Billed count')}</span>
            <span>{tr('excl. cancelled orders')}</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Average Ticket Size')}</span>
            <Award size={18} color="#7C3AED" />
          </div>
          <div className="owner-stat-value">
            ₹{avgTicketValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">Avg / Billed Order</span>
            <span>{tr('network benchmark')}</span>
          </div>
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <h3 className="owner-panel-title">{tr('Outlet Sales Breakdown')}</h3>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>{tr('Branch Details')}</th>
                <th>{tr('City')}</th>
                <th>{tr('Status')}</th>
                <th>{tr('Billed Orders')}</th>
                <th>{tr('Gross Revenue')}</th>
                <th>{tr('Average Bill Value')}</th>
                <th>{tr('Revenue Share')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    {tr('Calculating branch sales metrics...')}
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    {tr('No branch sales recorded for the selected period.')}
                  </td>
                </tr>
              ) : (
                sales.map((s) => {
                  const avg = s.totalOrders > 0 ? s.totalSales / s.totalOrders : 0;
                  return (
                    <tr key={s.branchId}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{s.branchName}</div>
                        <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>Outlet ID #{s.branchId}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={13} color="#64748B" />
                          <span>{s.city || 'Pune'}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${s.status?.toLowerCase() === 'active' ? 'active' : 'inactive'}`}>
                          {s.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{s.totalOrders}</td>
                      <td style={{ fontWeight: 700, color: '#059669' }}>
                        ₹{(s.totalSales || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        ₹{avg.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '80px', height: '6px', background: '#F1F5F9', borderRadius: '3px', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.min(100, s.salesSharePercent || 0)}%`,
                                height: '100%',
                                background: '#2563EB',
                                borderRadius: '3px',
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>
                            {s.salesSharePercent || 0}%
                          </span>
                        </div>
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

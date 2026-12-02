import React, { useState, useEffect } from 'react';
import { ownerService, PerformanceMetrics } from '../services/ownerService';
import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';
import {
  BarChart3,
  CheckCircle2,
  Receipt,
  Layers,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import './ownerStyles.css';

export const BillingPerformanceModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || getActiveBusinessId();
  const { tr } = useCafeLanguage();

  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await ownerService.getBillingPerformance(businessId);
        if (res?.data) {
          setMetrics(res.data);
        }
      } catch (err) {
        console.error('Failed to load billing performance', err);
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
            <BarChart3 size={22} />
          </div>
          <div>
            <h1>{tr('Billing & Operational Performance')}</h1>
            <p>{tr('Read-only consolidated analytics tracking table turnarounds, ticket sizes, and fulfillment rates')}</p>
          </div>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="owner-stat-grid">
        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Total Bills Generated')}</span>
            <Receipt size={18} color="#2563EB" />
          </div>
          <div className="owner-stat-value">{metrics?.totalBills ?? 0}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">Consolidated</span>
            <span>{tr('across all active outlets')}</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Completed Orders')}</span>
            <CheckCircle2 size={18} color="#059669" />
          </div>
          <div className="owner-stat-value">{metrics?.completedOrders ?? 0}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">Fulfilled</span>
            <span>{tr('settled & closed tables')}</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Average Bill Value')}</span>
            <TrendingUp size={18} color="#7C3AED" />
          </div>
          <div className="owner-stat-value">
            ₹{(metrics?.avgBillValue ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">{tr('AOV Target')}</span>
            <span>{tr('average revenue per bill')}</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">{tr('Live Active Tables')}</span>
            <Layers size={18} color="#EA580C" />
          </div>
          <div className="owner-stat-value">{metrics?.activeTables ?? 0}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">{tr('Currently Occupied')}</span>
            <span>{tr('real-time dining guests')}</span>
          </div>
        </div>
      </div>

      {/* Outlet Details */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <h3 className="owner-panel-title">{tr('Branch Operational Efficiency')}</h3>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>{tr('Branch Outlet')}</th>
                <th>{tr('Billed Orders Count')}</th>
                <th>{tr('Revenue Generated')}</th>
                <th>{tr('Average Ticket Size')}</th>
                <th>{tr('Fulfillment Efficiency')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    {tr('Gathering operational insights...')}
                  </td>
                </tr>
              ) : !metrics?.branchPerformance || metrics.branchPerformance.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    {tr('No operational billing data found.')}
                  </td>
                </tr>
              ) : (
                metrics.branchPerformance.map((bp) => (
                  <tr key={bp.branchId}>
                    <td style={{ fontWeight: 600, color: '#0F172A' }}>{bp.branchName}</td>
                    <td style={{ fontWeight: 600 }}>{bp.ordersCount}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>
                      ₹{bp.revenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      ₹{bp.avgTicketSize.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <span className="status-pill active">
                        {tr('Optimal')}
                      </span>
                    </td>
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

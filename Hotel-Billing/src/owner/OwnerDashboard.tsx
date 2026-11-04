import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ownerService, DashboardOverview } from '../services/ownerService';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  GitBranch,
  TrendingUp,
  ReceiptIndianRupee,
  CreditCard,
  ShoppingCart,
  PieChart,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Building2,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import './ownerStyles.css';

export const OwnerDashboard: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;
  const navigate = useNavigate();

  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await ownerService.getDashboard(businessId);
      if (res?.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load owner dashboard', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [businessId]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadDashboard();
  };

  return (
    <div className="owner-container">
      {/* Top Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge">
            <LayoutDashboard size={22} />
          </div>
          <div>
            <h1>Hotel Owner Command Center</h1>
            <p>Consolidated multi-branch metrics, revenue tracking, and network performance</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="filter-button-group">
            <button
              className={`filter-btn ${period === 'today' ? 'active' : ''}`}
              onClick={() => setPeriod('today')}
            >
              Today
            </button>
            <button
              className={`filter-btn ${period === 'week' ? 'active' : ''}`}
              onClick={() => setPeriod('week')}
            >
              This Week
            </button>
            <button
              className={`filter-btn ${period === 'month' ? 'active' : ''}`}
              onClick={() => setPeriod('month')}
            >
              This Month
            </button>
          </div>

          <button
            onClick={handleRefresh}
            className="btn-owner-secondary"
            disabled={isRefreshing}
            title="Sync with Live Database"
          >
            <RefreshCw size={15} className={isRefreshing ? 'spin' : ''} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            onClick={() => navigate('/owner/branches')}
            className="btn-owner-primary"
          >
            <GitBranch size={16} />
            <span>Manage Branches</span>
          </button>
        </div>
      </div>

      {/* Subscription Quick Alert Strip */}
      <div className="trial-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <ShieldCheck size={18} color="#60A5FA" />
            <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#93C5FD', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              Multi-Branch License Status
            </span>
          </div>
          <h2>Multi-Branch Hotel Subscription Active</h2>
          <p>
            Your account is currently running on the <strong>28-Day Hospitality Trial</strong>. All multi-branch endpoints and branch isolation safeguards are active.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="countdown-badge">
            <Calendar size={16} />
            <span>28 Days Left</span>
          </div>
          <button
            onClick={() => navigate('/hotel/subscription')}
            className="btn-owner-secondary"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.2)' }}
          >
            View Plan Details
          </button>
        </div>
      </div>

      {/* Primary Stat Grid */}
      <div className="owner-stat-grid">
        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Total Outlets</span>
            <Building2 size={18} color="#2563EB" />
          </div>
          <div className="owner-stat-value">{data?.totalBranches ?? 0}</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">
              {data?.activeBranches ?? 0} Active
            </span>
            <span>across state network</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Today's Sales</span>
            <TrendingUp size={18} color="#059669" />
          </div>
          <div className="owner-stat-value">
            ₹{(data?.todayTotalSales ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">
              {data?.todayTotalOrders ?? 0} Orders
            </span>
            <span>billed today</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Payments Received</span>
            <CreditCard size={18} color="#7C3AED" />
          </div>
          <div className="owner-stat-value">
            ₹{(data?.collectedPayments ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">
              Actual Collected
            </span>
            <span>excl. pending dues</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Material Purchases</span>
            <ShoppingCart size={18} color="#EA580C" />
          </div>
          <div className="owner-stat-value">
            ₹{(data?.totalPurchases ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">
              Supplies Cost
            </span>
            <span>recorded purchase orders</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Estimated Gross Profit</span>
            <PieChart size={18} color="#0284C7" />
          </div>
          <div className="owner-stat-value" style={{ color: (data?.estimatedGrossProfit ?? 0) >= 0 ? '#059669' : '#DC2626' }}>
            ₹{(data?.estimatedGrossProfit ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">
              Est. Defensible
            </span>
            <span>Revenue - Purchases</span>
          </div>
        </div>
      </div>

      {/* Branch Rankings & Comparative Table */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <div>
            <h3 className="owner-panel-title">Branch Performance & Revenue Share</h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '3px 0 0' }}>
              Real-time sales, order counts, and revenue contribution per registered branch
            </p>
          </div>
          <button
            onClick={() => navigate('/owner/sales')}
            className="btn-owner-secondary"
            style={{ fontSize: '0.80rem' }}
          >
            <span>Full Sales Breakdown</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>Branch Details</th>
                <th>City / Region</th>
                <th>Status</th>
                <th>Total Orders</th>
                <th>Revenue Generated</th>
                <th>Revenue Contribution</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    Loading real-time branch performance...
                  </td>
                </tr>
              ) : !data?.branchRankings || data.branchRankings.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    No branch sales recorded yet. Click "Manage Branches" to register outlets.
                  </td>
                </tr>
              ) : (
                data.branchRankings.map((b) => (
                  <tr key={b.branchId}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{b.branchName}</div>
                      <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>ID: #{b.branchId}</div>
                    </td>
                    <td>{b.city || 'Maharashtra'}</td>
                    <td>
                      <span className={`status-pill ${b.status?.toLowerCase() === 'active' ? 'active' : 'inactive'}`}>
                        {b.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{b.totalOrders}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>
                      ₹{(b.totalSales || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '80px', height: '6px', background: '#F1F5F9', borderRadius: '3px', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${Math.min(100, b.salesSharePercent || 0)}%`,
                              height: '100%',
                              background: '#2563EB',
                              borderRadius: '3px',
                            }}
                          />
                        </div>
                        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>
                          {b.salesSharePercent || 0}%
                        </span>
                      </div>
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

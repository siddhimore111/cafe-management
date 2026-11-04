import React, { useState, useEffect } from 'react';
import {
  subscriptionService,
  BusinessSubscription,
  SubscriptionPlan,
  SubscriptionPaymentRecord,
} from '../services/subscriptionService';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  ArrowRight,
  Download,
  Building2,
  Users,
  Flame,
  Award,
} from 'lucide-react';
import './ownerStyles.css';

export const SubscriptionOverview: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;

  const [sub, setSub] = useState<BusinessSubscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [payments, setPayments] = useState<SubscriptionPaymentRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'plans' | 'payments'>('overview');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [sRes, pRes, payRes] = await Promise.all([
          subscriptionService.getSubscription(businessId),
          subscriptionService.getPlans(),
          subscriptionService.getPayments(businessId),
        ]);
        if (sRes?.data) setSub(sRes.data);
        if (pRes?.data) setPlans(pRes.data);
        if (payRes?.data) setPayments(payRes.data);
      } catch (err) {
        console.error('Failed to load subscription details', err);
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
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1>Hotel Subscription & Licensing</h1>
            <p>Manage your 28-day hospitality free trial, active multi-branch plan, and billing history</p>
          </div>
        </div>

        <div className="filter-button-group">
          <button
            className={`filter-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview & Trial
          </button>
          <button
            className={`filter-btn ${activeTab === 'plans' ? 'active' : ''}`}
            onClick={() => setActiveTab('plans')}
          >
            Available Plans ({plans.length})
          </button>
          <button
            className={`filter-btn ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            Payment History
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Trial Hero Card */}
          <div className="trial-banner">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span className="status-pill trial" style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#93C5FD', borderColor: 'rgba(59, 130, 246, 0.4)' }}>
                  {sub?.status || 'TRIAL'} ACTIVE
                </span>
                <span style={{ fontSize: '0.80rem', color: '#94A3B8' }}>
                  Hotel Business ID: #{businessId}
                </span>
              </div>
              <h2>{sub?.planName || 'Enterprise Growth Trial'}</h2>
              <p>
                Automatic 28-day free trial allocated upon hotel onboarding. All premium multi-branch management features, branch data isolation, and GST reports are completely unlocked.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
              <div className="countdown-badge">
                <Clock size={18} />
                <span>{sub?.daysRemaining ?? 28} Days Remaining</span>
              </div>
              <span style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                Expires: {sub?.trialEndAt ? new Date(sub.trialEndAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '28 days from start'}
              </span>
            </div>
          </div>

          {/* Plan Limits Grid */}
          <div className="owner-stat-grid">
            <div className="owner-stat-card">
              <div className="owner-stat-header">
                <span className="owner-stat-label">Permitted Outlets</span>
                <Building2 size={18} color="#2563EB" />
              </div>
              <div className="owner-stat-value">
                {sub?.currentBranchesCount ?? 1} / {sub?.maxBranches ?? 10}
              </div>
              <div className="owner-stat-footer">
                <span className="trend-badge trend-positive">Allocated</span>
                <span>branches authorized</span>
              </div>
            </div>

            <div className="owner-stat-card">
              <div className="owner-stat-header">
                <span className="owner-stat-label">Staff Account Limit</span>
                <Users size={18} color="#059669" />
              </div>
              <div className="owner-stat-value">
                {sub?.currentStaffCount ?? 0} / {sub?.maxStaff ?? 50}
              </div>
              <div className="owner-stat-footer">
                <span className="trend-badge trend-positive">Cap</span>
                <span>maximum operator seats</span>
              </div>
            </div>

            <div className="owner-stat-card">
              <div className="owner-stat-header">
                <span className="owner-stat-label">Auto-Renewal</span>
                <CreditCard size={18} color="#7C3AED" />
              </div>
              <div className="owner-stat-value" style={{ fontSize: '1.45rem' }}>
                {sub?.autoRenew ? 'Enabled' : 'Disabled'}
              </div>
              <div className="owner-stat-footer">
                <span className="trend-badge trend-neutral">Consent Mandatory</span>
                <span>no surprise charges</span>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'plans' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          {plans.map((p) => (
            <div
              key={p.id}
              className="owner-panel"
              style={{
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: p.id === 2 ? '2px solid #2563EB' : '1px solid #E2E8F0',
                position: 'relative',
              }}
            >
              {p.id === 2 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '-12px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: '#2563EB',
                    color: '#FFFFFF',
                    padding: '3px 12px',
                    borderRadius: '9999px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  Most Popular
                </div>
              )}

              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', margin: '0 0 6px 0' }}>
                  {p.name}
                </h3>
                <p style={{ fontSize: '0.84rem', color: '#64748B', minHeight: '40px', margin: '0 0 16px 0' }}>
                  {p.description}
                </p>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '20px' }}>
                  <span style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0F172A' }}>
                    ₹{p.price.toLocaleString('en-IN')}
                  </span>
                  <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: 500 }}>
                    /{p.interval.toLowerCase()}
                  </span>
                </div>

                <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '16px', marginBottom: '20px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '10px' }}>
                    Included Entitlements
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#1E293B' }}>
                      <CheckCircle2 size={16} color="#059669" />
                      <span>Up to <strong>{p.maxBranches} Outlets</strong></span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#1E293B' }}>
                      <CheckCircle2 size={16} color="#059669" />
                      <span>Up to <strong>{p.maxStaff} Staff Accounts</strong></span>
                    </li>
                    {p.features?.map((f, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#1E293B' }}>
                        <CheckCircle2 size={16} color="#059669" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button className={p.id === 2 ? 'btn-owner-primary' : 'btn-owner-secondary'} style={{ width: '100%', justifyContent: 'center' }}>
                <span>Select & Subscribe</span>
                <ArrowRight size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="owner-panel">
          <div className="owner-panel-header">
            <h3 className="owner-panel-title">Subscription Transactions & GST Invoices</h3>
          </div>

          <div className="owner-table-wrapper">
            <table className="owner-table">
              <thead>
                <tr>
                  <th>Transaction Reference</th>
                  <th>Plan Tier</th>
                  <th>Amount Paid</th>
                  <th>Payment Method</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Tax Invoice</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>SUB-TRX-202611-001</td>
                  <td>Enterprise Growth Trial (28 Days)</td>
                  <td style={{ fontWeight: 600, color: '#059669' }}>₹0.00 (Complimentary)</td>
                  <td>System Entitlement</td>
                  <td>
                    <span className="status-pill active">SUCCESS</span>
                  </td>
                  <td>{new Date().toLocaleDateString('en-IN')}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn-owner-secondary" style={{ fontSize: '0.76rem', padding: '4px 8px' }}>
                      <Download size={13} />
                      <span>Receipt</span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

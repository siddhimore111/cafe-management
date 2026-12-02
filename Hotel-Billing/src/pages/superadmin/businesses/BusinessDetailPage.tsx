import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2 } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaStatusBadge, saCardStyle, saSecondaryBtn } from '../components/SuperAdminUI';

export const BusinessDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'branches' | 'users' | 'subscriptions' | 'payments' | 'activity' | 'tickets'>('overview');

  const loadDetail = React.useCallback((silent = false) => {
    if (!silent) setLoading(true);
    superAdminApi.get<PlatformApiResponse<any>>(`/superadmin/businesses/${id}`)
      .then((res) => setDetail(res.data.data))
      .catch((err: any) => {
        if (!silent) showToast('error', err?.message || 'Failed to load business detail');
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, [id, showToast]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useSuperAdminLiveSync(() => {
    loadDetail(true);
  }, [loadDetail]);

  if (loading) return <div style={{ ...saCardStyle, padding: '32px' }}>Loading business 360 profile...</div>;
  if (!detail) return <div style={{ ...saCardStyle, padding: '32px' }}>Business not found.</div>;

  const tabs = [
    { key: 'overview', label: 'Overview & Owner' },
    { key: 'branches', label: `Branches (${detail.branches?.length || 0})` },
    { key: 'users', label: `Users (${detail.users?.length || 0})` },
    { key: 'subscriptions', label: `Subscriptions (${detail.subscriptionHistory?.length || 0})` },
    { key: 'payments', label: `Payments (${detail.payments?.length || 0})` },
    { key: 'activity', label: `Activity (${detail.activities?.length || 0})` },
    { key: 'tickets', label: `Tickets (${detail.supportTickets?.length || 0})` },
  ] as const;

  return (
    <div>
      <button type="button" onClick={() => navigate('/superadmin/businesses')} style={{ ...saSecondaryBtn, marginBottom: '16px' }}>
        <ArrowLeft size={15} /> Back to Businesses
      </button>

      <div style={{ ...saCardStyle, padding: '20px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
            <Building2 size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', color: '#0F172A' }}>{detail.businessName}</h1>
            <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>
              ID #{detail.id} • {detail.businessType} • {[detail.city, detail.state, detail.country].filter(Boolean).join(', ')}
            </div>
          </div>
        </div>
        <SaStatusBadge status={detail.status} />
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            style={{
              padding: '9px 15px',
              borderRadius: '8px',
              border: tab === t.key ? 'none' : '1px solid #CBD5E1',
              background: tab === t.key ? '#4F46E5' : '#FFFFFF',
              color: tab === t.key ? '#FFFFFF' : '#334155',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ ...saCardStyle, padding: '20px' }}>
        {tab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '20px' }}>
            <div>
              <h3 style={{ marginTop: 0, fontSize: '16.5px', color: '#0F172A' }}>Business Information</h3>
              <p style={{ fontSize: '14.5px', lineHeight: 1.75, color: '#334155' }}>
                <strong>Name:</strong> {detail.businessName}<br />
                <strong>Type:</strong> {detail.businessType}<br />
                <strong>Email:</strong> {detail.email || '-'}<br />
                <strong>Mobile:</strong> {detail.mobile || '-'}<br />
                <strong>Address:</strong> {detail.address || '-'}<br />
                <strong>PIN:</strong> {detail.pinCode || '-'}<br />
                <strong>GSTIN:</strong> {detail.gstin || '-'}<br />
                <strong>Products:</strong> {(detail.products || []).map((p: any) => p.productName).join(', ') || 'Cafe Management'}
              </p>
            </div>
            <div>
              <h3 style={{ marginTop: 0, fontSize: '16.5px', color: '#0F172A' }}>Owner Account</h3>
              {detail.owner ? (
                <p style={{ fontSize: '14.5px', lineHeight: 1.75, color: '#334155' }}>
                  <strong>Name:</strong> {detail.owner.fullName}<br />
                  <strong>Username:</strong> {detail.owner.username}<br />
                  <strong>Email:</strong> {detail.owner.email || '-'}<br />
                  <strong>Phone:</strong> {detail.owner.phone || '-'}<br />
                  <strong>Active:</strong> {detail.owner.active ? 'Yes' : 'No'}<br />
                  <strong>Last Login:</strong> {detail.owner.lastLoginAt || 'Never'}
                </p>
              ) : (
                <p style={{ color: '#475569', fontSize: '14px' }}>No owner account linked.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'branches' && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '13px' }}>
                  <th style={{ padding: '11px 12px' }}>Branch</th>
                  <th style={{ padding: '11px 12px' }}>Code</th>
                  <th style={{ padding: '11px 12px' }}>City</th>
                  <th style={{ padding: '11px 12px' }}>Subscription</th>
                  <th style={{ padding: '11px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {(detail.branches || []).map((b: any) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '11px 12px', fontWeight: 600 }}>{b.branchName}</td>
                    <td style={{ padding: '11px 12px' }}>{b.branchCode}</td>
                    <td style={{ padding: '11px 12px' }}>{b.city}</td>
                    <td style={{ padding: '11px 12px' }}>{b.subscriptionPlanName} (<SaStatusBadge status={b.subscriptionStatus} />)</td>
                    <td style={{ padding: '11px 12px' }}><SaStatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'users' && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '13px' }}>
                  <th style={{ padding: '11px 12px' }}>Name</th>
                  <th style={{ padding: '11px 12px' }}>Username</th>
                  <th style={{ padding: '11px 12px' }}>Role</th>
                  <th style={{ padding: '11px 12px' }}>Branch</th>
                  <th style={{ padding: '11px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {(detail.users || []).map((u: any) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '11px 12px', fontWeight: 600 }}>{u.fullName || u.username}</td>
                    <td style={{ padding: '11px 12px' }}>{u.username}</td>
                    <td style={{ padding: '11px 12px' }}>{u.role}</td>
                    <td style={{ padding: '11px 12px' }}>{u.branchName}</td>
                    <td style={{ padding: '11px 12px' }}><SaStatusBadge status={u.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'subscriptions' && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '13px' }}>
                  <th style={{ padding: '11px 12px' }}>Branch</th>
                  <th style={{ padding: '11px 12px' }}>Plan</th>
                  <th style={{ padding: '11px 12px' }}>Starts (UTC)</th>
                  <th style={{ padding: '11px 12px' }}>Expires (UTC)</th>
                  <th style={{ padding: '11px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {(detail.subscriptionHistory || []).map((s: any) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '11px 12px', fontWeight: 600 }}>{s.branchName}</td>
                    <td style={{ padding: '11px 12px' }}>{s.planName} ({s.planType})</td>
                    <td style={{ padding: '11px 12px' }}>{s.startsAtUtc || '-'}</td>
                    <td style={{ padding: '11px 12px' }}>{s.expiresAtUtc || 'Lifetime'}</td>
                    <td style={{ padding: '11px 12px' }}><SaStatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'payments' && (
          <div>
            <h4 style={{ margin: '0 0 10px', fontSize: '16px', color: '#0F172A' }}>Payments</h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '13px' }}>
                    <th style={{ padding: '10px 12px' }}>Ref</th>
                    <th style={{ padding: '10px 12px' }}>Branch</th>
                    <th style={{ padding: '10px 12px' }}>Amount</th>
                    <th style={{ padding: '10px 12px' }}>Gateway</th>
                    <th style={{ padding: '10px 12px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.payments || []).map((p: any) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{p.paymentRef}</td>
                      <td style={{ padding: '10px 12px' }}>{p.branchName}</td>
                      <td style={{ padding: '10px 12px' }}>₹{p.totalAmount}</td>
                      <td style={{ padding: '10px 12px' }}>{p.gateway}</td>
                      <td style={{ padding: '10px 12px' }}><SaStatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                  {(!detail.payments || detail.payments.length === 0) && (
                    <tr><td colSpan={5} style={{ padding: '18px', color: '#475569' }}>No payments recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'activity' && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '13px' }}>
                  <th style={{ padding: '10px 12px' }}>Timestamp (UTC)</th>
                  <th style={{ padding: '10px 12px' }}>Actor</th>
                  <th style={{ padding: '10px 12px' }}>Module</th>
                  <th style={{ padding: '10px 12px' }}>Action</th>
                  <th style={{ padding: '10px 12px' }}>Result</th>
                </tr>
              </thead>
              <tbody>
                {(detail.activities || []).map((a: any) => (
                  <tr key={a.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '10px 12px' }}>{a.createdAtUtc}</td>
                    <td style={{ padding: '10px 12px' }}>{a.username}</td>
                    <td style={{ padding: '10px 12px' }}>{a.module}</td>
                    <td style={{ padding: '10px 12px' }}>{a.action}</td>
                    <td style={{ padding: '10px 12px' }}><SaStatusBadge status={a.result} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'tickets' && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '13px' }}>
                  <th style={{ padding: '10px 12px' }}>Ticket #</th>
                  <th style={{ padding: '10px 12px' }}>Subject</th>
                  <th style={{ padding: '10px 12px' }}>Priority</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px' }}>Updated</th>
                </tr>
              </thead>
              <tbody>
                {(detail.supportTickets || []).map((t: any) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>{t.ticketNumber}</td>
                    <td style={{ padding: '10px 12px' }}>{t.subject}</td>
                    <td style={{ padding: '10px 12px' }}><SaStatusBadge status={t.priority} /></td>
                    <td style={{ padding: '10px 12px' }}><SaStatusBadge status={t.status} /></td>
                    <td style={{ padding: '10px 12px' }}>{t.updatedAt}</td>
                  </tr>
                ))}
                {(!detail.supportTickets || detail.supportTickets.length === 0) && (
                  <tr><td colSpan={5} style={{ padding: '18px', color: '#475569' }}>No support tickets for this business.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

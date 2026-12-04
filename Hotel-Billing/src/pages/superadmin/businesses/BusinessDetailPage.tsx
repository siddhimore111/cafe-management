import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Layers, Clock, RefreshCw, KeyRound } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { notifySuperAdminSync, useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaConfirmModal, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

interface PlanOption {
  id: number;
  code: string;
  name: string;
  planType: string;
  finalPrice: number;
}

const fmtDate = (iso?: string | null) => {
  if (!iso) return 'Lifetime';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const BusinessDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [detail, setDetail] = useState<any>(null);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'overview' | 'branches' | 'users' | 'subscriptions' | 'payments' | 'activity' | 'tickets'>('overview');

  // Modals for full Super Admin control
  const [applyModal, setApplyModal] = useState<{ open: boolean; branchId: string; planId: string; notes: string }>({
    open: false,
    branchId: '',
    planId: '',
    notes: '',
  });
  const [extendModal, setExtendModal] = useState<any>(null);
  const [extendDays, setExtendDays] = useState('14');
  const [extendNotes, setExtendNotes] = useState('');
  const [pwdModalUser, setPwdModalUser] = useState<any>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; message: string; onConfirm: () => Promise<void> } | null>(null);
  const [newPassword, setNewPassword] = useState('');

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
    superAdminApi.get<PlatformApiResponse<PlanOption[]>>('/superadmin/plans')
      .then((r) => setPlans(r.data.data || []))
      .catch(() => {});
  }, [loadDetail]);

  useSuperAdminLiveSync(() => {
    loadDetail(true);
  }, [loadDetail]);

  const handleBusinessStatus = (nextStatus: string) => {
    if (!detail) return;
    setConfirmState({
      title: 'Confirm Business Status',
      message: `Change business "${detail.businessName}" status to ${nextStatus}?`,
      onConfirm: async () => {
        try {
          await superAdminApi.patch(`/superadmin/businesses/${detail.id}/status`, { status: nextStatus });
          showToast('success', `Business marked as ${nextStatus}`);
          notifySuperAdminSync('BUSINESS_UPDATED', { businessId: detail.id });
          loadDetail(true);
        } catch (err: any) {
          showToast('error', err?.message || 'Status update failed');
        }
      },
    });
  };

  const openApplyPlanModal = (branchId?: number, currentPlanId?: number) => {
    const defaultBranchId = branchId
      ? String(branchId)
      : (detail?.branches?.[0]?.id ? String(detail.branches[0].id) : '');
    const defaultPlanId = currentPlanId
      ? String(currentPlanId)
      : (plans[0]?.id ? String(plans[0].id) : '');
    setApplyModal({ open: true, branchId: defaultBranchId, planId: defaultPlanId, notes: '' });
  };

  const handleApplyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !applyModal.branchId || !applyModal.planId) return;
    setSaving(true);
    try {
      await superAdminApi.post('/superadmin/subscriptions', {
        businessId: detail.id,
        branchId: Number(applyModal.branchId),
        planId: Number(applyModal.planId),
        notes: applyModal.notes || 'Applied from Business 360 by Super Admin',
      });
      showToast('success', 'Plan applied successfully');
      notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: detail.id });
      setApplyModal((prev) => ({ ...prev, open: false }));
      loadDetail(true);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to apply plan');
    } finally {
      setSaving(false);
    }
  };

  const handleSubAction = (subId: number, action: 'suspend' | 'reactivate' | 'cancel' | 'renew') => {
    setConfirmState({
      title: `Confirm ${action}`,
      message: `Are you sure you want to ${action} this subscription?`,
      onConfirm: async () => {
        try {
          await superAdminApi.post(`/superadmin/subscriptions/${subId}/${action}`, { notes: `Manual ${action} by Super Admin` });
          showToast('success', `Subscription ${action}ed`);
          notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: detail?.id });
          loadDetail(true);
        } catch (err: any) {
          showToast('error', err?.message || `Failed to ${action}`);
        }
      },
    });
  };

  const handleExtendSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendModal) return;
    setSaving(true);
    try {
      await superAdminApi.post(`/superadmin/subscriptions/${extendModal.id}/extend`, {
        extendDays: Number(extendDays),
        notes: extendNotes || `Extended by ${extendDays} days`,
      });
      showToast('success', `Subscription extended by ${extendDays} days`);
      notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: detail?.id });
      setExtendModal(null);
      setExtendNotes('');
      loadDetail(true);
    } catch (err: any) {
      showToast('error', err?.message || 'Extend failed');
    } finally {
      setSaving(false);
    }
  };

  const handleBranchStatus = (branch: any, status: string) => {
    setConfirmState({
      title: 'Confirm Branch Status',
      message: `Set branch "${branch.branchName}" status to ${status}?`,
      onConfirm: async () => {
        try {
          await superAdminApi.patch(`/superadmin/branches/${branch.id}/status`, { status });
          showToast('success', `Branch marked ${status}`);
          notifySuperAdminSync('BRANCH_STATUS_CHANGED', { businessId: detail?.id, branchId: branch.id });
          loadDetail(true);
        } catch (err: any) {
          showToast('error', err?.message || 'Branch status update failed');
        }
      },
    });
  };

  const handleToggleUserStatus = (u: any) => {
    const nextActive = !u.active;
    setConfirmState({
      title: `Confirm User ${nextActive ? 'Activation' : 'Deactivation'}`,
      message: `${nextActive ? 'Activate' : 'Deactivate'} user "${u.username}"?`,
      onConfirm: async () => {
        try {
          await superAdminApi.patch(`/superadmin/users/${u.id}/status`, null, { params: { active: nextActive } });
          showToast('success', `User ${nextActive ? 'activated' : 'deactivated'}`);
          notifySuperAdminSync('USER_UPDATED', { businessId: detail?.id });
          loadDetail(true);
        } catch (err: any) {
          showToast('error', err?.message || 'User status update failed');
        }
      },
    });
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdModalUser || !newPassword) return;
    setSaving(true);
    try {
      await superAdminApi.post(`/superadmin/users/${pwdModalUser.id}/reset-password`, { newPassword });
      showToast('success', `Password reset for ${pwdModalUser.username}`);
      setPwdModalUser(null);
      setNewPassword('');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reset password');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ ...saCardStyle, padding: '32px' }}>Loading business 360 profile...</div>;
  if (!detail) return <div style={{ ...saCardStyle, padding: '32px' }}>Business not found.</div>;

  const primarySub = (detail.activeSubscriptions && detail.activeSubscriptions[0])
    || (detail.subscriptionHistory && detail.subscriptionHistory[0])
    || null;

  const tabs = [
    { key: 'overview', label: 'Overview & Plan' },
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

      {/* Top Header with Full Authority Controls */}
      <div style={{ ...saCardStyle, padding: '20px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
            <Building2 size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '22px', color: '#0F172A' }}>{detail.businessName}</h1>
              <SaStatusBadge status={detail.status} />
            </div>
            <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '3px' }}>
              ID #{detail.id} • {detail.businessType} • {[detail.city, detail.state, detail.country].filter(Boolean).join(', ')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" onClick={() => openApplyPlanModal()} style={saPrimaryBtn}>
            <Layers size={15} /> Apply / Change Plan
          </button>
          <select
            aria-label="Business Status Action"
            value=""
            onChange={(e) => { if (e.target.value) handleBusinessStatus(e.target.value); }}
            style={{ ...saInputStyle, width: '155px' }}
          >
            <option value="">Change Status...</option>
            <option value="ACTIVE">Activate Business</option>
            <option value="INACTIVE">Deactivate Business</option>
            <option value="SUSPENDED">Suspend Business</option>
            <option value="ARCHIVED">Archive Business</option>
          </select>
        </div>
      </div>

      {/* Tabs */}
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

            <div style={{ padding: '16px', borderRadius: '10px', background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <h3 style={{ marginTop: 0, fontSize: '16.5px', color: '#0F172A' }}>Current Plan & Trial Status</h3>
              {primarySub ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <SaStatusBadge status={primarySub.status} />
                    <span style={{ fontWeight: 700, fontSize: '15px', color: '#0F172A' }}>{primarySub.planName}</span>
                  </div>
                  <p style={{ fontSize: '14px', lineHeight: 1.7, color: '#334155', margin: '0 0 12px' }}>
                    <strong>Branch:</strong> {primarySub.branchName}<br />
                    <strong>Plan Type:</strong> {primarySub.planType}<br />
                    <strong>Started:</strong> {fmtDate(primarySub.startsAtUtc)}<br />
                    <strong>Expires:</strong> {primarySub.planType === 'LIFETIME' ? 'Lifetime' : fmtDate(primarySub.expiresAtUtc)}
                  </p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => openApplyPlanModal(primarySub.branchId, primarySub.planId)} style={{ ...saPrimaryBtn, padding: '7px 12px', fontSize: '13px' }}>
                      <Layers size={14} /> Apply / Upgrade Plan
                    </button>
                    {primarySub.planType !== 'LIFETIME' && (
                      <button type="button" onClick={() => setExtendModal(primarySub)} style={{ ...saSecondaryBtn, padding: '7px 12px', fontSize: '13px' }}>
                        <Clock size={14} /> Extend Validity
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div>
                  <p style={{ color: '#475569', fontSize: '14px' }}>No plan or trial assigned yet.</p>
                  <button type="button" onClick={() => openApplyPlanModal()} style={saPrimaryBtn}>
                    <Layers size={14} /> Assign Plan Now
                  </button>
                </div>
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
                  <th style={{ padding: '11px 12px' }}>Plan / Trial</th>
                  <th style={{ padding: '11px 12px' }}>Status</th>
                  <th style={{ padding: '11px 12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(detail.branches || []).map((b: any) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '11px 12px', fontWeight: 600 }}>{b.branchName}</td>
                    <td style={{ padding: '11px 12px' }}>{b.branchCode}</td>
                    <td style={{ padding: '11px 12px' }}>{b.city}</td>
                    <td style={{ padding: '11px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <SaStatusBadge status={b.subscriptionStatus} />
                        <span style={{ fontWeight: 600 }}>{b.subscriptionPlanName}</span>
                      </div>
                      {b.subscriptionExpiresAtUtc && (
                        <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>
                          Expires: {fmtDate(b.subscriptionExpiresAtUtc)}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '11px 12px' }}><SaStatusBadge status={b.status} /></td>
                    <td style={{ padding: '11px 12px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => openApplyPlanModal(b.id)} style={{ ...saSecondaryBtn, padding: '5px 9px', fontSize: '12.5px', borderColor: '#4F46E5', color: '#4F46E5' }}>
                          <Layers size={13} /> Apply Plan
                        </button>
                        <select
                          aria-label="Branch status action"
                          value=""
                          onChange={(e) => { if (e.target.value) handleBranchStatus(b, e.target.value); }}
                          style={{ ...saInputStyle, width: '115px', padding: '4px 8px', fontSize: '12.5px' }}
                        >
                          <option value="">Status...</option>
                          <option value="ACTIVE">Activate</option>
                          <option value="INACTIVE">Deactivate</option>
                          <option value="SUSPENDED">Suspend</option>
                        </select>
                      </div>
                    </td>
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
                  <th style={{ padding: '11px 12px' }}>Actions</th>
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
                    <td style={{ padding: '11px 12px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => handleToggleUserStatus(u)} style={{ ...saSecondaryBtn, padding: '5px 9px', fontSize: '12.5px' }}>
                          {u.active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button type="button" onClick={() => { setPwdModalUser(u); setNewPassword(''); }} style={{ ...saSecondaryBtn, padding: '5px 9px', fontSize: '12.5px' }}>
                          <KeyRound size={13} /> Reset Password
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'subscriptions' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ fontSize: '13.5px', color: '#475569' }}>
                Manage active trials, paid plans, renewals, and suspensions for all branches of this business.
              </div>
              <button type="button" onClick={() => openApplyPlanModal()} style={{ ...saPrimaryBtn, padding: '7px 12px', fontSize: '13px' }}>
                <Layers size={14} /> Apply / Assign Plan
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '13px' }}>
                    <th style={{ padding: '11px 12px' }}>Branch</th>
                    <th style={{ padding: '11px 12px' }}>Plan</th>
                    <th style={{ padding: '11px 12px' }}>Starts (UTC)</th>
                    <th style={{ padding: '11px 12px' }}>Expires (UTC)</th>
                    <th style={{ padding: '11px 12px' }}>Status</th>
                    <th style={{ padding: '11px 12px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.subscriptionHistory || []).map((s: any) => (
                    <tr key={s.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '11px 12px', fontWeight: 600 }}>{s.branchName}</td>
                      <td style={{ padding: '11px 12px' }}>{s.planName} ({s.planType})</td>
                      <td style={{ padding: '11px 12px' }}>{fmtDate(s.startsAtUtc)}</td>
                      <td style={{ padding: '11px 12px' }}>{s.planType === 'LIFETIME' ? 'Lifetime' : fmtDate(s.expiresAtUtc)}</td>
                      <td style={{ padding: '11px 12px' }}><SaStatusBadge status={s.status} /></td>
                      <td style={{ padding: '11px 12px' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button type="button" onClick={() => openApplyPlanModal(s.branchId, s.planId)} style={{ ...saSecondaryBtn, padding: '5px 8px', fontSize: '12px' }}>
                            Change Plan
                          </button>
                          {s.planType !== 'LIFETIME' && (
                            <button type="button" onClick={() => setExtendModal(s)} style={{ ...saSecondaryBtn, padding: '5px 8px', fontSize: '12px' }}>
                              <Clock size={12} /> Extend
                            </button>
                          )}
                          {s.planType !== 'LIFETIME' && s.planType !== 'TRIAL' && (
                            <button type="button" onClick={() => handleSubAction(s.id, 'renew')} style={{ ...saSecondaryBtn, padding: '5px 8px', fontSize: '12px' }}>
                              <RefreshCw size={12} /> Renew
                            </button>
                          )}
                          {(s.status === 'ACTIVE' || s.status === 'TRIAL') && (
                            <button type="button" onClick={() => handleSubAction(s.id, 'suspend')} style={{ ...saSecondaryBtn, padding: '5px 8px', fontSize: '12px', color: '#B45309' }}>
                              Suspend
                            </button>
                          )}
                          {s.status === 'SUSPENDED' && (
                            <button type="button" onClick={() => handleSubAction(s.id, 'reactivate')} style={{ ...saSecondaryBtn, padding: '5px 8px', fontSize: '12px', color: '#047857' }}>
                              Reactivate
                            </button>
                          )}
                          {s.status !== 'CANCELLED' && (
                            <button type="button" onClick={() => handleSubAction(s.id, 'cancel')} style={{ ...saSecondaryBtn, padding: '5px 8px', fontSize: '12px', color: '#B91C1C' }}>
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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

      {/* Apply / Change Plan Modal */}
      <SaModal open={applyModal.open} title={`Apply / Change Plan: ${detail.businessName}`} onClose={() => setApplyModal((prev) => ({ ...prev, open: false }))} maxWidth="500px">
        <form onSubmit={handleApplyPlan}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Target Branch *</label>
              <select
                required
                value={applyModal.branchId}
                onChange={(e) => setApplyModal({ ...applyModal, branchId: e.target.value })}
                style={saInputStyle}
              >
                <option value="">Select Branch...</option>
                {(detail.branches || []).map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.branchName} ({b.branchCode}) — {b.subscriptionPlanName} [{b.subscriptionStatus}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Select Plan *</label>
              <select
                required
                value={applyModal.planId}
                onChange={(e) => setApplyModal({ ...applyModal, planId: e.target.value })}
                style={saInputStyle}
              >
                <option value="">Select Plan...</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.planType}) — ₹{p.finalPrice}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Notes (Optional)</label>
              <input
                placeholder="e.g. Approved by Super Admin"
                value={applyModal.notes}
                onChange={(e) => setApplyModal({ ...applyModal, notes: e.target.value })}
                style={saInputStyle}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setApplyModal((prev) => ({ ...prev, open: false }))} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Applying...' : 'Apply Plan Now'}</button>
          </div>
        </form>
      </SaModal>

      {/* Extend Subscription Modal */}
      <SaModal open={Boolean(extendModal)} title={`Extend Validity: ${extendModal?.branchName || ''}`} onClose={() => setExtendModal(null)} maxWidth="420px">
        <form onSubmit={handleExtendSub}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Extend by Days *</label>
              <input type="number" min={1} max={3650} required value={extendDays} onChange={(e) => setExtendDays(e.target.value)} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Notes</label>
              <input value={extendNotes} onChange={(e) => setExtendNotes(e.target.value)} placeholder="e.g. Grace period extension" style={saInputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setExtendModal(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Extending...' : 'Extend Now'}</button>
          </div>
        </form>
      </SaModal>

      {/* Reset User Password Modal */}
      <SaModal open={Boolean(pwdModalUser)} title={`Reset Password: ${pwdModalUser?.username || ''}`} onClose={() => setPwdModalUser(null)} maxWidth="400px">
        <form onSubmit={handleResetPassword}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>New Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              style={saInputStyle}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setPwdModalUser(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Resetting...' : 'Reset Password'}</button>
          </div>
        </form>
      </SaModal>
      <SaConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm'}
        message={confirmState?.message || ''}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const fn = confirmState?.onConfirm;
          setConfirmState(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
};

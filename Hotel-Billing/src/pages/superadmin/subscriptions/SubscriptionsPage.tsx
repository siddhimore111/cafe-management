import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Layers, Plus, Search, RefreshCw, Eye, CheckCircle2, Clock, AlertTriangle, XCircle, CalendarPlus, ArrowRightLeft, PauseCircle, PlayCircle } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PageResponse, PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaConfirmModal, SaPagination, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';
import { SubscriptionPlansPage } from './SubscriptionPlansPage';
import { FreeTrialManagementPage } from './FreeTrialManagementPage';

export const SubscriptionsPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'SUBSCRIPTIONS' | 'PLANS' | 'TRIALS'>('SUBSCRIPTIONS');
  const [rows, setRows] = useState<any[]>([]);
  const [allSubsForCounts, setAllSubsForCounts] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [planTypeFilter, setPlanTypeFilter] = useState('ALL');
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailModal, setDetailModal] = useState<any>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; message: string; onConfirm: () => Promise<void> } | null>(null);
  const [extendModal, setExtendModal] = useState<any>(null);
  const [extendDays, setExtendDays] = useState('30');
  const [upgradeModal, setUpgradeModal] = useState<any>(null);
  const [targetPlanId, setTargetPlanId] = useState('');
  const [notes, setNotes] = useState('');

  const [createForm, setCreateForm] = useState({ businessId: '', branchId: '', planId: '', notes: '' });

  const loadSubs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/subscriptions', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          planType: planTypeFilter !== 'ALL' ? planTypeFilter : undefined,
          page,
          size: 15,
        },
      });
      setRows(res.data.data.content || []);
      setTotalPages(res.data.data.totalPages || 0);
      setTotalElements(res.data.data.totalElements || 0);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load subscriptions');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, search, statusFilter, planTypeFilter, showToast]);

  const loadLookups = useCallback(() => {
    superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/businesses', { params: { size: 200 } })
      .then((r) => setBusinesses(r.data.data.content || [])).catch(() => {});
    superAdminApi.get<PlatformApiResponse<any[]>>('/superadmin/plans')
      .then((r) => setPlans(r.data.data || [])).catch(() => {});
    superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/subscriptions', { params: { page: 0, size: 500 } })
      .then((r) => setAllSubsForCounts(r.data.data.content || [])).catch(() => {});
  }, []);

  const summaryCounts = useMemo(() => {
    let active = 0;
    let trial = 0;
    let expiringSoon = 0;
    let expired = 0;
    allSubsForCounts.forEach((s) => {
      const st = String(s.status || '').toUpperCase();
      if (st === 'ACTIVE') active += 1;
      else if (st === 'TRIAL') trial += 1;
      else if (st === 'EXPIRED') expired += 1;
      if ((st === 'ACTIVE' || st === 'TRIAL') && s.planType !== 'LIFETIME' && Number(s.daysRemaining ?? 999) <= 7) {
        expiringSoon += 1;
      }
    });
    return { active, trial, expiringSoon, expired };
  }, [allSubsForCounts]);

  const visibleRows = useMemo(() => {
    return rows.filter((r) => {
      if (expiringOnly) {
        const st = String(r.status || '').toUpperCase();
        if (!((st === 'ACTIVE' || st === 'TRIAL') && r.planType !== 'LIFETIME' && Number(r.daysRemaining ?? 999) <= 7)) {
          return false;
        }
      }
      return true;
    });
  }, [rows, expiringOnly]);

  useEffect(() => {
    loadSubs();
  }, [loadSubs]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useSuperAdminLiveSync(() => {
    void loadSubs(true);
    loadLookups();
  }, [loadSubs, loadLookups]);

  useEffect(() => {
    if (!createForm.businessId) { setBranches([]); return; }
    superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/branches', { params: { businessId: createForm.businessId, size: 100 } })
      .then((r) => setBranches(r.data.data.content || [])).catch(() => {});
  }, [createForm.businessId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await superAdminApi.post('/superadmin/subscriptions', {
        businessId: Number(createForm.businessId),
        branchId: Number(createForm.branchId),
        planId: Number(createForm.planId),
        notes: createForm.notes,
      });
      showToast('success', 'Branch subscription provisioned');
      setCreateOpen(false);
      loadSubs();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to create subscription');
    }
  };

  const handleAction = (id: number, action: 'renew' | 'suspend' | 'reactivate' | 'cancel') => {
    setConfirmState({
      title: `Confirm ${action}`,
      message: `Confirm ${action} on subscription #${id}?`,
      onConfirm: async () => {
        try {
          await superAdminApi.post(`/superadmin/subscriptions/${id}/${action}`, { notes: `Manual ${action}` });
          showToast('success', `Subscription ${action} completed`);
          loadSubs();
        } catch (err: any) {
          showToast('error', err?.message || `Action ${action} failed`);
        }
      },
    });
  };

  const handleExtend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendModal) return;
    try {
      await superAdminApi.post(`/superadmin/subscriptions/${extendModal.id}/extend`, {
        extendDays: Number(extendDays),
        notes,
      });
      showToast('success', `Extended subscription by ${extendDays} days`);
      setExtendModal(null);
      setNotes('');
      loadSubs();
    } catch (err: any) {
      showToast('error', err?.message || 'Extend failed');
    }
  };

  const handleChangePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upgradeModal || !targetPlanId) return;
    try {
      await superAdminApi.put(`/superadmin/subscriptions/${upgradeModal.id}`, {
        planId: Number(targetPlanId),
        notes,
      });
      showToast('success', 'Subscription plan updated');
      setUpgradeModal(null);
      setNotes('');
      loadSubs();
    } catch (err: any) {
      showToast('error', err?.message || 'Plan update failed');
    }
  };

  const openDetail = async (id: number) => {
    try {
      const res = await superAdminApi.get<PlatformApiResponse<any>>(`/superadmin/subscriptions/${id}`);
      setDetailModal(res.data.data);
    } catch (err: any) {
      showToast('error', err?.message || 'Could not load subscription history');
    }
  };

  return (
    <div>
      {/* Module Top Section Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px', flexWrap: 'wrap' }}>
        {[
          { key: 'SUBSCRIPTIONS' as const, label: 'Subscription Management' },
          { key: 'PLANS' as const, label: 'Subscription Plans' },
          { key: 'TRIALS' as const, label: '28-Day Free Trials' },
        ].map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: active ? '1px solid #4F46E5' : '1px solid #E2E8F0',
                background: active ? '#4F46E5' : '#FFFFFF',
                color: active ? '#FFFFFF' : '#334155',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'PLANS' ? (
        <SubscriptionPlansPage />
      ) : activeTab === 'TRIALS' ? (
        <FreeTrialManagementPage />
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={24} color="#4F46E5" /> Subscription Management (Branch-Wise)
              </h1>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                title="Refresh"
                aria-label="Refresh"
                onClick={() => { void loadSubs(); loadLookups(); showToast('success', 'Subscriptions refreshed'); }}
                style={{ ...saSecondaryBtn, height: '40px', width: '40px', padding: 0, justifyContent: 'center' }}
              >
                <RefreshCw size={16} />
              </button>
              <button type="button" onClick={() => setCreateOpen(true)} style={{ ...saPrimaryBtn, height: '40px' }}>
                <Plus size={16} /> Assign Branch Subscription
              </button>
            </div>
          </div>

          {/* 4 Filter Action Cards matching Image 1 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px', marginBottom: '18px', alignItems: 'stretch' }}>
            {[
              {
                key: 'ACTIVE',
                label: 'Purchased / Active Plans',
                count: summaryCounts.active,
                color: '#059669',
                icon: CheckCircle2,
                active: statusFilter === 'ACTIVE' && !expiringOnly,
                onClick: () => {
                  setExpiringOnly(false);
                  setStatusFilter((prev) => (prev === 'ACTIVE' ? 'ALL' : 'ACTIVE'));
                  setPage(0);
                },
              },
              {
                key: 'TRIAL',
                label: '28-Day Free Trials',
                count: summaryCounts.trial,
                color: '#2563EB',
                icon: Clock,
                active: statusFilter === 'TRIAL' && !expiringOnly,
                onClick: () => {
                  setExpiringOnly(false);
                  setStatusFilter((prev) => (prev === 'TRIAL' ? 'ALL' : 'TRIAL'));
                  setPage(0);
                },
              },
              {
                key: 'EXPIRING',
                label: 'Expiring Soon (≤ 7 Days)',
                count: summaryCounts.expiringSoon,
                color: '#D97706',
                icon: AlertTriangle,
                active: expiringOnly,
                onClick: () => {
                  setStatusFilter('ALL');
                  setExpiringOnly((prev) => !prev);
                  setPage(0);
                },
              },
              {
                key: 'EXPIRED',
                label: 'Expired Subscriptions',
                count: summaryCounts.expired,
                color: '#DC2626',
                icon: XCircle,
                active: statusFilter === 'EXPIRED' && !expiringOnly,
                onClick: () => {
                  setExpiringOnly(false);
                  setStatusFilter((prev) => (prev === 'EXPIRED' ? 'ALL' : 'EXPIRED'));
                  setPage(0);
                },
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={card.onClick}
                  style={{
                    ...saCardStyle,
                    padding: '16px 18px',
                    minHeight: '88px',
                    height: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    border: card.active ? `2px solid ${card.color}` : '1px solid #E2E8F0',
                    background: card.active ? `${card.color}0D` : '#FFFFFF',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', lineHeight: 1.3 }}>{card.label}</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginTop: '4px', lineHeight: 1.1 }}>{card.count}</div>
                  </div>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: `${card.color}18`, color: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={20} />
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ ...saCardStyle, padding: '14px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
              <input placeholder="Search business or branch..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} style={{ ...saInputStyle, height: '40px', paddingLeft: '36px' }} />
            </div>
            <select value={statusFilter} onChange={(e) => { setExpiringOnly(false); setStatusFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, height: '40px', width: '165px' }}>
              <option value="ALL">All Statuses</option>
              <option value="TRIAL">Trial</option>
              <option value="ACTIVE">Active</option>
              <option value="EXPIRED">Expired</option>
              <option value="PENDING">Pending</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <select value={planTypeFilter} onChange={(e) => { setPlanTypeFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, height: '40px', width: '165px' }}>
              <option value="ALL">All Plans</option>
              <option value="TRIAL">Trial</option>
              <option value="YEARLY">Yearly</option>
              <option value="THREE_YEAR">3-Year</option>
              <option value="LIFETIME">Lifetime</option>
            </select>
          </div>

          <div style={{ ...saCardStyle, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'center', color: '#475569', fontSize: '13px' }}>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Business &amp; Branch</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Plan</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Starts (UTC)</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Expires (UTC)</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading subscriptions...</td></tr>
                  ) : visibleRows.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No subscriptions found.</td></tr>
                  ) : visibleRows.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9', textAlign: 'center' }}>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.branchName}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.businessName}</div>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontWeight: 600 }}>{r.planName}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.planType}</div>
                  </td>
                  <td style={{ padding: '12px', color: '#475569', textAlign: 'center' }}>{r.startsAtUtc?.slice(0, 10) || '-'}</td>
                  <td style={{ padding: '12px', color: '#475569', textAlign: 'center' }}>
                    {r.planType === 'LIFETIME' ? 'Never (Lifetime)' : `${r.expiresAtUtc?.slice(0, 10) || '-'} (${r.daysRemaining}d left)`}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}><SaStatusBadge status={r.status} /></td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'nowrap', alignItems: 'center', justifyContent: 'center' }}>
                      <button type="button" title="History" aria-label="History" onClick={() => openDetail(r.id)} style={{ ...saSecondaryBtn, padding: '7px 9px' }}>
                        <Eye size={15} />
                      </button>
                      {r.planType !== 'LIFETIME' && r.planType !== 'TRIAL' && (
                        <button type="button" title="Renew" aria-label="Renew" onClick={() => handleAction(r.id, 'renew')} style={{ ...saSecondaryBtn, padding: '7px 9px', color: '#4F46E5' }}>
                          <RefreshCw size={15} />
                        </button>
                      )}
                      {r.planType !== 'LIFETIME' && (
                        <button type="button" title="Extend" aria-label="Extend" onClick={() => setExtendModal(r)} style={{ ...saSecondaryBtn, padding: '7px 9px', color: '#0284C7' }}>
                          <CalendarPlus size={15} />
                        </button>
                      )}
                      <button type="button" title="Change Plan" aria-label="Change Plan" onClick={() => { setUpgradeModal(r); setTargetPlanId(String(r.planId)); }} style={{ ...saSecondaryBtn, padding: '7px 9px', color: '#7C3AED' }}>
                        <ArrowRightLeft size={15} />
                      </button>
                      {r.status === 'SUSPENDED' || r.status === 'CANCELLED' ? (
                        <button type="button" title="Reactivate" aria-label="Reactivate" onClick={() => handleAction(r.id, 'reactivate')} style={{ ...saSecondaryBtn, padding: '7px 9px', color: '#047857' }}>
                          <PlayCircle size={15} />
                        </button>
                      ) : (
                        <button type="button" title="Suspend" aria-label="Suspend" onClick={() => handleAction(r.id, 'suspend')} style={{ ...saSecondaryBtn, padding: '7px 9px', color: '#B91C1C' }}>
                          <PauseCircle size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SaPagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </div>

      <SaModal open={createOpen} title="Assign Branch Subscription" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate}>
          <div style={{ display: 'grid', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Business *</label>
              <select required value={createForm.businessId} onChange={(e) => setCreateForm({ ...createForm, businessId: e.target.value, branchId: '' })} style={saInputStyle}>
                <option value="">Select business...</option>
                {businesses.map((b) => <option key={b.id} value={b.id}>{b.businessName}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Branch *</label>
              <select required value={createForm.branchId} onChange={(e) => setCreateForm({ ...createForm, branchId: e.target.value })} style={saInputStyle}>
                <option value="">Select branch...</option>
                {branches.map((br) => <option key={br.id} value={br.id}>{br.branchName} ({br.branchCode})</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Subscription Plan *</label>
              <select required value={createForm.planId} onChange={(e) => setCreateForm({ ...createForm, planId: e.target.value })} style={saInputStyle}>
                <option value="">Select plan...</option>
                {plans.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.finalPrice})</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Notes</label>
              <input value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} style={saInputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setCreateOpen(false)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" style={saPrimaryBtn}>Provision Subscription</button>
          </div>
        </form>
      </SaModal>

      <SaModal open={Boolean(extendModal)} title="Manual Extension" onClose={() => setExtendModal(null)} maxWidth="420px">
        <form onSubmit={handleExtend}>
          <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Extend Days</label>
          <input type="number" min={1} required value={extendDays} onChange={(e) => setExtendDays(e.target.value)} style={{ ...saInputStyle, marginBottom: '12px' }} />
          <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Audit Reason</label>
          <input required value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reason for extension" style={{ ...saInputStyle, marginBottom: '16px' }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setExtendModal(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" style={saPrimaryBtn}>Extend</button>
          </div>
        </form>
      </SaModal>

      <SaModal open={Boolean(upgradeModal)} title="Upgrade / Downgrade Plan" onClose={() => setUpgradeModal(null)} maxWidth="420px">
        <form onSubmit={handleChangePlan}>
          <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>New Plan</label>
          <select required value={targetPlanId} onChange={(e) => setTargetPlanId(e.target.value)} style={{ ...saInputStyle, marginBottom: '12px' }}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.finalPrice})</option>)}
          </select>
          <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Audit Notes</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Plan upgrade / conversion note" style={{ ...saInputStyle, marginBottom: '16px' }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setUpgradeModal(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" style={saPrimaryBtn}>Apply Plan</button>
          </div>
        </form>
      </SaModal>

      <SaModal open={Boolean(detailModal)} title="Subscription Audit History" onClose={() => setDetailModal(null)}>
        {detailModal && (
          <div>
            <p style={{ marginTop: 0, fontSize: '14.5px' }}>
              <strong>{detailModal.subscription.businessName}</strong> → {detailModal.subscription.branchName} ({detailModal.subscription.planName})
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '9px' }}>Action</th>
                    <th style={{ padding: '9px' }}>Status Change</th>
                    <th style={{ padding: '9px' }}>Notes</th>
                    <th style={{ padding: '9px' }}>Time (UTC)</th>
                  </tr>
                </thead>
                <tbody>
                  {(detailModal.history || []).map((h: any) => (
                    <tr key={h.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '9px', fontWeight: 600 }}>{h.action}</td>
                      <td style={{ padding: '9px' }}>{h.oldStatus || '-'} → {h.newStatus}</td>
                      <td style={{ padding: '9px' }}>{h.notes || '-'}</td>
                      <td style={{ padding: '9px' }}>{h.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
        </>
      )}
    </div>
  );
};

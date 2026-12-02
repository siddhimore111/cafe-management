import React, { useEffect, useState, useCallback } from 'react';
import { Layers, Plus, Search, RefreshCw, Eye } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PageResponse, PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaPagination, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

export const SubscriptionsPage: React.FC = () => {
  const { showToast } = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [planTypeFilter, setPlanTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailModal, setDetailModal] = useState<any>(null);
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
  }, []);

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

  const handleAction = async (id: number, action: 'renew' | 'suspend' | 'reactivate' | 'cancel') => {
    if (!window.confirm(`Confirm ${action} on subscription #${id}?`)) return;
    try {
      await superAdminApi.post(`/superadmin/subscriptions/${id}/${action}`, { notes: `Manual ${action}` });
      showToast('success', `Subscription ${action} completed`);
      loadSubs();
    } catch (err: any) {
      showToast('error', err?.message || `Action ${action} failed`);
    }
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={24} color="#4F46E5" /> Subscription Management (Branch-Wise)
          </h1>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} style={saPrimaryBtn}>
          <Plus size={16} /> Assign Branch Subscription
        </button>
      </div>

      <div style={{ ...saCardStyle, padding: '14px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
          <input placeholder="Search business or branch..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} style={{ ...saInputStyle, paddingLeft: '36px' }} />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '165px' }}>
          <option value="ALL">All Statuses</option>
          <option value="TRIAL">Trial</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRED">Expired</option>
          <option value="PENDING">Pending</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <select value={planTypeFilter} onChange={(e) => { setPlanTypeFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '165px' }}>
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
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                <th style={{ padding: '12px' }}>Business & Branch</th>
                <th style={{ padding: '12px' }}>Plan</th>
                <th style={{ padding: '12px' }}>Starts (UTC)</th>
                <th style={{ padding: '12px' }}>Expires (UTC)</th>
                <th style={{ padding: '12px' }}>Status</th>
                <th style={{ padding: '12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading subscriptions...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No subscriptions found.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.branchName}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.businessName}</div>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 600 }}>{r.planName}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.planType}</div>
                  </td>
                  <td style={{ padding: '12px', color: '#475569' }}>{r.startsAtUtc?.slice(0, 10) || '-'}</td>
                  <td style={{ padding: '12px', color: '#475569' }}>
                    {r.planType === 'LIFETIME' ? 'Never (Lifetime)' : `${r.expiresAtUtc?.slice(0, 10) || '-'} (${r.daysRemaining}d left)`}
                  </td>
                  <td style={{ padding: '12px' }}><SaStatusBadge status={r.status} /></td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => openDetail(r.id)} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px' }}><Eye size={14} /> History</button>
                      {r.planType !== 'LIFETIME' && r.planType !== 'TRIAL' && (
                        <button type="button" onClick={() => handleAction(r.id, 'renew')} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px' }}><RefreshCw size={14} /> Renew</button>
                      )}
                      {r.planType !== 'LIFETIME' && (
                        <button type="button" onClick={() => setExtendModal(r)} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px' }}>Extend</button>
                      )}
                      <button type="button" onClick={() => { setUpgradeModal(r); setTargetPlanId(String(r.planId)); }} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px' }}>Change Plan</button>
                      {r.status === 'SUSPENDED' || r.status === 'CANCELLED' ? (
                        <button type="button" onClick={() => handleAction(r.id, 'reactivate')} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px', color: '#047857' }}>Reactivate</button>
                      ) : (
                        <button type="button" onClick={() => handleAction(r.id, 'suspend')} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px', color: '#B91C1C' }}>Suspend</button>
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
    </div>
  );
};

import React, { useEffect, useState, useCallback } from 'react';
import { GitBranch, Plus, Search, Edit2 } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PageResponse, PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaConfirmModal, SaPagination, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

interface BranchRow {
  id: number;
  businessId: number;
  businessName: string;
  branchName: string;
  branchCode: string;
  address: string;
  city: string;
  state: string;
  pinCode?: string;
  phone: string;
  managerName: string;
  branchAdminUsername?: string;
  status: string;
  userCount: number;
  subscriptionStatus: string;
  subscriptionPlanName: string;
  subscriptionExpiresAtUtc?: string | null;
}

export const BranchesPage: React.FC = () => {
  const { showToast } = useToast();
  const [rows, setRows] = useState<BranchRow[]>([]);
  const [businesses, setBusinesses] = useState<{ id: number; businessName: string; businessType?: string }[]>([]);
  const [plans, setPlans] = useState<{ id: number; name: string; planType: string; finalPrice: number }[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [editRow, setEditRow] = useState<BranchRow | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; message: string; onConfirm: () => Promise<void> } | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    businessId: '',
    branchName: '',
    branchCode: '',
    address: '',
    city: 'Pune',
    state: 'Maharashtra',
    pinCode: '',
    phone: '',
    managerName: '',
    adminUsername: '',
    adminPassword: '',
    planId: '',
  });

  const loadBranches = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PageResponse<BranchRow>>>('/superadmin/branches', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          page,
          size: 15,
        },
      });
      setRows(res.data.data.content || []);
      setTotalPages(res.data.data.totalPages || 0);
      setTotalElements(res.data.data.totalElements || 0);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load branches');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, search, statusFilter, showToast]);

  const loadLookups = useCallback(() => {
    superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/businesses', { params: { size: 200 } })
      .then((r) => setBusinesses(r.data.data.content || []))
      .catch(() => {});
    superAdminApi.get<PlatformApiResponse<any[]>>('/superadmin/plans')
      .then((r) => setPlans(r.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useSuperAdminLiveSync(() => {
    void loadBranches(true);
    loadLookups();
  }, [loadBranches, loadLookups]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await superAdminApi.post('/superadmin/branches', {
        ...form,
        businessId: Number(form.businessId),
        planId: form.planId ? Number(form.planId) : undefined,
      });
      showToast('success', 'Branch created with independent branch subscription record.');
      setCreateOpen(false);
      loadBranches();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to create branch');
    } finally {
      setSaving(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRow) return;
    setSaving(true);
    try {
      await superAdminApi.put(`/superadmin/branches/${editRow.id}`, {
        branchName: form.branchName,
        branchCode: form.branchCode,
        address: form.address,
        city: form.city,
        state: form.state,
        pinCode: form.pinCode,
        phone: form.phone,
        managerName: form.managerName,
      });
      showToast('success', 'Branch updated');
      setEditRow(null);
      loadBranches();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update branch');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (row: BranchRow, status: string) => {
    setConfirmState({
      title: 'Confirm Branch Status',
      message: `Set branch "${row.branchName}" status to ${status}?`,
      onConfirm: async () => {
        try {
          await superAdminApi.patch(`/superadmin/branches/${row.id}/status`, { status });
          showToast('success', `Branch status updated to ${status}`);
          loadBranches();
        } catch (err: any) {
          showToast('error', err?.message || 'Failed to change branch status');
        }
      },
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GitBranch size={24} color="#4F46E5" /> Centralized Branch Management
          </h1>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} style={saPrimaryBtn}>
          <Plus size={16} /> Add Branch
        </button>
      </div>

      <div style={{ ...saCardStyle, padding: '14px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
          <input
            type="text"
            placeholder="Search branch name, code, city, business..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            style={{ ...saInputStyle, paddingLeft: '36px' }}
          />
        </div>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '165px' }}>
          <option value="ALL">All Types</option>
          <option value="SINGLE">Single</option>
          <option value="MULTIPLE">Multiple</option>
        </select>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '165px' }}>
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div style={{ ...saCardStyle, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                <th style={{ padding: '12px 14px' }}>Branch & Business</th>
                <th style={{ padding: '12px 14px' }}>Location</th>
                <th style={{ padding: '12px 14px' }}>Branch Admin</th>
                <th style={{ padding: '12px 14px' }}>Branch Subscription</th>
                <th style={{ padding: '12px 14px' }}>Status</th>
                <th style={{ padding: '12px 14px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading branches...</td></tr>
              ) : (() => {
                const bizTypeMap = new Map(businesses.map((b) => [b.id, (b.businessType || 'SINGLE').toUpperCase()]));
                const visibleRows = typeFilter === 'ALL'
                  ? rows
                  : rows.filter((r) => (bizTypeMap.get(r.businessId) || 'SINGLE') === typeFilter);
                return visibleRows.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No branches found.</td></tr>
                ) : visibleRows.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.branchName} ({r.branchCode})</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.businessName} • {r.userCount} users</div>
                  </td>
                  <td style={{ padding: '12px 14px', color: '#475569' }}>
                    {[r.city, r.state].filter(Boolean).join(', ')} {r.pinCode ? `- ${r.pinCode}` : ''}
                  </td>
                  <td style={{ padding: '12px 14px', color: '#334155' }}>
                    <div>{r.managerName || '-'}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.branchAdminUsername || '-'}</div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 600, marginBottom: '4px' }}>{r.subscriptionPlanName}</div>
                    <SaStatusBadge status={r.subscriptionStatus} />
                  </td>
                  <td style={{ padding: '12px 14px' }}><SaStatusBadge status={r.status} /></td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setForm({
                            businessId: String(r.businessId),
                            branchName: r.branchName || '',
                            branchCode: r.branchCode || '',
                            address: r.address || '',
                            city: r.city || '',
                            state: r.state || '',
                            pinCode: r.pinCode || '',
                            phone: r.phone || '',
                            managerName: r.managerName || '',
                            adminUsername: '',
                            adminPassword: '',
                            planId: '',
                          });
                          setEditRow(r);
                        }}
                        style={{ ...saSecondaryBtn, padding: '6px 10px', fontSize: '13px' }}
                      >
                        <Edit2 size={14} /> Edit
                      </button>
                      <select
                        value=""
                        onChange={(e) => { if (e.target.value) handleStatusChange(r, e.target.value); }}
                        style={{ ...saInputStyle, width: '120px', padding: '5px 8px', fontSize: '13px' }}
                      >
                        <option value="">Status...</option>
                        <option value="ACTIVE">Activate</option>
                        <option value="INACTIVE">Deactivate</option>
                        <option value="SUSPENDED">Suspend</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ));
              })()}
            </tbody>
          </table>
        </div>
        <SaPagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </div>

      <SaModal open={createOpen} title="Add New Branch (Per-Branch Subscription Required)" onClose={() => setCreateOpen(false)} maxWidth="680px">
        <form onSubmit={handleCreate}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Business *</label>
              <select required value={form.businessId} onChange={(e) => setForm({ ...form, businessId: e.target.value })} style={saInputStyle}>
                <option value="">Select business...</option>
                {businesses.map((b) => <option key={b.id} value={b.id}>{b.businessName}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Branch Name *</label>
              <input required value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Branch Code</label>
              <input value={form.branchCode} onChange={(e) => setForm({ ...form, branchCode: e.target.value })} placeholder="Auto e.g. BR-02" style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Subscription Plan</label>
              <select value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })} style={saInputStyle}>
                <option value="">Pending Payment (No Free Access)</option>
                {plans.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.finalPrice})</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>State</label>
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>PIN Code</label>
              <input value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Contact Number</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Manager Name</label>
              <input value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Branch Admin Username</label>
              <input value={form.adminUsername} onChange={(e) => setForm({ ...form, adminUsername: e.target.value })} placeholder="Optional new admin login" style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Initial Admin Password</label>
              <input type="password" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} placeholder="Min 6 chars (hashed)" style={saInputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setCreateOpen(false)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Creating...' : 'Create Branch'}</button>
          </div>
        </form>
      </SaModal>

      <SaModal open={Boolean(editRow)} title={`Edit Branch: ${editRow?.branchName || ''}`} onClose={() => setEditRow(null)}>
        <form onSubmit={handleEditSave}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Branch Name</label>
              <input required value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Branch Code</label>
              <input value={form.branchCode} onChange={(e) => setForm({ ...form, branchCode: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>State</label>
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Manager Name</label>
              <input value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} style={saInputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setEditRow(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Saving...' : 'Save Changes'}</button>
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

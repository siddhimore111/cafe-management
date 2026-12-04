import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, Search, Download, Eye, Edit2, Layers } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { notifySuperAdminSync, useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PageResponse, PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaConfirmModal, SaPagination, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

interface BusinessRow {
  id: number;
  businessName: string;
  ownerName: string;
  email: string;
  mobile: string;
  city: string;
  state: string;
  country: string;
  pinCode?: string;
  gstin?: string;
  businessType: string;
  status: string;
  products: string[];
  branchCount: number;
  userCount: number;
  activeSubscriptionCount: number;
  currentPlanId?: number | null;
  currentPlanName?: string;
  currentPlanType?: string | null;
  subscriptionStatus?: string;
  subscriptionExpiresAtUtc?: string | null;
  primaryBranchId?: number | null;
  primarySubscriptionId?: number | null;
  createdAt: string;
}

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

export const BusinessesPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [rows, setRows] = useState<BusinessRow[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [subFilter, setSubFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<PlanOption[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [editRow, setEditRow] = useState<BusinessRow | null>(null);
  const [planModalRow, setPlanModalRow] = useState<BusinessRow | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; message: string; onConfirm: () => Promise<void> } | null>(null);
  const [planBranches, setPlanBranches] = useState<any[]>([]);
  const [applyPlanForm, setApplyPlanForm] = useState({ branchId: '', planId: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    mobile: '',
    address: '',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    pinCode: '',
    gstin: '',
    businessType: 'MULTIPLE',
    status: 'ACTIVE',
    initialPlanId: '',
  });

  const fetchBusinesses = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PageResponse<BusinessRow>>>('/superadmin/businesses', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          businessType: typeFilter !== 'ALL' ? typeFilter : undefined,
          subscriptionStatus: subFilter !== 'ALL' ? subFilter : undefined,
          page,
          size: 12,
        },
      });
      const data = res.data.data;
      setRows(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load businesses');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter, subFilter, showToast]);

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  useSuperAdminLiveSync(() => {
    void fetchBusinesses(true);
  }, [fetchBusinesses]);

  useEffect(() => {
    superAdminApi.get<PlatformApiResponse<PlanOption[]>>('/superadmin/plans')
      .then((r) => setPlans(r.data.data || []))
      .catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await superAdminApi.post('/superadmin/businesses', {
        ...form,
        selectedProducts: ['CAFE'],
        initialPlanId: form.initialPlanId ? Number(form.initialPlanId) : undefined,
      });
      showToast('success', 'Business registered with owner account, HQ branch, and subscription.');
      setCreateOpen(false);
      setForm({
        businessName: '', ownerName: '', email: '', mobile: '', address: '',
        city: 'Pune', state: 'Maharashtra', country: 'India', pinCode: '', gstin: '',
        businessType: 'MULTIPLE', status: 'ACTIVE', initialPlanId: '',
      });
      fetchBusinesses();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to create business');
    } finally {
      setSaving(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRow) return;
    setSaving(true);
    try {
      await superAdminApi.put(`/superadmin/businesses/${editRow.id}`, form);
      showToast('success', 'Business updated successfully');
      setEditRow(null);
      fetchBusinesses();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update business');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (row: BusinessRow, nextStatus: string) => {
    setConfirmState({
      title: 'Confirm Business Status',
      message: `Change status of "${row.businessName}" to ${nextStatus}?`,
      onConfirm: async () => {
        try {
          await superAdminApi.patch(`/superadmin/businesses/${row.id}/status`, { status: nextStatus });
          showToast('success', `Business marked as ${nextStatus}`);
          notifySuperAdminSync('BUSINESS_UPDATED', { businessId: row.id });
          fetchBusinesses();
        } catch (err: any) {
          showToast('error', err?.message || 'Status update failed');
        }
      },
    });
  };

  const handleExportCsv = async () => {
    try {
      const res = await superAdminApi.get('/superadmin/businesses/export', {
        params: { search: search.trim() || undefined, status: statusFilter !== 'ALL' ? statusFilter : undefined },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'businesses.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      showToast('error', err?.message || 'Export failed');
    }
  };

  const openEdit = (row: BusinessRow) => {
    setForm({
      businessName: row.businessName || '',
      ownerName: row.ownerName || '',
      email: row.email || '',
      mobile: row.mobile || '',
      address: '',
      city: row.city || '',
      state: row.state || '',
      country: row.country || 'India',
      pinCode: row.pinCode || '',
      gstin: row.gstin || '',
      businessType: row.businessType || 'MULTIPLE',
      status: row.status || 'ACTIVE',
      initialPlanId: '',
    });
    setEditRow(row);
  };

  const openApplyPlan = async (row: BusinessRow) => {
    setPlanModalRow(row);
    setApplyPlanForm({
      branchId: row.primaryBranchId ? String(row.primaryBranchId) : '',
      planId: row.currentPlanId ? String(row.currentPlanId) : (plans[0]?.id ? String(plans[0].id) : ''),
      notes: '',
    });
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/branches', {
        params: { businessId: row.id, size: 100 },
      });
      const brs = res.data.data.content || [];
      setPlanBranches(brs);
      if (!row.primaryBranchId && brs.length > 0) {
        setApplyPlanForm((prev) => ({ ...prev, branchId: String(brs[0].id) }));
      }
    } catch {
      setPlanBranches([]);
    }
  };

  const handleApplyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planModalRow || !applyPlanForm.branchId || !applyPlanForm.planId) return;
    setSaving(true);
    try {
      await superAdminApi.post('/superadmin/subscriptions', {
        businessId: planModalRow.id,
        branchId: Number(applyPlanForm.branchId),
        planId: Number(applyPlanForm.planId),
        notes: applyPlanForm.notes || 'Applied directly by Super Admin',
      });
      showToast('success', `Plan applied to "${planModalRow.businessName}" successfully!`);
      notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: planModalRow.id });
      setPlanModalRow(null);
      fetchBusinesses();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to apply plan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={24} color="#4F46E5" /> Business Management
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" onClick={handleExportCsv} style={saSecondaryBtn}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} style={saPrimaryBtn}>
            <Plus size={16} /> Add Business
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ ...saCardStyle, padding: '14px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={16} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
          <input
            type="text"
            placeholder="Search business, owner, email, mobile, city..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            style={{ ...saInputStyle, paddingLeft: '36px' }}
          />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '175px' }}>
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '165px' }}>
          <option value="ALL">All Types</option>
          <option value="SINGLE">Single</option>
          <option value="MULTIPLE">Multiple</option>
        </select>
        <select value={subFilter} onChange={(e) => { setSubFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '175px' }}>
          <option value="ALL">All Plans / Trials</option>
          <option value="TRIAL">On Trial</option>
          <option value="ACTIVE">Paid Active</option>
          <option value="EXPIRED">Expired</option>
          <option value="SUSPENDED">Sub Suspended</option>
          <option value="NONE">No Plan</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ ...saCardStyle, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                <th style={{ padding: '12px 14px' }}>Business</th>
                <th style={{ padding: '12px 14px' }}>Owner & Contact</th>
                <th style={{ padding: '12px 14px' }}>Location</th>
                <th style={{ padding: '12px 14px' }}>Current Plan / Trial</th>
                <th style={{ padding: '12px 14px' }}>Branches / Users</th>
                <th style={{ padding: '12px 14px' }}>Status</th>
                <th style={{ padding: '12px 14px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading businesses...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No businesses match your filters.</td></tr>
              ) : rows.map((row) => (
                <tr key={row.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{row.businessName}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>
                      #{row.id} • {row.businessType} {row.gstin ? `• GSTIN: ${row.gstin}` : ''}
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 600, color: '#334155' }}>{row.ownerName || '-'}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{row.email || '-'} • {row.mobile || '-'}</div>
                  </td>
                  <td style={{ padding: '12px 14px', color: '#475569' }}>
                    {[row.city, row.state].filter(Boolean).join(', ') || '-'}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <SaStatusBadge status={row.subscriptionStatus || 'NONE'} />
                      <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '13.5px' }}>
                        {row.currentPlanName || 'No Plan'}
                      </span>
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '3px' }}>
                      {row.subscriptionStatus && row.subscriptionStatus !== 'NONE'
                        ? (row.currentPlanType === 'LIFETIME'
                            ? 'Lifetime Validity'
                            : `Expires: ${fmtDate(row.subscriptionExpiresAtUtc)}`)
                        : 'Not assigned yet'}
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px', color: '#334155' }}>
                    <strong>{row.branchCount}</strong> branches • <strong>{row.userCount}</strong> users
                    <div style={{ fontSize: '13.5px', color: '#059669', marginTop: '2px' }}>{row.activeSubscriptionCount} active subs</div>
                  </td>
                  <td style={{ padding: '12px 14px' }}><SaStatusBadge status={row.status} /></td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'nowrap', alignItems: 'center' }}>
                      <button
                        type="button"
                        title="Manage"
                        aria-label="Manage"
                        onClick={() => navigate(`/superadmin/businesses/${row.id}`)}
                        style={{ ...saPrimaryBtn, padding: '7px 9px' }}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        title="Apply Plan"
                        aria-label="Apply Plan"
                        onClick={() => openApplyPlan(row)}
                        style={{ ...saSecondaryBtn, padding: '7px 9px', borderColor: '#4F46E5', color: '#4F46E5' }}
                      >
                        <Layers size={15} />
                      </button>
                      <button
                        type="button"
                        title="Edit"
                        aria-label="Edit"
                        onClick={() => openEdit(row)}
                        style={{ ...saSecondaryBtn, padding: '7px 9px' }}
                      >
                        <Edit2 size={15} />
                      </button>
                      <select
                        aria-label="Status action"
                        value=""
                        onChange={(e) => { if (e.target.value) handleStatusChange(row, e.target.value); }}
                        style={{ ...saInputStyle, width: '110px', minHeight: '34px', padding: '4px 8px', fontSize: '13px' }}
                      >
                        <option value="">Status...</option>
                        <option value="ACTIVE">Activate</option>
                        <option value="INACTIVE">Deactivate</option>
                        <option value="SUSPENDED">Suspend</option>
                        <option value="ARCHIVED">Archive</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SaPagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </div>

      {/* Create Modal */}
      <SaModal open={createOpen} title="Register New Cafe Business" onClose={() => setCreateOpen(false)} maxWidth="720px">
        <form onSubmit={handleCreate}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Business Name *</label>
              <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Owner Name *</label>
              <input required value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Email *</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Mobile Number *</label>
              <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Address</label>
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} style={saInputStyle} />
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
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Country</label>
              <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>PIN Code</label>
              <input value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>GSTIN (Optional)</label>
              <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Business Type</label>
              <select value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })} style={saInputStyle}>
                <option value="MULTIPLE">Multi-Branch Cafe</option>
                <option value="SINGLE">Single-Outlet Cafe</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>HQ Subscription Plan</label>
              <select value={form.initialPlanId} onChange={(e) => setForm({ ...form, initialPlanId: e.target.value })} style={saInputStyle}>
                <option value="">Default 28-Day Free Trial</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (₹{p.finalPrice})</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setCreateOpen(false)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Creating...' : 'Register Business'}</button>
          </div>
        </form>
      </SaModal>

      {/* Edit Modal */}
      <SaModal open={Boolean(editRow)} title={`Edit Business: ${editRow?.businessName || ''}`} onClose={() => setEditRow(null)}>
        <form onSubmit={handleEditSave}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Business Name</label>
              <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Owner Name</label>
              <input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Mobile</label>
              <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} style={saInputStyle} />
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
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>GSTIN</label>
              <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} style={saInputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setEditRow(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </SaModal>

      {/* Apply / Change Plan Modal */}
      <SaModal open={Boolean(planModalRow)} title={`Apply / Change Plan: ${planModalRow?.businessName || ''}`} onClose={() => setPlanModalRow(null)} maxWidth="520px">
        <form onSubmit={handleApplyPlan}>
          <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid #E2E8F0', marginBottom: '14px', fontSize: '13.5px' }}>
            <strong>Current Status:</strong> <SaStatusBadge status={planModalRow?.subscriptionStatus || 'NONE'} />{' '}
            <span style={{ marginLeft: '6px', fontWeight: 600 }}>{planModalRow?.currentPlanName || 'No Plan'}</span>
            {planModalRow?.subscriptionExpiresAtUtc && (
              <div style={{ color: '#475569', marginTop: '4px' }}>Expires: {fmtDate(planModalRow.subscriptionExpiresAtUtc)}</div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Target Branch *</label>
              <select
                required
                value={applyPlanForm.branchId}
                onChange={(e) => setApplyPlanForm({ ...applyPlanForm, branchId: e.target.value })}
                style={saInputStyle}
              >
                <option value="">Select Branch...</option>
                {planBranches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.branchName} ({br.branchCode}) — {br.subscriptionPlanName || 'None'} [{br.subscriptionStatus || 'NONE'}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Select Plan to Apply *</label>
              <select
                required
                value={applyPlanForm.planId}
                onChange={(e) => setApplyPlanForm({ ...applyPlanForm, planId: e.target.value })}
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
                value={applyPlanForm.notes}
                onChange={(e) => setApplyPlanForm({ ...applyPlanForm, notes: e.target.value })}
                style={saInputStyle}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setPlanModalRow(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Applying...' : 'Apply Plan Now'}</button>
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

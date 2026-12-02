import React, { useState, useEffect } from 'react';
import { branchService } from '../services/branchService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeBranch, CreateBranchRequest } from '../types';
import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';
import {
  GitBranch,
  Plus,
  MapPin,
  Phone,
  User as UserIcon,
  CheckCircle2,
  XCircle,
  X,
  Building2,
  ShieldCheck,
  Search,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { CafePageHeader } from './components/CafePageHeader';

const getDeletedBranchIdsKey = (bizId: number) => `ajalkar_cafe_deleted_branch_ids_biz_${bizId}`;
const getTenantBranchesKey = (bizId: number) => `ajalkar_cafe_branches_biz_${bizId}`;

const getDeletedBranchIds = (bizId: number): number[] => {
  try {
    const raw = typeof window !== 'undefined' ? (localStorage.getItem(getDeletedBranchIdsKey(bizId)) || localStorage.getItem('ajalkar_cafe_deleted_branch_ids')) : null;
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const markBranchAsDeleted = (bizId: number, branchId: number) => {
  try {
    const existing = getDeletedBranchIds(bizId);
    if (!existing.includes(branchId)) {
      existing.push(branchId);
      localStorage.setItem(getDeletedBranchIdsKey(bizId), JSON.stringify(existing));
    }
  } catch {}
};

export const BranchManagementModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || getActiveBusinessId();

  const [branches, setBranches] = useState<CafeBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [branchToDelete, setBranchToDelete] = useState<CafeBranch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [form, setForm] = useState<CreateBranchRequest>({
    branchName: '',
    branchCode: '',
    address: '',
    city: 'Pune',
    state: 'Maharashtra',
    phone: '',
    managerName: '',
    adminUsername: '',
    adminPassword: '',
  });

  const loadBranches = async () => {
    try {
      setLoading(true);
      const deletedIds = getDeletedBranchIds(businessId);
      const res = await branchService.getBranches(businessId);
      if (res?.data) {
        setBranches(res.data.filter((b) => (b.businessId === businessId || (!b.businessId && businessId === 1)) && !deletedIds.includes(b.id)));
      }
    } catch (err) {
      console.error('Failed to load branches', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBranches();
  }, [businessId]);

  useRealTimeSync(
    ['BRANCH_UPDATED', 'BRANCH_STATUS_CHANGED'],
    () => {
      loadBranches();
    },
    [businessId]
  );

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.branchName.trim()) {
      setErrorMsg('Branch name is required');
      return;
    }

    try {
      setSaving(true);
      setErrorMsg('');
      const res = await branchService.createBranch(businessId, form);
      if (res.success) {
        setIsModalOpen(false);
        setForm({
          branchName: '',
          branchCode: '',
          address: '',
          city: 'Pune',
          state: 'Maharashtra',
          phone: '',
          managerName: '',
          adminUsername: '',
          adminPassword: '',
        });
        await loadBranches();
        window.dispatchEvent(new Event('cafe_data_updated'));
      } else {
        setErrorMsg(res.message || 'Failed to create branch');
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Server error creating branch');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (branch: CafeBranch) => {
    const next = branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await branchService.toggleBranchStatus(branch.id, next, businessId);
      await loadBranches();
    } catch (err) {
      console.error('Error toggling branch status', err);
    }
  };

  const handleDeleteClick = (branch: CafeBranch) => {
    if (branch.id === 1 || branch.branchCode === 'HQ-01') {
      alert('The primary headquarters branch (HQ-01) cannot be deleted.');
      return;
    }
    if (branches.length <= 1) {
      alert('Cannot delete the only remaining branch.');
      return;
    }
    setDeleteError('');
    setBranchToDelete(branch);
  };

  const executeDeleteBranch = async () => {
    if (!branchToDelete) return;
    try {
      setDeleting(true);
      setDeleteError('');
      markBranchAsDeleted(businessId, branchToDelete.id);

      try {
        await branchService.deleteBranch(branchToDelete.id, businessId);
      } catch (err: any) {
        console.warn('Backend delete failed, removing locally:', err);
      }

      setBranches((prev) => prev.filter((b) => b.id !== branchToDelete.id));

      try {
        const tenantKey = getTenantBranchesKey(businessId);
        const rawTenant = localStorage.getItem(tenantKey);
        if (rawTenant) {
          const parsed = JSON.parse(rawTenant);
          if (Array.isArray(parsed)) {
            const cleaned = parsed.filter((b: any) => b.id !== branchToDelete.id);
            localStorage.setItem(tenantKey, JSON.stringify(cleaned));
          }
        }
      } catch {}

      window.dispatchEvent(new Event('cafe_data_updated'));
      setBranchToDelete(null);
    } catch (err: any) {
      setDeleteError(err.response?.data?.message || err.message || 'Failed to delete branch');
    } finally {
      setDeleting(false);
    }
  };

  const filteredBranches = branches.filter((b) =>
    b.branchName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (b.city && b.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (b.branchCode && b.branchCode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="cafe-page-container" style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header Box */}
      <div style={{ marginBottom: '20px' }}>
        <CafePageHeader
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#FAF0E4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <GitBranch size={18} color="#C18553" />
              </div>
              <span>Cafe Outlets & Branch Management</span>
            </div>
          }
          subtitle="Multi-outlet operations, physical locations and assigned branch credentials"
          badge={
            <span style={{ background: '#FAF0E4', border: '1px solid #EEDFCF', padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 600, color: '#8C5B3D' }}>
              Plan Limit: {branches.length} / 10 Outlets Active
            </span>
          }
          actions={
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="cafe-btn cafe-btn--primary"
              style={{ height: '36px' }}
            >
              <Plus size={16} />
              <span>Add New Outlet</span>
            </button>
          }
        />
      </div>

      {/* Search Bar */}
      <div style={{ display: 'flex', alignItems: 'center', background: '#FFFFFF', border: '1px solid #EEDFCF', borderRadius: '10px', padding: '8px 14px', marginBottom: '24px', maxWidth: '420px' }}>
        <Search size={16} color="#9E8575" style={{ marginRight: '8px' }} />
        <input
          type="text"
          placeholder="Search by branch name, code or city..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.88rem', color: '#332218' }}
        />
      </div>

      {/* Outlets Grid */}
      {loading ? (
        <div style={{ padding: '60px 0', textAlign: 'center', color: '#9E8575' }}>
          Loading cafe branches...
        </div>
      ) : filteredBranches.length === 0 ? (
        <div style={{ padding: '60px 0', textAlign: 'center', background: '#FFFFFF', borderRadius: '12px', border: '1px dashed #EEDFCF' }}>
          <Building2 size={40} color="#D8C4B4" style={{ marginBottom: '12px' }} />
          <h3 style={{ fontSize: '1.1rem', color: '#332218', margin: 0 }}>No Outlets Found</h3>
          <p style={{ fontSize: '0.85rem', color: '#7B6252', marginTop: '6px' }}>Click "Add New Outlet" to provision your first cafe branch location.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
          {filteredBranches.map((branch) => {
            const isActive = branch.status === 'ACTIVE';
            return (
              <div
                key={branch.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: '14px',
                  border: '1px solid #EEDFCF',
                  padding: '20px',
                  boxShadow: '0 2px 6px rgba(51, 34, 24, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#332218', margin: 0 }}>
                        {branch.branchName}
                      </h3>
                      <span style={{ fontSize: '0.78rem', color: '#8C5B3D', background: '#FAF0E4', padding: '2px 8px', borderRadius: '6px', fontWeight: 600, display: 'inline-block', marginTop: '4px' }}>
                        {branch.branchCode || `OUTLET-${branch.id}`}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(branch)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 10px',
                          borderRadius: '20px',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: isActive ? '#EDF5EE' : '#F3F4F6',
                          color: isActive ? '#218653' : '#6B7280',
                        }}
                      >
                        {isActive ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        <span>{branch.status}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteClick(branch)}
                        disabled={branch.id === 1 || branch.branchCode === 'HQ-01'}
                        title={branch.id === 1 || branch.branchCode === 'HQ-01' ? 'Primary HQ branch cannot be deleted' : 'Delete branch'}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          border: '1px solid #FECACA',
                          cursor: (branch.id === 1 || branch.branchCode === 'HQ-01') ? 'not-allowed' : 'pointer',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          backgroundColor: '#FEF2F2',
                          color: (branch.id === 1 || branch.branchCode === 'HQ-01') ? '#94A3B8' : '#DC2626',
                          opacity: (branch.id === 1 || branch.branchCode === 'HQ-01') ? 0.45 : 1,
                        }}
                      >
                        <Trash2 size={12} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem', color: '#7B6252' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={15} color="#9E8575" />
                      <span>{branch.address ? `${branch.address}, ` : ''}{branch.city || 'Pune'}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <UserIcon size={15} color="#9E8575" />
                      <span>Manager: <strong style={{ color: '#332218' }}>{branch.managerName || 'Assigned Branch Lead'}</strong></span>
                    </div>

                    {branch.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Phone size={15} color="#9E8575" />
                        <span>{branch.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid #F6EDE2', marginTop: '16px', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: '#9E8575' }}>
                  <span>Created: {branch.createdAt ? new Date(branch.createdAt).toLocaleDateString('en-IN') : 'HQ Default'}</span>
                  <span style={{ color: '#C18553', fontWeight: 600 }}>Active Database Scope</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Branch Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(51, 34, 24, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>
          <div style={{ background: '#FFFFFF', borderRadius: '16px', width: '92%', maxWidth: '540px', padding: '24px 28px', boxShadow: '0 12px 32px rgba(51, 34, 24, 0.18)', border: '1px solid #EEDFCF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building2 size={20} color="#C18553" />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#332218', margin: 0 }}>Add New Cafe Outlet</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9E8575' }}
              >
                <X size={20} />
              </button>
            </div>

            {errorMsg && (
              <div style={{ background: '#FDF0EE', border: '1px solid #F8CAC4', color: '#C74646', padding: '8px 12px', borderRadius: '8px', fontSize: '0.84rem', marginBottom: '14px' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateBranch} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#7B6252', marginBottom: '4px' }}>
                  Branch / Outlet Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AJALKAR Cafe - Baner Road"
                  value={form.branchName}
                  onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #EEDFCF', fontSize: '0.88rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#7B6252', marginBottom: '4px' }}>
                    Branch Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CAFE-BNR-04"
                    value={form.branchCode}
                    onChange={(e) => setForm({ ...form, branchCode: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #EEDFCF', fontSize: '0.88rem', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#7B6252', marginBottom: '4px' }}>
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="Pune"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #EEDFCF', fontSize: '0.88rem', outline: 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#7B6252', marginBottom: '4px' }}>
                  Branch Address
                </label>
                <input
                  type="text"
                  placeholder="Shop #, Street / Area, Landmark"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #EEDFCF', fontSize: '0.88rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#7B6252', marginBottom: '4px' }}>
                    Branch Manager Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Amit Sharma"
                    value={form.managerName}
                    onChange={(e) => setForm({ ...form, managerName: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #EEDFCF', fontSize: '0.88rem', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#7B6252', marginBottom: '4px' }}>
                    Contact Phone Number *
                  </label>
                  <input
                    type="text"
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #EEDFCF', fontSize: '0.88rem', outline: 'none' }}
                  />
                </div>
              </div>

              {/* Branch Admin Credentials Card */}
              <div style={{ background: '#FAF0E4', borderRadius: '10px', padding: '12px 14px', border: '1px solid #EEDFCF', marginTop: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <ShieldCheck size={16} color="#8C5B3D" />
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#332218' }}>Provision Branch Admin Login</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', color: '#7B6252', marginBottom: '3px' }}>Username</label>
                    <input
                      type="text"
                      placeholder="e.g. fcroad_admin"
                      value={form.adminUsername}
                      onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #EEDFCF', fontSize: '0.82rem', background: '#FFFFFF' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', color: '#7B6252', marginBottom: '3px' }}>Initial Password</label>
                    <input
                      type="password"
                      placeholder="Branch@123"
                      value={form.adminPassword}
                      onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #EEDFCF', fontSize: '0.82rem', background: '#FFFFFF' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #EEDFCF', background: '#FFFFFF', color: '#7B6252', cursor: 'pointer', fontSize: '0.88rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '9px 20px', borderRadius: '8px', border: 'none', background: '#C18553', color: '#FFFFFF', fontWeight: 600, cursor: 'pointer', fontSize: '0.88rem' }}
                >
                  {saving ? 'Creating...' : 'Create Outlet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Branch Confirmation Modal */}
      {branchToDelete && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(51, 34, 24, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>
          <div style={{ background: '#FFFFFF', borderRadius: '16px', width: '92%', maxWidth: '440px', padding: '24px 28px', boxShadow: '0 12px 32px rgba(51, 34, 24, 0.18)', border: '1px solid #EEDFCF' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626', flexShrink: 0 }}>
                <Trash2 size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#332218' }}>
                  Delete Outlet "{branchToDelete.branchName}"?
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#7B6252', lineHeight: 1.45 }}>
                  Are you sure you want to permanently delete this branch? All counter login credentials and outlet configurations will be removed.
                </p>
                {deleteError && (
                  <div style={{ marginTop: '10px', padding: '8px 12px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', fontSize: '0.8rem', color: '#DC2626' }}>
                    {deleteError}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setBranchToDelete(null)}
                disabled={deleting}
                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #D8C4B4', background: '#FFFFFF', color: '#332218', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteBranch}
                disabled={deleting}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#DC2626', color: '#FFFFFF', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Trash2 size={14} />
                <span>{deleting ? 'Deleting...' : 'Delete Branch'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

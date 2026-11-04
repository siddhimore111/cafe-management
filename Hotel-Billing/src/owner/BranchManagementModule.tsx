import React, { useState, useEffect } from 'react';
import { branchService } from '../services/branchService';
import { CafeBranch, CreateBranchRequest } from '../types';
import { useAuth } from '../context/AuthContext';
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
  Lock,
} from 'lucide-react';
import './ownerStyles.css';

export const BranchManagementModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;

  const [branches, setBranches] = useState<CafeBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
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
      const res = await branchService.getBranches(businessId);
      if (res?.data) {
        setBranches(res.data);
      }
    } catch (err: any) {
      console.error('Failed to load branches', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBranches();
  }, [businessId]);

  const handleToggleStatus = async (branchId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await branchService.toggleBranchStatus(branchId, newStatus, businessId);
      setBranches((prev) =>
        prev.map((b) => (b.id === branchId ? { ...b, status: newStatus as any } : b))
      );
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update branch status');
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.branchName.trim()) {
      setErrorMsg('Branch Name is required');
      return;
    }
    if (form.phone && !/^\d{10}$/.test(form.phone.trim())) {
      setErrorMsg('Please enter a valid 10-digit mobile number');
      return;
    }

    try {
      setSaving(true);
      const res = await branchService.createBranch(businessId, form);
      if (res?.success) {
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
        loadBranches();
      } else {
        setErrorMsg(res?.message || 'Failed to create branch');
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Server error occurred');
    } finally {
      setSaving(false);
    }
  };

  const filteredBranches = branches.filter((b) => {
    const q = searchQuery.toLowerCase();
    return (
      b.branchName.toLowerCase().includes(q) ||
      (b.city && b.city.toLowerCase().includes(q)) ||
      (b.branchCode && b.branchCode.toLowerCase().includes(q)) ||
      (b.managerName && b.managerName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="owner-container">
      {/* Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge">
            <GitBranch size={22} />
          </div>
          <div>
            <h1>Multi-Branch Management</h1>
            <p>Provision and configure isolated hotel branches with designated branch administrators</p>
          </div>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-owner-primary"
        >
          <Plus size={16} />
          <span>Add New Branch</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="owner-panel" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Search size={18} color="#94A3B8" />
          <input
            type="text"
            placeholder="Search branches by name, outlet code, city, or manager..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '0.90rem',
              color: '#0F172A',
            }}
          />
        </div>
      </div>

      {/* Branches Table */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <h3 className="owner-panel-title">Registered Hotel Outlets ({filteredBranches.length})</h3>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>Branch Identifier</th>
                <th>Location / Address</th>
                <th>Contact</th>
                <th>Branch Manager</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    Loading branches from central database...
                  </td>
                </tr>
              ) : filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    No branches found. Click "Add New Branch" above to create an outlet.
                  </td>
                </tr>
              ) : (
                filteredBranches.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
                          <Building2 size={16} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{b.branchName}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Code: {b.branchCode || `BR-${b.id}`}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem' }}>
                        <MapPin size={14} color="#64748B" />
                        <span>{b.city || 'Pune'}, {b.state || 'Maharashtra'}</span>
                      </div>
                      {b.address && <div style={{ fontSize: '0.74rem', color: '#94A3B8', marginTop: '2px' }}>{b.address}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem' }}>
                        <Phone size={14} color="#64748B" />
                        <span>{b.phone || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem' }}>
                        <UserIcon size={14} color="#64748B" />
                        <span>{b.managerName || 'Assigned Manager'}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${b.status?.toLowerCase() === 'active' ? 'active' : 'inactive'}`}>
                        {b.status === 'ACTIVE' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {b.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleToggleStatus(b.id, b.status)}
                        className="btn-owner-secondary"
                        style={{ fontSize: '0.78rem', padding: '5px 10px' }}
                      >
                        {b.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Branch Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
                  <Building2 size={16} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0F172A' }}>Provision New Hotel Branch</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateBranch} style={{ padding: '24px' }}>
              {errorMsg && (
                <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '10px 14px', borderRadius: '8px', fontSize: '0.84rem', marginBottom: '16px' }}>
                  {errorMsg}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '5px' }}>
                    Branch Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hotel Ajalkar Pune Central"
                    value={form.branchName}
                    onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '5px' }}>
                    Branch Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BR-PUN-01"
                    value={form.branchCode}
                    onChange={(e) => setForm({ ...form, branchCode: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '5px' }}>
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pune"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '5px' }}>
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    placeholder="10-digit number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '5px' }}>
                  Branch Manager Name
                </label>
                <input
                  type="text"
                  placeholder="Manager Full Name"
                  value={form.managerName}
                  onChange={(e) => setForm({ ...form, managerName: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                />
              </div>

              {/* Secure Branch Admin Account Section */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px 16px', margin: '18px 0 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <Lock size={15} color="#2563EB" />
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B' }}>
                    Provision Branch Admin Credentials (Atomic)
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#64748B', marginBottom: '4px' }}>
                      Admin Username
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. pune_admin"
                      value={form.adminUsername}
                      onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#64748B', marginBottom: '4px' }}>
                      Admin Password
                    </label>
                    <input
                      type="password"
                      placeholder="Min 6 characters"
                      value={form.adminPassword}
                      onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-owner-secondary"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-owner-primary"
                  disabled={saving}
                >
                  {saving ? 'Creating Branch...' : 'Confirm & Create Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { ownerService, StaffMemberResponse } from '../services/ownerService';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Search,
  Building2,
  Shield,
  Phone,
  Mail,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import './ownerStyles.css';

export const BranchStaffModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;

  const [staff, setStaff] = useState<StaffMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await ownerService.getStaff(businessId);
        if (res?.data) {
          setStaff(res.data);
        }
      } catch (err) {
        console.error('Failed to load multi-branch staff', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [businessId]);

  const uniqueBranches = Array.from(new Set(staff.map((s) => s.branchName).filter(Boolean)));

  const filteredStaff = staff.filter((s) => {
    const matchesSearch =
      s.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      s.username?.toLowerCase().includes(search.toLowerCase()) ||
      s.role?.toLowerCase().includes(search.toLowerCase()) ||
      s.branchName?.toLowerCase().includes(search.toLowerCase());
    const matchesBranch = branchFilter === 'ALL' || s.branchName === branchFilter;
    return matchesSearch && matchesBranch;
  });

  return (
    <div className="owner-container">
      {/* Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge">
            <Users size={22} />
          </div>
          <div>
            <h1>Multi-Branch Staff Directory</h1>
            <p>Centralized view of personnel, branch administrators, and operators across all network outlets</p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="owner-panel" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '260px' }}>
            <Search size={18} color="#94A3B8" />
            <input
              type="text"
              placeholder="Search by staff name, username, or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.88rem' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748B' }}>Filter Branch:</span>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.82rem',
                color: '#1E293B',
                background: '#FFFFFF',
              }}
            >
              <option value="ALL">All Branches ({staff.length})</option>
              {uniqueBranches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Staff Table */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <h3 className="owner-panel-title">Assigned Personnel ({filteredStaff.length})</h3>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>Employee / User</th>
                <th>Assigned Outlet</th>
                <th>Access Role</th>
                <th>Contact</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    Loading staff directory across authorized branches...
                  </td>
                </tr>
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    No staff records found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{u.fullName || u.username}</div>
                      <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>@{u.username}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Building2 size={14} color="#64748B" />
                        <span style={{ fontWeight: 500 }}>{u.branchName || `Branch #${u.branchId}`}</span>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          background: u.role === 'BRANCH_ADMIN' ? '#EFF6FF' : '#F1F5F9',
                          color: u.role === 'BRANCH_ADMIN' ? '#2563EB' : '#475569',
                          border: u.role === 'BRANCH_ADMIN' ? '1px solid #BFDBFE' : '1px solid #E2E8F0',
                        }}
                      >
                        <Shield size={12} />
                        {u.role || 'STAFF'}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                        {u.phone ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={12} color="#64748B" />
                            <span>{u.phone}</span>
                          </div>
                        ) : u.email ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Mail size={12} color="#64748B" />
                            <span>{u.email}</span>
                          </div>
                        ) : (
                          '—'
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${u.active ? 'active' : 'inactive'}`}>
                        {u.active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {u.active ? 'Active' : 'Suspended'}
                      </span>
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

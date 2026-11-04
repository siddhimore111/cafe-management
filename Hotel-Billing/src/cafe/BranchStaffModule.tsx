import React, { useState, useEffect } from 'react';
import { ownerService, StaffMemberResponse } from '../services/ownerService';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Search,
  Shield,
  Phone,
  Mail,
  CheckCircle2,
  XCircle,
  Building2,
} from 'lucide-react';

export const BranchStaffModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;

  const [staff, setStaff] = useState<StaffMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await ownerService.getStaff(businessId);
        if (res?.data) {
          setStaff(res.data);
        }
      } catch (err) {
        console.error('Error fetching staff directory', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [businessId]);

  const filtered = staff.filter((s) =>
    s.fullName.toLowerCase().includes(search.toLowerCase()) ||
    s.username.toLowerCase().includes(search.toLowerCase()) ||
    s.branchName.toLowerCase().includes(search.toLowerCase()) ||
    s.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="cafe-page-container" style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FAF0E4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={20} color="#C18553" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#332218', margin: 0 }}>
              Multi-Branch Staff Directory
            </h1>
            <p style={{ fontSize: '0.86rem', color: '#7B6252', margin: '3px 0 0' }}>
              Centralized view of branch managers, cashiers, and kitchen crew across outlets
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', background: '#FFFFFF', border: '1px solid #EEDFCF', borderRadius: '10px', padding: '8px 14px', width: '320px' }}>
          <Search size={16} color="#9E8575" style={{ marginRight: '8px' }} />
          <input
            type="text"
            placeholder="Search staff, role, branch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.88rem', color: '#332218' }}
          />
        </div>
      </div>

      {/* Staff Table */}
      <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #EEDFCF', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9E8575' }}>Loading staff...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9E8575' }}>No staff members found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#FAF0E4', borderBottom: '1px solid #EEDFCF', color: '#7B6252', fontWeight: 600, fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 20px' }}>Staff Member</th>
                  <th style={{ padding: '12px 16px' }}>Assigned Outlet</th>
                  <th style={{ padding: '12px 16px' }}>System Role</th>
                  <th style={{ padding: '12px 16px' }}>Contact</th>
                  <th style={{ padding: '12px 20px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #F6EDE2' }}>
                    <td style={{ padding: '14px 20px' }}>
                      <strong style={{ color: '#332218', display: 'block' }}>{item.fullName}</strong>
                      <span style={{ fontSize: '0.78rem', color: '#9E8575' }}>@{item.username}</span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Building2 size={14} color="#C18553" />
                        <span style={{ color: '#332218', fontWeight: 600 }}>{item.branchName}</span>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ background: '#FAF0E4', color: '#8C5B3D', padding: '3px 8px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700 }}>
                        {item.role}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#7B6252' }}>
                      {item.phone || item.email || '—'}
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700, background: item.active ? '#EDF5EE' : '#F3F4F6', color: item.active ? '#218653' : '#6B7280' }}>
                        {item.active ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                        {item.active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

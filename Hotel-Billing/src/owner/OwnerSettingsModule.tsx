import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Settings,
  Building2,
  ShieldCheck,
  Save,
  Globe,
  FileCheck,
  CheckCircle2,
} from 'lucide-react';
import './ownerStyles.css';

export const OwnerSettingsModule: React.FC = () => {
  const { business } = useAuth();

  const [form, setForm] = useState({
    businessName: business?.name || 'Ajalkar Hotel Group',
    brandName: 'Ajalkar Boutique Hotels & Dining',
    legalGstin: '27AABCU9603R1ZM',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata (IST)',
    branchAutoEnroll: true,
    enforceStrictBranchIsolation: true,
    masterContactEmail: 'owner@ajalkarhotels.com',
    masterContactPhone: '+91 98220 12345',
  });

  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="owner-container">
      {/* Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge">
            <Settings size={22} />
          </div>
          <div>
            <h1>Owner Multi-Branch Settings</h1>
            <p>Master chain configurations, global GST identity, and branch isolation security policies</p>
          </div>
        </div>

        <button
          onClick={handleSubmit}
          className="btn-owner-primary"
        >
          <Save size={16} />
          <span>Save Master Settings</span>
        </button>
      </div>

      {saved && (
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', padding: '12px 16px', borderRadius: '10px', fontSize: '0.86rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} />
          <span>Master business configuration successfully saved and synchronized across branches!</span>
        </div>
      )}

      {/* Main Settings Panel */}
      <div className="owner-panel" style={{ padding: '24px' }}>
        <h3 className="owner-panel-title" style={{ marginBottom: '18px' }}>Global Business Identity</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginBottom: '18px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
              Master Business Name
            </label>
            <input
              type="text"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
              Master Brand / Chain Name
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginBottom: '18px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
              Master GSTIN / Tax Identifier
            </label>
            <input
              type="text"
              value={form.legalGstin}
              onChange={(e) => setForm({ ...form, legalGstin: e.target.value })}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
              Default Time Zone
            </label>
            <input
              type="text"
              disabled
              value={form.timezone}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', fontSize: '0.86rem', color: '#64748B' }}
            />
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #E2E8F0', margin: '24px 0' }} />

        <h3 className="owner-panel-title" style={{ marginBottom: '14px' }}>Branch Security & Isolation Controls</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.enforceStrictBranchIsolation}
              onChange={(e) => setForm({ ...form, enforceStrictBranchIsolation: e.target.checked })}
              style={{ width: '16px', height: '16px' }}
            />
            <span style={{ fontSize: '0.86rem', color: '#1E293B' }}>
              <strong>Strict Cross-Branch Isolation:</strong> Prevent branch users from querying or modifying other branches' tables, bills, and purchase records.
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};

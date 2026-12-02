import React, { useEffect, useState, useCallback } from 'react';
import { ReceiptIndianRupee, Plus, Edit2 } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

interface PlanRow {
  id: number;
  productId: number;
  productCode: string;
  code: string;
  name: string;
  planType: string;
  durationDays?: number | null;
  durationMonths?: number | null;
  basePrice: number;
  gstRate: number;
  discountAmount: number;
  finalPrice: number;
  taxInclusive: boolean;
  userLimit: number;
  branchEligibility: string;
  description?: string;
  status: string;
}

export const SubscriptionPlansPage: React.FC = () => {
  const { showToast } = useToast();
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPlan, setEditPlan] = useState<PlanRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    code: '',
    name: '',
    planType: 'YEARLY',
    durationDays: '365',
    durationMonths: '12',
    basePrice: '2999',
    gstRate: '18',
    discountAmount: '0',
    taxInclusive: false,
    userLimit: '25',
    branchEligibility: 'PER_BRANCH',
    description: '',
    status: 'ACTIVE',
  });

  const loadPlans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PlanRow[]>>('/superadmin/plans');
      setPlans(res.data.data || []);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load plans');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useSuperAdminLiveSync(() => {
    void loadPlans(true);
  }, [loadPlans]);

  const previewFinal = () => {
    const base = Math.max(0, Number(form.basePrice || 0) - Number(form.discountAmount || 0));
    if (form.taxInclusive) return base.toFixed(2);
    const gst = (base * Number(form.gstRate || 0)) / 100;
    return (base + gst).toFixed(2);
  };

  const openCreate = () => {
    setEditPlan(null);
    setForm({
      code: '', name: '', planType: 'YEARLY', durationDays: '365', durationMonths: '12',
      basePrice: '2999', gstRate: '18', discountAmount: '0', taxInclusive: false,
      userLimit: '25', branchEligibility: 'PER_BRANCH', description: '', status: 'ACTIVE',
    });
    setModalOpen(true);
  };

  const openEdit = (p: PlanRow) => {
    setEditPlan(p);
    setForm({
      code: p.code,
      name: p.name,
      planType: p.planType,
      durationDays: p.durationDays != null ? String(p.durationDays) : '',
      durationMonths: p.durationMonths != null ? String(p.durationMonths) : '',
      basePrice: String(p.basePrice),
      gstRate: String(p.gstRate),
      discountAmount: String(p.discountAmount || 0),
      taxInclusive: Boolean(p.taxInclusive),
      userLimit: String(p.userLimit),
      branchEligibility: p.branchEligibility || 'PER_BRANCH',
      description: p.description || '',
      status: p.status || 'ACTIVE',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        planType: form.planType,
        durationDays: form.durationDays ? Number(form.durationDays) : null,
        durationMonths: form.durationMonths ? Number(form.durationMonths) : null,
        basePrice: Number(form.basePrice || 0),
        gstRate: Number(form.gstRate || 0),
        discountAmount: Number(form.discountAmount || 0),
        taxInclusive: form.taxInclusive,
        userLimit: Number(form.userLimit || 25),
        branchEligibility: form.branchEligibility,
        description: form.description,
        status: form.status,
      };
      if (editPlan) {
        await superAdminApi.put(`/superadmin/plans/${editPlan.id}`, payload);
        showToast('success', 'Subscription plan updated');
      } else {
        await superAdminApi.post('/superadmin/plans', payload);
        showToast('success', 'Subscription plan created');
      }
      setModalOpen(false);
      loadPlans();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save plan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ReceiptIndianRupee size={24} color="#4F46E5" /> Subscription Plans (Per-Branch Pricing)
          </h1>
        </div>
        <button type="button" onClick={openCreate} style={saPrimaryBtn}>
          <Plus size={16} /> Create Plan
        </button>
      </div>

      {loading ? (
        <div style={{ ...saCardStyle, padding: '32px', fontSize: '15px', color: '#475569' }}>Loading plans...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: '16px' }}>
          {plans.map((p) => (
            <div key={p.id} style={{ ...saCardStyle, padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, padding: '4px 10px', borderRadius: '6px', background: '#EEF2FF', color: '#3730A3' }}>
                    {p.planType}
                  </span>
                  <SaStatusBadge status={p.status} />
                </div>
                <h3 style={{ margin: '0 0 4px', fontSize: '18px', color: '#0F172A' }}>{p.name}</h3>
                <div style={{ fontSize: '13px', color: '#475569', marginBottom: '12px' }}>Code: {p.code} • {p.branchEligibility}</div>
                <div style={{ fontSize: '26px', fontWeight: 800, color: '#4F46E5', marginBottom: '4px' }}>
                  ₹{Number(p.finalPrice).toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '13px', color: '#475569', marginBottom: '12px' }}>
                  Base: ₹{p.basePrice} • Disc: ₹{p.discountAmount} • GST: {p.gstRate}% ({p.taxInclusive ? 'Inclusive' : 'Exclusive'})
                </div>
                <p style={{ fontSize: '14px', color: '#475569', margin: '0 0 12px' }}>{p.description}</p>
                <div style={{ fontSize: '13px', color: '#334155', fontWeight: 500 }}>
                  Duration: {p.planType === 'LIFETIME' ? 'Lifetime' : p.durationMonths ? `${p.durationMonths} months` : `${p.durationDays} days`} • User Limit: {p.userLimit}
                </div>
              </div>
              <button type="button" onClick={() => openEdit(p)} style={{ ...saSecondaryBtn, marginTop: '14px', justifyContent: 'center' }}>
                <Edit2 size={14} /> Edit Plan
              </button>
            </div>
          ))}
        </div>
      )}

      <SaModal open={modalOpen} title={editPlan ? `Edit Plan: ${editPlan.name}` : 'Create Subscription Plan'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', marginBottom: '14px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Plan Code *</label>
              <input required disabled={Boolean(editPlan)} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} style={saInputStyle} placeholder="CAFE_YEARLY_PRO" />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Plan Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Plan Type</label>
              <select value={form.planType} onChange={(e) => setForm({ ...form, planType: e.target.value })} style={saInputStyle}>
                <option value="TRIAL">TRIAL</option>
                <option value="YEARLY">YEARLY</option>
                <option value="THREE_YEAR">THREE_YEAR</option>
                <option value="LIFETIME">LIFETIME</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} style={saInputStyle}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Duration Days</label>
              <input type="number" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Duration Months</label>
              <input type="number" value={form.durationMonths} onChange={(e) => setForm({ ...form, durationMonths: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Base Price (₹)</label>
              <input type="number" step="0.01" required value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Discount (₹)</label>
              <input type="number" step="0.01" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>GST Rate (%)</label>
              <input type="number" step="0.01" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>User Limit</label>
              <input type="number" value={form.userLimit} onChange={(e) => setForm({ ...form, userLimit: e.target.value })} style={saInputStyle} />
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', marginBottom: '12px' }}>
            <input type="checkbox" checked={form.taxInclusive} onChange={(e) => setForm({ ...form, taxInclusive: e.target.checked })} style={{ width: '16px', height: '16px', accentColor: '#4F46E5' }} />
            <span>Tax-inclusive pricing (Calculated Final Price: <strong>₹{previewFinal()}</strong>)</span>
          </label>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={saInputStyle} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setModalOpen(false)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={saPrimaryBtn}>{saving ? 'Saving...' : 'Save Plan'}</button>
          </div>
        </form>
      </SaModal>
    </div>
  );
};

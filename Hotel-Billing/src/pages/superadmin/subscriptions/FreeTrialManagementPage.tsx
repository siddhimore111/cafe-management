import React, { useEffect, useState, useCallback } from 'react';
import { Clock, RefreshCw, ArrowRight, XCircle, PlusCircle } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { notifySuperAdminSync, useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PageResponse, PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaConfirmModal, SaPagination, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

interface TrialRow {
  id: number;
  businessId: number;
  businessName: string;
  branchId: number;
  branchName: string;
  productName: string;
  planName: string;
  planType: string;
  status: string;
  startsAtUtc?: string | null;
  expiresAtUtc?: string | null;
}

interface PlanOption {
  id: number;
  name: string;
  planType: string;
  finalPrice: number;
}

const fmtShortDate = (iso?: string | null) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const calcDaysRemaining = (expiresIso?: string | null) => {
  if (!expiresIso) return 0;
  const diff = new Date(expiresIso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

export const FreeTrialManagementPage: React.FC = () => {
  const { showToast } = useToast();
  const [rows, setRows] = useState<TrialRow[]>([]);
  const [paidPlans, setPaidPlans] = useState<PlanOption[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [convertRow, setConvertRow] = useState<TrialRow | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [convertNotes, setConvertNotes] = useState('');
  const [confirmEndRow, setConfirmEndRow] = useState<TrialRow | null>(null);
  const [saving, setSaving] = useState(false);

  const loadTrials = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PageResponse<TrialRow>>>('/superadmin/subscriptions', {
        params: {
          status: 'TRIAL',
          page,
          size: 15,
        },
      });
      setRows(res.data.data.content || []);
      setTotalPages(res.data.data.totalPages || 0);
      setTotalElements(res.data.data.totalElements || 0);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load free trials');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, showToast]);

  const loadPaidPlans = useCallback(() => {
    superAdminApi.get<PlatformApiResponse<PlanOption[]>>('/superadmin/plans')
      .then((res) => {
        const paid = (res.data.data || []).filter((p) => p.planType !== 'TRIAL');
        setPaidPlans(paid);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadTrials();
    loadPaidPlans();
  }, [loadTrials, loadPaidPlans]);

  useSuperAdminLiveSync(() => {
    void loadTrials(true);
  }, [loadTrials]);

  const handleExtend14Days = async (row: TrialRow) => {
    setBusyId(row.id);
    try {
      await superAdminApi.post(`/superadmin/subscriptions/${row.id}/extend`, {
        extendDays: 14,
        notes: 'Extended by +14 days from Free Trial Management',
      });
      showToast('success', `Extended trial for "${row.businessName}" by +14 days`);
      notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: row.businessId });
      loadTrials(true);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to extend trial');
    } finally {
      setBusyId(null);
    }
  };

  const openConvertModal = (row: TrialRow) => {
    setConvertRow(row);
    setSelectedPlanId(paidPlans[0]?.id ? String(paidPlans[0].id) : '');
    setConvertNotes('');
  };

  const handleConvertToPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertRow || !selectedPlanId) return;
    setSaving(true);
    try {
      await superAdminApi.put(`/superadmin/subscriptions/${convertRow.id}`, {
        planId: Number(selectedPlanId),
        notes: convertNotes || 'Converted from 28-day Free Trial to Paid Plan by Super Admin',
      });
      showToast('success', `"${convertRow.businessName}" converted to paid plan!`);
      notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: convertRow.businessId });
      setConvertRow(null);
      loadTrials(true);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to convert trial');
    } finally {
      setSaving(false);
    }
  };

  const handleEndTrial = (row: TrialRow) => {
    setConfirmEndRow(row);
  };

  const confirmEndTrialAction = async () => {
    if (!confirmEndRow) return;
    const row = confirmEndRow;
    setConfirmEndRow(null);
    setBusyId(row.id);
    try {
      await superAdminApi.post(`/superadmin/subscriptions/${row.id}/cancel`, {
        notes: 'Trial ended manually by Super Admin',
      });
      showToast('success', `Trial ended for "${row.businessName}"`);
      notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: row.businessId });
      loadTrials(true);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to end trial');
    } finally {
      setBusyId(null);
    }
  };

  const expiringSoonCount = rows.filter((r) => calcDaysRemaining(r.expiresAtUtc) <= 7).length;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock size={24} color="#4F46E5" /> Free Trial Management (28-Day Engine)
          </h1>
        </div>
        <button
          type="button"
          title="Refresh"
          aria-label="Refresh"
          onClick={() => { void loadTrials(); showToast('success', 'Free trials refreshed'); }}
          style={{ ...saSecondaryBtn, padding: '9px 11px' }}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px', marginBottom: '18px' }}>
        <div style={{ ...saCardStyle, padding: '14px 18px' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#475569' }}>ACTIVE FREE TRIALS</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#4F46E5', marginTop: '4px' }}>{totalElements}</div>
        </div>
        <div style={{ ...saCardStyle, padding: '14px 18px' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#475569' }}>EXPIRING WITHIN 7 DAYS</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: expiringSoonCount > 0 ? '#D97706' : '#059669', marginTop: '4px' }}>{expiringSoonCount}</div>
        </div>
        <div style={{ ...saCardStyle, padding: '14px 18px' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#475569' }}>AVAILABLE PAID PLANS</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{paidPlans.length}</div>
        </div>
      </div>

      {/* Trials Table */}
      <div style={{ ...saCardStyle, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'center', color: '#475569', fontSize: '12.5px', letterSpacing: '0.03em' }}>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>BUSINESS</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>PRODUCT</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>BRANCH</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>STARTED ON</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>DAYS REMAINING</th>
                <th style={{ padding: '12px 14px', textAlign: 'center' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading free trials...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No active free trials right now.</td></tr>
              ) : rows.map((r) => {
                const daysLeft = calcDaysRemaining(r.expiresAtUtc);
                const badgeBg = daysLeft <= 5 ? '#FEE2E2' : daysLeft <= 10 ? '#FEF3C7' : '#DBEAFE';
                const badgeColor = daysLeft <= 5 ? '#991B1B' : daysLeft <= 10 ? '#92400E' : '#1E40AF';
                return (
                  <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9', textAlign: 'center' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#0F172A', textAlign: 'center' }}>{r.businessName}</td>
                    <td style={{ padding: '12px 14px', color: '#4F46E5', fontWeight: 600, textAlign: 'center' }}>{r.productName || 'Cafe Management System'}</td>
                    <td style={{ padding: '12px 14px', color: '#334155', textAlign: 'center' }}>{r.branchName}</td>
                    <td style={{ padding: '12px 14px', color: '#475569', textAlign: 'center' }}>{fmtShortDate(r.startsAtUtc)}</td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: badgeBg,
                        color: badgeColor,
                        fontSize: '12.5px',
                        fontWeight: 700,
                      }}>
                        <Clock size={12} /> {daysLeft} Day(s) Left
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleExtend14Days(r)}
                          style={{
                            ...saSecondaryBtn,
                            padding: '6px 10px',
                            fontSize: '12.5px',
                            background: '#EEF2FF',
                            borderColor: '#C7D2FE',
                            color: '#3730A3',
                          }}
                        >
                          <PlusCircle size={13} /> +14 Days
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => openConvertModal(r)}
                          style={{
                            ...saPrimaryBtn,
                            padding: '6px 11px',
                            fontSize: '12.5px',
                            background: '#059669',
                          }}
                        >
                          Convert to Paid <ArrowRight size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleEndTrial(r)}
                          style={{
                            ...saSecondaryBtn,
                            padding: '6px 10px',
                            fontSize: '12.5px',
                            background: '#FEF2F2',
                            borderColor: '#FECACA',
                            color: '#B91C1C',
                          }}
                        >
                          <XCircle size={13} /> End
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SaPagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </div>

      {/* Convert to Paid Plan Modal */}
      <SaModal open={Boolean(convertRow)} title={`Convert Trial to Paid Plan: ${convertRow?.businessName || ''}`} onClose={() => setConvertRow(null)} maxWidth="480px">
        <form onSubmit={handleConvertToPaid}>
          <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid #E2E8F0', marginBottom: '14px', fontSize: '13.5px', color: '#334155' }}>
            <strong>Branch:</strong> {convertRow?.branchName}<br />
            <strong>Days Remaining:</strong> {calcDaysRemaining(convertRow?.expiresAtUtc)} Day(s)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Select Paid Plan *</label>
              <select
                required
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                style={saInputStyle}
              >
                <option value="">Choose Plan...</option>
                {paidPlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.planType}) — ₹{Number(p.finalPrice).toLocaleString('en-IN')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Notes (Optional)</label>
              <input
                value={convertNotes}
                onChange={(e) => setConvertNotes(e.target.value)}
                placeholder="e.g. Payment received via UPI / Cash"
                style={saInputStyle}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setConvertRow(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...saPrimaryBtn, background: '#059669' }}>
              {saving ? 'Converting...' : 'Activate Paid Plan'}
            </button>
          </div>
        </form>
      </SaModal>
      <SaConfirmModal
        open={Boolean(confirmEndRow)}
        title="End Free Trial"
        danger
        confirmLabel="End Trial"
        message={confirmEndRow ? `End free trial for "${confirmEndRow.businessName}" (${confirmEndRow.branchName})? Operational access will be blocked until a paid plan is applied.` : ''}
        onCancel={() => setConfirmEndRow(null)}
        onConfirm={() => void confirmEndTrialAction()}
      />
    </div>
  );
};

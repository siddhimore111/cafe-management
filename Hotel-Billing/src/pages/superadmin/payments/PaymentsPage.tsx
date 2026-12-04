import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { CreditCard, Search, Eye, RotateCcw, IndianRupee, Clock, XCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { notifySuperAdminSync, useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PageResponse, PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaConfirmModal, SaPagination, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';
import { ProfitAnalysisPage } from './ProfitAnalysisPage';

export const PaymentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'PAYMENTS' | 'PROFIT'>('PAYMENTS');
  const [rows, setRows] = useState<any[]>([]);
  const [allPaymentsForKpis, setAllPaymentsForKpis] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const [refundRow, setRefundRow] = useState<any>(null);
  const [refundAmt, setRefundAmt] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [approveRow, setApproveRow] = useState<any>(null);
  const [approving, setApproving] = useState(false);

  const loadPayments = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [res, allRes] = await Promise.all([
        superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/payments', {
          params: {
            search: search.trim() || undefined,
            status: statusFilter !== 'ALL' ? statusFilter : undefined,
            page,
            size: 15,
          },
        }),
        superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/payments', { params: { page: 0, size: 500 } }).catch(() => null),
      ]);
      setRows(res.data.data.content || []);
      setTotalPages(res.data.data.totalPages || 0);
      setTotalElements(res.data.data.totalElements || 0);
      if (allRes) setAllPaymentsForKpis(allRes.data.data.content || []);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load payments');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, search, statusFilter, showToast]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useSuperAdminLiveSync(() => {
    void loadPayments(true);
  }, [loadPayments]);

  const openDetail = async (id: number) => {
    try {
      const res = await superAdminApi.get<PlatformApiResponse<any>>(`/superadmin/payments/${id}`);
      setDetail(res.data.data);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load payment details');
    }
  };

  const handleApprovePayment = async () => {
    if (!approveRow) return;
    setApproving(true);
    try {
      await superAdminApi.post(`/superadmin/payments/${approveRow.id}/approve`);
      showToast('success', `Payment ${approveRow.paymentRef} approved & subscription activated!`);
      notifySuperAdminSync('SUBSCRIPTION_UPDATED', { businessId: approveRow.businessId, branchId: approveRow.branchId });
      setApproveRow(null);
      void loadPayments();
    } catch (err: any) {
      showToast('error', err?.message || 'Approval failed');
    } finally {
      setApproving(false);
    }
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundRow) return;
    try {
      await superAdminApi.post(`/superadmin/payments/${refundRow.id}/refund`, {
        amount: Number(refundAmt),
        reason: refundReason,
      });
      showToast('success', 'Refund processed');
      setRefundRow(null);
      setRefundAmt('');
      setRefundReason('');
      loadPayments();
    } catch (err: any) {
      showToast('error', err?.message || 'Refund failed');
    }
  };

  const kpis = useMemo(() => {
    let settledAmt = 0;
    let pendingCnt = 0;
    let failedCnt = 0;
    let refundCnt = 0;
    allPaymentsForKpis.forEach((p) => {
      const st = String(p.status || '').toUpperCase();
      if (st === 'SUCCESS') settledAmt += Number(p.totalAmount || 0);
      else if (st === 'PENDING') pendingCnt += 1;
      else if (st === 'FAILED') failedCnt += 1;
      else if (st === 'REFUNDED' || st === 'PARTIALLY_REFUNDED') refundCnt += 1;
    });
    return { settledAmt, pendingCnt, failedCnt, refundCnt };
  }, [allPaymentsForKpis]);

  const visibleRows = rows;

  return (
    <div>
      {/* Module Top Section Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px', flexWrap: 'wrap' }}>
        {[
          { key: 'PAYMENTS' as const, label: 'Payment Management' },
          { key: 'PROFIT' as const, label: 'Profit Analysis' },
        ].map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: active ? '1px solid #4F46E5' : '1px solid #E2E8F0',
                background: active ? '#4F46E5' : '#FFFFFF',
                color: active ? '#FFFFFF' : '#334155',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'PROFIT' ? (
        <ProfitAnalysisPage />
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={24} color="#4F46E5" /> Payment Management
            </h1>
            <button
              type="button"
              title="Refresh"
              aria-label="Refresh"
              onClick={() => { void loadPayments(); showToast('success', 'Payments refreshed'); }}
              style={{ ...saSecondaryBtn, width: '40px', height: '40px', padding: 0, justifyContent: 'center' }}
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {/* 4 Summary Action Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px', marginBottom: '18px' }}>
            {[
              {
                key: 'SUCCESS',
                label: 'Settled Collections (₹)',
                value: `₹${kpis.settledAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                color: '#059669',
                icon: IndianRupee,
                onClick: () => { setStatusFilter((p) => (p === 'SUCCESS' ? 'ALL' : 'SUCCESS')); setPage(0); },
              },
              {
                key: 'PENDING',
                label: 'Pending Settlements',
                value: kpis.pendingCnt,
                color: '#D97706',
                icon: Clock,
                onClick: () => { setStatusFilter((p) => (p === 'PENDING' ? 'ALL' : 'PENDING')); setPage(0); },
              },
              {
                key: 'FAILED',
                label: 'Failed Transactions (Click Filter)',
                value: kpis.failedCnt,
                color: '#DC2626',
                icon: XCircle,
                onClick: () => { setStatusFilter((p) => (p === 'FAILED' ? 'ALL' : 'FAILED')); setPage(0); },
              },
              {
                key: 'REFUNDED',
                label: 'Refunds Processed',
                value: kpis.refundCnt,
                color: '#6D28D9',
                icon: RotateCcw,
                onClick: () => { setStatusFilter((p) => (p === 'REFUNDED' ? 'ALL' : 'REFUNDED')); setPage(0); },
              },
            ].map((card) => {
              const Icon = card.icon;
              const active = statusFilter === card.key;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={card.onClick}
                  style={{
                    ...saCardStyle,
                    padding: '16px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    textAlign: 'left',
                    cursor: 'pointer',
                    border: active ? `2px solid ${card.color}` : '1px solid #E2E8F0',
                    background: active ? `${card.color}0D` : '#FFFFFF',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{card.label}</div>
                    <div style={{ fontSize: '23px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{card.value}</div>
                  </div>
                  <div style={{ padding: '10px', borderRadius: '10px', background: `${card.color}18`, color: card.color }}>
                    <Icon size={20} />
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ ...saCardStyle, padding: '14px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search size={16} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
              <input placeholder="Search payment ref, gateway ID, business, branch..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} style={{ ...saInputStyle, paddingLeft: '36px' }} />
            </div>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} style={{ ...saInputStyle, width: '195px' }}>
              <option value="ALL">All Statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="REFUNDED">Refunded</option>
              <option value="PARTIALLY_REFUNDED">Partially Refunded</option>
            </select>
          </div>

          <div style={{ ...saCardStyle, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'center', color: '#475569', fontSize: '13px' }}>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Payment Ref</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Business &amp; Branch</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Plan</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Amount &amp; GST</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Gateway</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading payments...</td></tr>
                  ) : visibleRows.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No subscription payments recorded yet.</td></tr>
                  ) : visibleRows.map((r) => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9', textAlign: 'center' }}>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.paymentRef}</div>
                        <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.gatewayPaymentId || r.gatewayOrderId || '-'}</div>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.businessName}</div>
                        <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.branchName}</div>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>{r.planName}</td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <div style={{ fontWeight: 700 }}>₹{r.totalAmount}</div>
                        <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>Taxable: ₹{r.taxableAmount} • GST {r.gstRate}%</div>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700, background: '#EEF2FF', color: '#3730A3', border: '1px solid #C7D2FE' }}>
                          <CheckCircle2 size={12} /> {r.gateway || 'RAZORPAY'}
                        </span>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}><SaStatusBadge status={r.status} /></td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'nowrap', justifyContent: 'center', alignItems: 'center' }}>
                      {r.status === 'PENDING' && (
                        <button
                          type="button"
                          title="Approve Payment & Activate Subscription"
                          aria-label="Approve"
                          onClick={() => setApproveRow(r)}
                          style={{ ...saPrimaryBtn, padding: '7px 9px', background: '#059669' }}
                        >
                          <CheckCircle2 size={15} />
                        </button>
                      )}
                      <button type="button" title="Details" aria-label="Details" onClick={() => openDetail(r.id)} style={{ ...saSecondaryBtn, padding: '7px 9px' }}>
                        <Eye size={15} />
                      </button>
                      {(r.status === 'SUCCESS' || r.status === 'PARTIALLY_REFUNDED') && (
                        <button
                          type="button"
                          title="Refund"
                          aria-label="Refund"
                          onClick={() => {
                            setRefundRow(r);
                            setRefundAmt(String((Number(r.totalAmount) - Number(r.refundedAmount || 0)).toFixed(2)));
                          }}
                          style={{ ...saSecondaryBtn, padding: '7px 9px', color: '#6D28D9' }}
                        >
                          <RotateCcw size={15} />
                        </button>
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

      <SaModal open={Boolean(detail)} title={`Payment Detail: ${detail?.payment?.paymentRef || ''}`} onClose={() => setDetail(null)}>
        {detail && (
          <div style={{ fontSize: '14.5px', lineHeight: 1.75 }}>
            <p style={{ marginTop: 0 }}>
              <strong>Business:</strong> {detail.payment.businessName} ({detail.payment.branchName})<br />
              <strong>Plan:</strong> {detail.payment.planName}<br />
              <strong>Gateway Order:</strong> {detail.payment.gatewayOrderId || '-'}<br />
              <strong>Gateway Payment:</strong> {detail.payment.gatewayPaymentId || '-'}<br />
              <strong>Base:</strong> ₹{detail.payment.baseAmount} | <strong>Taxable:</strong> ₹{detail.payment.taxableAmount}<br />
              <strong>CGST:</strong> ₹{detail.payment.cgstAmount} | <strong>SGST:</strong> ₹{detail.payment.sgstAmount} | <strong>IGST:</strong> ₹{detail.payment.igstAmount}<br />
              <strong>Total:</strong> ₹{detail.payment.totalAmount} | <strong>Refunded:</strong> ₹{detail.payment.refundedAmount}<br />
              <strong>Status:</strong> <SaStatusBadge status={detail.payment.status} />
            </p>
            {(detail.refunds || []).length > 0 && (
              <div>
                <strong>Refund History:</strong>
                <ul>
                  {detail.refunds.map((rf: any) => (
                    <li key={rf.id}>{rf.refundRef}: ₹{rf.amount} ({rf.status}) — {rf.reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </SaModal>

      <SaModal open={Boolean(refundRow)} title={`Process Refund: ${refundRow?.paymentRef || ''}`} onClose={() => setRefundRow(null)} maxWidth="420px">
        <form onSubmit={handleRefund}>
          <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Refund Amount (₹)</label>
          <input type="number" step="0.01" required value={refundAmt} onChange={(e) => setRefundAmt(e.target.value)} style={{ ...saInputStyle, marginBottom: '12px' }} />
          <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Reason</label>
          <input required value={refundReason} onChange={(e) => setRefundReason(e.target.value)} style={{ ...saInputStyle, marginBottom: '16px' }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setRefundRow(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" style={saPrimaryBtn}>Issue Refund</button>
          </div>
        </form>
      </SaModal>

      <SaConfirmModal
        open={Boolean(approveRow)}
        title="Approve Payment & Activate Plan"
        confirmLabel="Approve & Activate"
        busy={approving}
        message={approveRow ? `Accept payment ${approveRow.paymentRef} (₹${approveRow.totalAmount}) from "${approveRow.businessName}" (${approveRow.branchName}) and activate their ${approveRow.planName} subscription?` : ''}
        onCancel={() => setApproveRow(null)}
        onConfirm={() => void handleApprovePayment()}
      />
        </>
      )}
    </div>
  );
};

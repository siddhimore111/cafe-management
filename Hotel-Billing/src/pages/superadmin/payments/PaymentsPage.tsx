import React, { useEffect, useState, useCallback } from 'react';
import { CreditCard, Search, Eye, RotateCcw } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { PageResponse, PlatformApiResponse } from '../../../types/superAdmin';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaPagination, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

export const PaymentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [rows, setRows] = useState<any[]>([]);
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

  const loadPayments = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PageResponse<any>>>('/superadmin/payments', {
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

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CreditCard size={24} color="#4F46E5" /> Payment Management
        </h1>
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
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                <th style={{ padding: '12px' }}>Payment Ref</th>
                <th style={{ padding: '12px' }}>Business & Branch</th>
                <th style={{ padding: '12px' }}>Plan</th>
                <th style={{ padding: '12px' }}>Amount & GST</th>
                <th style={{ padding: '12px' }}>Gateway</th>
                <th style={{ padding: '12px' }}>Status</th>
                <th style={{ padding: '12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading payments...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No subscription payments recorded yet.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.paymentRef}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.gatewayPaymentId || r.gatewayOrderId || '-'}</div>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.businessName}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{r.branchName}</div>
                  </td>
                  <td style={{ padding: '12px' }}>{r.planName}</td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 700 }}>₹{r.totalAmount}</div>
                    <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>Taxable: ₹{r.taxableAmount} • GST {r.gstRate}%</div>
                  </td>
                  <td style={{ padding: '12px' }}>{r.gateway}</td>
                  <td style={{ padding: '12px' }}><SaStatusBadge status={r.status} /></td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => openDetail(r.id)} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px' }}><Eye size={14} /> Details</button>
                      {(r.status === 'SUCCESS' || r.status === 'PARTIALLY_REFUNDED') && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundRow(r);
                            setRefundAmt(String((Number(r.totalAmount) - Number(r.refundedAmount || 0)).toFixed(2)));
                          }}
                          style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px', color: '#6D28D9' }}
                        >
                          <RotateCcw size={14} /> Refund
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
    </div>
  );
};

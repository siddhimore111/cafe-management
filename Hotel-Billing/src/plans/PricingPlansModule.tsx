import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  HelpCircle,
  LifeBuoy,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Send,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchServerEntitlements, ServerEntitlement } from '../utils/trialUtils';
import { useSuperAdminLiveSync } from '../services/superAdminSync';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

interface PlanDto {
  id: number;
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
  userLimit?: number | null;
  branchEligibility: string;
  description?: string;
  active: boolean;
}

interface BranchRow {
  id: number;
  branchName: string;
  branchCode?: string;
  city?: string;
  status: string;
}

const loadRazorpayScript = (): Promise<boolean> => {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const PricingPlansModule: React.FC = () => {
  const { user, business, selectedBranchId } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'plans' | 'invoices' | 'support'>('plans');
  const [plans, setPlans] = useState<PlanDto[]>([]);
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<number | null>(
    selectedBranchId || (user?.branchId ? Number(user.branchId) : null)
  );
  const [entitlement, setEntitlement] = useState<ServerEntitlement | null>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingPlanId, setProcessingPlanId] = useState<number | null>(null);

  // Support ticket form
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketPriority, setTicketPriority] = useState('MEDIUM');
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');

  const loadData = async (branchOverride?: number | null) => {
    setLoading(true);
    try {
      const [plansRes, branchesRes] = await Promise.all([
        api.get('/plans/cafe'),
        api.get('/owner/branches').catch(() => ({ data: { data: [] } })),
      ]);

      const fetchedPlans: PlanDto[] = (plansRes.data?.data || []).filter((p: PlanDto) => p.active);
      setPlans(fetchedPlans);

      const fetchedBranches: BranchRow[] = branchesRes.data?.data || [];
      setBranches(fetchedBranches);

      const targetBranch =
        branchOverride ??
        activeBranchId ??
        selectedBranchId ??
        (user?.branchId ? Number(user.branchId) : fetchedBranches[0]?.id ?? null);

      if (targetBranch && targetBranch !== activeBranchId) {
        setActiveBranchId(targetBranch);
      }

      if (user?.businessId) {
        const ent = await fetchServerEntitlements(Number(user.businessId), targetBranch);
        setEntitlement(ent);
      }

      const [invRes, tktRes] = await Promise.all([
        api.get('/owner/invoices').catch(() => ({ data: { data: { content: [] } } })),
        api.get('/owner/support/tickets').catch(() => ({ data: { data: [] } })),
      ]);
      setInvoices(invRes.data?.data?.content || []);
      setTickets(tktRes.data?.data || []);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load subscription catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedBranchId, user?.businessId]);

  useSuperAdminLiveSync(() => {
    void loadData();
  }, [selectedBranchId, user?.businessId]);

  const handleBranchSwitch = async (nextId: number) => {
    setActiveBranchId(nextId);
    if (user?.businessId) {
      const ent = await fetchServerEntitlements(Number(user.businessId), nextId);
      setEntitlement(ent);
    }
  };

  const handleRazorpayCheckout = async (plan: PlanDto) => {
    const branchId = activeBranchId || branches[0]?.id;
    if (!branchId) {
      showToast('error', 'Select a branch before purchasing a subscription.');
      return;
    }

    setProcessingPlanId(plan.id);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        showToast('error', 'Could not load Razorpay Checkout SDK. Check internet connection.');
        return;
      }

      const orderRes = await api.post('/payments/create-order', {
        businessId: user?.businessId ? Number(user.businessId) : undefined,
        branchId,
        planId: plan.id,
      });

      const order = orderRes.data?.data;
      if (!order?.gatewayOrderId || !order?.keyId) {
        showToast('error', 'Razorpay gateway is not configured by platform administration yet.');
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountInPaise,
        currency: order.currency || 'INR',
        name: 'Ajalkar InfoTech SaaS',
        description: `${plan.name} — ${order.branchName || 'Cafe Branch'}`,
        order_id: order.gatewayOrderId,
        prefill: {
          name: user?.fullName || user?.username || '',
          email: user?.email || business?.email || '',
          contact: user?.phone || business?.phone || '',
        },
        handler: async (response: any) => {
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            showToast('info', 'Payment received! Waiting for Super Admin approval to activate your subscription.');
            await loadData(branchId);
          } catch (verifyErr: any) {
            showToast('error', verifyErr?.message || 'Payment verification failed.');
          }
        },
        modal: {
          ondismiss: () => {
            showToast('info', 'Payment checkout closed.');
          },
        },
        theme: { color: '#4F46E5' },
      });
      rzp.open();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to initiate Razorpay payment order');
    } finally {
      setProcessingPlanId(null);
    }
  };

  const handleDownloadInvoice = async (inv: any) => {
    try {
      const res = await api.get(`/owner/invoices/${inv.id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${inv.invoiceNumber || `invoice-${inv.id}`}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to download GST invoice PDF');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/owner/support/tickets', {
        branchId: activeBranchId,
        subject: ticketSubject,
        description: ticketDescription,
        priority: ticketPriority,
      });
      showToast('success', `Ticket ${res.data?.data?.ticketNumber || ''} created!`);
      setTicketSubject('');
      setTicketDescription('');
      const listRes = await api.get('/owner/support/tickets');
      setTickets(listRes.data?.data || []);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to submit support ticket');
    }
  };

  const handleReplyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    try {
      const res = await api.post(`/owner/support/tickets/${selectedTicket.id}/reply`, { message: replyText });
      setSelectedTicket(res.data?.data);
      setReplyText('');
      const listRes = await api.get('/owner/support/tickets');
      setTickets(listRes.data?.data || []);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to send reply');
    }
  };

  const handleGrantAccess = async (ticketId: number) => {
    try {
      const res = await api.post(`/owner/support/tickets/${ticketId}/grant-access?hours=4`);
      setSelectedTicket(res.data?.data);
      showToast('success', 'Granted 4-hour temporary diagnostic access to Platform Support.');
    } catch (err: any) {
      showToast('error', err?.message || 'Could not grant support access');
    }
  };

  const visiblePlans = plans;

  return (
    <div style={{ padding: '18px 20px', maxWidth: '1420px', margin: '0 auto', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header & Branch Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: '#0F172A' }}>
            Cafe Subscription, Billing & Support
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#64748B' }}>
            Each branch maintains an independent Cafe subscription, GST tax invoice history, and support portal.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          {branches.length > 0 && (
            <select
              value={activeBranchId ?? ''}
              onChange={(e) => handleBranchSwitch(Number(e.target.value))}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px', fontWeight: 600 }}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  Branch: {b.branchName} ({b.status})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            title="Refresh"
            aria-label="Refresh"
            onClick={() => { void loadData(); showToast('success', 'Plans refreshed'); }}
            style={{ width: '40px', height: '40px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Live Server Entitlement Banner */}
      {entitlement && (
        <div
          style={{
            padding: '16px 20px',
            borderRadius: '12px',
            marginBottom: '20px',
            border: entitlement.operationalAccessAllowed ? '1px solid #A7F3D0' : '1px solid #FECACA',
            background: entitlement.operationalAccessAllowed ? '#ECFDF5' : '#FEF2F2',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <ShieldCheck size={24} color={entitlement.operationalAccessAllowed ? '#059669' : '#DC2626'} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: '#0F172A' }}>
                {entitlement.planName || 'Cafe Subscription'} — Status: {entitlement.subscriptionStatus}
              </div>
              <div style={{ fontSize: '13px', color: '#475569' }}>
                {entitlement.operationalAccessAllowed
                  ? entitlement.planType === 'LIFETIME'
                    ? 'Perpetual Lifetime license active.'
                    : `${entitlement.daysRemaining} day(s) remaining${entitlement.expiresAtUtc ? ` (expires ${new Date(entitlement.expiresAtUtc).toLocaleDateString()})` : ''}.`
                  : entitlement.blockReason || 'Subscription renewal required to restore POS & Billing.'}
              </div>
            </div>
          </div>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>
            Business: {entitlement.businessStatus} • Branch: {entitlement.branchStatus}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
        <button type="button" onClick={() => setTab('plans')} style={tabBtn(tab === 'plans')}>
          <Sparkles size={15} /> Per-Branch Plans
        </button>
        <button type="button" onClick={() => setTab('invoices')} style={tabBtn(tab === 'invoices')}>
          <CreditCard size={15} /> GST Invoices ({invoices.length})
        </button>
        <button type="button" onClick={() => setTab('support')} style={tabBtn(tab === 'support')}>
          <LifeBuoy size={15} /> Support Tickets ({tickets.length})
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>Loading live subscription details...</div>
      ) : tab === 'plans' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '14px', alignItems: 'stretch' }}>
          {visiblePlans.map((plan) => {
            const isTrialPlan = plan.planType === 'TRIAL' || Number(plan.finalPrice) <= 0;
            const isCurrentPlan = entitlement?.planCode === plan.code;
            return (
            <div
              key={plan.id}
              style={{
                background: '#FFFFFF',
                border: isCurrentPlan ? '2px solid #4F46E5' : '1px solid #E2E8F0',
                borderRadius: '14px',
                padding: '18px 16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '999px', background: '#EEF2FF', color: '#4338CA' }}>
                    {plan.planType.replace('_', ' ')}
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#64748B' }}>Up to {plan.userLimit || 25} users</span>
                </div>
                <h3 style={{ margin: '10px 0 4px', fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>{plan.name}</h3>
                <p style={{ margin: '0 0 10px', fontSize: '12.5px', color: '#64748B', minHeight: '36px', lineHeight: 1.4 }}>{plan.description}</p>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A' }}>
                    ₹{Number(plan.finalPrice).toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                    Base ₹{Number(plan.basePrice).toLocaleString('en-IN')} + {plan.gstRate}% GST ({plan.branchEligibility})
                  </div>
                </div>
                <ul style={{ margin: '0 0 14px', padding: 0, listStyle: 'none', display: 'grid', gap: '5px', fontSize: '12.5px', color: '#334155' }}>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={13} color="#059669" /> POS, KOT, Tables &amp; GST</li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={13} color="#059669" /> Tax Invoice PDF</li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={13} color="#059669" /> {plan.durationMonths ? `${plan.durationMonths} months` : plan.durationDays ? `${plan.durationDays} days` : 'Lifetime'} validity</li>
                </ul>
              </div>

              {isTrialPlan ? (
                <div
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '10px',
                    background: isCurrentPlan ? '#ECFDF5' : '#F1F5F9',
                    border: isCurrentPlan ? '1px solid #A7F3D0' : '1px solid #CBD5E1',
                    color: isCurrentPlan ? '#047857' : '#475569',
                    fontWeight: 700,
                    fontSize: '13px',
                    textAlign: 'center',
                  }}
                >
                  {isCurrentPlan ? '✓ Current Active Trial' : 'Included on Signup'}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={processingPlanId === plan.id}
                  onClick={() => handleRazorpayCheckout(plan)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #4F46E5, #2563EB)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: processingPlanId === plan.id ? 'not-allowed' : 'pointer',
                  }}
                >
                  {processingPlanId === plan.id ? 'Creating Order...' : `Pay ₹${Number(plan.finalPrice).toLocaleString('en-IN')}`}
                </button>
              )}
            </div>
            );
          })}

          {/* Custom Plan Card */}
          <div
            style={{
              background: 'linear-gradient(180deg, #F8FAFF 0%, #FFFFFF 100%)',
              border: '1.5px dashed #6366F1',
              borderRadius: '14px',
              padding: '18px 16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 2px 8px rgba(79, 70, 229, 0.06)',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '999px', background: '#EDE9FE', color: '#5B21B6' }}>
                  CUSTOM
                </span>
                <span style={{ fontSize: '11.5px', color: '#64748B' }}>Unlimited users</span>
              </div>
              <h3 style={{ margin: '10px 0 4px', fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>Custom Cafe Plan</h3>
              <p style={{ margin: '0 0 10px', fontSize: '12.5px', color: '#64748B', minHeight: '36px', lineHeight: 1.4 }}>
                Tailored multi-branch licensing, custom user limits, API access &amp; dedicated support.
              </p>
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#4F46E5' }}>Custom Quote</div>
                <div style={{ fontSize: '11.5px', color: '#64748B' }}>Flexible billing &amp; GST invoicing</div>
              </div>
              <ul style={{ margin: '0 0 14px', padding: 0, listStyle: 'none', display: 'grid', gap: '5px', fontSize: '12.5px', color: '#334155' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={13} color="#4F46E5" /> Custom Branches &amp; Seats</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={13} color="#4F46E5" /> Priority Onboarding</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={13} color="#4F46E5" /> Tailored SLA &amp; Modules</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                setTicketSubject('Custom Cafe Plan Request');
                setTicketDescription('Please share custom pricing details for our Cafe branches and user requirements.');
                setTicketPriority('HIGH');
                setTab('support');
              }}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid #4F46E5',
                background: '#EEF2FF',
                color: '#3730A3',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              Request Custom Plan
            </button>
          </div>
        </div>
      ) : tab === 'invoices' ? (
        <div style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '12px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '12px 14px' }}>Invoice #</th>
                <th style={{ padding: '12px 14px' }}>Branch</th>
                <th style={{ padding: '12px 14px' }}>Taxable</th>
                <th style={{ padding: '12px 14px' }}>GST</th>
                <th style={{ padding: '12px 14px' }}>Total</th>
                <th style={{ padding: '12px 14px' }}>Issued</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>PDF</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>No GST invoices issued yet.</td></tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderTop: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 700 }}>{inv.invoiceNumber}</td>
                    <td style={{ padding: '12px 14px' }}>{inv.branchName || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>₹{Number(inv.taxableAmount || 0).toFixed(2)}</td>
                    <td style={{ padding: '12px 14px' }}>₹{(Number(inv.cgstAmount || 0) + Number(inv.sgstAmount || 0) + Number(inv.igstAmount || 0)).toFixed(2)}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700 }}>₹{Number(inv.totalAmount || 0).toFixed(2)}</td>
                    <td style={{ padding: '12px 14px', color: '#64748B' }}>{inv.issuedAtUtc ? new Date(inv.issuedAtUtc).toLocaleDateString() : '—'}</td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(inv)}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <Download size={13} /> PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '18px' }}>
          <form onSubmit={handleCreateTicket} style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px', display: 'grid', gap: '12px', alignSelf: 'start' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HelpCircle size={17} color="#4F46E5" /> Submit New Support Ticket
            </h3>
            <input
              required
              placeholder="Subject *"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
            />
            <select
              value={ticketPriority}
              onChange={(e) => setTicketPriority(e.target.value)}
              style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
            >
              <option value="LOW">Priority: LOW</option>
              <option value="MEDIUM">Priority: MEDIUM</option>
              <option value="HIGH">Priority: HIGH</option>
              <option value="CRITICAL">Priority: CRITICAL</option>
            </select>
            <textarea
              required
              rows={4}
              placeholder="Describe the issue or billing question *"
              value={ticketDescription}
              onChange={(e) => setTicketDescription(e.target.value)}
              style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
            />
            <button type="submit" style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', background: '#4F46E5', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              Submit Ticket
            </button>
          </form>

          <div style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px', display: 'grid', gap: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>My Support Tickets</h3>
            {tickets.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13.5px', color: '#64748B' }}>No support tickets submitted yet.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} style={{ padding: '12px', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong>{t.ticketNumber} — {t.subject}</strong>
                    <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: '#EEF2FF', color: '#4338CA' }}>
                      {t.status}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '13px', color: '#475569' }}>{t.description}</p>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(t)}
                      style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#fff', fontSize: '12px', cursor: 'pointer' }}
                    >
                      View Thread ({t.replies?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrantAccess(t.id)}
                      style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#F8FAFC', fontSize: '12px', cursor: 'pointer' }}
                    >
                      Grant 4h Diagnostic Access
                    </button>
                  </div>
                </div>
              ))
            )}

            {selectedTicket && (
              <div style={{ marginTop: '10px', paddingTop: '12px', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '8px' }}>
                  Thread: {selectedTicket.ticketNumber}
                </div>
                <div style={{ display: 'grid', gap: '6px', marginBottom: '10px', maxHeight: '180px', overflowY: 'auto' }}>
                  {(selectedTicket.replies || []).map((r: any) => (
                    <div key={r.id} style={{ padding: '8px 10px', background: '#F8FAFC', borderRadius: '8px', fontSize: '12.5px' }}>
                      <strong>{r.authorName}</strong>: {r.message}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleReplyTicket} style={{ display: 'flex', gap: '8px' }}>
                  <input
                    required
                    placeholder="Write a reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  />
                  <button type="submit" style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#4F46E5', color: '#fff', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Send size={13} /> Send
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const tabBtn = (active: boolean): React.CSSProperties => ({
  padding: '8px 14px',
  borderRadius: '8px',
  border: active ? 'none' : '1px solid #CBD5E1',
  background: active ? '#4F46E5' : '#FFFFFF',
  color: active ? '#FFFFFF' : '#334155',
  fontWeight: 600,
  fontSize: '13.5px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
});

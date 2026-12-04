import React, { useEffect, useState } from 'react';
import { MessageSquare, Plus, RefreshCw, Send } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import {
  SaModal,
  SaPagination,
  SaStatusBadge,
  saCardStyle,
  saInputStyle,
  saPrimaryBtn,
  saSecondaryBtn,
} from '../components/SuperAdminUI';

export const SupportPage: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');
  const [internalNote, setInternalNote] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    businessId: '',
    branchId: '',
    priority: 'MEDIUM',
    subject: '',
    description: '',
  });

  const fetchTickets = async (targetPage = page, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const params: any = { page: targetPage, size: 15 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      const res = await superAdminApi.get('/superadmin/support/tickets', { params });
      const pg = res.data?.data;
      setTickets(pg?.content || []);
      setTotalPages(pg?.totalPages ?? 1);
      setTotalElements(pg?.totalElements ?? 0);
      setPage(pg?.number ?? targetPage);
    } catch (err: any) {
      if (!silent) setError(err?.response?.data?.message || 'Failed to load support tickets');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchTickets(0);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, priorityFilter]);

  useSuperAdminLiveSync(() => {
    void fetchTickets(page, true);
  }, [page, search, statusFilter, priorityFilter]);

  const openTicket = async (id: number) => {
    try {
      const res = await superAdminApi.get(`/superadmin/support/tickets/${id}`);
      setSelectedTicket(res.data?.data);
      setReplyText('');
      setInternalNote(false);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to open ticket');
    }
  };

  const handleStatusUpdate = async (id: number, status: string) => {
    try {
      const res = await superAdminApi.patch(`/superadmin/support/tickets/${id}`, { status });
      setSelectedTicket(res.data?.data);
      fetchTickets(page);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update ticket');
    }
  };

  const openCreateModal = async () => {
    setError('');
    setCreateOpen(true);
    if (businesses.length === 0) {
      try {
        const [bizRes, brRes] = await Promise.all([
          superAdminApi.get('/superadmin/businesses', { params: { page: 0, size: 500 } }),
          superAdminApi.get('/superadmin/branches', { params: { page: 0, size: 500 } }).catch(() => null),
        ]);
        const bizList = bizRes.data?.data?.content || [];
        setBusinesses(bizList);
        if (brRes) setBranches(brRes.data?.data?.content || []);
        if (bizList.length > 0 && !createForm.businessId) {
          setCreateForm((prev) => ({ ...prev, businessId: String(bizList[0].id) }));
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load businesses');
      }
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.businessId || !createForm.subject.trim() || !createForm.description.trim()) return;
    setCreating(true);
    setError('');
    try {
      await superAdminApi.post('/superadmin/support/tickets', {
        businessId: Number(createForm.businessId),
        branchId: createForm.branchId ? Number(createForm.branchId) : null,
        priority: createForm.priority,
        subject: createForm.subject.trim(),
        description: createForm.description.trim(),
      });
      setCreateOpen(false);
      setCreateForm((prev) => ({
        ...prev,
        branchId: '',
        priority: 'MEDIUM',
        subject: '',
        description: '',
      }));
      await fetchTickets(0);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create support ticket');
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    try {
      const res = await superAdminApi.post(`/superadmin/support/tickets/${selectedTicket.id}/reply`, {
        message: replyText,
        isInternalNote: internalNote,
      });
      setSelectedTicket(res.data?.data);
      setReplyText('');
      fetchTickets(page);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to send reply');
    }
  };

  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const waitingCount = tickets.filter((t) => t.status === 'WAITING_FOR_CUSTOMER').length;
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
            Support &amp; Complaints
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => void openCreateModal()}
            style={saPrimaryBtn}
          >
            <Plus size={16} /> Create Support Ticket
          </button>
          <button
            type="button"
            title="Refresh"
            aria-label="Refresh"
            onClick={() => void fetchTickets(page)}
            style={{ ...saSecondaryBtn, padding: '9px 11px' }}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* 4 Interactive Status Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px' }}>
        {[
          { key: 'OPEN', label: 'Open Tickets', count: openCount, color: '#DC2626' },
          { key: 'IN_PROGRESS', label: 'In Progress', count: inProgressCount, color: '#2563EB' },
          { key: 'WAITING_FOR_CUSTOMER', label: 'Waiting Customer', count: waitingCount, color: '#D97706' },
          { key: 'RESOLVED', label: 'Resolved / Closed', count: resolvedCount, color: '#059669' },
        ].map((card) => {
          const active = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === card.key ? '' : card.key))}
              style={{
                ...saCardStyle,
                padding: '15px 18px',
                textAlign: 'left',
                cursor: 'pointer',
                border: active ? `2px solid ${card.color}` : '1px solid #E2E8F0',
                background: active ? `${card.color}0D` : '#FFFFFF',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{card.label}</div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: card.color, marginTop: '4px' }}>{card.count}</div>
            </button>
          );
        })}
      </div>

      {error && <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEF2F2', color: '#B91C1C', fontSize: '14px' }}>{error}</div>}

      <div style={saCardStyle}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '10px' }}>
          <input style={saInputStyle} placeholder="Search ticket # or subject..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select style={saInputStyle} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="WAITING_FOR_CUSTOMER">WAITING FOR CUSTOMER</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
          </select>
          <select style={saInputStyle} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All Priorities</option>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                <th style={{ padding: '11px 14px' }}>Ticket #</th>
                <th style={{ padding: '11px 14px' }}>Business / Branch</th>
                <th style={{ padding: '11px 14px' }}>Subject</th>
                <th style={{ padding: '11px 14px' }}>Priority</th>
                <th style={{ padding: '11px 14px' }}>Status</th>
                <th style={{ padding: '11px 14px' }}>Updated</th>
                <th style={{ padding: '11px 14px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>Loading tickets...</td></tr>
              ) : tickets.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>No support tickets found.</td></tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t.id} style={{ borderTop: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '11px 14px', fontFamily: 'monospace', fontWeight: 700 }}>{t.ticketNumber}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <div style={{ fontWeight: 600 }}>{t.businessName}</div>
                      {t.branchName && <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{t.branchName}</div>}
                    </td>
                    <td style={{ padding: '11px 14px', fontWeight: 500 }}>{t.subject}</td>
                    <td style={{ padding: '11px 14px' }}><SaStatusBadge status={t.priority} /></td>
                    <td style={{ padding: '11px 14px' }}><SaStatusBadge status={t.status} /></td>
                    <td style={{ padding: '11px 14px', fontSize: '13px', color: '#475569' }}>
                      {t.updatedAt ? new Date(t.updatedAt).toLocaleString() : '—'}
                    </td>
                    <td style={{ padding: '11px 14px', textAlign: 'right' }}>
                      <button type="button" style={saSecondaryBtn} onClick={() => openTicket(t.id)}>
                        <MessageSquare size={14} /> Open Thread
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <SaPagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={(p) => fetchTickets(p)} />
      </div>

      <SaModal
        open={!!selectedTicket}
        title={selectedTicket ? `${selectedTicket.ticketNumber} — ${selectedTicket.subject}` : 'Ticket'}
        onClose={() => setSelectedTicket(null)}
        maxWidth="720px"
      >
        {selectedTicket && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', padding: '12px 14px', background: '#F8FAFC', borderRadius: '8px' }}>
              <div>
                <div style={{ fontSize: '14.5px', fontWeight: 700 }}>{selectedTicket.businessName}</div>
                <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>
                  Diagnostic Access: {selectedTicket.supportAccessGrantedUntil ? `Granted until ${new Date(selectedTicket.supportAccessGrantedUntil).toLocaleString()}` : 'Not granted'}
                </div>
              </div>
              <select
                style={{ ...saInputStyle, width: '220px' }}
                value={selectedTicket.status}
                onChange={(e) => handleStatusUpdate(selectedTicket.id, e.target.value)}
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="WAITING_FOR_CUSTOMER">WAITING FOR CUSTOMER</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>

            <div style={{ padding: '12px 14px', border: '1px solid #E2E8F0', borderRadius: '8px', background: '#fff' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Initial Description</div>
              <div style={{ fontSize: '14.5px', color: '#0F172A', whiteSpace: 'pre-wrap' }}>{selectedTicket.description}</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
              {(selectedTicket.replies || []).map((r: any) => (
                <div
                  key={r.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    background: r.isInternalNote ? '#FEFCE8' : '#F8FAFC',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#475569', marginBottom: '4px' }}>
                    <strong>{r.authorName || 'Agent'} {r.isInternalNote ? '(Internal Note)' : ''}</strong>
                    <span>{r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}</span>
                  </div>
                  <div style={{ fontSize: '14px', color: '#0F172A', whiteSpace: 'pre-wrap' }}>{r.message}</div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendReply} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <textarea
                rows={3}
                required
                style={saInputStyle}
                placeholder="Write a reply or internal support note..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '14px' }}>
                  <input type="checkbox" checked={internalNote} onChange={(e) => setInternalNote(e.target.checked)} style={{ width: '16px', height: '16px', accentColor: '#4F46E5' }} />
                  Internal Note (hidden from business owner)
                </label>
                <button type="submit" style={saPrimaryBtn}>
                  <Send size={15} /> Post Reply
                </button>
              </div>
            </form>
          </div>
        )}
      </SaModal>

      <SaModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Support Ticket"
      >
        <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              Business *
            </label>
            <select
              required
              style={saInputStyle}
              value={createForm.businessId}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, businessId: e.target.value, branchId: '' }))}
            >
              <option value="">Select Business</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.businessName} ({b.businessCode || `#${b.id}`})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Branch (Optional)
              </label>
              <select
                style={saInputStyle}
                value={createForm.branchId}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, branchId: e.target.value }))}
              >
                <option value="">All / Not Specific</option>
                {branches
                  .filter((br) => !createForm.businessId || String(br.businessId) === createForm.businessId)
                  .map((br) => (
                    <option key={br.id} value={br.id}>
                      {br.branchName}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Priority
              </label>
              <select
                style={saInputStyle}
                value={createForm.priority}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, priority: e.target.value }))}
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              Subject *
            </label>
            <input
              required
              style={saInputStyle}
              placeholder="Brief summary of the issue"
              value={createForm.subject}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, subject: e.target.value }))}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              Description *
            </label>
            <textarea
              required
              rows={4}
              style={saInputStyle}
              placeholder="Describe the issue or complaint in detail..."
              value={createForm.description}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <button type="button" onClick={() => setCreateOpen(false)} style={saSecondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={creating} style={saPrimaryBtn}>
              <Plus size={15} /> {creating ? 'Creating...' : 'Create Ticket'}
            </button>
          </div>
        </form>
      </SaModal>
    </div>
  );
};

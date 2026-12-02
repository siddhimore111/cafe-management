import React, { useEffect, useState } from 'react';
import { MessageSquare, RefreshCw, Send } from 'lucide-react';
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
          Support & Complaints
        </h1>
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
          <button type="button" style={saPrimaryBtn} onClick={() => fetchTickets(0)}>
            <RefreshCw size={15} /> Refresh
          </button>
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
    </div>
  );
};

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Bell,
  Mail,
  MessageSquare,
  Send,
  RefreshCw,
  CheckCircle2,
  Edit2,
} from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import { useToast } from '../../../context/ToastContext';
import { SaModal, SaPagination, SaStatusBadge, saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

type CategoryKey = 'ALL' | 'UNREAD' | 'PAYMENTS' | 'TRIALS_SUBS' | 'SUPPORT' | 'SYSTEM';

const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: 'ALL', label: 'All Alerts' },
  { key: 'UNREAD', label: 'Unread' },
  { key: 'PAYMENTS', label: 'Payments' },
  { key: 'TRIALS_SUBS', label: 'Trials & Subs' },
  { key: 'SUPPORT', label: 'Support & Complaints' },
  { key: 'SYSTEM', label: 'System & Security' },
];

const classifyCategory = (n: any): CategoryKey => {
  const txt = `${n.type || ''} ${n.category || ''} ${n.title || ''} ${n.message || ''}`.toUpperCase();
  if (txt.includes('PAY') || txt.includes('REFUND') || txt.includes('INVOICE')) return 'PAYMENTS';
  if (txt.includes('TRIAL') || txt.includes('SUB') || txt.includes('EXPIR') || txt.includes('PLAN')) return 'TRIALS_SUBS';
  if (txt.includes('SUPPORT') || txt.includes('TICKET') || txt.includes('COMPLAINT')) return 'SUPPORT';
  return 'SYSTEM';
};

export const NotificationsPage: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'ALERTS' | 'TEMPLATES'>('ALERTS');
  const [items, setItems] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [category, setCategory] = useState<CategoryKey>('ALL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({ businessId: '', title: '', message: '', channel: 'IN_APP' });

  const [editTpl, setEditTpl] = useState<any>(null);
  const [tplForm, setTplForm] = useState({ subject: '', body: '', active: true });

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [notiRes, tplRes, bizRes] = await Promise.all([
        superAdminApi.get('/superadmin/notifications', { params: { page, size: 30 } }),
        superAdminApi.get('/superadmin/notification-templates').catch(() => null),
        superAdminApi.get('/superadmin/businesses', { params: { page: 0, size: 200 } }).catch(() => null),
      ]);
      const pg = notiRes.data?.data;
      setItems(pg?.content || []);
      setTotalPages(pg?.totalPages ?? 1);
      setTotalElements(pg?.totalElements ?? 0);
      if (tplRes) setTemplates(tplRes.data?.data || []);
      if (bizRes) setBusinesses(bizRes.data?.data?.content || []);
    } catch (err: any) {
      if (!silent) showToast('error', err?.message || 'Failed to load notifications');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useSuperAdminLiveSync(() => {
    void loadData(true);
  }, [loadData]);

  const badgeCounts = useMemo(() => {
    const counts: Record<CategoryKey, number> = {
      ALL: items.length,
      UNREAD: items.filter((n) => !n.read && !n.isRead).length,
      PAYMENTS: 0,
      TRIALS_SUBS: 0,
      SUPPORT: 0,
      SYSTEM: 0,
    };
    items.forEach((n) => {
      const cat = classifyCategory(n);
      counts[cat] += 1;
    });
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((n) => {
      if (category === 'ALL') return true;
      if (category === 'UNREAD') return !n.read && !n.isRead;
      return classifyCategory(n) === category;
    });
  }, [items, category]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await superAdminApi.post('/superadmin/notifications/broadcast', {
        businessId: broadcastForm.businessId ? Number(broadcastForm.businessId) : null,
        title: broadcastForm.title,
        message: broadcastForm.message,
        channel: broadcastForm.channel,
      });
      showToast('success', 'Broadcast notification dispatched');
      setBroadcastOpen(false);
      setBroadcastForm({ businessId: '', title: '', message: '', channel: 'IN_APP' });
      void loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Broadcast failed');
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTpl) return;
    try {
      await superAdminApi.put(`/superadmin/notification-templates/${editTpl.id}`, tplForm);
      showToast('success', 'Notification template updated');
      setEditTpl(null);
      void loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update template');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={24} color="#4F46E5" /> Notification Management
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setTab(tab === 'ALERTS' ? 'TEMPLATES' : 'ALERTS')} style={saSecondaryBtn}>
            {tab === 'ALERTS' ? `Templates (${templates.length})` : 'Back to Alerts'}
          </button>
          <button type="button" onClick={() => setBroadcastOpen(true)} style={saPrimaryBtn}>
            <Send size={15} /> Broadcast Alert
          </button>
          <button type="button" onClick={() => void loadData()} style={saSecondaryBtn}>
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* 3 Channel Status Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '14px' }}>
        {[
          { label: 'In-App Live Alerts', status: 'ACTIVE', sub: 'Real-time SSE & dashboard bell', icon: Bell, color: '#059669' },
          { label: 'Email Integration', status: 'CONNECTED', sub: 'SMTP & automated invoice alerts', icon: Mail, color: '#4F46E5' },
          { label: 'SMS / WhatsApp Gateway', status: 'CONFIGURED', sub: 'Trial expiry & OTP dispatch', icon: MessageSquare, color: '#0284C7' },
        ].map((ch, i) => {
          const Icon = ch.icon;
          return (
            <div key={i} style={{ ...saCardStyle, padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>{ch.label}</span>
                  <span style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                    {ch.status}
                  </span>
                </div>
                <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '4px' }}>{ch.sub}</div>
              </div>
              <div style={{ padding: '10px', borderRadius: '10px', background: `${ch.color}15`, color: ch.color }}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {tab === 'TEMPLATES' ? (
        <div style={saCardStyle}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', fontWeight: 700, fontSize: '16px' }}>
            Notification Templates
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                  <th style={{ padding: '12px' }}>Code</th>
                  <th style={{ padding: '12px' }}>Channel</th>
                  <th style={{ padding: '12px' }}>Subject</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {templates.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>No templates found.</td></tr>
                ) : templates.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px', fontWeight: 700 }}>{t.templateCode}</td>
                    <td style={{ padding: '12px' }}>{t.channel}</td>
                    <td style={{ padding: '12px' }}>{t.subject}</td>
                    <td style={{ padding: '12px' }}><SaStatusBadge status={t.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                    <td style={{ padding: '12px' }}>
                      <button type="button" onClick={() => { setEditTpl(t); setTplForm({ subject: t.subject || '', body: t.body || '', active: Boolean(t.active) }); }} style={{ ...saSecondaryBtn, padding: '5px 10px', fontSize: '13px' }}>
                        <Edit2 size={14} /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* 6 Category Pills with Live Unread/Category Badge Counters */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {CATEGORIES.map((c) => {
              const active = category === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 14px',
                    borderRadius: '999px',
                    border: active ? '1px solid #4F46E5' : '1px solid #E2E8F0',
                    background: active ? '#4F46E5' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#334155',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span>{c.label}</span>
                  <span
                    style={{
                      padding: '1px 7px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      background: active ? 'rgba(255,255,255,0.22)' : '#EEF2FF',
                      color: active ? '#FFFFFF' : '#4338CA',
                    }}
                  >
                    {badgeCounts[c.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ ...saCardStyle, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#475569', fontSize: '13px' }}>
                    <th style={{ padding: '12px' }}>Alert</th>
                    <th style={{ padding: '12px' }}>Business</th>
                    <th style={{ padding: '12px' }}>Channel</th>
                    <th style={{ padding: '12px' }}>Status</th>
                    <th style={{ padding: '12px' }}>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5} style={{ padding: '28px', textAlign: 'center', color: '#64748B' }}>Loading notifications...</td></tr>
                  ) : filteredItems.length === 0 ? (
                    <tr><td colSpan={5} style={{ padding: '28px', textAlign: 'center', color: '#64748B' }}>No notifications in this category.</td></tr>
                  ) : filteredItems.map((n) => (
                    <tr key={n.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <CheckCircle2 size={14} color="#4F46E5" /> {n.title || 'System Notification'}
                        </div>
                        <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>{n.message}</div>
                      </td>
                      <td style={{ padding: '12px' }}>{n.businessName || 'All Tenants'}</td>
                      <td style={{ padding: '12px' }}>{n.channel || 'IN_APP'}</td>
                      <td style={{ padding: '12px' }}><SaStatusBadge status={n.status || 'SENT'} /></td>
                      <td style={{ padding: '12px', color: '#64748B', fontSize: '13px' }}>{n.createdAt ? new Date(n.createdAt).toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <SaPagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
          </div>
        </>
      )}

      {/* Broadcast Modal */}
      <SaModal open={broadcastOpen} title="Broadcast Platform Notification" onClose={() => setBroadcastOpen(false)} maxWidth="480px">
        <form onSubmit={handleBroadcast}>
          <div style={{ display: 'grid', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Target Business (optional)</label>
              <select value={broadcastForm.businessId} onChange={(e) => setBroadcastForm({ ...broadcastForm, businessId: e.target.value })} style={saInputStyle}>
                <option value="">All Active Businesses</option>
                {businesses.map((b) => <option key={b.id} value={b.id}>{b.businessName}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Channel</label>
              <select value={broadcastForm.channel} onChange={(e) => setBroadcastForm({ ...broadcastForm, channel: e.target.value })} style={saInputStyle}>
                <option value="IN_APP">In-App Live Alert</option>
                <option value="EMAIL">Email</option>
                <option value="SMS">SMS / WhatsApp</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Title *</label>
              <input required value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} style={saInputStyle} placeholder="Scheduled Maintenance / Announcement" />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Message *</label>
              <textarea required rows={3} value={broadcastForm.message} onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })} style={saInputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setBroadcastOpen(false)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" style={saPrimaryBtn}>Send Broadcast</button>
          </div>
        </form>
      </SaModal>

      {/* Edit Template Modal */}
      <SaModal open={Boolean(editTpl)} title={`Edit Template: ${editTpl?.templateCode || ''}`} onClose={() => setEditTpl(null)} maxWidth="500px">
        <form onSubmit={handleSaveTemplate}>
          <div style={{ display: 'grid', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Subject</label>
              <input required value={tplForm.subject} onChange={(e) => setTplForm({ ...tplForm, subject: e.target.value })} style={saInputStyle} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Body</label>
              <textarea required rows={4} value={tplForm.body} onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })} style={saInputStyle} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
              <input type="checkbox" checked={tplForm.active} onChange={(e) => setTplForm({ ...tplForm, active: e.target.checked })} style={{ width: '16px', height: '16px', accentColor: '#4F46E5' }} />
              Template Active
            </label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setEditTpl(null)} style={saSecondaryBtn}>Cancel</button>
            <button type="submit" style={saPrimaryBtn}>Save Template</button>
          </div>
        </form>
      </SaModal>
    </div>
  );
};

import React from 'react';
import { X } from 'lucide-react';

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  ACTIVE: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  TRIAL: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  SUCCESS: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  PAID: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  RESOLVED: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  SENT: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  PENDING: { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' },
  IN_PROGRESS: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  WAITING_FOR_CUSTOMER: { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' },
  SUSPENDED: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
  FAILED: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
  EXPIRED: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
  CRITICAL: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
  HIGH: { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
  INACTIVE: { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  CANCELLED: { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  ARCHIVED: { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  CLOSED: { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  REFUNDED: { bg: '#F5F3FF', text: '#6D28D9', border: '#DDD6FE' },
  PARTIALLY_REFUNDED: { bg: '#F5F3FF', text: '#6D28D9', border: '#DDD6FE' },
};

export const SaStatusBadge: React.FC<{ status?: string | null }> = ({ status }) => {
  const key = (status || 'UNKNOWN').toUpperCase();
  const c = STATUS_COLORS[key] || { bg: '#F1F5F9', text: '#334155', border: '#CBD5E1' };
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 11px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 700,
        letterSpacing: '0.025em',
        lineHeight: 1.25,
        background: c.bg,
        color: c.text,
        border: `1px solid ${c.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: '6px', height: '6px', borderRadius: '999px', background: c.text, flexShrink: 0 }} />
      {key.replace(/_/g, ' ')}
    </span>
  );
};

export const SaPagination: React.FC<{
  page: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (nextPage: number) => void;
}> = ({ page, totalPages, totalElements, onPageChange }) => {
  if (totalElements === 0) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '14px 18px', borderTop: '1px solid #E2E8F0', fontSize: '14.5px', color: '#334155' }}>
      <span>
        Page <strong>{page + 1}</strong> of <strong>{Math.max(1, totalPages)}</strong> ({totalElements} records)
      </span>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
          style={{ padding: '8px 15px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff', fontSize: '14px', fontWeight: 600, color: '#1E293B', cursor: page <= 0 ? 'not-allowed' : 'pointer', opacity: page <= 0 ? 0.5 : 1 }}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
          style={{ padding: '8px 15px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff', fontSize: '14px', fontWeight: 600, color: '#1E293B', cursor: page + 1 >= totalPages ? 'not-allowed' : 'pointer', opacity: page + 1 >= totalPages ? 0.5 : 1 }}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export const SaModal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, title, onClose, maxWidth = '640px', children }) => {
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.52)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 100 }}>
      <div style={{ width: '100%', maxWidth, maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: '18px', border: '1px solid #E2E8F0', boxShadow: '0 24px 56px -8px rgba(15, 23, 42, 0.28)', fontSize: '15px', color: '#0F172A' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0F172A' }}>{title}</h3>
          <button type="button" onClick={onClose} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', cursor: 'pointer', color: '#475569', display: 'flex', alignItems: 'center', padding: '5px' }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
      </div>
    </div>
  );
};

export const saInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 13px',
  borderRadius: '10px',
  border: '1px solid #CBD5E1',
  fontSize: '14.5px',
  lineHeight: 1.4,
  minHeight: '40px',
  boxSizing: 'border-box',
  background: '#FFFFFF',
  color: '#0F172A',
  boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
};

export const saCardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: '16px',
  border: '1px solid rgba(226, 232, 240, 0.9)',
  boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05), 0 1px 3px rgba(15, 23, 42, 0.04)',
  transition: 'box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease',
};

export const saPrimaryBtn: React.CSSProperties = {
  padding: '10px 18px',
  borderRadius: '10px',
  border: 'none',
  background: 'linear-gradient(135deg, #4F46E5, #2563EB)',
  color: '#FFFFFF',
  fontSize: '14px',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '7px',
  whiteSpace: 'nowrap',
  boxShadow: '0 2px 8px rgba(79, 70, 229, 0.25)',
};

export const saSecondaryBtn: React.CSSProperties = {
  padding: '9px 15px',
  borderRadius: '10px',
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#1E293B',
  fontSize: '14px',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  whiteSpace: 'nowrap',
  boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
};

export const SaConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <SaModal open={open} title={title} onClose={onCancel} maxWidth="430px">
      <p style={{ margin: '0 0 20px', fontSize: '14.5px', lineHeight: 1.55, color: '#334155' }}>
        {message}
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
        <button type="button" onClick={onCancel} disabled={busy} style={saSecondaryBtn}>
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          style={{
            ...saPrimaryBtn,
            background: danger ? '#DC2626' : 'linear-gradient(135deg, #4F46E5, #2563EB)',
            opacity: busy ? 0.7 : 1,
          }}
        >
          {busy ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </SaModal>
  );
};

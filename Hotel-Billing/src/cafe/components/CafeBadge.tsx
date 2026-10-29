import React from 'react';
import { Tag, Banknote, QrCode, CreditCard, Wallet, Building2, FileText, ReceiptIndianRupee, CheckCircle, Clock } from 'lucide-react';

export type CafeBadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'error'
  | 'info'
  | 'purple'
  | 'neutral'
  | 'gold'
  | 'blue';

export interface CafeBadgeProps {
  children?: React.ReactNode;
  label?: React.ReactNode;
  variant?: CafeBadgeVariant;
  size?: 'sm' | 'md';
  pill?: boolean;
  dot?: boolean;
  icon?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const BADGE_STYLES: Record<CafeBadgeVariant, { bg: string; text: string; border: string; dot: string }> = {
  success: {
    bg: '#EAF5EE',
    text: '#218653',
    border: '#C6E7D3',
    dot: '#218653',
  },
  warning: {
    bg: '#FDF6EA',
    text: '#9B620C',
    border: '#F3DCB4',
    dot: '#9B620C',
  },
  danger: {
    bg: '#FDF0F0',
    text: '#C74646',
    border: '#F8C8C8',
    dot: '#C74646',
  },
  error: {
    bg: '#FDF0F0',
    text: '#C74646',
    border: '#F8C8C8',
    dot: '#C74646',
  },
  info: {
    bg: '#FAF0E4',
    text: '#8C5B3D',
    border: '#E8CFB8',
    dot: '#8C5B3D',
  },
  blue: {
    bg: 'var(--cafe-primary-subtle, #FAF0E4)',
    text: 'var(--cafe-primary, #C18553)',
    border: 'var(--cafe-primary-border, #E8CFB8)',
    dot: 'var(--cafe-primary, #C18553)',
  },
  purple: {
    bg: '#F3E8FF',
    text: '#6B21A8',
    border: '#E9D5FF',
    dot: '#7E22CE',
  },
  neutral: {
    bg: '#F1F1EF',
    text: '#5A5A58',
    border: '#E3E2E0',
    dot: '#787774',
  },
  gold: {
    bg: '#FAF3E8',
    text: '#B45309',
    border: '#FDE68A',
    dot: '#D97706',
  },
};

export const CafeBadge: React.FC<CafeBadgeProps> = ({
  children,
  label,
  variant = 'neutral',
  size = 'md',
  pill = true,
  dot = false,
  icon,
  className = '',
  style,
}) => {
  const v = BADGE_STYLES[variant] || BADGE_STYLES.neutral;
  const content = children !== undefined ? children : label;

  const isSmall = size === 'sm';

  return (
    <span
      className={`cafe-badge cafe-badge--${variant} ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? '4px' : '5px',
        padding: isSmall ? '2px 8px' : '3px 10px',
        borderRadius: pill ? '9999px' : '6px',
        fontSize: isSmall ? '0.72rem' : '0.78rem',
        fontWeight: 650,
        backgroundColor: v.bg,
        color: v.text,
        border: `1px solid ${v.border}`,
        whiteSpace: 'nowrap',
        lineHeight: 1.25,
        userSelect: 'none',
        ...style,
      }}
    >
      {dot && (
        <span
          style={{
            width: isSmall ? '5px' : '6px',
            height: isSmall ? '5px' : '6px',
            borderRadius: '50%',
            backgroundColor: v.dot,
            flexShrink: 0,
          }}
        />
      )}
      {icon && <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>{icon}</span>}
      <span>{content}</span>
    </span>
  );
};

/**
 * Returns pre-configured badge props for a given payment method string (e.g. CASH, UPI, CARD, WALLET, DUE)
 */
export const getPaymentMethodBadgeConfig = (
  method: string
): { variant: CafeBadgeVariant; icon: React.ReactNode; label: string } => {
  const m = (method || '').toUpperCase();
  if (m.includes('CASH')) {
    return { variant: 'success', icon: <Banknote size={13} />, label: method || 'Cash' };
  }
  if (m.includes('UPI') || m.includes('QR')) {
    return { variant: 'purple', icon: <QrCode size={13} />, label: method || 'UPI' };
  }
  if (m.includes('CARD') || m.includes('POS')) {
    return { variant: 'blue', icon: <CreditCard size={13} />, label: method || 'Card' };
  }
  if (m.includes('WALLET')) {
    return { variant: 'gold', icon: <Wallet size={13} />, label: method || 'Wallet' };
  }
  if (m.includes('BANK')) {
    return { variant: 'info', icon: <Building2 size={13} />, label: method || 'Bank Transfer' };
  }
  if (m.includes('DUE') || m.includes('CREDIT')) {
    return { variant: 'danger', icon: <FileText size={13} />, label: method || 'Due / Credit' };
  }
  if (m.includes('CHEQUE')) {
    return { variant: 'neutral', icon: <ReceiptIndianRupee size={13} />, label: method || 'Cheque' };
  }
  return { variant: 'neutral', icon: <Tag size={13} />, label: method || 'Payment' };
};

/**
 * Returns pre-configured badge props for a given table or order status
 */
export const getStatusBadgeVariant = (status: string): CafeBadgeVariant => {
  const s = (status || '').toUpperCase();
  if (['AVAILABLE', 'SUCCESS', 'PAID', 'SERVED', 'APPROVED', 'COMPLETED', 'ACTIVE', 'IN_STOCK', 'YES'].some((k) => s.includes(k))) {
    return 'success';
  }
  if (['OCCUPIED', 'PREPARING', 'COOKING', 'PARTIAL', 'PENDING', 'WARNING'].some((k) => s.includes(k))) {
    return 'warning';
  }
  if (['BILLED', 'CANCELLED', 'FAILED', 'OVERDUE', 'UNPAID', 'DUE', 'OUT_OF_STOCK', 'OUT_OF_SERVICE', 'REJECTED'].some((k) => s.includes(k))) {
    return 'danger';
  }
  if (['CLEANING', 'TAKEAWAY', 'INFO'].some((k) => s.includes(k))) {
    return 'info';
  }
  if (['RESERVED', 'DELIVERY', 'VIP'].some((k) => s.includes(k))) {
    return 'purple';
  }
  return 'neutral';
};

export default CafeBadge;

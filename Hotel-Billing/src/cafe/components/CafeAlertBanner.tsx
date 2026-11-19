import React from 'react';
import { useCafeLanguage } from '../useCafeLanguage';
import { AlertTriangle, AlertCircle, Info, CheckCircle2, RefreshCw, X } from 'lucide-react';

export type CafeAlertVariant = 'error' | 'warning' | 'info' | 'success';

export interface CafeAlertBannerProps {
  variant?: CafeAlertVariant;
  title?: string;
  message: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  isRetrying?: boolean;
  onDismiss?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

const VARIANT_CONFIG: Record<
  CafeAlertVariant,
  { bg: string; border: string; text: string; iconColor: string; defaultIcon: typeof AlertTriangle }
> = {
  error: {
    bg: '#FEF2F2',
    border: '#FECACA',
    text: '#991B1B',
    iconColor: '#DC2626',
    defaultIcon: AlertTriangle,
  },
  warning: {
    bg: '#FFFBEB',
    border: '#FDE68A',
    text: '#92400E',
    iconColor: '#D97706',
    defaultIcon: AlertCircle,
  },
  info: {
    bg: '#FAF0E4',
    border: '#E8CFB8',
    text: '#8C5B3D',
    iconColor: '#C18553',
    defaultIcon: Info,
  },
  success: {
    bg: '#ECFDF5',
    border: '#A7F3D0',
    text: '#065F46',
    iconColor: '#059669',
    defaultIcon: CheckCircle2,
  },
};

export const CafeAlertBanner: React.FC<CafeAlertBannerProps> = ({
  variant = 'error',
  title,
  message,
  icon,
  action,
  onRetry,
  retryLabel = 'Retry Connection',
  isRetrying = false,
  onDismiss,
  className = '',
  style,
}) => {
  const { tr } = useCafeLanguage();
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.error;
  const IconComponent = cfg.defaultIcon;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`cafe-alert-banner cafe-alert-banner--${variant} ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '12px 18px',
        backgroundColor: cfg.bg,
        border: `1px solid ${cfg.border}`,
        borderRadius: '10px',
        color: cfg.text,
        fontSize: '0.86rem',
        boxSizing: 'border-box',
        width: '100%',
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 auto' }}>
        <div style={{ flexShrink: 0, display: 'inline-flex', color: cfg.iconColor }}>
          {icon || <IconComponent size={18} />}
        </div>
        <div style={{ minWidth: 0 }}>
          {title && <strong style={{ marginRight: '6px' }}>{tr(title)}:</strong>}
          <span>{typeof message === 'string' ? tr(message) : message}</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {action}

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className="btn btn-sm btn-outline"
            style={{
              height: '32px',
              padding: '0 12px',
              borderRadius: '6px',
              fontSize: '0.78rem',
              fontWeight: 650,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#FFFFFF',
              borderColor: cfg.border,
              color: cfg.text,
              cursor: isRetrying ? 'not-allowed' : 'pointer',
              opacity: isRetrying ? 0.7 : 1,
            }}
          >
            <RefreshCw size={13} className={isRetrying ? 'animate-spin' : ''} />
            <span>{isRetrying ? 'Retrying...' : retryLabel}</span>
          </button>
        )}

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss alert"
            style={{
              background: 'none',
              border: 'none',
              color: cfg.text,
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: 0.8,
            }}
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
};

export default CafeAlertBanner;

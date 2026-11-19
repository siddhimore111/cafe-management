import React from 'react';
import { Inbox } from 'lucide-react';
import { useCafeLanguage } from '../useCafeLanguage';

export interface CafeEmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const CafeEmptyState: React.FC<CafeEmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  compact = false,
  className = '',
  style,
}) => {
  const { tr } = useCafeLanguage();
  return (
    <div
      className={`cafe-empty-state ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: compact ? '32px 16px' : '52px 24px',
        backgroundColor: 'var(--apple-surface, #FFFFFF)',
        borderRadius: '12px',
        border: '1px dashed var(--apple-border, #EEDFCF)',
        boxSizing: 'border-box',
        width: '100%',
        ...style,
      }}
    >
      <div
        style={{
          width: compact ? '40px' : '52px',
          height: compact ? '40px' : '52px',
          borderRadius: '50%',
          backgroundColor: 'var(--cafe-primary-subtle, #FAF0E4)',
          border: '1px solid var(--cafe-primary-border, #E8CFB8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--cafe-primary, #C18553)',
          marginBottom: compact ? '10px' : '14px',
          flexShrink: 0,
        }}
      >
        {icon || <Inbox size={compact ? 20 : 26} />}
      </div>

      <h3
        style={{
          fontSize: compact ? '0.95rem' : '1.1rem',
          fontWeight: 750,
          color: 'var(--apple-text-primary, #332218)',
          margin: '0 0 6px 0',
          letterSpacing: '-0.01em',
        }}
      >
        {tr(title)}
      </h3>

      {description && (
        <p
          style={{
            fontSize: '0.84rem',
            color: 'var(--apple-text-secondary, #7B6252)',
            maxWidth: '420px',
            margin: '0 0 16px 0',
            lineHeight: 1.45,
          }}
        >
          {tr(description)}
        </p>
      )}

      {action && (
        <div style={{ marginTop: description ? 0 : '8px' }}>
          {action}
        </div>
      )}
    </div>
  );
};

export default CafeEmptyState;

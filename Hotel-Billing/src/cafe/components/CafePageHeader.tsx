import React from 'react';
import { useCafeLanguage } from '../useCafeLanguage';

export interface CafePageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const CafePageHeader: React.FC<CafePageHeaderProps> = ({
  title,
  subtitle,
  eyebrow,
  badge,
  actions,
  className = '',
  style,
}) => {
  const { tr } = useCafeLanguage();
  return (
    <div
      className={`cafe-page-header ${className}`}
      style={{
        position: 'relative',
        zIndex: 50,
        overflow: 'visible',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        padding: '16px 20px',
        backgroundColor: 'var(--apple-surface, #FFFFFF)',
        borderRadius: '12px',
        border: '1px solid var(--apple-border, #EEDFCF)',
        boxShadow: 'var(--apple-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.03))',
        boxSizing: 'border-box',
        width: '100%',
        ...style,
      }}
    >
      <div style={{ minWidth: 0, flex: '1 1 auto' }}>
        {eyebrow && (
          <p
            style={{
              fontSize: '0.6875rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--apple-text-tertiary, #9E8575)',
              margin: '0 0 4px 0',
            }}
          >
            {tr(eyebrow)}
          </p>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 800,
              color: 'var(--apple-text-primary, #332218)',
              margin: 0,
              letterSpacing: '-0.02em',
              lineHeight: 1.25,
            }}
          >
            {typeof title === 'string' ? tr(title) : title}
          </h1>
          {badge && <div style={{ display: 'inline-flex', alignItems: 'center' }}>{badge}</div>}
        </div>
        {subtitle && (
          <p
            style={{
              fontSize: '0.84rem',
              color: 'var(--apple-text-secondary, #7B6252)',
              margin: '4px 0 0 0',
              lineHeight: 1.4,
            }}
          >
            {typeof subtitle === 'string' ? tr(subtitle) : subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div
          style={{
            position: 'relative',
            zIndex: 60,
            overflow: 'visible',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          {actions}
        </div>
      )}
    </div>
  );
};

export default CafePageHeader;

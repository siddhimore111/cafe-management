import React from 'react';

export interface CafeCardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  padding?: string | number;
  className?: string;
  style?: React.CSSProperties;
}

export const CafeCard: React.FC<CafeCardProps> = ({
  title,
  subtitle,
  headerRight,
  children,
  footer,
  padding = '18px 20px',
  className = '',
  style,
}) => {
  const hasHeader = Boolean(title || subtitle || headerRight);

  return (
    <section
      className={`cafe-card ${className}`}
      style={{
        backgroundColor: 'var(--apple-surface, #FFFFFF)',
        border: '1px solid var(--apple-border, #E9E9E7)',
        borderRadius: '12px',
        boxShadow: 'var(--apple-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.03))',
        boxSizing: 'border-box',
        overflow: 'hidden',
        width: '100%',
        ...style,
      }}
    >
      {hasHeader && (
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '14px 20px',
            borderBottom: '1px solid var(--apple-border, #E9E9E7)',
            backgroundColor: 'var(--apple-surface-secondary, #FAF9F8)',
          }}
        >
          <div>
            {title && (
              <h2
                style={{
                  fontSize: '0.98rem',
                  fontWeight: 750,
                  color: 'var(--apple-text-primary, #37352F)',
                  margin: 0,
                  letterSpacing: '-0.01em',
                }}
              >
                {title}
              </h2>
            )}
            {subtitle && (
              <p
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--apple-text-secondary, #787774)',
                  margin: '3px 0 0 0',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          {headerRight && <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>{headerRight}</div>}
        </header>
      )}

      <div style={{ padding: padding }}>{children}</div>

      {footer && (
        <footer
          style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--apple-border, #E9E9E7)',
            backgroundColor: 'var(--apple-surface-secondary, #FAF9F8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {footer}
        </footer>
      )}
    </section>
  );
};

export default CafeCard;

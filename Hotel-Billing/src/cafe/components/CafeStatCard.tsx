import React from 'react';
import { useCafeLanguage } from '../useCafeLanguage';

export type CafeStatVariant = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'teal' | 'neutral';

export interface CafeStatCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  icon?: React.ReactNode;
  variant?: CafeStatVariant;
  footer?: React.ReactNode;
  badge?: React.ReactNode;
  indicatorColor?: string;
  interactive?: boolean;
  onClick?: () => void;
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}

const VARIANT_COLORS: Record<
  CafeStatVariant,
  { bg: string; text: string; border: string; iconBg: string; iconColor: string }
> = {
  blue: {
    bg: '#FFFFFF',
    text: 'var(--apple-text-primary, #332218)',
    border: 'var(--apple-border, #EEDFCF)',
    iconBg: 'var(--cafe-primary-subtle, #FAF0E4)',
    iconColor: 'var(--cafe-primary, #C18553)',
  },
  green: {
    bg: '#FFFFFF',
    text: 'var(--apple-text-primary, #332218)',
    border: 'var(--apple-border, #EEDFCF)',
    iconBg: '#EDF3EC',
    iconColor: '#2A6836',
  },
  amber: {
    bg: '#FFFFFF',
    text: 'var(--apple-text-primary, #332218)',
    border: 'var(--apple-border, #EEDFCF)',
    iconBg: '#FAF0E4',
    iconColor: '#C18553',
  },
  red: {
    bg: '#FFFFFF',
    text: 'var(--apple-text-primary, #332218)',
    border: 'var(--apple-border, #EEDFCF)',
    iconBg: '#FFEAE7',
    iconColor: '#C43827',
  },
  purple: {
    bg: '#FFFFFF',
    text: 'var(--apple-text-primary, #332218)',
    border: 'var(--apple-border, #EEDFCF)',
    iconBg: '#F5ECE3',
    iconColor: '#8C5B3D',
  },
  teal: {
    bg: '#FFFFFF',
    text: 'var(--apple-text-primary, #332218)',
    border: 'var(--apple-border, #EEDFCF)',
    iconBg: '#F0FDFA',
    iconColor: '#0F766E',
  },
  neutral: {
    bg: '#FFFFFF',
    text: 'var(--apple-text-primary, #332218)',
    border: 'var(--apple-border, #EEDFCF)',
    iconBg: 'var(--apple-surface-secondary, #FDF9F3)',
    iconColor: 'var(--apple-text-secondary, #7B6252)',
  },
};

export const CafeStatCard: React.FC<CafeStatCardProps> = ({
  label,
  value,
  subtext,
  icon,
  variant = 'blue',
  footer,
  badge,
  indicatorColor,
  interactive = false,
  onClick,
  title,
  className = '',
  style,
}) => {
  const { tr } = useCafeLanguage();
  const v = VARIANT_COLORS[variant] || VARIANT_COLORS.blue;
  const isClickable = interactive || Boolean(onClick);

  return (
    <div
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick?.();
        }
      }}
      title={title}
      className={`cafe-stat-card ${isClickable ? 'cafe-stat-card--interactive' : ''} ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '16px 18px',
        borderRadius: '12px',
        border: `1px solid ${v.border}`,
        backgroundColor: v.bg,
        boxShadow: 'var(--apple-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.03))',
        boxSizing: 'border-box',
        cursor: isClickable ? 'pointer' : 'default',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
        userSelect: isClickable ? 'none' : 'auto',
        ...style,
      }}
      onMouseEnter={(e) => {
        if (isClickable) {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 6px 18px rgba(0, 0, 0, 0.07)';
        }
      }}
      onMouseLeave={(e) => {
        if (isClickable) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'var(--apple-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.03))';
        }
      }}
    >
      <div>
        {/* Top row: Label & Icon/Badge */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px',
            gap: '8px',
          }}
        >
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 650,
              color: 'var(--apple-text-secondary, #7B6252)',
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
            }}
          >
            {tr(label)}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {indicatorColor && (
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: indicatorColor,
                  display: 'inline-block',
                }}
              />
            )}
            {badge && <div>{badge}</div>}
            {icon && (
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: v.iconBg,
                  color: v.iconColor,
                  flexShrink: 0,
                }}
              >
                {icon}
              </div>
            )}
          </div>
        </div>

        {/* Primary Value */}
        <div
          style={{
            fontSize: '1.55rem',
            fontWeight: 800,
            color: v.text,
            letterSpacing: '-0.02em',
            lineHeight: 1.2,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {value}
        </div>

        {/* Optional Subtext */}
        {subtext && (
          <div
            style={{
              fontSize: '0.76rem',
              color: 'var(--apple-text-tertiary, #9E8575)',
              marginTop: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            {typeof subtext === 'string' ? tr(subtext) : subtext}
          </div>
        )}
      </div>

      {/* Optional Footer */}
      {footer && (
        <div
          style={{
            marginTop: '12px',
            paddingTop: '8px',
            borderTop: '1px solid var(--apple-border-subtle, rgba(0, 0, 0, 0.05))',
            fontSize: '0.75rem',
            color: 'var(--apple-text-secondary, #7B6252)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
};

export interface CafeStatGridProps {
  children: React.ReactNode;
  minWidth?: number | string;
  columns?: number;
  gap?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

export const CafeStatGrid: React.FC<CafeStatGridProps> = ({
  children,
  minWidth = '220px',
  columns,
  gap = '14px',
  className = '',
  style,
}) => {
  const gridTemplate = columns
    ? `repeat(${columns}, 1fr)`
    : `repeat(auto-fit, minmax(min(100%, ${typeof minWidth === 'number' ? `${minWidth}px` : minWidth}), 1fr))`;

  return (
    <div
      className={`cafe-stat-grid ${className}`}
      style={{
        display: 'grid',
        gridTemplateColumns: gridTemplate,
        gap: typeof gap === 'number' ? `${gap}px` : gap,
        width: '100%',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export default CafeStatCard;

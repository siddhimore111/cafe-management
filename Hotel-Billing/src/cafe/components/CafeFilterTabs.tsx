import React from 'react';

export interface CafeFilterTabItem {
  id: string;
  label: React.ReactNode;
  count?: number;
  icon?: React.ReactNode;
}

export interface CafeFilterTabsProps {
  tabs: CafeFilterTabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
  variant?: 'pills' | 'segmented';
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

export const CafeFilterTabs: React.FC<CafeFilterTabsProps> = ({
  tabs,
  activeTab,
  onChange,
  size = 'md',
  variant = 'pills',
  className = '',
  style,
  ariaLabel = 'Filter options',
}) => {
  const isSmall = size === 'sm';

  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`cafe-filter-segmented ${className}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          backgroundColor: 'var(--apple-surface-secondary, #F1F1EF)',
          padding: '3px',
          borderRadius: '8px',
          gap: '2px',
          ...style,
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: isSmall ? '4px 10px' : '6px 14px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: isActive ? 'var(--apple-surface, #FFFFFF)' : 'transparent',
                color: isActive ? 'var(--apple-text-primary, #37352F)' : 'var(--apple-text-secondary, #787774)',
                fontSize: isSmall ? '0.78rem' : '0.84rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                boxShadow: isActive ? '0 1px 2px rgba(0, 0, 0, 0.06)' : 'none',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.icon && <span style={{ display: 'inline-flex' }}>{tab.icon}</span>}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '1px 6px',
                    borderRadius: '9999px',
                    backgroundColor: isActive ? 'var(--cafe-primary-subtle, #EBF1FA)' : 'rgba(0, 0, 0, 0.06)',
                    color: isActive ? 'var(--cafe-primary, #3366CC)' : 'var(--apple-text-secondary, #787774)',
                    fontWeight: 650,
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Default 'pills' variant
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`cafe-filter-tabs ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: isSmall ? '6px' : '8px',
        ...style,
      }}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: isSmall ? '4px 12px' : '6px 14px',
              borderRadius: '8px',
              border: `1px solid ${isActive ? 'var(--cafe-primary, #3366CC)' : 'var(--apple-border, #E9E9E7)'}`,
              backgroundColor: isActive ? 'var(--cafe-primary, #3366CC)' : 'var(--apple-surface, #FFFFFF)',
              color: isActive ? '#FFFFFF' : 'var(--apple-text-primary, #37352F)',
              fontSize: isSmall ? '0.78rem' : '0.84rem',
              fontWeight: isActive ? 700 : 500,
              cursor: 'pointer',
              boxShadow: isActive ? '0 1px 3px rgba(51, 102, 204, 0.25)' : 'none',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            {tab.icon && (
              <span style={{ display: 'inline-flex', color: isActive ? '#FFFFFF' : 'currentColor' }}>
                {tab.icon}
              </span>
            )}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                style={{
                  fontSize: '0.72rem',
                  padding: '1px 6px',
                  borderRadius: '9999px',
                  backgroundColor: isActive ? 'rgba(255, 255, 255, 0.25)' : 'var(--apple-surface-secondary, #FAF9F8)',
                  color: isActive ? '#FFFFFF' : 'var(--apple-text-secondary, #787774)',
                  fontWeight: 700,
                }}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default CafeFilterTabs;

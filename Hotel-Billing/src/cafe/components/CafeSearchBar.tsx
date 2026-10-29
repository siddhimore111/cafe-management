import React from 'react';
import { Search, X } from 'lucide-react';

export interface CafeSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  width?: string | number;
  maxWidth?: string | number;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

export const CafeSearchBar: React.FC<CafeSearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  onClear,
  width = '100%',
  maxWidth = '360px',
  disabled = false,
  autoFocus = false,
  className = '',
  style,
  ariaLabel = 'Search records',
}) => {
  const handleClear = () => {
    if (onClear) {
      onClear();
    } else {
      onChange('');
    }
  };

  return (
    <div
      className={`cafe-search-bar-wrapper ${className}`}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        width: width,
        maxWidth: maxWidth,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <Search
        size={15}
        style={{
          position: 'absolute',
          left: '12px',
          color: 'var(--apple-text-tertiary, #9E8575)',
          pointerEvents: 'none',
        }}
      />

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          height: '36px',
          paddingLeft: '36px',
          paddingRight: value ? '32px' : '12px',
          fontSize: '0.86rem',
          borderRadius: '8px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          backgroundColor: 'var(--apple-surface-secondary, #FDF9F3)',
          color: 'var(--apple-text-primary, #332218)',
          outline: 'none',
          transition: 'all 0.15s ease',
          fontFamily: 'inherit',
        }}
        onFocus={(e) => {
          e.target.style.backgroundColor = '#FFFFFF';
          e.target.style.borderColor = 'var(--cafe-primary, #C18553)';
          e.target.style.boxShadow = '0 0 0 2px var(--cafe-primary-ring, rgba(51, 102, 204, 0.2))';
        }}
        onBlur={(e) => {
          e.target.style.backgroundColor = 'var(--apple-surface-secondary, #FDF9F3)';
          e.target.style.borderColor = 'var(--apple-border, #EEDFCF)';
          e.target.style.boxShadow = 'none';
        }}
      />

      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          style={{
            position: 'absolute',
            right: '8px',
            background: 'none',
            border: 'none',
            color: 'var(--apple-text-tertiary, #9E8575)',
            cursor: 'pointer',
            padding: '4px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            transition: 'color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--apple-text-primary, #332218)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--apple-text-tertiary, #9E8575)')}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};

export default CafeSearchBar;

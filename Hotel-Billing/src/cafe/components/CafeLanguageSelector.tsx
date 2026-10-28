import React, { useState, useRef, useEffect } from 'react';
import { useCafeLanguage, CafeLanguage } from '../useCafeLanguage';
import { Globe, Check, ChevronDown } from 'lucide-react';

interface CafeLanguageSelectorProps {
  variant?: 'pill' | 'compact' | 'segmented';
  className?: string;
  style?: React.CSSProperties;
}

const LANGUAGES: { id: CafeLanguage; label: string; nativeName: string; flag: string }[] = [
  { id: 'English', label: 'English', nativeName: 'English (US)', flag: '🇬🇧' },
  { id: 'Hindi', label: 'हिन्दी', nativeName: 'हिन्दी (Hindi)', flag: '🇮🇳' },
  { id: 'Marathi', label: 'मराठी', nativeName: 'मराठी (Marathi)', flag: '🚩' },
];

export const CafeLanguageSelector: React.FC<CafeLanguageSelectorProps> = ({
  variant = 'pill',
  className = '',
  style,
}) => {
  const { language, changeLanguage } = useCafeLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const currentLangObj = LANGUAGES.find((l) => l.id === language) || LANGUAGES[0];

  if (variant === 'segmented') {
    return (
      <div
        className={`cafe-lang-segmented ${className}`}
        style={{
          display: 'inline-flex',
          background: '#F1F5F9',
          padding: '3px',
          borderRadius: '999px',
          border: '1px solid #E2E8F0',
          gap: '2px',
          ...style,
        }}
      >
        {LANGUAGES.map((lang) => {
          const isActive = language === lang.id;
          return (
            <button
              key={lang.id}
              type="button"
              onClick={() => changeLanguage(lang.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 10px',
                borderRadius: '999px',
                border: 'none',
                background: isActive ? '#FFFFFF' : 'transparent',
                color: isActive ? '#0F172A' : '#64748B',
                fontWeight: isActive ? 750 : 600,
                fontSize: '0.78rem',
                cursor: 'pointer',
                boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
              title={`Switch language to ${lang.label}`}
            >
              <span style={{ fontSize: '0.9rem' }}>{lang.flag}</span>
              <span>{lang.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`cafe-lang-selector ${className}`}
      style={{ position: 'relative', display: 'inline-block', ...style }}
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: variant === 'compact' ? '4px 8px' : '6px 12px',
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '8px',
          fontSize: '0.82rem',
          fontWeight: 700,
          color: '#334155',
          cursor: 'pointer',
          boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          transition: 'all 0.15s ease',
        }}
        title="Change application interface language"
      >
        <Globe size={14} color="#3B82F6" />
        <span style={{ fontSize: '0.92rem' }}>{currentLangObj.flag}</span>
        <span>{currentLangObj.label}</span>
        <ChevronDown size={12} color="#94A3B8" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            padding: '6px',
            minWidth: '180px',
            zIndex: 1050,
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          <div
            style={{
              padding: '6px 8px',
              fontSize: '0.68rem',
              fontWeight: 800,
              color: '#94A3B8',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
              borderBottom: '1px solid #F1F5F9',
              marginBottom: '4px',
            }}
          >
            Interface Language
          </div>

          {LANGUAGES.map((lang) => {
            const isSelected = language === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => {
                  changeLanguage(lang.id);
                  setIsOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: isSelected ? '#EFF6FF' : 'transparent',
                  color: isSelected ? '#1D4ED8' : '#334155',
                  fontSize: '0.82rem',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.1s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.05rem' }}>{lang.flag}</span>
                  <div>
                    <div style={{ fontWeight: 700 }}>{lang.label}</div>
                    <div style={{ fontSize: '0.70rem', color: '#64748B' }}>{lang.nativeName}</div>
                  </div>
                </div>
                {isSelected && <Check size={14} color="#2563EB" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

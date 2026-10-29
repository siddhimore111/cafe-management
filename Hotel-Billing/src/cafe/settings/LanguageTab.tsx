import React from 'react';
import { CafeLanguage } from '../cafeSettingsI18n';

interface LanguageTabProps {
  currentLang: CafeLanguage;
  onSelectLanguage: (lang: CafeLanguage) => void;
  t: any;
  showToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const LanguageTab: React.FC<LanguageTabProps> = ({
  currentLang,
  onSelectLanguage,
  t,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.tabLanguage || 'Language & Localization (भाषा)'}</h3>
        <p className="settings-panel-subtitle">
          {t.langModuleSubtitle || 'Select application interface language, auto-translate menu items and receipt text into Hindi or Marathi.'}
        </p>
      </div>

      {/* 3-Language Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        {[
          {
            id: 'English' as CafeLanguage,
            flag: '🇬🇧',
            title: 'English',
            subtitle: 'Global standard for international billing and POS operations.',
            script: 'LATIN SCRIPT • GLOBAL',
          },
          {
            id: 'Hindi' as CafeLanguage,
            flag: '🇮🇳',
            title: 'हिन्दी (Hindi)',
            subtitle: 'राष्ट्रीय भाषा - मेन्यू आणि बिलिंगसाठी संपूर्ण समर्थन.',
            script: 'DEVANAGARI • NATIONAL',
          },
          {
            id: 'Marathi' as CafeLanguage,
            flag: '🚩',
            title: 'मराठी (Marathi)',
            subtitle: 'स्थानिक प्रादेशिक भाषा - स्थानिक ग्राहकांसाठी सोपे बिलिंग.',
            script: 'DEVANAGARI • REGIONAL',
          },
        ].map((lang) => {
          const isSelected = currentLang === lang.id;
          return (
            <div
              key={lang.id}
              onClick={() => onSelectLanguage(lang.id)}
              style={{
                padding: '20px',
                borderRadius: '14px',
                border: isSelected ? '2px solid var(--apple-text-primary, #332218)' : '1px solid #E2E8F0',
                background: isSelected ? 'var(--apple-surface-inset, #FAF0E4)' : '#FFFFFF',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                position: 'relative',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <span style={{ fontSize: '1.8rem' }}>{lang.flag}</span>
                <div
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    border: isSelected ? '5px solid var(--apple-text-primary, #332218)' : '2px solid #CBD5E1',
                    background: '#FFFFFF',
                  }}
                />
              </div>

              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#1E293B' }}>{lang.title}</div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748B', letterSpacing: '0.5px', marginTop: '2px' }}>
                {lang.script}
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '8px 0 0', lineHeight: 1.4 }}>
                {lang.subtitle}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

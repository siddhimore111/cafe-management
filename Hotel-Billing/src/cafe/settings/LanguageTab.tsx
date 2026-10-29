import React, { useState } from 'react';
import { CafeLanguage } from '../cafeSettingsI18n';
import {
  Globe,
  Sparkles,
  Send,
  Zap,
} from 'lucide-react';
import { translateDbText } from '../dbTranslate';

interface LanguageTabProps {
  currentLang: CafeLanguage;
  onSelectLanguage: (lang: CafeLanguage) => void;
  t: any;
}

export const LanguageTab: React.FC<LanguageTabProps> = ({
  currentLang,
  onSelectLanguage,
  t,
}) => {
  // Live Dish Translation Sandbox / Playground
  const [sampleDish, setSampleDish] = useState<string>('Special Paneer Tikka Masala');
  const [testResultHi, setTestResultHi] = useState<string>('');
  const [testResultMr, setTestResultMr] = useState<string>('');

  const handleRunSandboxTranslation = () => {
    if (!sampleDish.trim()) return;
    const hi = translateDbText(sampleDish, 'Hindi');
    const mr = translateDbText(sampleDish, 'Marathi');
    setTestResultHi(hi);
    setTestResultMr(mr);
  };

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
            subtitle: 'राष्ट्रीय भाषा - मेन्यू, बिलिंग आणि पावतीसाठी संपूर्ण देवनागरी समर्थन.',
            script: 'DEVANAGARI • NATIONAL',
          },
          {
            id: 'Marathi' as CafeLanguage,
            flag: '🚩',
            title: 'मराठी (Marathi)',
            subtitle: 'स्थानिक प्रादेशिक भाषा - स्थानिक ग्राहकांसाठी सोपे बिलिंग आणि केओटी.',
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
                border: isSelected ? "2px solid #2563EB" : "1px solid #E2E8F0",
                background: isSelected ? "#EFF6FF" : "#FFFFFF",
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
                    border: isSelected ? "6px solid #2563EB" : "2px solid #CBD5E1",
                    background: '#FFFFFF',
                  }}
                />
              </div>

              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: isSelected ? '#1E40AF' : '#1E293B' }}>{lang.title}</div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: isSelected ? '#3B82F6' : '#64748B', letterSpacing: '0.5px', marginTop: '2px' }}>
                {lang.script}
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '8px 0 0', lineHeight: 1.4 }}>
                {lang.subtitle}
              </p>
            </div>
          );
        })}
      </div>

      {/* Automatic Translation Information */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          background: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={18} color="#2563EB" />
              <span>Automatic Translation</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
              Uses the built-in cafe glossary and online translation automatically. No API key setup is required.
            </div>
          </div>

          <div
            style={{
              fontSize: '0.74rem',
              padding: '3px 10px',
              borderRadius: '999px',
              background: '#DCFCE7',
              color: '#166534',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Zap size={12} color="#16A34A" />
            <span>Automatic</span>
          </div>
        </div>
      </div>

      {/* Live Dish Translation Playground / Simulator */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          background: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Sparkles size={16} color="#D97706" />
            <span>Real-time Menu Translation Simulator</span>
          </div>
          <span style={{ fontSize: '0.70rem', color: '#64748B', fontWeight: 600 }}>Test Devanagari output</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            className="input"
            value={sampleDish}
            onChange={(e) => setSampleDish(e.target.value)}
            placeholder="Type any food item (e.g. Masala Chai, Veg Burger, Dal Makhani)..."
            style={{ flex: 1, fontSize: '0.85rem' }}
          />
          <button
            type="button"
            onClick={handleRunSandboxTranslation}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}
          >
            <Send size={13} />
            <span>Translate</span>
          </button>
        </div>

        {/* Translation Results Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '4px' }}>
          <div style={{ padding: '12px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>🇮🇳</span>
              <span>HINDI TRANSLATION</span>
            </div>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#1E293B', marginTop: '4px' }}>
              {testResultHi || translateDbText(sampleDish, 'Hindi')}
            </div>
          </div>

          <div style={{ padding: '12px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>🚩</span>
              <span>MARATHI TRANSLATION</span>
            </div>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#1E293B', marginTop: '4px' }}>
              {testResultMr || translateDbText(sampleDish, 'Marathi')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

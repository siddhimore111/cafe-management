import React, { useState } from 'react';
import { CafeLanguage } from '../cafeSettingsI18n';
import {
  Globe,
  Key,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Send,
  Zap,
} from 'lucide-react';
import {
  getGoogleTranslateApiKey,
  setGoogleTranslateApiKey,
  testGoogleTranslateConnection,
} from '../../services/googleTranslateService';
import { translateDbText } from '../dbTranslate';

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
  showToast,
}) => {
  // Google Translate API Key State
  const [apiKey, setApiKey] = useState<string>(getGoogleTranslateApiKey());
  const [isSavingKey, setIsSavingKey] = useState<boolean>(false);
  const [isTestingApi, setIsTestingApi] = useState<boolean>(false);
  const [apiStatus, setApiStatus] = useState<{
    success: boolean;
    message: string;
    sampleHi?: string;
    sampleMr?: string;
  } | null>(null);

  // Live Dish Translation Sandbox / Playground
  const [sampleDish, setSampleDish] = useState<string>('Special Paneer Tikka Masala');
  const [testResultHi, setTestResultHi] = useState<string>('');
  const [testResultMr, setTestResultMr] = useState<string>('');

  const handleSaveApiKey = () => {
    setIsSavingKey(true);
    try {
      setGoogleTranslateApiKey(apiKey);
      showToast('success', 'Google Cloud Translation API Key updated successfully!');
    } catch {
      showToast('error', 'Failed to save API key.');
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleTestApiConnection = async () => {
    setIsTestingApi(true);
    setApiStatus(null);
    try {
      const res = await testGoogleTranslateConnection(apiKey);
      setApiStatus(res);
      if (res.success) {
        showToast('success', res.message);
      } else {
        showToast('error', res.message);
      }
    } catch (err: any) {
      setApiStatus({
        success: false,
        message: err?.message || 'Connection test failed. Verify network or API key.',
      });
      showToast('error', 'API test failed.');
    } finally {
      setIsTestingApi(false);
    }
  };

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
<<<<<<< HEAD
                border: isSelected ? '2px solid var(--apple-text-primary, #332218)' : '1px solid #E2E8F0',
                background: isSelected ? 'var(--apple-surface-inset, #FAF0E4)' : '#FFFFFF',
=======
                border: isSelected ? '2px solid #2563EB' : '1px solid #E2E8F0',
                background: isSelected ? '#EFF6FF' : '#FFFFFF',
>>>>>>> origin/developement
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
<<<<<<< HEAD
                    border: isSelected ? '5px solid var(--apple-text-primary, #332218)' : '2px solid #CBD5E1',
=======
                    border: isSelected ? '6px solid #2563EB' : '2px solid #CBD5E1',
>>>>>>> origin/developement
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

      {/* Google Cloud Translation Engine Card */}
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
              <span>Google Cloud Translation Engine & API Key</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
              Powers real-time translation for custom dishes, guest notes, and receipt printouts. Includes 350+ built-in zero-latency Indian food glossary.
            </div>
          </div>

          <div
            style={{
              fontSize: '0.74rem',
              padding: '3px 10px',
              borderRadius: '999px',
              background: apiKey ? '#DCFCE7' : '#F1F5F9',
              color: apiKey ? '#166534' : '#475569',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Zap size={12} color={apiKey ? '#16A34A' : '#64748B'} />
            <span>{apiKey ? 'Cloud API Configured' : 'Offline Glossary Active'}</span>
          </div>
        </div>

        {/* API Key Form Field */}
        <div>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Key size={13} />
            <span>Google Cloud Translation API Key (Optional)</span>
          </label>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="password"
              className="input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy... (Leave blank to use built-in 350+ Cafe glossary + fallback)"
              style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.85rem' }}
            />
            <button
              type="button"
              onClick={handleSaveApiKey}
              disabled={isSavingKey}
              className="btn btn-secondary"
              style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}
            >
              Save Key
            </button>
            <button
              type="button"
              onClick={handleTestApiConnection}
              disabled={isTestingApi}
              className="btn btn-primary"
              style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={13} className={isTestingApi ? 'animate-spin' : ''} />
              <span>{isTestingApi ? 'Testing...' : 'Test Connection'}</span>
            </button>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '6px' }}>
            💡 Tip: Google Cloud Translation provides <strong>500,000 characters free</strong> every month. Even without an API key, our local 350+ item cafe vocabulary translates almost all dishes with 0ms delay.
          </div>
        </div>

        {/* Status notification */}
        {apiStatus && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '8px',
              background: apiStatus.success ? '#F0FDF4' : '#FEF2F2',
              border: `1px solid ${apiStatus.success ? '#86EFAC' : '#FCA5A5'}`,
              color: apiStatus.success ? '#166534' : '#991B1B',
              fontSize: '0.82rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
              {apiStatus.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{apiStatus.message}</span>
            </div>
            {apiStatus.sampleHi && (
              <div style={{ fontSize: '0.75rem', marginTop: '2px', paddingLeft: '24px' }}>
                Sample: <em>"{apiStatus.sampleHi}"</em> (Hindi) / <em>"{apiStatus.sampleMr}"</em> (Marathi)
              </div>
            )}
          </div>
        )}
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

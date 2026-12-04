import React, { useEffect, useState } from 'react';
import { Save, ShieldAlert, LayoutGrid } from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { saCardStyle, saInputStyle, saPrimaryBtn, saSecondaryBtn } from '../components/SuperAdminUI';

const SECTION_LABELS: Record<string, string> = {
  GENERAL: 'Platform Identity & General',
  SUBSCRIPTION: 'Subscription & Trial Policy',
  GST: 'GST & Tax Settings',
  PAYMENT: 'Payment Gateway (Razorpay)',
  NOTIFICATION: 'Notification Channels',
  SECURITY: 'Security & Lockout Policy',
  BACKUP: 'Backup & Retention Schedule',
  MAINTENANCE: 'Platform Maintenance Mode',
};

const SHORT_TABS: Record<string, string> = {
  GENERAL: 'General',
  SUBSCRIPTION: 'Subscription',
  GST: 'GST & Tax',
  PAYMENT: 'Payment',
  NOTIFICATION: 'Notifications',
  SECURITY: 'Security',
  BACKUP: 'Backup',
  MAINTENANCE: 'Maintenance',
};

const SECTION_ORDER = ['GENERAL', 'SUBSCRIPTION', 'GST', 'PAYMENT', 'NOTIFICATION', 'SECURITY', 'BACKUP', 'MAINTENANCE'];

export const PlatformSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<any[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<string>('GENERAL');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadSettings = async () => {
    setError('');
    try {
      const res = await superAdminApi.get('/superadmin/settings');
      const list = res.data?.data || [];
      setSettings(list);
      const map: Record<string, string> = {};
      list.forEach((s: any) => {
        map[s.settingKey] = s.settingValue || '';
      });
      setValues(map);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load settings');
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveSection = async (sectionKey?: string) => {
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const targetItems = sectionKey
        ? settings.filter((s) => s.section === sectionKey)
        : settings.filter((s) => SECTION_ORDER.includes(s.section));
      const entries = targetItems.map((s) => ({
        settingKey: s.settingKey,
        settingValue: values[s.settingKey] ?? '',
      }));
      const res = await superAdminApi.put('/superadmin/settings', { settings: entries });
      const list = res.data?.data || [];
      setSettings(list);
      const map: Record<string, string> = {};
      list.forEach((s: any) => {
        map[s.settingKey] = s.settingValue || '';
      });
      setValues(map);
      setMsg(sectionKey ? `Saved ${SECTION_LABELS[sectionKey] || sectionKey}` : 'Saved all platform settings');
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save settings (SUPER_ADMIN required)');
    } finally {
      setSaving(false);
    }
  };

  const visibleSections = activeTab === 'ALL' ? SECTION_ORDER : [activeTab];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
            Platform Settings
          </h1>
        </div>
        {activeTab === 'ALL' && (
          <button type="button" disabled={saving} style={saPrimaryBtn} onClick={() => handleSaveSection()}>
            <Save size={15} /> Save All Sections
          </button>
        )}
      </div>

      {error && <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEF2F2', color: '#B91C1C', fontSize: '14px' }}>{error}</div>}
      {msg && <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#ECFDF5', color: '#047857', fontSize: '14px' }}>{msg}</div>}

      {/* Settings Navigation Bar */}
      <div
        style={{
          ...saCardStyle,
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          {SECTION_ORDER.map((sec) => {
            const isActive = activeTab === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveTab(sec)}
                style={{
                  ...(isActive ? saPrimaryBtn : saSecondaryBtn),
                  padding: '8px 14px',
                  fontSize: '13.5px',
                  whiteSpace: 'nowrap',
                }}
              >
                {sec === 'MAINTENANCE' && <ShieldAlert size={14} color={isActive ? '#FFFFFF' : '#D97706'} />}
                <span>{SHORT_TABS[sec] || sec}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('ALL')}
          style={{
            ...(activeTab === 'ALL' ? saPrimaryBtn : saSecondaryBtn),
            padding: '8px 14px',
            fontSize: '13.5px',
            whiteSpace: 'nowrap',
          }}
        >
          <LayoutGrid size={14} /> All Sections
        </button>
      </div>

      {/* Grid of Selected or All Sections */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: activeTab === 'ALL' ? 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))' : '1fr',
          gap: '16px',
          alignItems: 'start',
        }}
      >
        {visibleSections.map((sec) => {
          const items = settings.filter((s) => s.section === sec);
          if (items.length === 0) return null;
          return (
            <div key={sec} style={{ ...saCardStyle, padding: '20px 22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #E2E8F0', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {sec === 'MAINTENANCE' && <ShieldAlert size={17} color="#D97706" />}
                  <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0F172A' }}>
                    {SECTION_LABELS[sec] || sec}
                  </h2>
                </div>
                <button type="button" disabled={saving} style={saPrimaryBtn} onClick={() => handleSaveSection(sec)}>
                  <Save size={15} /> Save Section
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px', alignItems: 'start' }}>
                {items.map((item) => (
                  <div key={item.settingKey} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      {item.settingKey}
                      {item.isSecret && (
                        <span style={{ marginLeft: '6px', fontSize: '12px', fontWeight: 600, color: '#4F46E5' }}>
                          {item.hasSecretValue ? '(Encrypted • Enter new value to rotate)' : '(Not set)'}
                        </span>
                      )}
                    </label>
                    <input
                      type={item.isSecret ? 'password' : 'text'}
                      style={saInputStyle}
                      value={values[item.settingKey] ?? ''}
                      onChange={(e) => setValues({ ...values, [item.settingKey]: e.target.value })}
                    />
                    {item.description && (
                      <div style={{ fontSize: '12.5px', color: '#64748B', lineHeight: 1.4 }}>{item.description}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

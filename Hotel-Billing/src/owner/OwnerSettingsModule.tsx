import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Palette,
  Building2,
  Save,
  CheckCircle2,
  Image as ImageIcon,
  Upload,
  Check,
  User,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  Trash2,
  RotateCcw,
  Store,
  Sun,
  Moon,
  Landmark,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { PricingPlansModule } from '../plans/PricingPlansModule';
import { BankDetailsSection } from '../cafe/settings/BankDetailsSection';
import { cafeService, DEFAULT_CAFE_SETTINGS } from '../services/cafeService';
import type { CafeSettingsConfig } from '../types';
import './ownerStyles.css';

export type ThemeMode = 'light' | 'dark';

interface BrandTheme {
  id: string;
  name: string;
  accentColor: string;
  bgDark: string;
  description: string;
}

const BRAND_THEME: BrandTheme = {
  id: 'amber_coffee',
  name: 'Specialty Coffee Amber',
  accentColor: '#C18553',
  bgDark: '#2D1B11',
  description: 'Warm roasted coffee & artisanal barista aesthetic',
};

export const OwnerSettingsModule: React.FC = () => {
  const { business, user } = useAuth();
  const { tr } = useCafeLanguage();
  const [activeSection, setActiveSection] = useState<'general' | 'bank' | 'plans'>('general');
  const [bankSettingsForm, setBankSettingsForm] = useState<CafeSettingsConfig>(DEFAULT_CAFE_SETTINGS);
  const [isSavingBank, setIsSavingBank] = useState(false);

  // Profile Details State
  const [profile, setProfile] = useState(() => ({
    brandName: business?.name || 'Cafe & Roastery',
    ownerName: user?.fullName || 'Business Owner',
    phone: user?.phone || '',
    email: user?.email || '',
    address: 'Primary Location',
    city: 'Pune',
    logo: '',
  }));

  // Fixed Brand Theme & Mode State
  const selectedThemeId = BRAND_THEME.id;
  const customAccent = BRAND_THEME.accentColor;
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [saved, setSaved] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Initial reference to detect unsaved changes or reset
  const [initialState, setInitialState] = useState<{
    profile: typeof profile;
    themeMode: ThemeMode;
  } | null>(null);

  // Helper to resolve and apply theme mode attribute
  const applyThemeMode = (mode: ThemeMode) => {
    document.documentElement.setAttribute('data-theme', mode);
  };

  // Load existing settings on mount
  useEffect(() => {
    try {
      let loadedProfile = {
        brandName: business?.name || 'Cafe & Roastery',
        ownerName: user?.fullName || 'Business Owner',
        phone: user?.phone || '',
        email: user?.email || '',
        address: 'Primary Location',
        city: 'Pune',
        logo: '',
      };

      const rawProfile = localStorage.getItem('ajalkar_owner_profile');
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        loadedProfile = {
          ...loadedProfile,
          ...parsed,
          brandName: parsed.brandName || business?.name || loadedProfile.brandName,
          ownerName: parsed.ownerName || user?.fullName || loadedProfile.ownerName,
        };
      } else if (business?.name) {
        loadedProfile.brandName = business.name;
      }
      setProfile(loadedProfile);

      let loadedThemeMode: ThemeMode = 'light';

      const rawTheme = localStorage.getItem('ajalkar_owner_theme');
      if (rawTheme) {
        const parsedTheme = JSON.parse(rawTheme);
        if (parsedTheme.themeMode === 'dark') loadedThemeMode = 'dark';
      }

      setThemeMode(loadedThemeMode);

      document.documentElement.style.setProperty('--owner-theme-accent', BRAND_THEME.accentColor);
      applyThemeMode(loadedThemeMode);

      setInitialState({
        profile: loadedProfile,
        themeMode: loadedThemeMode,
      });
    } catch (e) {
      console.error('Failed to load owner settings from storage', e);
    }
  }, [business, user]);

  useEffect(() => {
    let mounted = true;
    cafeService
      .getSettings()
      .then((cfg) => {
        if (mounted && cfg) {
          setBankSettingsForm(cfg);
        }
      })
      .catch(() => {});

    const handleSettingsUpdated = (e: any) => {
      if (mounted && e?.detail) {
        setBankSettingsForm(e.detail);
      }
    };
    window.addEventListener('cafe_settings_updated', handleSettingsUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('cafe_settings_updated', handleSettingsUpdated);
    };
  }, []);

  const handleSaveBankSettings = async (customForm?: CafeSettingsConfig) => {
    const targetForm = customForm || bankSettingsForm;
    setIsSavingBank(true);
    try {
      const bankPatch: Partial<CafeSettingsConfig> = {
        bankName: targetForm.bankName || '',
        accountHolderName: targetForm.accountHolderName || '',
        accountNumber: targetForm.accountNumber || '',
        ifscCode: targetForm.ifscCode || '',
        upiId: targetForm.upiId || '',
        bankPhoneNumber: targetForm.bankPhoneNumber || '',
      };
      const updated = await cafeService.saveSettings(targetForm, bankPatch);
      setBankSettingsForm(updated);
      window.dispatchEvent(new CustomEvent('cafe_settings_updated', { detail: updated }));
    } finally {
      setIsSavingBank(false);
    }
  };

  // Handle Logo Image Upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('File size exceeds 2MB limit. Please upload a smaller image.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setProfile((prev) => ({ ...prev, logo: base64 }));
        setIsDirty(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // Instant Live Theme Mode (Light / Dark) Selection
  const handleSelectThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    applyThemeMode(mode);
    window.dispatchEvent(new Event('owner_theme_updated'));
    setIsDirty(true);
  };

  // Reset to saved state
  const handleReset = () => {
    if (initialState) {
      setProfile(initialState.profile);
      setThemeMode(initialState.themeMode);
      applyThemeMode(initialState.themeMode);
      document.documentElement.style.setProperty('--owner-theme-accent', BRAND_THEME.accentColor);
      window.dispatchEvent(new Event('owner_theme_updated'));
      setIsDirty(false);
    }
  };

  // Save Settings permanently
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      localStorage.setItem('ajalkar_owner_profile', JSON.stringify(profile));
      localStorage.setItem(
        'ajalkar_owner_theme',
        JSON.stringify({
          themeId: BRAND_THEME.id,
          accentColor: BRAND_THEME.accentColor,
          themeMode: themeMode,
        })
      );

      document.documentElement.style.setProperty('--owner-theme-accent', BRAND_THEME.accentColor);
      applyThemeMode(themeMode);
      window.dispatchEvent(new Event('owner_profile_updated'));
      window.dispatchEvent(new Event('owner_theme_updated'));

      setInitialState({
        profile: { ...profile },
        themeMode: themeMode,
      });
      setIsDirty(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    } catch (err) {
      console.error('Failed to save settings', err);
      alert('Failed to save settings locally');
    }
  };

  return (
    <div className="owner-container">
      {/* Executive Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div
            className="owner-icon-badge"
            style={{
              backgroundColor: `${customAccent}15`,
              borderColor: `${customAccent}40`,
              color: customAccent,
            }}
          >
            <Palette size={22} />
          </div>
          <div>
            <h1>{tr('Appearance & Theme')}</h1>
          </div>
        </div>

        {activeSection === 'general' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isDirty && (
              <button
                type="button"
                onClick={handleReset}
                className="btn-owner-secondary"
                title="Discard unsaved changes"
              >
                <RotateCcw size={15} />
                <span>{tr('Reset')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSubmit()}
              className="btn-owner-primary"
              style={{
                background: `linear-gradient(135deg, ${customAccent} 0%, #18181B 100%)`,
                boxShadow: `0 3px 10px ${customAccent}40`,
              }}
            >
              <Save size={16} />
              <span>{tr('Save Changes')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Section Segmented Navigation Bar */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: '#FFFFFF',
          padding: '6px',
          borderRadius: '12px',
          border: '1px solid #EEDFCF',
          boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
          marginBottom: '20px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveSection('general')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '9px 16px',
            borderRadius: '8px',
            border: '1px solid transparent',
            background: activeSection === 'general' ? '#332218' : 'transparent',
            color: activeSection === 'general' ? '#FFFFFF' : '#7B6252',
            fontSize: '0.85rem',
            fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          <Palette size={15} color={activeSection === 'general' ? '#FBBF24' : '#7B6252'} />
          <span>{tr('Profile & Appearance')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('bank')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '9px 16px',
            borderRadius: '8px',
            border: '1px solid transparent',
            background: activeSection === 'bank' ? '#332218' : 'transparent',
            color: activeSection === 'bank' ? '#FFFFFF' : '#7B6252',
            fontSize: '0.85rem',
            fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          <Landmark size={15} color={activeSection === 'bank' ? '#FBBF24' : '#7B6252'} />
          <span>{tr('Bank Details')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('plans')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '9px 16px',
            borderRadius: '8px',
            border: '1px solid transparent',
            background: activeSection === 'plans' ? '#332218' : 'transparent',
            color: activeSection === 'plans' ? '#FFFFFF' : '#7B6252',
            fontSize: '0.85rem',
            fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          <Sparkles size={15} color={activeSection === 'plans' ? '#FBBF24' : '#7B6252'} />
          <span>{tr('Upgrade Plan & Subscription')}</span>
        </button>
      </div>

      {activeSection === 'plans' ? (
        <div className="settings-card" style={{ padding: '20px' }}>
          <PricingPlansModule />
        </div>
      ) : activeSection === 'bank' ? (
        <BankDetailsSection
          form={bankSettingsForm}
          onChange={(patch) => setBankSettingsForm((prev) => ({ ...prev, ...patch }))}
          onSave={handleSaveBankSettings}
          isSaving={isSavingBank}
          canManage={true}
          isMultiUserNonAdmin={false}
          compactTop={true}
        />
      ) : (
        <>

      {/* Success Banner */}
      {saved && (
        <div
          style={{
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#059669',
            padding: '14px 20px',
            borderRadius: '12px',
            fontSize: '0.90rem',
            marginBottom: '26px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CheckCircle2 size={20} />
            <span>
              <strong>{tr('Settings Saved Successfully!')}</strong> {tr('Brand details, appearance mode, and color theme updated across all screens.')}
            </span>
          </div>
          <span style={{ fontSize: '0.78rem', background: '#D1FAE5', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
            Active Live
          </span>
        </div>
      )}

      {/* Main 2-Column Balanced Grid */}
      <div className="owner-settings-grid">
        {/* ================= COLUMN 1: CAFE PROFILE DETAILS ================= */}
        <div className="settings-card">
          <div className="settings-card-header">
            <div className="settings-card-header-left">
              <div
                className="settings-card-header-icon"
                style={{
                  backgroundColor: `${customAccent}15`,
                  color: customAccent,
                }}
              >
                <Building2 size={20} />
              </div>
              <div>
                <h3 className="settings-card-title">{tr('Cafe Profile Details')}</h3>
              </div>
            </div>
          </div>

          <div className="settings-card-body">
            <form onSubmit={handleSubmit}>
              {/* Brand Logo Upload Box */}
              <div className="settings-logo-upload-box">
                <div className="settings-logo-preview-frame">
                  {profile.logo ? (
                    <img
                      src={profile.logo}
                      alt="Brand Logo"
                      className="settings-logo-preview-img"
                    />
                  ) : (
                    <ImageIcon size={30} color="#94A3B8" />
                  )}
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <label
                      className="btn-owner-secondary"
                      style={{
                        margin: 0,
                        cursor: 'pointer',
                        padding: '8px 14px',
                        fontSize: '0.82rem',
                      }}
                    >
                      <Upload size={14} />
                      <span>{profile.logo ? 'Change Logo' : 'Upload Brand Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        style={{ display: 'none' }}
                      />
                    </label>

                    {profile.logo && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfile((prev) => ({ ...prev, logo: '' }));
                          setIsDirty(true);
                        }}
                        className="btn-owner-secondary"
                        style={{
                          fontSize: '0.80rem',
                          padding: '7px 12px',
                          color: '#DC2626',
                          borderColor: '#FECACA',
                        }}
                        title="Remove uploaded logo"
                      >
                        <Trash2 size={14} />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div style={{ fontSize: '0.74rem', color: 'var(--owner-text-secondary)' }}>
                    Recommended: 256x256 PNG or SVG. Used in top header, invoice headers, and reports.
                  </div>
                </div>
              </div>

              {/* Business Name */}
              <div className="settings-field-group">
                <label className="settings-label">
                  <span>Business / Cafe Name</span>
                  <span style={{ color: '#EF4444', fontSize: '0.74rem' }}>*Required</span>
                </label>
                <div className="settings-input-wrapper">
                  <span className="settings-input-icon">
                    <Store size={16} />
                  </span>
                  <input
                    type="text"
                    className="settings-input"
                    value={profile.brandName}
                    onChange={(e) => {
                      setProfile({ ...profile, brandName: e.target.value });
                      setIsDirty(true);
                    }}
                    placeholder="e.g. AJALKAR Cafe & Bistro"
                    required
                  />
                </div>
              </div>

              {/* Username / Admin Name */}
              <div className="settings-field-group">
                <label className="settings-label">
                  <span>Username / Admin Name</span>
                  <span style={{ color: '#EF4444', fontSize: '0.74rem' }}>*Required</span>
                </label>
                <div className="settings-input-wrapper">
                  <span className="settings-input-icon">
                    <User size={16} />
                  </span>
                  <input
                    type="text"
                    className="settings-input"
                    value={profile.ownerName}
                    onChange={(e) => {
                      setProfile({ ...profile, ownerName: e.target.value });
                      setIsDirty(true);
                    }}
                    placeholder="e.g. Om Bharat More"
                    required
                  />
                </div>
              </div>

              {/* 2-Column Row: Phone & Email */}
              <div className="settings-form-row">
                <div className="settings-field-group" style={{ margin: 0 }}>
                  <label className="settings-label">Contact Phone Number</label>
                  <div className="settings-input-wrapper">
                    <span className="settings-input-icon">
                      <Phone size={15} />
                    </span>
                    <input
                      type="text"
                      className="settings-input"
                      value={profile.phone}
                      onChange={(e) => {
                        setProfile({ ...profile, phone: e.target.value });
                        setIsDirty(true);
                      }}
                      placeholder="e.g. 9876543210"
                    />
                  </div>
                </div>

                <div className="settings-field-group" style={{ margin: 0 }}>
                  <label className="settings-label">Email Address</label>
                  <div className="settings-input-wrapper">
                    <span className="settings-input-icon">
                      <Mail size={15} />
                    </span>
                    <input
                      type="email"
                      className="settings-input"
                      value={profile.email}
                      onChange={(e) => {
                        setProfile({ ...profile, email: e.target.value });
                        setIsDirty(true);
                      }}
                      placeholder="e.g. cafe@ajalkar.com"
                    />
                  </div>
                </div>
              </div>

              {/* 2-Column Row: Address & City */}
              <div className="settings-form-row" style={{ marginTop: '16px' }}>
                <div className="settings-field-group" style={{ margin: 0 }}>
                  <label className="settings-label">Business Address</label>
                  <div className="settings-input-wrapper">
                    <span className="settings-input-icon">
                      <MapPin size={15} />
                    </span>
                    <input
                      type="text"
                      className="settings-input"
                      value={profile.address}
                      onChange={(e) => {
                        setProfile({ ...profile, address: e.target.value });
                        setIsDirty(true);
                      }}
                      placeholder="Shop #, Street / Area, Landmark"
                    />
                  </div>
                </div>

                <div className="settings-field-group" style={{ margin: 0 }}>
                  <label className="settings-label">City</label>
                  <input
                    type="text"
                    className="settings-input settings-input-plain"
                    value={profile.city}
                    onChange={(e) => {
                      setProfile({ ...profile, city: e.target.value });
                      setIsDirty(true);
                    }}
                    placeholder="Pune"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* ================= COLUMN 2: THEME & APPEARANCE CUSTOMIZATION ================= */}
        <div className="settings-card">
          <div className="settings-card-header">
            <div className="settings-card-header-left">
              <div
                className="settings-card-header-icon"
                style={{
                  backgroundColor: `${customAccent}15`,
                  color: customAccent,
                }}
              >
                <Sparkles size={20} />
              </div>
              <div>
                <h3 className="settings-card-title">Theme &amp; Appearance</h3>
              </div>
            </div>
          </div>

          <div className="settings-card-body">
            {/* 1. APPEARANCE MODE (LIGHT / DARK) */}
            <div style={{ marginBottom: '22px' }}>
              <label
                className="settings-label"
                style={{ marginBottom: '10px', fontSize: '0.84rem' }}
              >
                <span>Display Appearance Mode</span>
                <span style={{ fontSize: '0.72rem', color: customAccent, fontWeight: 700 }}>
                  {themeMode === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </span>
              </label>

              <div className="theme-mode-grid">
                {/* Light Option */}
                <div
                  className={`theme-mode-card ${themeMode === 'light' ? 'active' : ''}`}
                  onClick={() => handleSelectThemeMode('light')}
                  style={{
                    borderColor: themeMode === 'light' ? customAccent : undefined,
                  }}
                >
                  {themeMode === 'light' && (
                    <div className="theme-mode-check-badge" style={{ backgroundColor: customAccent }}>
                      <Check size={11} strokeWidth={3} />
                    </div>
                  )}
                  <div
                    className="theme-mode-icon-box"
                    style={{
                      background: themeMode === 'light' ? `${customAccent}15` : 'var(--owner-bg-subtle)',
                      color: themeMode === 'light' ? customAccent : '#EAB308',
                    }}
                  >
                    <Sun size={18} />
                  </div>
                  <div className="theme-mode-name">Light</div>
                  <div className="theme-mode-caption">Daylight clear</div>
                </div>

                {/* Dark Option */}
                <div
                  className={`theme-mode-card ${themeMode === 'dark' ? 'active' : ''}`}
                  onClick={() => handleSelectThemeMode('dark')}
                  style={{
                    borderColor: themeMode === 'dark' ? customAccent : undefined,
                  }}
                >
                  {themeMode === 'dark' && (
                    <div className="theme-mode-check-badge" style={{ backgroundColor: customAccent }}>
                      <Check size={11} strokeWidth={3} />
                    </div>
                  )}
                  <div
                    className="theme-mode-icon-box"
                    style={{
                      background: themeMode === 'dark' ? `${customAccent}15` : 'var(--owner-bg-subtle)',
                      color: themeMode === 'dark' ? customAccent : '#818CF8',
                    }}
                  >
                    <Moon size={18} />
                  </div>
                  <div className="theme-mode-name">Dark</div>
                  <div className="theme-mode-caption">Obsidian night</div>
                </div>
              </div>
            </div>

            {/* 2. ACTIVE BRAND PALETTE (LOCKED TO SPECIALTY COFFEE AMBER) */}
            <div style={{ marginBottom: '22px' }}>
              <label
                className="settings-label"
                style={{ marginBottom: '10px', fontSize: '0.84rem' }}
              >
                <span>Active Brand Theme</span>
                <span style={{ fontSize: '0.72rem', color: customAccent, fontWeight: 700 }}>
                  Official Palette
                </span>
              </label>

              <div
                className="theme-preset-card active"
                style={{
                  borderColor: customAccent,
                  boxShadow: `0 2px 10px ${customAccent}25`,
                  cursor: 'default',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    className="theme-swatch-chip"
                    style={{
                      backgroundColor: customAccent,
                      boxShadow: `0 2px 6px ${customAccent}55`,
                    }}
                  >
                    <Check size={15} strokeWidth={3} />
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        color: 'var(--owner-text-primary)',
                      }}
                    >
                      {BRAND_THEME.name}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--owner-text-secondary)' }}>
                      {BRAND_THEME.description}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '5px',
                      backgroundColor: BRAND_THEME.bgDark,
                      border: '1px solid rgba(0,0,0,0.1)',
                    }}
                    title={`Dark Base: ${BRAND_THEME.bgDark}`}
                  />
                  <div
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '5px',
                      backgroundColor: BRAND_THEME.accentColor,
                      border: '1px solid rgba(0,0,0,0.1)',
                    }}
                    title={`Accent: ${BRAND_THEME.accentColor}`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

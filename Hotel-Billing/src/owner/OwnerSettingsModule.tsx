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
  Eye,
  Store,
  ShieldCheck,
  ArrowRight,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import './ownerStyles.css';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemePalette {
  id: string;
  name: string;
  accentColor: string;
  bgDark: string;
  description: string;
}

const PRESET_PALETTES: ThemePalette[] = [
  {
    id: 'amber_coffee',
    name: 'Specialty Coffee Amber',
    accentColor: '#C18553',
    bgDark: '#2D1B11',
    description: 'Warm roasted coffee & artisanal barista aesthetic',
  },
  {
    id: 'copper_terracotta',
    name: 'Warm Copper / Terracotta',
    accentColor: '#D97706',
    bgDark: '#1E1B18',
    description: 'Rich bistro tones with high-contrast amber gold',
  },
  {
    id: 'obsidian_dark',
    name: 'Executive Obsidian Dark',
    accentColor: '#475569',
    bgDark: '#09090B',
    description: 'Ultra-modern minimalist slate & monochrome palette',
  },
  {
    id: 'royal_blue',
    name: 'Classic Hospitality Blue',
    accentColor: '#2563EB',
    bgDark: '#0F172A',
    description: 'Corporate multi-branch executive presentation',
  },
  {
    id: 'emerald_green',
    name: 'Forest Emerald Organic',
    accentColor: '#059669',
    bgDark: '#062016',
    description: 'Fresh organic cafe, bakery & botanical lounge',
  },
];

const QUICK_SWATCHES = ['#D97706', '#C18553', '#2563EB', '#059669', '#7C3AED', '#E11D48'];

export const OwnerSettingsModule: React.FC = () => {
  const { business, user } = useAuth();

  // Profile Details State
  const [profile, setProfile] = useState({
    brandName: 'AJALKAR Specialty Cafe & Roastery',
    ownerName: user?.fullName || 'Om Bharat More',
    phone: '+91 98220 12345',
    email: 'admin@ajalkarcafe.com',
    address: 'Main High Street, Near FC Road',
    city: 'Pune',
    logo: '',
  });

  // Color Theme & Mode State
  const [selectedThemeId, setSelectedThemeId] = useState<string>('copper_terracotta');
  const [customAccent, setCustomAccent] = useState<string>('#D97706');
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [saved, setSaved] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Initial reference to detect unsaved changes or reset
  const [initialState, setInitialState] = useState<{
    profile: typeof profile;
    themeId: string;
    accent: string;
    themeMode: ThemeMode;
  } | null>(null);

  // Helper to resolve and apply theme mode attribute
  const applyThemeMode = (mode: ThemeMode) => {
    let resolved: 'light' | 'dark' = 'light';
    if (mode === 'system') {
      resolved =
        typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    } else {
      resolved = mode;
    }
    document.documentElement.setAttribute('data-theme', resolved);
  };

  // Load existing settings on mount
  useEffect(() => {
    try {
      let loadedProfile = {
        brandName: 'AJALKAR Specialty Cafe & Roastery',
        ownerName: user?.fullName || 'Om Bharat More',
        phone: '+91 98220 12345',
        email: 'admin@ajalkarcafe.com',
        address: 'Main High Street, Near FC Road',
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
        };
      } else if (business?.name) {
        loadedProfile.brandName = business.name;
      }
      setProfile(loadedProfile);

      let loadedThemeId = 'copper_terracotta';
      let loadedAccent = '#D97706';
      let loadedThemeMode: ThemeMode = 'system';

      const rawTheme = localStorage.getItem('ajalkar_owner_theme');
      if (rawTheme) {
        const parsedTheme = JSON.parse(rawTheme);
        if (parsedTheme.themeId) loadedThemeId = parsedTheme.themeId;
        if (parsedTheme.accentColor) loadedAccent = parsedTheme.accentColor;
        if (parsedTheme.themeMode) loadedThemeMode = parsedTheme.themeMode;
      }

      setSelectedThemeId(loadedThemeId);
      setCustomAccent(loadedAccent);
      setThemeMode(loadedThemeMode);

      document.documentElement.style.setProperty('--owner-theme-accent', loadedAccent);
      applyThemeMode(loadedThemeMode);

      setInitialState({
        profile: loadedProfile,
        themeId: loadedThemeId,
        accent: loadedAccent,
        themeMode: loadedThemeMode,
      });
    } catch (e) {
      console.error('Failed to load owner settings from storage', e);
    }
  }, [business, user]);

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

  // Instant Live Theme Mode (Light / Dark / System) Selection
  const handleSelectThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    applyThemeMode(mode);
    window.dispatchEvent(new Event('owner_theme_updated'));
    setIsDirty(true);
  };

  // Instant Live Palette Selection with Immediate Sync
  const handleSelectPalette = (palette: ThemePalette) => {
    setSelectedThemeId(palette.id);
    setCustomAccent(palette.accentColor);
    document.documentElement.style.setProperty('--owner-theme-accent', palette.accentColor);
    window.dispatchEvent(new Event('owner_theme_updated'));
    setIsDirty(true);
  };

  // Custom Accent Change with Validation
  const handleCustomAccentChange = (val: string) => {
    setCustomAccent(val);
    setSelectedThemeId('custom');
    if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(val)) {
      document.documentElement.style.setProperty('--owner-theme-accent', val);
      window.dispatchEvent(new Event('owner_theme_updated'));
    }
    setIsDirty(true);
  };

  // Reset to saved state
  const handleReset = () => {
    if (initialState) {
      setProfile(initialState.profile);
      setSelectedThemeId(initialState.themeId);
      setCustomAccent(initialState.accent);
      setThemeMode(initialState.themeMode);
      applyThemeMode(initialState.themeMode);
      document.documentElement.style.setProperty('--owner-theme-accent', initialState.accent);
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
          themeId: selectedThemeId,
          accentColor: customAccent,
          themeMode: themeMode,
        })
      );

      document.documentElement.style.setProperty('--owner-theme-accent', customAccent);
      applyThemeMode(themeMode);
      window.dispatchEvent(new Event('owner_profile_updated'));
      window.dispatchEvent(new Event('owner_theme_updated'));

      setInitialState({
        profile: { ...profile },
        themeId: selectedThemeId,
        accent: customAccent,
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

  // Effective Dark status for preview widget
  const isDarkEffective =
    themeMode === 'dark' ||
    (themeMode === 'system' &&
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false));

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
            <h1>Admin Settings &amp; Theme</h1>
            <p>Customize central cafe branding, appearance mode (Dark/Light/System), and color palette</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              className="btn-owner-secondary"
              title="Discard unsaved changes"
            >
              <RotateCcw size={15} />
              <span>Reset</span>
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
            <span>Save Changes</span>
          </button>
        </div>
      </div>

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
              <strong>Settings Saved Successfully!</strong> Brand details, appearance mode, and color theme updated across all screens.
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
                <h3 className="settings-card-title">Cafe Profile Details</h3>
                <p className="settings-card-subtitle">Official brand identity, location, and owner contacts</p>
              </div>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                color: 'var(--owner-text-secondary)',
                background: 'var(--owner-bg-subtle)',
                padding: '4px 10px',
                borderRadius: '6px',
              }}
            >
              Central Master
            </span>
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

              {/* Cafe Brand Name */}
              <div className="settings-field-group">
                <label className="settings-label">
                  <span>Cafe Brand / Organization Name</span>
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
                    placeholder="e.g. AJALKAR Specialty Cafe & Roastery"
                    required
                  />
                </div>
              </div>

              {/* Central Admin / Owner Name */}
              <div className="settings-field-group">
                <label className="settings-label">
                  <span>Central Owner / Admin Name</span>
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
                  <label className="settings-label">Contact Phone</label>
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
                      placeholder="+91 98220 12345"
                    />
                  </div>
                </div>

                <div className="settings-field-group" style={{ margin: 0 }}>
                  <label className="settings-label">Official Email</label>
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
                      placeholder="admin@ajalkarcafe.com"
                    />
                  </div>
                </div>
              </div>

              {/* 2-Column Row: Address & City */}
              <div className="settings-form-row" style={{ marginTop: '16px' }}>
                <div className="settings-field-group" style={{ margin: 0 }}>
                  <label className="settings-label">Central Office Address</label>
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
                      placeholder="Main High Street, Near FC Road"
                    />
                  </div>
                </div>

                <div className="settings-field-group" style={{ margin: 0 }}>
                  <label className="settings-label">City / Region</label>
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

              {/* Informational Footer Note */}
              <div
                style={{
                  marginTop: '22px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'var(--owner-bg-subtle)',
                  border: '1px solid var(--owner-border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '0.78rem',
                  color: 'var(--owner-text-secondary)',
                }}
              >
                <ShieldCheck size={18} style={{ color: customAccent, flexShrink: 0 }} />
                <span>
                  These details represent the top-level parent entity across branch reports, invoices, and executive audits.
                </span>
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
                <p className="settings-card-subtitle">Set Dark/Light mode and administrative accent palette</p>
              </div>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: customAccent,
                background: `${customAccent}15`,
                padding: '4px 10px',
                borderRadius: '6px',
                letterSpacing: '0.02em',
              }}
            >
              Live Sync
            </span>
          </div>

          <div className="settings-card-body">
            {/* 1. APPEARANCE MODE (LIGHT / DARK / SYSTEM DEFAULT) */}
            <div style={{ marginBottom: '22px' }}>
              <label
                className="settings-label"
                style={{ marginBottom: '10px', fontSize: '0.84rem' }}
              >
                <span>Display Appearance Mode</span>
                <span style={{ fontSize: '0.72rem', color: customAccent, fontWeight: 700 }}>
                  {themeMode === 'system'
                    ? `System (${isDarkEffective ? 'Dark' : 'Light'})`
                    : themeMode === 'dark'
                    ? 'Dark Mode'
                    : 'Light Mode'}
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

                {/* System Default Option */}
                <div
                  className={`theme-mode-card ${themeMode === 'system' ? 'active' : ''}`}
                  onClick={() => handleSelectThemeMode('system')}
                  style={{
                    borderColor: themeMode === 'system' ? customAccent : undefined,
                  }}
                >
                  {themeMode === 'system' && (
                    <div className="theme-mode-check-badge" style={{ backgroundColor: customAccent }}>
                      <Check size={11} strokeWidth={3} />
                    </div>
                  )}
                  <div
                    className="theme-mode-icon-box"
                    style={{
                      background: themeMode === 'system' ? `${customAccent}15` : 'var(--owner-bg-subtle)',
                      color: themeMode === 'system' ? customAccent : 'var(--owner-text-secondary)',
                    }}
                  >
                    <Monitor size={18} />
                  </div>
                  <div className="theme-mode-name">System</div>
                  <div className="theme-mode-caption">Sync with OS</div>
                </div>
              </div>
            </div>

            {/* 2. PRESET PALETTES */}
            <label
              className="settings-label"
              style={{ marginBottom: '10px', fontSize: '0.84rem' }}
            >
              <span>Color Accent Palette</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--owner-text-secondary)', fontWeight: 500 }}>
                5 Curated Themes
              </span>
            </label>

            <div className="theme-palette-grid">
              {PRESET_PALETTES.map((pal) => {
                const isSelected = selectedThemeId === pal.id;
                return (
                  <div
                    key={pal.id}
                    onClick={() => handleSelectPalette(pal)}
                    className={`theme-preset-card ${isSelected ? 'active' : ''}`}
                    style={{
                      borderColor: isSelected ? pal.accentColor : undefined,
                      boxShadow: isSelected ? `0 2px 10px ${pal.accentColor}25` : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        className="theme-swatch-chip"
                        style={{
                          backgroundColor: pal.accentColor,
                          boxShadow: `0 2px 6px ${pal.accentColor}55`,
                        }}
                      >
                        {isSelected && <Check size={15} strokeWidth={3} />}
                      </div>
                      <div>
                        <div
                          style={{
                            fontSize: '0.88rem',
                            fontWeight: isSelected ? 700 : 600,
                            color: 'var(--owner-text-primary)',
                          }}
                        >
                          {pal.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--owner-text-secondary)' }}>
                          {pal.description}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '5px',
                          backgroundColor: pal.bgDark,
                          border: '1px solid rgba(0,0,0,0.1)',
                        }}
                        title={`Dark Base: ${pal.bgDark}`}
                      />
                      <div
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '5px',
                          backgroundColor: pal.accentColor,
                          border: '1px solid rgba(0,0,0,0.1)',
                        }}
                        title={`Accent: ${pal.accentColor}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3. CUSTOM BRAND ACCENT HEX PICKER */}
            <div className="theme-custom-picker-bar">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--owner-text-primary)' }}>
                    Custom Accent Hex Code
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--owner-text-secondary)' }}>
                    Type hex code or click color picker wheel
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="color"
                    value={customAccent}
                    onChange={(e) => handleCustomAccentChange(e.target.value)}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      border: '1px solid var(--owner-border-strong)',
                      cursor: 'pointer',
                      background: 'transparent',
                      padding: '2px',
                    }}
                    aria-label="Pick custom theme color"
                  />
                  <input
                    type="text"
                    value={customAccent.toUpperCase()}
                    onChange={(e) => handleCustomAccentChange(e.target.value)}
                    maxLength={7}
                    style={{
                      width: '84px',
                      padding: '6px 8px',
                      borderRadius: '6px',
                      border: '1px solid var(--owner-border-strong)',
                      fontFamily: 'monospace',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: 'var(--owner-text-primary)',
                      background: 'var(--owner-bg-surface)',
                      textAlign: 'center',
                    }}
                  />
                </div>
              </div>

              {/* Quick Swatch Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--owner-border-subtle)' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--owner-text-secondary)', fontWeight: 600 }}>Quick:</span>
                {QUICK_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => handleCustomAccentChange(hex)}
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      backgroundColor: hex,
                      border: customAccent.toLowerCase() === hex.toLowerCase() ? '2px solid var(--owner-text-primary)' : '1px solid rgba(0,0,0,0.15)',
                      cursor: 'pointer',
                      transition: 'transform 0.1s ease',
                      padding: 0,
                    }}
                    title={`Select ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* 4. LIVE INTERFACE MOCKUP (DYNMICALLY REFLECTS LIGHT/DARK/SYSTEM) */}
            <div
              className="theme-preview-device"
              style={{
                backgroundColor: isDarkEffective ? '#09090B' : '#F1F5F9',
                borderColor: isDarkEffective ? '#27272A' : '#CBD5E1',
                color: isDarkEffective ? '#F8FAFC' : '#0F172A',
                boxShadow: isDarkEffective ? '0 8px 24px rgba(0, 0, 0, 0.4)' : '0 4px 16px rgba(15, 23, 42, 0.08)',
              }}
            >
              <div
                className="theme-preview-topbar"
                style={{
                  borderBottomColor: isDarkEffective ? '#27272A' : '#E2E8F0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: '#EF4444',
                    }}
                  />
                  <div
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: '#F59E0B',
                    }}
                  />
                  <div
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.72rem',
                      color: isDarkEffective ? '#A1A1AA' : '#64748B',
                      marginLeft: '6px',
                      fontWeight: 600,
                    }}
                  >
                    Live Preview ({isDarkEffective ? 'Dark Mode' : 'Light Mode'})
                  </span>
                </div>

                <div
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    color: customAccent,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Eye size={12} />
                  <span>Real-time</span>
                </div>
              </div>

              {/* Mini Topbar Mock */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: isDarkEffective ? '#18181B' : '#FFFFFF',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  marginBottom: '12px',
                  border: isDarkEffective ? '1px solid #27272A' : '1px solid #E2E8F0',
                  boxShadow: isDarkEffective ? 'none' : '0 1px 3px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      background: customAccent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                    }}
                  >
                    {profile.logo ? (
                      <img
                        src={profile.logo}
                        alt="Preview"
                        style={{ width: '100%', height: '100%', borderRadius: '6px', objectFit: 'cover' }}
                      />
                    ) : (
                      'AJ'
                    )}
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: '0.80rem',
                        fontWeight: 700,
                        color: isDarkEffective ? '#F4F4F5' : '#0F172A',
                      }}
                    >
                      {profile.brandName || 'AJALKAR Cafe'}
                    </div>
                    <div
                      style={{
                        fontSize: '0.66rem',
                        color: isDarkEffective ? '#71717A' : '#64748B',
                      }}
                    >
                      Central Admin Portal
                    </div>
                  </div>
                </div>

                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontSize: '0.68rem',
                    fontWeight: 750,
                    color: '#FFFFFF',
                    backgroundColor: customAccent,
                  }}
                >
                  Owner
                </span>
              </div>

              {/* Mini Sample Action & Stat Tile */}
              <div
                className="theme-preview-card-mock"
                style={{
                  background: isDarkEffective ? '#18181B' : '#FFFFFF',
                  border: isDarkEffective ? '1px solid #27272A' : '1px solid #E2E8F0',
                  boxShadow: isDarkEffective ? 'none' : '0 1px 3px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: '0.70rem',
                      color: isDarkEffective ? '#A1A1AA' : '#64748B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Today's System Revenue
                  </div>
                  <div
                    style={{
                      fontSize: '1.15rem',
                      fontWeight: 800,
                      color: isDarkEffective ? '#FFFFFF' : '#0F172A',
                      marginTop: '2px',
                    }}
                  >
                    ₹48,250
                  </div>
                  <div style={{ fontSize: '0.68rem', color: customAccent, fontWeight: 650, marginTop: '2px' }}>
                    +14.8% vs last week
                  </div>
                </div>

                <button
                  type="button"
                  style={{
                    padding: '7px 12px',
                    borderRadius: '7px',
                    background: `linear-gradient(135deg, ${customAccent} 0%, #18181B 100%)`,
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '0.74rem',
                    fontWeight: 650,
                    cursor: 'default',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    boxShadow: `0 2px 8px ${customAccent}40`,
                  }}
                >
                  <span>Sample CTA</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

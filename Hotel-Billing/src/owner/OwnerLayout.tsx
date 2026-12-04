import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';
import {
  Crown,
  LayoutDashboard,
  GitBranch,
  BarChart3,
  LogOut,
  Palette,
  ArrowLeft,
  Coffee,
  Menu,
  X,
  Activity,
  Sparkles,
} from 'lucide-react';
import { useRealTimeConnectionStatus } from '../services/realTimeSyncService';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { CafeLanguageSelector } from '../cafe/components/CafeLanguageSelector';
import { getTrialInfo } from '../utils/trialUtils';
import './ownerStyles.css';

export const OwnerLayout: React.FC = () => {
  const { user, business, logout, selectedBranchId } = useAuth();
  const { activeIndustryCode } = useIndustry();
  const { language, t, tr } = useCafeLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const isMainBranchAdmin = !user?.roles?.some((r: string) => r.toUpperCase().includes('BRANCH'));

  // Mobile sidebar drawer state
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { isConnected } = useRealTimeConnectionStatus();
  const [, setEntitlementTick] = useState(0);
  const [subscriptionAlert, setSubscriptionAlert] = useState<string | null>(null);

  // Load profile and theme from storage or fallbacks
  const [profile, setProfile] = useState<{
    brandName: string;
    ownerName: string;
    logo?: string;
  }>({
    brandName: business?.name || 'AJALKAR Cafe & Bistro',
    ownerName: user?.fullName || user?.username || 'Owner Admin',
    logo: '',
  });

  const [accentColor, setAccentColor] = useState<string>('#C18553');

  const syncSettings = () => {
    try {
      const rawProfile = localStorage.getItem('ajalkar_owner_profile');
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        setProfile((prev) => ({
          ...prev,
          brandName: parsed.brandName || prev.brandName,
          ownerName: parsed.ownerName || prev.ownerName,
          logo: parsed.logo || '',
        }));
      }

      const rawTheme = localStorage.getItem('ajalkar_owner_theme');
      let loadedMode = 'light';
      let activeAccent = '#C18553';
      if (rawTheme) {
        const parsedTheme = JSON.parse(rawTheme);
        if (parsedTheme.accentColor) {
          activeAccent = parsedTheme.accentColor;
        }
        if (parsedTheme.themeMode === 'dark') {
          loadedMode = 'dark';
        }
      }

      setAccentColor(activeAccent);
      document.documentElement.style.setProperty('--owner-theme-accent', activeAccent);
      document.documentElement.setAttribute('data-theme', loadedMode);
    } catch (e) {
      console.error('Error syncing owner settings', e);
    }
  };

  useEffect(() => {
    syncSettings();
    const handleEntitlementRefresh = () => setEntitlementTick((t) => t + 1);
    const handleSubRequired = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      setSubscriptionAlert(detail?.message || 'Subscription required or expired. Please renew your branch plan.');
    };
    window.addEventListener('owner_profile_updated', syncSettings);
    window.addEventListener('owner_theme_updated', syncSettings);
    window.addEventListener('ajalkar_trial_updated', handleEntitlementRefresh);
    window.addEventListener('ajalkar_subscription_required', handleSubRequired);

    return () => {
      window.removeEventListener('owner_profile_updated', syncSettings);
      window.removeEventListener('owner_theme_updated', syncSettings);
      window.removeEventListener('ajalkar_trial_updated', handleEntitlementRefresh);
      window.removeEventListener('ajalkar_subscription_required', handleSubRequired);
    };
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  const returnIndustry = (activeIndustryCode || business?.industryType || 'CAFE').toLowerCase();

  const handleSignOut = () => {
    logout();
    navigate(`/login?industry=${returnIndustry}`, { replace: true });
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--owner-bg-canvas, #F8FAFC)', flexDirection: 'column' }}>
      {/* MOBILE TOP BAR (Shown on <= 1024px screens) */}
      <header className="owner-mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: accentColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {profile.logo ? (
              <img src={profile.logo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Crown size={18} />
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.90rem', fontWeight: 750, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {profile.brandName}
            </div>
            <div style={{ fontSize: '0.64rem', color: accentColor, fontWeight: 700, textTransform: 'uppercase' }}>
              {t.nav?.adminSuite || tr('Admin Panel')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CafeLanguageSelector variant="compact" />
          <button
            type="button"
            className="owner-hamburger-btn"
            onClick={() => setIsMobileOpen((prev) => !prev)}
            aria-label={isMobileOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
          >
            {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', flex: 1, minHeight: 'calc(100vh - 56px)', position: 'relative' }}>
        {/* MOBILE SIDEBAR BACKDROP */}
        <div
          className={`owner-sidebar-backdrop ${isMobileOpen ? 'active' : ''}`}
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />

        {/* 1. DARK EXECUTIVE SIDEBAR (Responsive Drawer on Mobile) */}
        <aside
          className={`owner-sidebar-wrapper ${isMobileOpen ? 'mobile-open' : ''}`}
          style={{
            width: '260px',
            backgroundColor: '#18181B',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flexShrink: 0,
            borderRight: '1px solid #27272A',
            zIndex: 100,
          }}
        >
          <div>
            {/* Header Brand */}
            <div
              style={{
                padding: '20px 18px',
                borderBottom: '1px solid #27272A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    background: accentColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    boxShadow: `0 2px 8px ${accentColor}66`,
                    overflow: 'hidden',
                    flexShrink: 0,
                  }}
                >
                  {profile.logo ? (
                    <img
                      src={profile.logo}
                      alt="Logo"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Crown size={20} />
                  )}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: '0.94rem',
                      fontWeight: 700,
                      color: '#FFFFFF',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={profile.brandName}
                  >
                    {profile.brandName}
                  </div>
                  <span
                    style={{
                      fontSize: '0.66rem',
                      color: accentColor,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {tr('Multi-Branch Admin')}
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '2px 8px',
                      borderRadius: '10px',
                      background: isConnected ? '#064E3B' : '#78350F',
                      color: isConnected ? '#6EE7B7' : '#FCD34D',
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      marginTop: '4px',
                      width: 'fit-content',
                    }}
                  >
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: isConnected ? '#10B981' : '#F59E0B',
                        boxShadow: isConnected ? '0 0 6px #10B981' : 'none',
                        display: 'inline-block',
                      }}
                    />
                    {isConnected ? (t.nav?.realTimeSync || tr('Real-Time Sync')) : (t.nav?.reconnecting || tr('Reconnecting...'))}
                  </div>
                </div>
              </div>

              {/* Close Button on Mobile Drawer */}
              <button
                type="button"
                onClick={() => setIsMobileOpen(false)}
                className="owner-hamburger-btn mobile-only"
                style={{ display: isMobileOpen ? 'flex' : 'none' }}
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Central Navigation */}
            <div style={{ padding: '16px 12px' }}>
              <div
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: '#71717A',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '0 12px 10px',
                }}
              >
                {tr('Admin Modules')}
              </div>

              <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {/* 1. Overview */}
                <NavLink
                  to="/owner/dashboard"
                  end
                  className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
                  style={({ isActive }) =>
                    isActive
                      ? {
                          backgroundColor: '#27272A',
                          color: '#FFFFFF',
                          borderLeft: `3px solid ${accentColor}`,
                        }
                      : {}
                  }
                >
                  <LayoutDashboard size={17} style={{ color: (location.pathname === '/owner/dashboard' || location.pathname === '/owner') ? accentColor : '#94A3B8' }} />
                  <span>{t.nav?.overview || tr('Overview')}</span>
                </NavLink>

                {/* 2. Branch Management */}
                <NavLink
                  to="/owner/branches"
                  className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
                  style={({ isActive }) =>
                    isActive
                      ? {
                          backgroundColor: '#27272A',
                          color: '#FFFFFF',
                          borderLeft: `3px solid ${accentColor}`,
                        }
                      : {}
                  }
                >
                  <GitBranch size={17} style={{ color: location.pathname.includes('/branches') ? accentColor : '#94A3B8' }} />
                  <span>{t.nav?.branchManagement || tr('Branch Management')}</span>
                </NavLink>

                {/* 3. Reports & Analytics */}
                <NavLink
                  to="/owner/reports"
                  className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
                  style={({ isActive }) =>
                    isActive
                      ? {
                          backgroundColor: '#27272A',
                          color: '#FFFFFF',
                          borderLeft: `3px solid ${accentColor}`,
                        }
                      : {}
                  }
                >
                  <BarChart3 size={17} style={{ color: location.pathname.includes('/reports') ? accentColor : '#94A3B8' }} />
                  <span>{t.nav?.chainIntelligence || tr('Reports & Analytics')}</span>
                </NavLink>

                {/* 4. Subscription & Plans */}
                <NavLink
                  to="/owner/plans"
                  className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
                  style={({ isActive }) =>
                    isActive
                      ? {
                          backgroundColor: '#27272A',
                          color: '#FFFFFF',
                          borderLeft: `3px solid ${accentColor}`,
                        }
                      : {}
                  }
                >
                  <Sparkles size={17} style={{ color: location.pathname.includes('/plans') ? accentColor : '#94A3B8' }} />
                  <span>{tr('Subscription & Plans')}</span>
                </NavLink>

                {/* 5. Settings & Theme */}
                <NavLink
                  to="/owner/settings"
                  className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
                  style={({ isActive }) =>
                    isActive
                      ? {
                          backgroundColor: '#27272A',
                          color: '#FFFFFF',
                          borderLeft: `3px solid ${accentColor}`,
                        }
                      : {}
                  }
                >
                  <Palette size={17} style={{ color: location.pathname.includes('/settings') ? accentColor : '#94A3B8' }} />
                  <span>{t.nav?.themeSettings || tr('Settings & Theme')}</span>
                </NavLink>
              </nav>
            </div>
          </div>

          {/* Bottom Actions */}
          <div style={{ padding: '16px 14px', borderTop: '1px solid #27272A', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {/* Return Button to Branch POS */}
            <button
              type="button"
              onClick={() => navigate(`/${returnIndustry}/dashboard`)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                background: '#27272A',
                color: '#F4F4F5',
                border: '1px solid #3F3F46',
                fontSize: '0.80rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = accentColor;
                e.currentTarget.style.color = '#FFFFFF';
                e.currentTarget.style.borderColor = accentColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#27272A';
                e.currentTarget.style.color = '#F4F4F5';
                e.currentTarget.style.borderColor = '#3F3F46';
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <ArrowLeft size={14} />
                {t.nav?.returnToPos || tr('Return to Cafe POS')}
              </span>
              <span style={{ fontSize: '0.70rem', opacity: 0.7 }}>{t.nav?.outlet || tr('Outlet')}</span>
            </button>

            {/* Admin Sign Out */}
            <button
              type="button"
              onClick={handleSignOut}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                background: 'transparent',
                color: '#A1A1AA',
                border: 'none',
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#EF4444';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#A1A1AA';
              }}
            >
              <LogOut size={14} />
              <span>{t.nav?.signOut || tr('Sign Out')}</span>
            </button>
          </div>
        </aside>

        {/* 2. MAIN CONTENT VIEW */}
        <main style={{ flex: 1, minWidth: 0, overflowY: 'auto', maxHeight: 'calc(100vh - 56px)', display: 'flex', flexDirection: 'column' }}>
          {/* Executive Top Bar with Trial Pill for Admin Suite */}
          <div
            style={{
              padding: '12px 24px',
              background: 'var(--owner-bg-surface, #FFFFFF)',
              borderBottom: '1px solid var(--owner-border, #E2E8F0)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: accentColor,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  background: `${accentColor}18`,
                  padding: '3px 10px',
                  borderRadius: '6px',
                }}
              >
                {t.nav?.adminSuite || tr('ADMIN SUITE')}
              </span>
              <span style={{ fontSize: '0.80rem', color: '#64748B', fontWeight: 500 }}>
                {location.pathname.includes('/branches')
                  ? tr('Branch Outlet Management')
                  : location.pathname.includes('/reports')
                  ? tr('Reports & Chain Intelligence')
                  : location.pathname.includes('/plans')
                  ? tr('Subscription & Plans')
                  : location.pathname.includes('/settings')
                  ? tr('Theme & Profile Settings')
                  : tr('Executive Dashboard')}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {/* Executive Language Selector */}
              <CafeLanguageSelector variant="compact" />

              {/* Trial Pill (Admin Page) */}
              {isMainBranchAdmin && (() => {
                const trial = getTrialInfo(user?.businessId);
                return (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: trial.isExpiringSoon ? '#FEF2F2' : '#FEF3C7',
                      border: `1px solid ${trial.isExpiringSoon ? '#FCA5A5' : '#FDE68A'}`,
                      padding: '5px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: trial.isExpiringSoon ? '#991B1B' : '#92400E',
                    }}
                  >
                    <span style={{ color: trial.isExpiringSoon ? '#DC2626' : '#D97706' }}>⚡</span>
                    <span>
                      {trial.subscriptionStatus === 'ACTIVE'
                        ? trial.formattedStatus
                        : language === 'mr'
                        ? `२८ दिवस मोफत चाचणी • ${trial.daysRemaining} दिवस शिल्लक`
                        : language === 'hi'
                        ? `२८ दिन फ्री ट्रायल • ${trial.daysRemaining} दिन शेष`
                        : trial.formattedStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/owner/plans')}
                      style={{
                        background: trial.isExpiringSoon ? '#DC2626' : '#D97706',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '3px 9px',
                        borderRadius: '5px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginLeft: '4px',
                      }}
                    >
                      {t.nav?.renew || tr('Renew')}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>

          {subscriptionAlert && (
            <div style={{ marginBottom: '16px', padding: '12px 16px', borderRadius: '10px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{subscriptionAlert}</span>
              <button
                type="button"
                onClick={() => {
                  setSubscriptionAlert(null);
                  navigate('/owner/plans');
                }}
                style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', padding: '6px 14px', borderRadius: '7px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Renew Plan Now
              </button>
            </div>
          )}

          <Outlet />
        </main>
      </div>
    </div>
  );
};

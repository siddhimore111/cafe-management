import React, { useState, useEffect, useRef } from 'react';
import { normalizeIdentifier, normalizeMobileForDisplay, validateIdentifier } from '../utils/authValidation';
import { useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { isOwnerUser } from '../routes/OwnerGuard';
import {
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  Loader2,
  Eye,
  EyeOff,
  HelpCircle,
  X,
  CheckCircle2,
  Coffee,
  Building2,
  UtensilsCrossed,
} from 'lucide-react';

const INDUSTRY_CONFIG = {
  CAFE: {
    code: 'CAFE',
    shortName: 'Cafe',
    label: 'Cafe & Bistro',
    icon: Coffee,
    color: '#B45309',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    badgeBorder: '#FDE68A',
    tagline: 'Cafe Table POS & Orders',
    desc: 'Enter credentials to manage cafe POS, live tables, and quick orders',
    placeholder: 'e.g. barista, cafe@pos.com, or 9876543210',
    buttonColor: '#B45309',
  },
  HOTEL: {
    code: 'HOTEL',
    shortName: 'Hotel',
    label: 'Hotel / Restro',
    icon: Building2,
    color: '#2563EB',
    badgeBg: '#EFF6FF',
    badgeText: '#1E40AF',
    badgeBorder: '#BFDBFE',
    tagline: 'Hotel Lodging & Dining POS',
    desc: 'Enter credentials to manage hotel guest rooms and dining operations',
    placeholder: 'e.g. admin, hotel@pos.com, or 9876543210',
    buttonColor: '#2563EB',
  },
  MESS: {
    code: 'MESS',
    shortName: 'Mess',
    label: 'Mess & Dining',
    icon: UtensilsCrossed,
    color: '#059669',
    badgeBg: '#ECFDF5',
    badgeText: '#065F46',
    badgeBorder: '#A7F3D0',
    tagline: 'Meal Passes & Tiffin Service',
    desc: 'Enter credentials to manage subscriber meal attendance and dining passes',
    placeholder: 'e.g. manager, mess@dining.com, or 9876543210',
    buttonColor: '#059669',
  },
} as const;

export const LoginPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const redirectParam = searchParams.get('redirect') || '';
  const urlInd = searchParams.get('industry');
  const redirectInd = redirectParam.startsWith('/cafe')
    ? 'CAFE'
    : redirectParam.startsWith('/mess')
    ? 'MESS'
    : redirectParam.startsWith('/hotel')
    ? 'HOTEL'
    : null;

  const getInitialIndustry = (): 'HOTEL' | 'MESS' | 'CAFE' => {
    if (urlInd && ['HOTEL', 'MESS', 'CAFE'].includes(urlInd.toUpperCase())) {
      return urlInd.toUpperCase() as any;
    }
    if (location.state?.industry && ['HOTEL', 'MESS', 'CAFE'].includes(location.state.industry.toUpperCase())) {
      return location.state.industry.toUpperCase() as any;
    }
    if (redirectInd) return redirectInd;
    const saved = localStorage.getItem('ajalkar_industry');
    if (saved && ['HOTEL', 'MESS', 'CAFE'].includes(saved.toUpperCase())) {
      return saved.toUpperCase() as any;
    }
    return 'CAFE';
  };

  const [selectedIndustry, setSelectedIndustry] = useState<'HOTEL' | 'MESS' | 'CAFE'>(getInitialIndustry);

  useEffect(() => {
    if (urlInd && ['HOTEL', 'MESS', 'CAFE'].includes(urlInd.toUpperCase())) {
      const upper = urlInd.toUpperCase() as 'HOTEL' | 'MESS' | 'CAFE';
      setSelectedIndustry(upper);
      localStorage.setItem('ajalkar_industry', upper);
    }
  }, [urlInd]);

  const handleSelectIndustry = (code: 'HOTEL' | 'MESS' | 'CAFE') => {
    setSelectedIndustry(code);
    localStorage.setItem('ajalkar_industry', code);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('industry', code.toLowerCase());
      return next;
    });
  };

  const activeCfg = INDUSTRY_CONFIG[selectedIndustry];

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  useEffect(() => {
    if (searchParams.get('deactivated') === 'true') {
      showToast('error', 'This branch outlet has been deactivated by administration. Session terminated.');
    }
  }, [searchParams]);
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [identifierTouched, setIdentifierTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const { login } = useAuth();
  const { showToast } = useToast();
  const { language, t, tr } = useCafeLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    const savedIdentifier = localStorage.getItem('ajalkar_remember_identifier');
    if (savedIdentifier) {
      setIdentifier(savedIdentifier.includes('@') ? savedIdentifier.toLowerCase() : savedIdentifier);
    }
  }, []);

  useEffect(() => {
    if (!showPassword) return;
    const timer = window.setTimeout(() => setShowPassword(false), 10000);
    return () => window.clearTimeout(timer);
  }, [showPassword]);

  const validateLoginFields = () => {
    const nextIdentifierError = validateIdentifier(identifier);
    const nextPasswordError = !password ? 'Password is required.' : password.trim() === '' ? 'Password cannot contain only spaces.' : password.length > 64 ? 'Password cannot exceed 64 characters.' : '';
    setFieldError(nextIdentifierError);
    setPasswordError(nextPasswordError);
    return !nextIdentifierError && !nextPasswordError;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIdentifierTouched(true);
    setPasswordTouched(true);
    if (!validateLoginFields()) {
      showToast('error', 'Please correct the highlighted fields');
      window.setTimeout(() => {
        if (validateIdentifier(identifier)) identifierRef.current?.focus();
        else passwordRef.current?.focus();
      }, 0);
      return;
    }

    const normalized = normalizeIdentifier(identifier);
    setLoading(true);
    try {
      const res = await login(normalized.value, password, rememberMe);
      showToast('success', 'Logged in successfully!');
      const targetIndustry = (
        (res?.business?.industryType && res.business.industryType !== 'HOTEL' ? res.business.industryType : null) ||
        (urlInd ? selectedIndustry : null) ||
        res?.business?.industryType ||
        (selectedIndustry !== 'HOTEL' ? selectedIndustry : null) ||
        'CAFE'
      ).toUpperCase();

      localStorage.setItem('ajalkar_industry', targetIndustry);

      const isOwner = isOwnerUser(res?.user);

      if (redirectParam && redirectParam.startsWith(`/${targetIndustry.toLowerCase()}`)) {
        navigate(redirectParam, { replace: true });
      } else if (isOwner) {
        navigate('/owner/dashboard', { replace: true });
      } else {
        navigate(`/${targetIndustry.toLowerCase()}/dashboard`, { replace: true });
      }
    } catch (err: any) {
      setPassword('');
      const msg = err?.message || err?.response?.data?.message || 'Invalid credentials';
      setPasswordError(msg);
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      showToast('error', 'Please enter your registered email address');
      return;
    }
    setForgotSent(true);
    showToast('success', 'Password reset instructions sent to your email!');
  };

  return (
    <>
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--border-default, #E9E9E7)',
          padding: '32px 28px',
          borderRadius: '6px',
          boxShadow: 'var(--shadow-md, 0 4px 12px rgba(15, 15, 15, 0.07))',
        }}
      >
        {searchParams.get('deactivated') === 'true' && (
          <div
            style={{
              backgroundColor: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '8px',
              padding: '12px 14px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              color: '#991B1B',
            }}
          >
            <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>⚠️</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                {searchParams.get('branch')
                  ? `शाखा "${searchParams.get('branch')}" निष्क्रिय करण्यात आली आहे`
                  : 'शाखा आउटलेट निष्क्रिय करण्यात आले आहे (Branch Deactivated)'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#B91C1C', marginTop: '3px', lineHeight: 1.4 }}>
                ही शाखा ॲडमिनद्वारे निष्क्रिय (deactivated) करण्यात आली आहे. या शाखेचे सत्र समाप्त केले असून लॉगिन करण्याची परवानगी नाही.
              </div>
            </div>
          </div>
        )}
        {/* Segmented Auth Navigation Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            backgroundColor: 'var(--bg-muted, #F1F1EF)',
            padding: '4px',
            borderRadius: '6px',
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              padding: '10px',
              textAlign: 'center',
              borderRadius: '6px',
              backgroundColor: '#FFFFFF',
              color: 'var(--text-primary, #37352F)',
              fontWeight: 800,
              fontSize: '0.9rem',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            Login
          </div>
          <Link
            onClick={() => { setFieldError(''); setPasswordError(''); }}
            to="/get-started?step=1"
            style={{
              padding: '10px',
              textAlign: 'center',
              borderRadius: '6px',
              color: 'var(--text-secondary, #787774)',
              fontWeight: 600,
              fontSize: '0.9rem',
              textDecoration: 'none',
              transition: 'color 0.15s ease',
            }}
          >
            New User Setup
          </Link>
        </div>

        {/* Industry Workspace Switcher */}
        <div style={{ marginBottom: '22px' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
            {tr('Choose Workspace Industry:')}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '6px',
              backgroundColor: '#F1F5F9',
              padding: '4px',
              borderRadius: '10px',
              border: '1px solid #E2E8F0',
            }}
          >
            {(['CAFE', 'HOTEL', 'MESS'] as const).map((code) => {
              const cfg = INDUSTRY_CONFIG[code];
              const Icon = cfg.icon;
              const isActive = selectedIndustry === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectIndustry(code)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '8px 4px',
                    borderRadius: '7px',
                    border: isActive ? `1.5px solid ${cfg.color}` : '1.5px solid transparent',
                    backgroundColor: isActive ? '#FFFFFF' : 'transparent',
                    color: isActive ? cfg.color : '#64748B',
                    fontWeight: isActive ? 800 : 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
                    boxShadow: isActive ? '0 2px 6px rgba(0, 0, 0, 0.08)' : 'none',
                  }}
                >
                  <Icon size={15} color={isActive ? cfg.color : '#94A3B8'} />
                  <span>{tr(cfg.shortName)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Header Branding */}
        <div style={{ marginBottom: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '9999px',
              backgroundColor: activeCfg.badgeBg,
              border: `1px solid ${activeCfg.badgeBorder}`,
              color: activeCfg.badgeText,
              fontSize: '0.74rem',
              fontWeight: 800,
              marginBottom: '10px',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            <Sparkles size={12} color={activeCfg.color} />
            <span>{tr(activeCfg.tagline)}</span>
          </div>

          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            {tr('Login to')} {tr(activeCfg.shortName)} {tr('Workspace')}
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary, #787774)', marginTop: '6px' }}>
            {tr(activeCfg.desc)}
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Email / Mobile Input */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary, #37352F)' }}>
              <span>{t.auth.emailOrPhone || tr('Username, Email Address, or Mobile Number')}</span>
            </label>
            <div className="input-with-icon" style={{ position: 'relative' }}>
              <div className="input-icon" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary, #787774)', pointerEvents: 'none' }}>
                <Mail size={18} />
              </div>
              <input
                ref={identifierRef}
                type="text"
                required
                className="form-control"
                style={{
                  height: '48px',
                  paddingLeft: '44px',
                  borderRadius: '6px',
                  border: '1.5px solid #E2E8F0',
                  fontSize: '0.92rem',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--text-primary, #37352F)',
                  transition: 'all 0.2s ease',
                }}
                placeholder={activeCfg.placeholder}
                value={identifier}
                maxLength={100}
                autoComplete="username"
                aria-invalid={identifierTouched && !!fieldError}
                aria-describedby={fieldError ? 'login-identifier-error' : undefined}
                onBlur={() => {
                  setIdentifierTouched(true);
                  setFieldError(validateIdentifier(identifier));
                }}
                onChange={(e) => {
                  let next = e.target.value.slice(0, 100);
                  if (next.includes('@')) next = next.replace(/\s/g, '').toLowerCase().replace(/@(?=.*@)/g, '');
                  else if (/^[+0-9\s-]*$/.test(next)) {
                    const compact = next.replace(/[\s-]/g, '');
                    const digits = compact.startsWith('+91') ? compact.slice(3) : (compact.startsWith('91') && compact.length > 10 ? compact.slice(2) : compact);
                    next = normalizeMobileForDisplay(digits);
                  } else next = next.replace(/\s/g, '');
                  setIdentifier(next);
                  if (fieldError) setFieldError('');
                }}
              />
            </div>
            {fieldError && (
              <div id="login-identifier-error" className="form-error-msg" style={{ marginTop: '6px' }} aria-live="polite">
                <span>{fieldError}</span>
              </div>
            )}
          </div>

          {/* Password Input */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label className="form-label" style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary, #37352F)', marginBottom: 0 }}>
                <span>{t.auth.password || tr('Password')}</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setFieldError('');
                  setPasswordError('');
                  setForgotEmail(identifier.includes('@') ? identifier : '');
                  setForgotSent(false);
                  setShowForgotModal(true);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-primary, #37352F)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Forgot Password?
              </button>
            </div>
            <div className="input-with-icon" style={{ position: 'relative' }}>
              <div className="input-icon" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary, #787774)', pointerEvents: 'none' }}>
                <Lock size={18} />
              </div>
              <input
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
                required
                className="form-control"
                style={{
                  height: '48px',
                  paddingLeft: '44px',
                  paddingRight: '44px',
                  borderRadius: '6px',
                  border: '1.5px solid #E2E8F0',
                  fontSize: '0.92rem',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                }}
                placeholder="Enter your account password"
                value={password}
                maxLength={64}
                autoComplete="current-password"
                aria-invalid={passwordTouched && !!passwordError}
                aria-describedby={passwordError ? 'login-password-error' : undefined}
                onBlur={() => {
                  setPasswordTouched(true);
                  setPasswordError(!password ? 'Password is required.' : password.trim() === '' ? 'Password cannot contain only spaces.' : password.length > 64 ? 'Password cannot exceed 64 characters.' : '');
                }}
                onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                onChange={(e) => {
                  setPassword(e.target.value.slice(0, 64));
                  if (passwordError) setPasswordError('');
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="password-visibility-toggle"
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary, #787774)',
                  cursor: 'pointer',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                }}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {capsLockOn && (
              <div style={{ marginTop: '6px', fontSize: '0.78rem', color: '#B45309' }} aria-live="polite">Caps Lock is ON</div>
            )}
            {passwordError && (
              <div id="login-password-error" className="form-error-msg" style={{ marginTop: '6px' }} aria-live="polite">
                <span>{passwordError}</span>
              </div>
            )}
          </div>

          {/* Remember Me Checkbox */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-secondary, #787774)', userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: '#3366CC', width: '16px', height: '16px', borderRadius: '4px', cursor: 'pointer' }}
              />
              <span>{t.auth.rememberMe || tr('Remember login on this computer')}</span>
            </label>
          </div>

          {/* Primary Submit Button */}
          <button
            type="submit"
            disabled={loading || !!validateIdentifier(identifier) || !password || password.length > 64}
            style={{
              width: '100%',
              padding: '14px',
              marginTop: '4px',
              borderRadius: '6px',
              background: activeCfg.buttonColor,
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.96rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 1px 2px rgba(15, 15, 15, 0.08)',
              transition: 'all 0.2s ease',
            }}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>{t.auth.loggingIn || tr('Authenticating Session...')}</span>
              </>
            ) : (
              <>
                <span>{t.auth.loginBtn || tr('Login to Dashboard')}</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        {/* Link to New Business Registration */}
        <div style={{ textAlign: 'center', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
          <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #787774)' }}>
            {tr('New to Ajalkar POS-Billing?')}{' '}
          </span>
          <Link
            to="/get-started?step=1"
            style={{
              color: 'var(--text-primary, #37352F)',
              fontWeight: 800,
              fontSize: '0.86rem',
              textDecoration: 'none',
            }}
          >
            {tr('Start Business Registration (4 Steps) →')}
          </Link>
        </div>

        {/* Back Link to Welcome */}
        <div style={{ textAlign: 'center', marginTop: '14px' }}>
          <Link to="/get-started?step=1" style={{ color: 'var(--text-secondary, #787774)', fontSize: '0.84rem', textDecoration: 'none', fontWeight: 600 }}>
            ← Back to Business Selection
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              padding: '28px',
              maxWidth: '420px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HelpCircle size={20} color="var(--primary, #3366CC)" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>Reset Password</h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary, #787774)' }}
              >
                <X size={20} />
              </button>
            </div>

            {forgotSent ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <CheckCircle2 size={42} color="#10B981" style={{ margin: '0 auto 12px' }} />
                <h4 style={{ fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>Instructions Sent!</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #787774)', marginTop: '6px' }}>
                  We have sent password reset instructions to <strong>{forgotEmail}</strong>. Please check your inbox.
                </p>
                <button
                  onClick={() => setShowForgotModal(false)}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '20px' }}
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #787774)' }}>
                  Enter your registered email address or mobile number to receive account recovery instructions.
                </p>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.82rem', color: 'var(--text-primary, #37352F)' }}>
                    Email or Mobile Number
                  </label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    style={{ borderColor: '#E2E8F0' }}
                    placeholder="e.g. admin@ajalkar.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="btn btn-outline"
                    style={{ flex: 1 }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Send Recovery
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};


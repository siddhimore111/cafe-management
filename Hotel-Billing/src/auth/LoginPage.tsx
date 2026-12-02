import React, { useState, useEffect, useRef } from 'react';
import { normalizeIdentifier, normalizeMobileForDisplay, validateIdentifier, isValidEmail, checkPasswordValidationRules } from '../utils/authValidation';
import { useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import { useToast } from '../context/ToastContext';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { isOwnerUser } from '../routes/OwnerGuard';
import { authService } from '../services/authService';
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
  Check,
  CheckCircle2,
  Coffee,
  Building2,
  UtensilsCrossed,
  KeyRound,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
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
} as const;

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '';
  const selectedIndustry = 'CAFE' as const;

  useEffect(() => {
    localStorage.setItem('ajalkar_industry', 'CAFE');
  }, []);

  const activeCfg = INDUSTRY_CONFIG[selectedIndustry];

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const { establishSession } = useSuperAdminAuth();
  useEffect(() => {
    if (searchParams.get('deactivated') === 'true') {
      showToast('error', 'This branch outlet has been deactivated by administration. Session terminated.');
    }
  }, [searchParams]);
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<'REQUEST_OTP' | 'VERIFY_RESET' | 'SUCCESS'>('REQUEST_OTP');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotMaskedEmail, setForgotMaskedEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotTimer, setForgotTimer] = useState(0);
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);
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
      const res = await login(normalized.value, password, rememberMe, requiresTwoFactor ? totpCode.trim() : undefined);
      if (res?.requiresTwoFactor) {
        setRequiresTwoFactor(true);
        showToast('info', 'Enter the 6-digit 2FA verification code for your Super Admin account.');
        return;
      }

      if (res?.user?.userScope === 'PLATFORM') {
        const saRole = res.user.userRole || res.user.roles?.[0] || 'SUPER_ADMIN';
        establishSession({
          token: res.token,
          refreshToken: res.refreshToken,
          tokenType: res.tokenType || 'Bearer',
          expiresInMs: 86400000,
          requiresTwoFactor: false,
          user: {
            id: res.user.id,
            username: res.user.username,
            email: res.user.email,
            fullName: res.user.fullName,
            phone: res.user.phone,
            role: saRole,
            userScope: 'PLATFORM',
            active: res.user.active,
            permissions: (res.user.permissions as any) || ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'MANAGE'],
          },
        });
        showToast('success', 'Signed in to Platform Super Admin!');
        if (redirectParam && redirectParam.startsWith('/superadmin')) {
          navigate(redirectParam, { replace: true });
        } else {
          navigate('/superadmin/dashboard', { replace: true });
        }
        return;
      }

      showToast('success', 'Logged in successfully!');
      const targetIndustry = 'CAFE';

      localStorage.setItem('ajalkar_industry', targetIndustry);

      const storedUserRole = localStorage.getItem('ajalkar_user_role');
      const storedBizType = localStorage.getItem('ajalkar_business_type');
      const userRoles: string[] = Array.isArray(res?.user?.roles) ? res.user.roles : ((res?.user as any)?.role ? [(res?.user as any).role] : []);
      const isOwnerRole = userRoles.some((r: string) => ['OWNER', 'ROLE_OWNER', 'ADMIN', 'ROLE_ADMIN', 'SUPER_ADMIN', 'ROLE_SUPER_ADMIN'].includes(String(r).toUpperCase()));
      const isMultiAdmin =
        isOwnerRole ||
        isOwnerUser(res?.user) ||
        res?.user?.userRole === 'ADMIN_OWNER' ||
        storedUserRole === 'ADMIN_OWNER' ||
        res?.business?.businessType === 'MULTIPLE' ||
        storedBizType === 'MULTIPLE';

      if (isMultiAdmin) {
        if (redirectParam && (redirectParam.startsWith('/owner') || redirectParam.startsWith('/admin'))) {
          navigate(redirectParam, { replace: true });
        } else {
          navigate('/owner/dashboard', { replace: true });
        }
      } else if (redirectParam && redirectParam.startsWith(`/${targetIndustry.toLowerCase()}`)) {
        navigate(redirectParam, { replace: true });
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

  // Countdown timer for resend OTP
  useEffect(() => {
    if (forgotTimer <= 0) return;
    const interval = window.setInterval(() => {
      setForgotTimer((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [forgotTimer]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = forgotIdentifier.trim();
    if (!raw) {
      setForgotError('Please enter your registered email address.');
      return;
    }
    if (!isValidEmail(raw)) {
      setForgotError('Please enter a valid registered email address. Mobile numbers and usernames are not accepted.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await authService.sendPasswordResetOtp(raw.toLowerCase());
      setForgotMaskedEmail(res.maskedEmail || raw.toLowerCase());
      setForgotStep('VERIFY_RESET');
      setForgotTimer(60);
      showToast('success', res.message || 'Verification OTP sent to your registered email!');
    } catch (err: any) {
      const msg = err?.message || 'Could not send OTP. Please check your registered email address.';
      setForgotError(msg);
      showToast('error', msg);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (forgotTimer > 0 || forgotLoading) return;
    const raw = forgotIdentifier.trim();
    if (!raw || !isValidEmail(raw)) {
      setForgotError('Please enter a valid registered email address.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await authService.sendPasswordResetOtp(raw.toLowerCase());
      setForgotTimer(60);
      showToast('success', 'New verification OTP sent to your email!');
    } catch (err: any) {
      const msg = err?.message || 'Failed to resend OTP';
      setForgotError(msg);
      showToast('error', msg);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const otp = forgotOtp.trim();
    const newPwd = forgotNewPassword;
    const confirmPwd = forgotConfirmPassword;

    if (!otp || otp.length !== 6) {
      setForgotError('Please enter the 6-digit verification OTP sent to your registered email.');
      return;
    }
    const ruleStatus = checkPasswordValidationRules(newPwd);
    if (!ruleStatus.isValid) {
      setForgotError('New password does not fulfill all security requirements. Please verify all password rules.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setForgotError('Passwords do not match. Please verify your confirm password.');
      return;
    }

    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await authService.resetPasswordWithOtp(forgotIdentifier.trim().toLowerCase(), otp, newPwd);
      setForgotStep('SUCCESS');
      showToast('success', res.message || 'Password reset successfully!');
    } catch (err: any) {
      const msg = err?.message || 'Password reset failed. Invalid or expired OTP.';
      setForgotError(msg);
      showToast('error', msg);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleFinishForgot = () => {
    setShowForgotModal(false);
    if (forgotIdentifier.trim()) {
      setIdentifier(forgotIdentifier.trim());
    }
    setPassword('');
    window.setTimeout(() => {
      passwordRef.current?.focus();
    }, 100);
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
                  // Ensure all fields are completely blank - no pre-filled or auto-generated values
                  setForgotIdentifier('');
                  setForgotStep('REQUEST_OTP');
                  setForgotOtp('');
                  setForgotNewPassword('');
                  setForgotConfirmPassword('');
                  setForgotError('');
                  setForgotMaskedEmail('');
                  setShowForgotNewPassword(false);
                  setShowForgotConfirmPassword(false);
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

          {/* Optional Super Admin 2FA Code */}
          {requiresTwoFactor && (
            <div style={{ marginTop: '4px' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#1E293B', marginBottom: '6px' }}>
                Two-Factor Authenticator Code (6 digits)
              </label>
              <input
                type="text"
                maxLength={6}
                required
                className="form-control"
                style={{ height: '44px', paddingLeft: '14px', borderRadius: '6px', border: '1.5px solid #4F46E5', fontSize: '0.95rem', letterSpacing: '0.2em' }}
                placeholder="123456"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
              />
            </div>
          )}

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
            {tr('Start Business Registration (3 Steps) →')}
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal with Email OTP Verification */}
      {showForgotModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
            backdropFilter: 'blur(3px)',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              padding: '28px',
              maxWidth: '440px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              border: '1px solid #E2E8F0',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <KeyRound size={22} color={activeCfg.buttonColor} />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', margin: 0 }}>
                  {forgotStep === 'SUCCESS' ? 'Password Reset Complete' : forgotStep === 'VERIFY_RESET' ? 'Verify OTP & Set Password' : 'Forgot Password'}
                </h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary, #787774)' }}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Error Message Box */}
            {forgotError && (
              <div
                style={{
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #F87171',
                  color: '#991B1B',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px',
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{forgotError}</span>
              </div>
            )}

            {/* STEP 1: REQUEST OTP */}
            {forgotStep === 'REQUEST_OTP' && (
              <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5, margin: 0 }}>
                  Enter your registered <strong>Email Address</strong>. A 6-digit verification OTP will be sent to your email for secure account recovery.
                </p>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    Registered Email Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="email"
                      required
                      className="form-control"
                      style={{ borderColor: '#CBD5E1', paddingLeft: '38px' }}
                      placeholder="e.g. user@gmail.com"
                      value={forgotIdentifier}
                      autoComplete="email"
                      onChange={(e) => {
                        setForgotIdentifier(e.target.value.replace(/\s/g, ''));
                        if (forgotError) setForgotError('');
                      }}
                      autoFocus
                    />
                    <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                  </div>
                  {forgotIdentifier.length > 0 && !isValidEmail(forgotIdentifier) && (
                    <div style={{ fontSize: '0.76rem', color: '#DC2626', marginTop: '4px' }}>
                      Please enter a valid registered email address (e.g. name@domain.com)
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="btn btn-outline"
                    style={{ flex: 1 }}
                    disabled={forgotLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{
                      flex: 1.4,
                      backgroundColor: isValidEmail(forgotIdentifier) ? activeCfg.buttonColor : '#94A3B8',
                      borderColor: isValidEmail(forgotIdentifier) ? activeCfg.buttonColor : '#94A3B8',
                      cursor: isValidEmail(forgotIdentifier) && !forgotLoading ? 'pointer' : 'not-allowed',
                    }}
                    disabled={forgotLoading || !isValidEmail(forgotIdentifier)}
                  >
                    {forgotLoading ? (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                        <Loader2 size={16} className="animate-spin" /> Sending OTP...
                      </span>
                    ) : (
                      'Send OTP Code →'
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: VERIFY OTP & ENTER NEW PASSWORD */}
            {forgotStep === 'VERIFY_RESET' && (() => {
              const pwdRules = checkPasswordValidationRules(forgotNewPassword);
              const passwordsMatch = forgotConfirmPassword.length > 0 && forgotNewPassword === forgotConfirmPassword;
              const isReadyToSubmit = forgotOtp.length === 6 && pwdRules.isValid && passwordsMatch;

              return (
                <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div
                    style={{
                      backgroundColor: '#F0FDF4',
                      border: '1px solid #BBF7D0',
                      color: '#166534',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      fontSize: '0.83rem',
                      lineHeight: 1.4,
                    }}
                  >
                    📨 An OTP verification code has been dispatched to <strong>{forgotMaskedEmail}</strong>. Please check your inbox.
                  </div>

                  {/* OTP Input */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                        Enter 6-Digit OTP Code
                      </label>
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={forgotTimer > 0 || forgotLoading}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: forgotTimer > 0 ? '#94A3B8' : activeCfg.buttonColor,
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: forgotTimer > 0 ? 'default' : 'pointer',
                          padding: 0,
                        }}
                      >
                        {forgotTimer > 0 ? `Resend OTP in ${forgotTimer}s` : 'Resend OTP'}
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      className="form-control"
                      style={{
                        borderColor: '#CBD5E1',
                        fontSize: '1.25rem',
                        letterSpacing: '8px',
                        textAlign: 'center',
                        fontWeight: 800,
                        fontFamily: 'monospace',
                      }}
                      placeholder="••••••"
                      value={forgotOtp}
                      autoComplete="one-time-code"
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
                        setForgotOtp(val);
                        if (forgotError) setForgotError('');
                      }}
                      autoFocus
                    />
                  </div>

                  {/* New Password Input */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      New Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showForgotNewPassword ? 'text' : 'password'}
                        required
                        className="form-control"
                        style={{ borderColor: '#CBD5E1', paddingRight: '40px' }}
                        placeholder="Enter your new password"
                        value={forgotNewPassword}
                        autoComplete="new-password"
                        onChange={(e) => {
                          setForgotNewPassword(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#94A3B8',
                          padding: 0,
                        }}
                        title={showForgotNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showForgotNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Password Strength and Rules Checklist */}
                  {forgotNewPassword.length > 0 && (
                    <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Password Strength:</span>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: pwdRules.strengthColor }}>{pwdRules.strengthLabel}</span>
                      </div>
                      <div style={{ width: '100%', height: '5px', backgroundColor: '#E2E8F0', borderRadius: '999px', overflow: 'hidden', marginBottom: '10px' }}>
                        <div
                          style={{
                            width: `${(pwdRules.score / 5) * 100}%`,
                            height: '100%',
                            backgroundColor: pwdRules.strengthColor,
                            transition: 'width 0.3s ease, background-color 0.3s ease',
                          }}
                        />
                      </div>

                      {/* Password Rules Checklist */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '0.74rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: pwdRules.minLength ? '#059669' : '#94A3B8' }}>
                          {pwdRules.minLength ? <Check size={13} color="#059669" /> : <X size={13} color="#CBD5E1" />}
                          <span>Min 8 characters ({forgotNewPassword.length}/8)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: pwdRules.uppercase ? '#059669' : '#94A3B8' }}>
                          {pwdRules.uppercase ? <Check size={13} color="#059669" /> : <X size={13} color="#CBD5E1" />}
                          <span>1 uppercase (A-Z)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: pwdRules.lowercase ? '#059669' : '#94A3B8' }}>
                          {pwdRules.lowercase ? <Check size={13} color="#059669" /> : <X size={13} color="#CBD5E1" />}
                          <span>1 lowercase (a-z)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: pwdRules.number ? '#059669' : '#94A3B8' }}>
                          {pwdRules.number ? <Check size={13} color="#059669" /> : <X size={13} color="#CBD5E1" />}
                          <span>1 number (0-9)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: pwdRules.special ? '#059669' : '#94A3B8' }}>
                          {pwdRules.special ? <Check size={13} color="#059669" /> : <X size={13} color="#CBD5E1" />}
                          <span>1 special symbol (!@#$...)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: pwdRules.noSpaces ? '#059669' : '#94A3B8' }}>
                          {pwdRules.noSpaces ? <Check size={13} color="#059669" /> : <X size={13} color="#CBD5E1" />}
                          <span>No spaces allowed</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Confirm New Password Input */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Confirm New Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showForgotConfirmPassword ? 'text' : 'password'}
                        required
                        className="form-control"
                        style={{
                          borderColor: forgotConfirmPassword.length > 0 ? (passwordsMatch ? '#10B981' : '#EF4444') : '#CBD5E1',
                          paddingRight: '40px',
                        }}
                        placeholder="Re-enter new password"
                        value={forgotConfirmPassword}
                        autoComplete="new-password"
                        onChange={(e) => {
                          setForgotConfirmPassword(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotConfirmPassword(!showForgotConfirmPassword)}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#94A3B8',
                          padding: 0,
                        }}
                        title={showForgotConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showForgotConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {forgotConfirmPassword.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px', fontSize: '0.76rem', color: passwordsMatch ? '#059669' : '#DC2626' }}>
                        {passwordsMatch ? <Check size={14} color="#059669" /> : <X size={14} color="#DC2626" />}
                        <span>{passwordsMatch ? 'Passwords match' : 'Passwords do not match'}</span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('REQUEST_OTP');
                        setForgotError('');
                      }}
                      className="btn btn-outline"
                      style={{ flex: 1 }}
                      disabled={forgotLoading}
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{
                        flex: 1.5,
                        backgroundColor: isReadyToSubmit ? activeCfg.buttonColor : '#94A3B8',
                        borderColor: isReadyToSubmit ? activeCfg.buttonColor : '#94A3B8',
                        cursor: isReadyToSubmit && !forgotLoading ? 'pointer' : 'not-allowed',
                      }}
                      disabled={forgotLoading || !isReadyToSubmit}
                    >
                      {forgotLoading ? (
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <Loader2 size={16} className="animate-spin" /> Resetting...
                        </span>
                      ) : (
                        'Reset Password'
                      )}
                    </button>
                  </div>
                </form>
              );
            })()}

            {/* STEP 3: SUCCESS */}
            {forgotStep === 'SUCCESS' && (
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#ECFDF5',
                    color: '#10B981',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                  }}
                >
                  <ShieldCheck size={36} />
                </div>
                <h4 style={{ fontWeight: 800, fontSize: '1.15rem', color: '#1E293B', marginBottom: '8px' }}>
                  Password Reset Successfully!
                </h4>
                <p style={{ fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5, marginBottom: '20px' }}>
                  Your password has been securely updated. You can now log into your account using your new credentials.
                </p>
                <button
                  type="button"
                  onClick={handleFinishForgot}
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontWeight: 800,
                    backgroundColor: activeCfg.buttonColor,
                    borderColor: activeCfg.buttonColor,
                  }}
                >
                  Login to Your Account →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};


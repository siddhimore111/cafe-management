import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, KeyRound, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useSuperAdminAuth } from '../../../context/SuperAdminAuthContext';
import { superAdminApi } from '../../../services/superAdminApi';
import '../superadmin.css';

export const SuperAdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isLoading } = useSuperAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requires2fa, setRequires2fa] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [fpStep, setFpStep] = useState<1 | 2>(1);
  const [fpEmail, setFpEmail] = useState('');
  const [fpOtp, setFpOtp] = useState('');
  const [fpNewPwd, setFpNewPwd] = useState('');
  const [fpStatus, setFpStatus] = useState<string | null>(null);
  const [fpBusy, setFpBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Email/username and password are required.');
      return;
    }
    try {
      const res = await login(email.trim(), password, requires2fa ? totpCode.trim() : undefined);
      if (res.requiresTwoFactor) {
        setRequires2fa(true);
        return;
      }
      const redirect = searchParams.get('redirect');
      navigate(redirect && redirect.startsWith('/superadmin') ? redirect : '/superadmin/dashboard', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Authentication failed');
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpBusy(true);
    setFpStatus(null);
    try {
      await superAdminApi.post('/superadmin/auth/forgot-password/send-otp', { email: fpEmail.trim() });
      setFpStep(2);
      setFpStatus('OTP dispatched to your registered email.');
    } catch (err: any) {
      setFpStatus(err?.message || 'Could not send OTP.');
    } finally {
      setFpBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpBusy(true);
    setFpStatus(null);
    try {
      await superAdminApi.post('/superadmin/auth/forgot-password/reset', {
        email: fpEmail.trim(),
        otp: fpOtp.trim(),
        newPassword: fpNewPwd,
      });
      setFpStatus('Password updated. You can now sign in.');
      setTimeout(() => {
        setForgotOpen(false);
        setFpStep(1);
        setFpOtp('');
        setFpNewPwd('');
        setFpStatus(null);
      }, 1500);
    } catch (err: any) {
      setFpStatus(err?.message || 'Password reset failed.');
    } finally {
      setFpBusy(false);
    }
  };

  return (
    <div className="sa-login-shell" style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #0F172A 100%)',
      padding: '24px',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '450px',
        background: '#FFFFFF',
        borderRadius: '18px',
        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
        padding: '36px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #4F46E5, #2563EB)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
          }}>
            <ShieldCheck size={25} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 700, color: '#0F172A' }}>
              Platform Super Admin
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '14px', color: '#475569' }}>
              Centralized SaaS Governance & Billing Control
            </p>
          </div>
        </div>

        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 13px',
            borderRadius: '10px',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#B91C1C',
            fontSize: '14px',
            marginBottom: '16px',
          }}>
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              Platform Email or Username
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@company.com"
                autoComplete="username"
                disabled={requires2fa}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 38px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                disabled={requires2fa}
                style={{
                  width: '100%',
                  padding: '10px 38px 10px 38px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#475569',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {requires2fa && (
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                2FA Authenticator Code (6 digits)
              </label>
              <div style={{ position: 'relative' }}>
                <KeyRound size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                <input
                  type="text"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 38px',
                    borderRadius: '10px',
                    border: '1px solid #4F46E5',
                    fontSize: '15px',
                    letterSpacing: '0.2em',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <span style={{ fontSize: '13.5px', color: '#475569' }}>
              Restricted to Platform Admins
            </span>
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#4F46E5',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #4F46E5, #2563EB)',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <span>{isLoading ? 'Verifying...' : requires2fa ? 'Verify 2FA & Sign In' : 'Sign In to Super Admin'}</span>
            <ArrowRight size={16} />
          </button>
        </form>
      </div>

      {forgotOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          zIndex: 1000,
        }}>
          <div style={{
            width: '100%',
            maxWidth: '400px',
            background: '#fff',
            borderRadius: '14px',
            padding: '24px',
          }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '17px', color: '#0F172A' }}>Reset Platform Password</h3>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#475569' }}>
              {fpStep === 1 ? 'Enter your registered platform email to receive an OTP.' : 'Enter the OTP and choose a new password.'}
            </p>
            {fpStatus && (
              <div style={{ padding: '8px 12px', background: '#EEF2FF', color: '#3730A3', borderRadius: '8px', fontSize: '13px', marginBottom: '12px' }}>
                {fpStatus}
              </div>
            )}
            {fpStep === 1 ? (
              <form onSubmit={handleSendOtp}>
                <input
                  type="email"
                  required
                  value={fpEmail}
                  onChange={(e) => setFpEmail(e.target.value)}
                  placeholder="Registered email"
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', marginBottom: '14px', boxSizing: 'border-box' }}
                />
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setForgotOpen(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer' }}>Cancel</button>
                  <button type="submit" disabled={fpBusy} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#4F46E5', color: '#fff', cursor: 'pointer' }}>
                    {fpBusy ? 'Sending...' : 'Send OTP'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword}>
                <input
                  type="text"
                  required
                  value={fpOtp}
                  onChange={(e) => setFpOtp(e.target.value)}
                  placeholder="Enter OTP"
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', marginBottom: '10px', boxSizing: 'border-box' }}
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={fpNewPwd}
                  onChange={(e) => setFpNewPwd(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', marginBottom: '14px', boxSizing: 'border-box' }}
                />
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setForgotOpen(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer' }}>Cancel</button>
                  <button type="submit" disabled={fpBusy} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#4F46E5', color: '#fff', cursor: 'pointer' }}>
                    {fpBusy ? 'Resetting...' : 'Reset Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

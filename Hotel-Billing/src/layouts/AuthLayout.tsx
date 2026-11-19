import React from 'react';
import { Outlet, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';
import { CafeLanguageSelector } from '../cafe/components/CafeLanguageSelector';

export const AuthLayout: React.FC = () => {
  const { isAuthenticated, business } = useAuth();
  const { activeIndustryCode } = useIndustry();

  if (isAuthenticated) {
    const ind = activeIndustryCode || business?.industryType;
    if (ind && ['HOTEL', 'MESS', 'CAFE'].includes(ind.toUpperCase())) {
      return <Navigate to={`/${ind.toLowerCase()}/dashboard`} replace />;
    }
    return <Navigate to={`/get-started?step=2&industry=${ind || 'HOTEL'}`} replace />;
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'var(--bg-secondary, #F7F7F5)',
        padding: '40px 20px',
        color: 'var(--text-primary, #37352F)',
        fontFamily: 'var(--font-sans)',
        position: 'relative',
      }}
    >
      {/* Top Language Selector */}
      <div style={{ position: 'absolute', top: 20, right: 24, zIndex: 50 }}>
        <CafeLanguageSelector variant="compact" />
      </div>
      {/* Centered Brand Header */}
      <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Link to="/get-started" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '18px' }}>
          <img
            src="/logo.jpg"
            alt="Ajalkar POS-Billing"
            style={{
              width: '96px',
              height: '96px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--border-default, #E9E9E7)',
              boxShadow: 'var(--shadow-sm, 0 1px 3px rgba(15, 15, 15, 0.05))',
              display: 'block',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary, #37352F)' }}>
              Ajalkar POS-Billing
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #787774)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', marginTop: '3px' }}>
              Unified Multi-Industry Suite
            </div>
          </div>
        </Link>
      </div>

      {/* Main Form Box Container */}
      <div style={{ maxWidth: '440px', width: '100%' }} className="animate-fade-in">
        <Outlet />
      </div>

      {/* Bottom Footer Note */}
      <div style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted, #9B9A97)', marginTop: '24px' }}>
        © {new Date().getFullYear()} Ajalkar Software Group. Multi-Industry Restaurant & Lodging Suite.
      </div>
    </div>
  );
};


import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from '../common/Navbar';
import { Sidebar } from '../common/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';

export const MainLayout: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { activeIndustryCode } = useIndustry();
  const location = useLocation();

  // Global offline detection
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (!isAuthenticated) {
    const currentPath = location.pathname + location.search;
    const pathIndustry = location.pathname.startsWith('/cafe')
      ? 'cafe'
      : location.pathname.startsWith('/mess')
      ? 'mess'
      : location.pathname.startsWith('/hotel')
      ? 'hotel'
      : (activeIndustryCode || localStorage.getItem('ajalkar_industry') || 'cafe').toLowerCase();

    return (
      <Navigate
        to={`/login?industry=${pathIndustry}&redirect=${encodeURIComponent(currentPath)}`}
        state={{ industry: pathIndustry.toUpperCase() }}
        replace
      />
    );
  }

  const industry = (activeIndustryCode || 'HOTEL').toLowerCase();

  useEffect(() => {
    document.body.setAttribute('data-industry', industry);
    return () => {
      document.body.removeAttribute('data-industry');
    };
  }, [industry]);

  return (
    <>
      {!isOnline && (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            padding: '10px 20px',
            backgroundColor: '#1E293B',
            color: '#F1F5F9',
            fontSize: '0.875rem',
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
          }}
        >
          <span style={{ fontSize: '18px' }}>📡</span>
          <span>No internet connection — Orders &amp; data will sync when reconnected</span>
          <span
            style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#EF4444',
              animation: 'pulse 1.5s ease-in-out infinite',
              flexShrink: 0,
            }}
          />
        </div>
      )}
      <div className="app-container" data-industry={industry}>
        <Sidebar />
        <main className="main-content">
          <Navbar />
          <div className="page-content animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </>
  );
};

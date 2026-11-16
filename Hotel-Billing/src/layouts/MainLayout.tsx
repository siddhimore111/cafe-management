import React, { useEffect } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from '../common/Navbar';
import { Sidebar } from '../common/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';

export const MainLayout: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { activeIndustryCode } = useIndustry();
  const location = useLocation();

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
    <div className="app-container" data-industry={industry}>
      <Sidebar />
      <main className="main-content">
        <Navbar />
        <div className="page-content animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

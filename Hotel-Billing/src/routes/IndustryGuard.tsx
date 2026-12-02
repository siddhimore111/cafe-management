import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';

interface IndustryGuardProps {
  requiredIndustry: 'CAFE';
  children: React.ReactNode;
}

export const IndustryGuard: React.FC<IndustryGuardProps> = ({ requiredIndustry, children }) => {
  const { isAuthenticated, user } = useAuth();
  const { activeIndustryCode, setIndustryCode } = useIndustry();
  const location = useLocation();

  // 1. If user is not authenticated, redirect to Cafe Login
  if (!isAuthenticated) {
    const currentPath = location.pathname + location.search;
    return (
      <Navigate
        to={`/login?industry=cafe&redirect=${encodeURIComponent(currentPath)}`}
        state={{ industry: 'CAFE' }}
        replace
      />
    );
  }

  const isOwnerOrAdmin =
    user?.username?.toLowerCase() === 'admin' ||
    user?.username?.toLowerCase() === 'owner' ||
    user?.roles?.some((r: string) => ['ROLE_OWNER', 'OWNER', 'ROLE_SUPER_ADMIN', 'ADMIN', 'ROLE_ADMIN', 'CAFE_ADMIN'].includes(r));

  if (isOwnerOrAdmin || activeIndustryCode !== 'CAFE') {
    if (activeIndustryCode !== 'CAFE') {
      setIndustryCode('CAFE');
      localStorage.setItem('ajalkar_industry', 'CAFE');
    }
  }

  void requiredIndustry;
  return <>{children}</>;
};

export const SharedModuleGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { activeIndustryCode, setIndustryCode } = useIndustry();
  const location = useLocation();

  if (!isAuthenticated) {
    const currentPath = location.pathname + location.search;
    return (
      <Navigate
        to={`/login?industry=cafe&redirect=${encodeURIComponent(currentPath)}`}
        state={{ industry: 'CAFE' }}
        replace
      />
    );
  }

  if (activeIndustryCode !== 'CAFE') {
    setIndustryCode('CAFE');
    localStorage.setItem('ajalkar_industry', 'CAFE');
  }

  return <>{children}</>;
};

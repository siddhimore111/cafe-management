import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';

interface IndustryGuardProps {
  requiredIndustry: 'HOTEL' | 'MESS' | 'CAFE';
  children: React.ReactNode;
}

export const IndustryGuard: React.FC<IndustryGuardProps> = ({ requiredIndustry, children }) => {
  const { isAuthenticated, business, user } = useAuth();
  const { activeIndustryCode, setIndustryCode } = useIndustry();
  const location = useLocation();

  // 1. If user is not authenticated, redirect to Login preserving industry and target route
  if (!isAuthenticated) {
    const currentPath = location.pathname + location.search;
    const ind = requiredIndustry.toLowerCase();
    return (
      <Navigate
        to={`/login?industry=${ind}&redirect=${encodeURIComponent(currentPath)}`}
        state={{ industry: requiredIndustry }}
        replace
      />
    );
  }

  const isOwnerOrAdmin =
    user?.username?.toLowerCase() === 'admin' ||
    user?.username?.toLowerCase() === 'owner' ||
    user?.roles?.some((r: string) => ['ROLE_OWNER', 'OWNER', 'ROLE_SUPER_ADMIN', 'ADMIN', 'ROLE_ADMIN', 'CAFE_ADMIN'].includes(r));

  // If user is Admin/Owner accessing any module (especially CAFE), permit immediately and sync active industry
  if (isOwnerOrAdmin && requiredIndustry) {
    if (activeIndustryCode !== requiredIndustry) {
      setIndustryCode(requiredIndustry);
      localStorage.setItem('ajalkar_industry', requiredIndustry);
    }
    return <>{children}</>;
  }

  // 2. Resolve authorized subscribed industry from user's business profile
  const authorizedIndustry = (business?.industryType?.toUpperCase() ||
    activeIndustryCode ||
    localStorage.getItem('ajalkar_industry') ||
    'CAFE') as 'HOTEL' | 'MESS' | 'CAFE';

  // 3. Strict single-industry restriction for non-admin staff
  if (requiredIndustry !== authorizedIndustry) {
    const authorizedPath = `/${authorizedIndustry.toLowerCase()}/dashboard`;
    return <Navigate to={authorizedPath} replace />;
  }

  // 4. Ensure activeIndustryCode aligns with the authorized industry
  if (activeIndustryCode !== authorizedIndustry) {
    setIndustryCode(authorizedIndustry);
  }

  return <>{children}</>;
};

export const SharedModuleGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, business } = useAuth();
  const { activeIndustryCode, setIndustryCode } = useIndustry();
  const location = useLocation();

  // 1. If user is not authenticated, redirect to Login preserving current context
  if (!isAuthenticated) {
    const currentPath = location.pathname + location.search;
    const ind = (
      activeIndustryCode ||
      localStorage.getItem('ajalkar_industry') ||
      (location.pathname.startsWith('/cafe') ? 'CAFE' : location.pathname.startsWith('/mess') ? 'MESS' : 'CAFE')
    ).toLowerCase();

    return (
      <Navigate
        to={`/login?industry=${ind}&redirect=${encodeURIComponent(currentPath)}`}
        state={{ industry: ind.toUpperCase() }}
        replace
      />
    );
  }

  // 2. Ensure active industry is locked to business subscribed industry
  const authorizedIndustry = (business?.industryType?.toUpperCase() ||
    activeIndustryCode ||
    localStorage.getItem('ajalkar_industry') ||
    'CAFE') as 'HOTEL' | 'MESS' | 'CAFE';

  if (activeIndustryCode !== authorizedIndustry) {
    setIndustryCode(authorizedIndustry);
  }

  return <>{children}</>;
};

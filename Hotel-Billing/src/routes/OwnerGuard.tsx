import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';

interface OwnerGuardProps {
  children: React.ReactNode;
}

export const isOwnerUser = (user: any): boolean => {
  if (!user) return false;

  const username = String(user.username || '').toLowerCase().trim();
  const roles: string[] = Array.isArray(user.roles) ? user.roles : (user.role ? [user.role] : []);
  const normalized = roles.map((r: string) => String(r).toUpperCase());

  // Any role containing BRANCH (e.g. BRANCH_ADMIN, ROLE_BRANCH_ADMIN, BRANCH_USER) is strictly an outlet user
  if (normalized.some((r) => r.includes('BRANCH'))) {
    return false;
  }

  // Central Owner / Super Admin usernames always have central owner privileges
  if (username === 'admin' || username === 'owner') {
    return true;
  }

  // If account is tied to a specific branch and doesn't explicitly possess top-level OWNER role, deny owner access
  if (user.branchId && !normalized.includes('OWNER') && !normalized.includes('ROLE_OWNER')) {
    return false;
  }

  return (
    normalized.includes('HOTEL_OWNER') ||
    normalized.includes('HOTEL_ADMIN') ||
    normalized.includes('ROLE_ADMIN') ||
    normalized.includes('ADMIN') ||
    normalized.includes('OWNER') ||
    normalized.includes('ROLE_OWNER')
  );
};

export const OwnerGuard: React.FC<OwnerGuardProps> = ({ children }) => {
  const { isAuthenticated, user, business } = useAuth();
  const { activeIndustryCode } = useIndustry();
  const location = useLocation();

  if (!isAuthenticated) {
    const ind = (business?.industryType || activeIndustryCode || 'hotel').toLowerCase();
    return (
      <Navigate
        to={`/login?industry=${ind}&redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  // If user is a branch-level admin/staff without owner privileges, route to operational dashboard
  if (!isOwnerUser(user)) {
    const ind = (business?.industryType || activeIndustryCode || 'cafe').toLowerCase();
    return <Navigate to={`/${ind}/dashboard`} replace />;
  }

  return <>{children}</>;
};

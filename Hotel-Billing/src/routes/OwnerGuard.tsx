import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';

interface OwnerGuardProps {
  children: React.ReactNode;
}

export const isBranchUser = (user: any): boolean => {
  if (!user) return false;
  const roles: string[] = Array.isArray(user.roles) ? user.roles : (user.role ? [user.role] : []);
  const normalized = roles.map((r: string) => String(r).toUpperCase());
  return normalized.some((r) =>
    r.includes('BRANCH') ||
    r.includes('CASHIER') ||
    r.includes('WAITER') ||
    r.includes('KITCHEN') ||
    r.includes('STAFF')
  );
};

export const isSingleUserUser = (user: any): boolean => {
  if (!user) return false;
  if (isBranchUser(user)) return false;

  const roles: string[] = Array.isArray(user.roles) ? user.roles : (user.role ? [user.role] : []);
  const normalized = roles.map((r: string) => String(r).toUpperCase());
  const storedUserRole = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_user_role') : null;
  const userRole = String(user.userRole || storedUserRole || '').toUpperCase();
  const storedBizType = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_business_type') : null;
  const businessType = String(user.businessType || storedBizType || '').toUpperCase();

  return (
    userRole === 'SINGLE_USER' ||
    userRole.includes('SINGLE') ||
    businessType === 'SINGLE' ||
    normalized.some((r) => r.includes('SINGLE_USER') || r === 'ROLE_SINGLE_USER' || r === 'SINGLE')
  );
};

export const isOwnerUser = (user: any): boolean => {
  if (!user) return false;

  const username = String(user.username || '').toLowerCase().trim();
  const roles: string[] = Array.isArray(user.roles) ? user.roles : (user.role ? [user.role] : []);
  const normalized = roles.map((r: string) => String(r).toUpperCase());
  const storedUserRole = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_user_role') : null;
  const userRole = String(user.userRole || storedUserRole || '').toUpperCase();
  const storedBizType = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_business_type') : null;
  const businessType = String(user.businessType || storedBizType || '').toUpperCase();

  // Any role containing BRANCH (e.g. BRANCH_ADMIN, ROLE_BRANCH_ADMIN, BRANCH_USER) is strictly an outlet user
  if (normalized.some((r) => r.includes('BRANCH'))) {
    return false;
  }

  // Explicit SINGLE_USER role is strictly an operator / single user
  if (userRole === 'SINGLE_USER') {
    return false;
  }

  // Central Owner / Super Admin usernames always have central owner privileges
  if (username === 'admin' || username === 'owner') {
    return true;
  }

  // Explicit ADMIN_OWNER role always has owner/admin privileges
  if (userRole === 'ADMIN_OWNER') {
    return true;
  }

  // Multi-outlet admin with ADMIN or OWNER role has owner access
  if (businessType === 'MULTIPLE' && normalized.some((r) => ['ADMIN', 'ROLE_ADMIN', 'OWNER', 'ROLE_OWNER', 'HOTEL_ADMIN', 'HOTEL_OWNER', 'CAFE_ADMIN'].includes(r))) {
    return true;
  }

  // If account is tied to a specific secondary branch (branchId > 1) and doesn't explicitly possess top-level OWNER role, deny owner access
  if (user.branchId && Number(user.branchId) > 1 && !normalized.includes('OWNER') && !normalized.includes('ROLE_OWNER')) {
    return false;
  }

  return (
    normalized.includes('HOTEL_OWNER') ||
    normalized.includes('HOTEL_ADMIN') ||
    normalized.includes('CAFE_ADMIN') ||
    normalized.includes('ROLE_ADMIN') ||
    normalized.includes('ADMIN') ||
    normalized.includes('OWNER') ||
    normalized.includes('ROLE_OWNER') ||
    normalized.includes('ROLE_SUPER_ADMIN') ||
    normalized.includes('SUPER_ADMIN')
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

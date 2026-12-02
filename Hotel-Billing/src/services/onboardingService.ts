import { authService, RegisterPayload } from './authService';
import { User, Business, Industry } from '../types';
import { getActiveBusinessId } from './cafeService';
<<<<<<< Updated upstream
import { notifySuperAdminSync } from './superAdminSync';
=======
>>>>>>> Stashed changes

export interface OnboardingPayload {
  industryType: 'CAFE';
  businessName: string;
  ownerName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  gstin?: string;
  planId: string;
  billingCycle?: 'MONTHLY' | 'ANNUAL';
  adminPassword?: string;
  businessType?: 'SINGLE' | 'MULTIPLE' | string;
  userRole?: 'ADMIN_OWNER' | 'SINGLE_USER' | string;
}

export interface OnboardingResult {
  token: string;
  tokenType: string;
  user: User;
  business: Business;
  selectedIndustry: Industry;
  dashboardRoute: string;
  message: string;
}

export const onboardingService = {
  completeOnboarding: async (payload: OnboardingPayload): Promise<OnboardingResult> => {
    const cleanEmail = payload.email.trim();
    const cleanName = payload.ownerName.trim() || 'Owner';
    const cleanBusiness = payload.businessName.trim() || 'My Business';
    const cleanPhone = payload.mobile.trim() || '9876543210';
    const password = payload.adminPassword && payload.adminPassword.length >= 6
      ? payload.adminPassword
      : 'Admin@123';

    const registerPayload: RegisterPayload = {
      fullName: cleanName,
      businessName: cleanBusiness,
      username: cleanName,
      email: cleanEmail,
      password: password,
      phone: cleanPhone,
      industryType: payload.industryType,
      businessType: payload.businessType,
      userRole: payload.userRole,
      address: payload.address ? payload.address.trim() : undefined,
      city: payload.city ? payload.city.trim() : undefined,
      state: payload.state ? payload.state.trim() : undefined,
    };

    let token = '';
    let tokenType = 'Bearer';
    let user: User;
    let business: Business;

    const isMultiAdmin = (payload.businessType === 'MULTIPLE' && payload.userRole === 'ADMIN_OWNER') || payload.businessType === 'MULTIPLE';
    const computedDashboardRoute = isMultiAdmin
      ? '/owner/dashboard'
      : `/${payload.industryType.toLowerCase()}/dashboard`;

    try {
      // 1. Attempt genuine registration with Spring Boot backend
      const authRes = await authService.register(registerPayload);
      if (authRes && authRes.token && authRes.user) {
        token = authRes.token;
        tokenType = authRes.tokenType || 'Bearer';
        user = {
          ...authRes.user,
          userRole: payload.userRole || (payload.businessType === 'MULTIPLE' ? 'ADMIN_OWNER' : 'SINGLE_USER'),
          roles: payload.userRole === 'ADMIN_OWNER' || payload.businessType === 'MULTIPLE'
            ? Array.from(new Set([...(authRes.user.roles || []), 'ADMIN', 'ROLE_ADMIN', 'OWNER', 'ROLE_OWNER']))
            : (authRes.user.roles || ['USER']),
          branchId: isMultiAdmin ? undefined : authRes.user.branchId,
        };
        business = {
          ...(authRes.business || {}),
          id: authRes.business?.id || user.businessId || getActiveBusinessId(),
          name: cleanBusiness,
          code: authRes.business?.code || `AJ-${user.businessId || getActiveBusinessId()}`,
          industryType: payload.industryType,
          businessType: payload.businessType || 'SINGLE',
          ownerName: cleanName,
          contactEmail: cleanEmail,
          phone: cleanPhone,
          address: payload.address,
          city: payload.city,
          state: payload.state,
          active: true,
        };
      } else {
        throw new Error('Invalid authentication response received from server');
      }
    } catch (err: any) {
      console.warn('Backend registration failed, attempting fallback login or offline demo mode:', err);
      // If error indicates the user already exists, try logging them in with the provided password
      if (err?.message?.includes('already exists') || err?.message?.includes('Please sign in') || err?.message?.includes('already taken')) {
        try {
          const loginRes = await authService.login(cleanEmail, password);
          if (loginRes && loginRes.token && loginRes.user) {
            token = loginRes.token;
            tokenType = loginRes.tokenType || 'Bearer';
            user = {
              ...loginRes.user,
              userRole: payload.userRole || (payload.businessType === 'MULTIPLE' ? 'ADMIN_OWNER' : 'SINGLE_USER'),
              roles: payload.userRole === 'ADMIN_OWNER' || payload.businessType === 'MULTIPLE'
                ? Array.from(new Set([...(loginRes.user.roles || []), 'ADMIN', 'ROLE_ADMIN', 'OWNER', 'ROLE_OWNER']))
                : (loginRes.user.roles || ['USER']),
              branchId: isMultiAdmin ? undefined : loginRes.user.branchId,
            };
            business = {
              ...(loginRes.business || {}),
              id: loginRes.business?.id || user.businessId || getActiveBusinessId(),
              name: cleanBusiness,
              code: loginRes.business?.code || `AJ-${user.businessId || getActiveBusinessId()}`,
              industryType: payload.industryType,
              businessType: payload.businessType || 'SINGLE',
              ownerName: cleanName,
              contactEmail: cleanEmail,
              phone: cleanPhone,
              address: payload.address,
              city: payload.city,
              state: payload.state,
              active: true,
            };
            return {
              token,
              tokenType,
              user,
              business,
              selectedIndustry: {
                id: 3,
                code: 'CAFE',
                name: 'Cafe & Bistro',
                description: 'Cafe Management System',
                icon: 'coffee',
                active: true,
              },
              dashboardRoute: computedDashboardRoute,
              message: 'Account verified and session activated',
            };
          }
        } catch {
          // If login also fails, rethrow the backend's original error message so user sees it clearly
          throw err;
        }
      }

      // If backend is truly offline/unreachable, create a resilient offline session so user is never blocked
      const isNetworkErr = err?.message?.includes('Network Error') ||
        err?.message?.includes('connect') ||
        err?.message?.includes('503') ||
        err?.message?.includes('offline');

      if (!isNetworkErr) {
        // Validation or business error from backend (e.g. invalid format) - propagate to user
        throw err;
      }

      const assignedRoles = payload.userRole === 'SINGLE_USER'
        ? ['USER', 'STAFF']
        : ['ADMIN', 'ROLE_ADMIN', 'OWNER', 'ROLE_OWNER'];

      const offlineBizId = Math.max(1000, Math.floor(Date.now() / 1000));
      const offlineBranchId = offlineBizId * 10 + 1;

      user = {
        id: offlineBizId,
        businessId: offlineBizId,
        businessName: cleanBusiness,
        username: cleanName,
        fullName: cleanName,
        email: cleanEmail,
        roles: assignedRoles,
        userRole: payload.userRole || (payload.businessType === 'MULTIPLE' ? 'ADMIN_OWNER' : 'SINGLE_USER'),
        branchId: isMultiAdmin ? undefined : offlineBranchId,
        active: true,
      };

      business = {
        id: offlineBizId,
        name: cleanBusiness,
        code: `AJ-${offlineBizId}`,
        industryType: payload.industryType,
        businessType: payload.businessType || 'SINGLE',
        contactEmail: cleanEmail,
        phone: cleanPhone,
        address: payload.address,
        city: payload.city,
        state: payload.state,
        active: true,
      };

      token = 'offline-demo-token';
    }

    const selectedIndustry: Industry = {
      id: 3,
      code: 'CAFE',
      name: 'Cafe & Bistro',
      description: 'Cafe Management System',
      icon: 'coffee',
      active: true,
    };

    notifySuperAdminSync('BUSINESS_REGISTERED', {
      businessId: business.id,
      businessName: business.name,
      ownerName: cleanName,
      email: cleanEmail,
      message: `New business registered: ${business.name}`,
    });

    return {
      token,
      tokenType,
      user,
      business,
      selectedIndustry,
      dashboardRoute: computedDashboardRoute,
      message: 'Onboarding completed successfully',
    };
  },
};

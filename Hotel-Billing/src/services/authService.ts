import api, { delay } from './api';
import { AuthResponse, User, Business } from '../types';

export interface RegisterPayload {
  fullName: string;
  businessName?: string;
  username?: string;
  email: string;
  password: string;
  phone?: string;
  industryType?: string;
  businessType?: string;
  userRole?: string;
  address?: string;
  city?: string;
  state?: string;
}

const MOCK_USER: User = {
  id: 1,
  businessId: 1,
  businessName: 'AJALKAR Cafe & Bistro',
  username: 'admin',
  fullName: 'Administrator',
  email: 'admin@ajalkar.com',
  roles: ['ADMIN'],
  active: true,
};

const MOCK_BUSINESS: Business = {
  id: 1,
  name: 'AJALKAR Cafe & Bistro',
  code: 'AJ-1',
  industryType: 'CAFE',
  active: true,
};

export const authService = {
  login: async (username: string, password: string, totpCode?: string): Promise<AuthResponse> => {
    try {
      const res = await api.post(
        '/auth/login',
        { username, password, totpCode: totpCode || undefined },
        { headers: { Authorization: '' } }
      );
      if (res.data && ((res.data.token && res.data.user) || res.data.requiresTwoFactor)) {
        return res.data as AuthResponse;
      }
      throw new Error('Invalid response from server');
    } catch (err: any) {
      if (err?.response?.status === 403) {
        // Clear any stale local credentials
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('ajalkar_token');
          }
        } catch {}
        const serverMsg = err?.response?.data?.message;
        throw new Error(serverMsg || 'Access Denied (403): Invalid credentials or unauthorized account.');
      }
      if (err?.response?.data?.message) {
        throw new Error(err.response.data.message);
      }
      if (err?.message) {
        throw new Error(err.message);
      }
      throw new Error('Authentication failed. Please verify credentials.');
    }
  },

  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    try {
      const res = await api.post(
        '/auth/register',
        payload,
        { headers: { Authorization: '' } }
      );
      if (res.data && res.data.token && res.data.user) {
        return res.data as AuthResponse;
      }
      throw new Error('Invalid registration response from server');
    } catch (err: any) {
      if (err?.response?.status === 403) {
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('ajalkar_token');
          }
        } catch {}
        const serverMsg = err?.response?.data?.message;
        throw new Error(serverMsg || 'Registration Forbidden (403): Access denied.');
      }
      if (err?.response?.data?.message) {
        throw new Error(err.response.data.message);
      }
      if (err?.message) {
        throw new Error(err.message);
      }
      throw new Error('Registration failed.');
    }
  },

  sendPasswordResetOtp: async (emailOrUsername: string): Promise<{ success: boolean; message: string; maskedEmail?: string }> => {
    try {
      const res = await api.post(
        '/auth/forgot-password/send-otp',
        { emailOrUsername },
        { headers: { Authorization: '' } }
      );
      return {
        success: true,
        message: res.data?.message || 'OTP sent successfully',
        maskedEmail: res.data?.data?.maskedEmail,
      };
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to send OTP';
      throw new Error(msg);
    }
  },

  verifyPasswordResetOtp: async (emailOrUsername: string, otp: string): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await api.post(
        '/auth/forgot-password/verify-otp',
        { emailOrUsername, otp },
        { headers: { Authorization: '' } }
      );
      return {
        success: true,
        message: res.data?.message || 'OTP verified successfully',
      };
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Invalid or expired OTP';
      throw new Error(msg);
    }
  },

  resetPasswordWithOtp: async (emailOrUsername: string, otp: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await api.post(
        '/auth/forgot-password/reset',
        { emailOrUsername, otp, newPassword },
        { headers: { Authorization: '' } }
      );
      return {
        success: true,
        message: res.data?.message || 'Password reset successfully',
      };
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to reset password';
      throw new Error(msg);
    }
  },

  getUsers: async (businessId?: number): Promise<User[]> => {
    try {
      // Do not force businessId: 1 as fallback to prevent businessId mismatch 403 in multi-tenant contexts
      const params = businessId ? { businessId } : undefined;
      const res = await api.get('/auth/users', { params });
      if (Array.isArray(res.data) && res.data.length > 0) {
        return res.data as User[];
      }
    } catch (err: any) {
      console.warn('Could not fetch users list from backend:', err?.response?.status || err?.message);
    }
    return [MOCK_USER];
  },
};

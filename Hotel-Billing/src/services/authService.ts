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
  login: async (username: string, password: string): Promise<AuthResponse> => {
    try {
      const res = await api.post('/auth/login', { username, password });
      if (res.data && res.data.token && res.data.user) {
        return res.data as AuthResponse;
      }
      throw new Error('Invalid response from server');
    } catch (err: any) {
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
      const res = await api.post('/auth/register', payload);
      if (res.data && res.data.token && res.data.user) {
        return res.data as AuthResponse;
      }
      throw new Error('Invalid registration response from server');
    } catch (err: any) {
      if (err?.response?.data?.message) {
        throw new Error(err.response.data.message);
      }
      if (err?.message) {
        throw new Error(err.message);
      }
      throw new Error('Registration failed.');
    }
  },

  getUsers: async (businessId?: number): Promise<User[]> => {
    try {
      const res = await api.get('/auth/users', { params: { businessId: businessId || 1 } });
      if (Array.isArray(res.data) && res.data.length > 0) {
        return res.data as User[];
      }
    } catch {}
    return [MOCK_USER];
  },
};

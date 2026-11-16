import axios from 'axios';

export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const rawBase = import.meta.env.VITE_API_BASE_URL;
const normalizedBaseURL = rawBase
  ? (rawBase.endsWith('/api') ? rawBase : `${rawBase.replace(/\/+$/, '')}/api`)
  : '/api';

export const api = axios.create({
  baseURL: normalizedBaseURL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authInFlight: Promise<string | null> | null = null;

/**
 * Retrieves valid JWT token from localStorage if present.
 */
export const ensureAuthToken = async (): Promise<string | null> => {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem('ajalkar_token');
};

// Attach Authorization Bearer token if present
api.interceptors.request.use(async (config) => {
  try {
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('ajalkar_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch {}
  return config;
});

// Response interceptor: propagate genuine API responses and terminate session on 401 or deactivation (403)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const msg = error?.response?.data?.message || '';
    const isDeactivated = /deactivated|inactive/i.test(msg);

    if (status === 401 || (status === 403 && isDeactivated)) {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('ajalkar_token');
        localStorage.removeItem('ajalkar_user');
        localStorage.removeItem('ajalkar_selected_branch_id');
      }
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        const dest = isDeactivated ? '/login?deactivated=true' : '/login';
        window.location.href = dest;
      }
    }
    if (error?.message === 'Network Error' || error?.code === 'ERR_NETWORK') {
      error.message = 'Network connection unavailable. Please check your network connection.';
    }
    return Promise.reject(error);
  }
);

/**
 * Check backend connectivity status
 */
export const checkBackendHealth = async (): Promise<{ online: boolean; message: string; timestamp: string }> => {
  try {
    // Use /actuator/health — publicly accessible, no JWT required
    const res = await axios.get('/actuator/health', { timeout: 8000 });
    if (res.status === 200 && res.data?.status === 'UP') {
      return { online: true, message: 'Connected to Spring Boot backend', timestamp: new Date().toISOString() };
    }
    return { online: false, message: `Backend status: ${res.data?.status ?? res.status}`, timestamp: new Date().toISOString() };
  } catch (err: any) {
    return { online: false, message: err?.message || 'Backend offline', timestamp: new Date().toISOString() };
  }
};

export default api;

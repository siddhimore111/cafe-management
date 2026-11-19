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
    const data = error?.response?.data;
    const msg = data?.message || error?.message || '';
    const isDeactivated = /deactivated|inactive/i.test(msg);

    // Friendly message categorization for robust UX
    if (status === 400) {
      if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
        const details = Object.entries(data.fieldErrors).map(([f, m]) => `${f}: ${m}`).join(', ');
        error.userFriendlyMessage = `Invalid request: ${details}`;
      } else {
        error.userFriendlyMessage = msg || 'Invalid request details provided.';
      }
    } else if (status === 401) {
      error.userFriendlyMessage = 'Session expired or unauthorized. Please log in again.';
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('ajalkar_token');
        localStorage.removeItem('ajalkar_user');
        localStorage.removeItem('ajalkar_selected_branch_id');
      }
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        const dest = isDeactivated ? '/login?deactivated=true' : '/login';
        window.location.href = dest;
      }
    } else if (status === 402) {
      error.userFriendlyMessage = msg || 'Payment or subscription required to complete this operation.';
    } else if (status === 403) {
      error.userFriendlyMessage = isDeactivated
        ? 'Your account has been deactivated. Contact your administrator.'
        : 'Access denied: You do not have permissions for this action.';
      if (isDeactivated && typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login?deactivated=true';
      }
    } else if (status === 404) {
      error.userFriendlyMessage = msg || 'Requested item or resource was not found.';
    } else if (status === 409) {
      error.userFriendlyMessage = msg || 'Data conflict occurred: record already exists or is locked.';
    } else if (status === 500) {
      error.userFriendlyMessage = 'An internal server error occurred. Please try again or check logs.';
    } else if (status === 501) {
      error.userFriendlyMessage = 'This feature is not implemented on the server yet.';
    } else if (status === 503) {
      error.userFriendlyMessage = 'Service is temporarily unavailable. Please retry in a few moments.';
    }

    if (error?.message === 'Network Error' || error?.code === 'ERR_NETWORK') {
      error.message = 'Network connection unavailable. Please check your network connection.';
      error.userFriendlyMessage = error.message;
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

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

// Attach Authorization Bearer token if present (skip public auth endpoints)
api.interceptors.request.use((config) => {
  try {
    const url = config.url || '';
    const isPublicAuth =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      config.headers?.Authorization === '';

    if (!isPublicAuth && typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('ajalkar_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } else if (isPublicAuth && config.headers) {
      delete config.headers.Authorization;
    }
  } catch {}
  return config;
});

// Response interceptor: propagate genuine API responses and handle auth expiration/403 faithfully
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error.config?.url || '';
    const isPublicAuth = url.includes('/auth/login') || url.includes('/auth/register');

    if ((status === 401 || status === 403) && !isPublicAuth) {
      // Clear expired or invalid token to prevent repeated failed requests
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('ajalkar_token');
        }
      } catch {}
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

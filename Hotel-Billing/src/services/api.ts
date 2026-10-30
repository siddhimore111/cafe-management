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

<<<<<<< HEAD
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
=======
let authInFlight: Promise<string | null> | null = null;

/**
 * Ensures a valid JWT token exists in localStorage.
 * If missing, automatically authenticates with the default backend administrator account.
 */
export const ensureAuthToken = async (): Promise<string | null> => {
  if (typeof localStorage === 'undefined') return null;
  const existingToken = localStorage.getItem('ajalkar_token');
  if (existingToken) return existingToken;

  if (authInFlight) return authInFlight;

  authInFlight = (async () => {
    try {
      const res = await axios.post(
        `${normalizedBaseURL}/auth/login`,
        {
          username: 'admin',
          password: 'admin',
        },
        { timeout: 8000 }
      );
      const token = res.data?.token || res.data?.data?.token;
      if (token) {
        localStorage.setItem('ajalkar_token', token);
        if (!localStorage.getItem('ajalkar_user')) {
          localStorage.setItem(
            'ajalkar_user',
            JSON.stringify({
              id: 1,
              username: 'admin',
              role: 'ADMIN',
              fullName: 'Admin User',
              businessId: 1,
            })
          );
        }
        return token;
      }
    } catch (e) {
      console.warn('Auto-authentication fallback failed:', e);
    } finally {
      authInFlight = null;
    }
    return null;
  })();

  return authInFlight;
};

// Attach Authorization Bearer token if present (or auto-acquire one)
api.interceptors.request.use(async (config) => {
  try {
    if (typeof localStorage !== 'undefined') {
      let token = localStorage.getItem('ajalkar_token');
      if (!token && !config.url?.includes('/auth/login') && !config.url?.includes('/auth/register')) {
        token = await ensureAuthToken();
      }
>>>>>>> feature/report-analytics-module
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } else if (isPublicAuth && config.headers) {
      delete config.headers.Authorization;
    }
  } catch {}
  return config;
});

<<<<<<< HEAD
// Response interceptor: propagate genuine API responses and handle auth expiration/403 faithfully
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error.config?.url || '';
    const isPublicAuth = url.includes('/auth/login') || url.includes('/auth/register');

    if ((status === 401 || status === 403) && !isPublicAuth) {
      // Clear expired or invalid token to prevent repeated failed requests
=======
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string | null) => void; reject: (err: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor: propagate genuine API responses and handle auth expiration faithfully
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error?.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/')
    ) {
      if (isRefreshing) {
        return new Promise<string | null>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (token && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

>>>>>>> feature/report-analytics-module
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('ajalkar_token');
        }
        const newToken = await ensureAuthToken();
        if (newToken) {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          processQueue(null, newToken);
          return api(originalRequest);
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
      } finally {
        isRefreshing = false;
      }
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

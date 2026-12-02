import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, APP_STORAGE_KEYS, getServerUrl } from '../config/api';
import { sanitizePayload } from '../utils/sanitizeEncoding';

let memToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let authInFlight: Promise<string | null> | null = null;
let lastAutoAuthWarnAt = 0;
let lastAutoAuthFailAt = 0;
const AUTO_AUTH_COOLDOWN_MS = 8000;

export const setCachedToken = (token: string | null) => {
  memToken = token;
};

export const getCachedToken = (): string | null => {
  return memToken;
};

/**
 * Validates whether a token string is a well-formed JWT and has not expired.
 */
export const isTokenValid = (token: string | null | undefined): boolean => {
  if (!token || typeof token !== 'string') return false;
  // Offline mock tokens should not be sent to real backend
  if (token.startsWith('dev_') || token.startsWith('admin_dev_') || token.startsWith('local_branch_')) {
    return false;
  }
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    let decodedJson = '';
    if (typeof atob === 'function') {
      decodedJson = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } else {
      // Pure JS base64 decode for React Native Hermes / JSC
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
      const str = base64.replace(/=+$/, '');
      let output = '';
      for (let bc = 0, bs = 0, buffer = 0, idx = 0; idx < str.length; idx++) {
        buffer = chars.indexOf(str.charAt(idx));
        if (~buffer) {
          bs = bc % 4 ? bs * 64 + buffer : buffer;
          if (bc++ % 4) {
            output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)));
          }
        }
      }
      decodedJson = output;
    }
    const payload = JSON.parse(decodedJson);
    if (payload.exp && typeof payload.exp === 'number') {
      // Allow 30 seconds buffer before expiry
      return payload.exp * 1000 > Date.now() + 30000;
    }
    return true;
  } catch {
    return true; // If decoding fails unexpectedly, let backend validate
  }
};

const apiClient = axios.create({
  baseURL: API_BASE_URL,
<<<<<<< Updated upstream
  timeout: 12000,
=======
  timeout: 4500,
>>>>>>> Stashed changes
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/**
 * Ensures a valid JWT token exists in memory and AsyncStorage.
 * If missing or expired, automatically authenticates with the default backend administrator account.
 */
export const ensureAuthToken = async (targetBaseUrl?: string, forceRefresh = false): Promise<string | null> => {
  if (!forceRefresh) {
    if (memToken && isTokenValid(memToken)) {
      return memToken;
    }
    if (Date.now() - lastAutoAuthFailAt < AUTO_AUTH_COOLDOWN_MS) {
      return null;
    }
    try {
      const existingToken = await AsyncStorage.getItem(APP_STORAGE_KEYS.TOKEN);
      if (existingToken && isTokenValid(existingToken)) {
        memToken = existingToken;
        return existingToken;
      }
    } catch (e) {
      // ignore
    }
  }

  if (authInFlight) return authInFlight;

  authInFlight = (async () => {
    try {
      const baseUrl = targetBaseUrl || (await getServerUrl());
      const res = await axios.post(
        `${baseUrl}/auth/login`,
        {
          username: 'admin',
          password: 'admin',
        },
        { timeout: 3000 }
      );
      const token = res.data?.token || res.data?.data?.token;
      if (token) {
        lastAutoAuthFailAt = 0;
        memToken = token;
        await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, token);
        const resolvedRole = (res.data?.user as any)?.role || 'ADMIN';
        await AsyncStorage.setItem(
          APP_STORAGE_KEYS.USER,
          JSON.stringify({
            id: res.data?.user?.id || 1,
            username: res.data?.user?.username || 'admin',
            fullName: res.data?.user?.fullName || 'Admin User',
            role: resolvedRole,
            businessId: res.data?.user?.businessId || 1,
          })
        );
        return token;
      }
    } catch (e) {
      lastAutoAuthFailAt = Date.now();
      if (lastAutoAuthFailAt - lastAutoAuthWarnAt >= 30000) {
        lastAutoAuthWarnAt = lastAutoAuthFailAt;
        console.warn('[apiClient] Auto-auth attempt failed:', (e as any)?.message || e);
      }
    } finally {
      authInFlight = null;
    }
    return null;
  })();

  return authInFlight;
};

apiClient.interceptors.request.use(
  async (config) => {
    try {
      // 1. Instant in-memory baseUrl resolution
      const dynamicBaseUrl = await getServerUrl();
      if (dynamicBaseUrl) {
        config.baseURL = dynamicBaseUrl;
      }

      // 2. Token injection (0ms memory check first)
      let token = memToken;
      if (!token || !isTokenValid(token)) {
        token = await AsyncStorage.getItem(APP_STORAGE_KEYS.TOKEN);
        if (token && isTokenValid(token)) {
          memToken = token;
        } else if (!config.url?.includes('/auth/login')) {
          token = await ensureAuthToken(dynamicBaseUrl);
        }
      }

      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.warn('[apiClient] Request interceptor warning:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    if (response && response.data) {
      response.data = sanitizePayload(response.data);
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    // Auto-recovery on 401 with synchronized mutex
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            try {
              memToken = null;
              await AsyncStorage.removeItem(APP_STORAGE_KEYS.TOKEN);
              const freshToken = await ensureAuthToken(undefined, true);
              return freshToken;
            } finally {
              refreshPromise = null;
            }
          })();
        }

        const freshToken = await refreshPromise;
        if (freshToken && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${freshToken}`;
          return apiClient(originalRequest);
        }
      } catch (retryErr) {
        console.warn('[apiClient] 401 retry failed:', retryErr);
      }
    }

    const status = error.response?.status;
    const data = error.response?.data;
    let message = data?.message || error.message || 'API request failed';

    if (status === 400) {
      if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
        message = `Validation Error: ${Object.entries(data.fieldErrors).map(([k, v]) => `${k} (${v})`).join(', ')}`;
      }
    } else if (status === 402) {
      message = data?.message || 'Payment or subscription required to proceed.';
    } else if (status === 403) {
      message = data?.message || 'Access denied: insufficient permissions to perform this action.';
    } else if (status === 500) {
      message = 'Internal server error. Please retry or contact technical support.';
    } else if (status === 501) {
      message = 'This operation is not implemented on the server.';
    } else if (status === 503) {
      message = 'Backend service is temporarily unavailable. Operating in offline/cached mode.';
    }

    if (message === 'Network Error' || error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
      message = 'Network connection unavailable. Operating in offline/cached mode.';
    }
    const enhancedError = new Error(message);
    (enhancedError as any).status = status;
    (enhancedError as any).response = error.response;
    return Promise.reject(enhancedError);
  }
);

export default apiClient;

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, APP_STORAGE_KEYS, getServerUrl } from '../config/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let authInFlight: Promise<string | null> | null = null;

/**
 * Ensures a valid JWT token exists in AsyncStorage.
 * If missing, automatically authenticates with the default backend administrator account.
 */
export const ensureAuthToken = async (targetBaseUrl?: string): Promise<string | null> => {
  try {
    const existingToken = await AsyncStorage.getItem(APP_STORAGE_KEYS.TOKEN);
    if (existingToken) return existingToken;
  } catch (e) {
    // ignore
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
        { timeout: 8000 }
      );
      const token = res.data?.token || res.data?.data?.token;
      if (token) {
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
      console.warn('[apiClient] Auto-auth fallback attempt failed:', e);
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
      // 1. Dynamic host resolution (handles WiFi IP or custom server IP)
      const dynamicBaseUrl = await getServerUrl();
      if (dynamicBaseUrl) {
        config.baseURL = dynamicBaseUrl;
      }

      // 2. Token injection & Auto-auth if missing
      let token = await AsyncStorage.getItem(APP_STORAGE_KEYS.TOKEN);
      if (!token && !config.url?.includes('/auth/login')) {
        token = await ensureAuthToken(dynamicBaseUrl);
      }

      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // 3. Dynamic language preference
      const savedLang = await AsyncStorage.getItem('@cafe_app_language');
      if (savedLang && config.headers) {
        config.headers['Accept-Language'] = savedLang;
      }
    } catch (e) {
      console.warn('[apiClient] Request interceptor warning:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // Auto-recovery on 401: clear cached token, re-login, and retry the request once
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      originalRequest._retry = true;
      try {
        await AsyncStorage.removeItem(APP_STORAGE_KEYS.TOKEN);
        const freshToken = await ensureAuthToken();
        if (freshToken && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${freshToken}`;
          return apiClient(originalRequest);
        }
      } catch (retryErr) {
        console.warn('[apiClient] 401 retry failed:', retryErr);
      }
    }

    const message = error.response?.data?.message || error.message || 'API request failed';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;

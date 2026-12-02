import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const rawBase = import.meta.env.VITE_API_BASE_URL;
const normalizedBaseURL = rawBase
  ? (rawBase.endsWith('/api') ? rawBase : `${rawBase.replace(/\/+$/, '')}/api`)
  : '/api';

export const SA_TOKEN_KEY = 'ajalkar_sa_token';
export const SA_REFRESH_KEY = 'ajalkar_sa_refresh_token';
export const SA_USER_KEY = 'ajalkar_sa_user';

export const superAdminApi = axios.create({
  baseURL: normalizedBaseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshInFlight: Promise<string | null> | null = null;

export const clearSuperAdminStorage = () => {
  localStorage.removeItem(SA_TOKEN_KEY);
  localStorage.removeItem(SA_REFRESH_KEY);
  localStorage.removeItem(SA_USER_KEY);
};

superAdminApi.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(SA_TOKEN_KEY);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

superAdminApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/superadmin/auth/login') &&
      !originalRequest.url?.includes('/superadmin/auth/refresh')
    ) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem(SA_REFRESH_KEY);
      if (refreshToken) {
        try {
          if (!refreshInFlight) {
            refreshInFlight = axios
              .post(`${normalizedBaseURL}/superadmin/auth/refresh`, { refreshToken })
              .then((res) => {
                const payload = res.data?.data;
                if (payload?.token) {
                  localStorage.setItem(SA_TOKEN_KEY, payload.token);
                  if (payload.refreshToken) {
                    localStorage.setItem(SA_REFRESH_KEY, payload.refreshToken);
                  }
                  if (payload.user) {
                    localStorage.setItem(SA_USER_KEY, JSON.stringify(payload.user));
                  }
                  return payload.token as string;
                }
                return null;
              })
              .catch(() => null)
              .finally(() => {
                refreshInFlight = null;
              });
          }

          const newToken = await refreshInFlight;
          if (newToken && originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return superAdminApi(originalRequest);
          }
        } catch {
          // fall through to clear storage
        }
      }

      clearSuperAdminStorage();
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/superadmin/login')) {
        window.location.href = '/superadmin/login';
      }
    }

    const msg =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Request failed';
    return Promise.reject(new Error(msg));
  }
);

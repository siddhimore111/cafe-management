import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  PlatformUserProfile,
  PermissionCode,
  SuperAdminAuthResponse,
  PlatformApiResponse,
} from '../types/superAdmin';
import {
  superAdminApi,
  SA_TOKEN_KEY,
  SA_REFRESH_KEY,
  SA_USER_KEY,
  clearSuperAdminStorage,
} from '../services/superAdminApi';

interface SuperAdminAuthContextType {
  user: PlatformUserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, totpCode?: string) => Promise<SuperAdminAuthResponse>;
  establishSession: (data: SuperAdminAuthResponse) => void;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  hasPermission: (permission: PermissionCode) => boolean;
  hasRole: (...roles: string[]) => boolean;
}

const SuperAdminAuthContext = createContext<SuperAdminAuthContextType | undefined>(undefined);

export const SuperAdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(SA_TOKEN_KEY));
  const [user, setUser] = useState<PlatformUserProfile | null>(() => {
    try {
      const raw = localStorage.getItem(SA_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem(SA_TOKEN_KEY);
    if (!activeToken) return;
    try {
      const res = await superAdminApi.get<PlatformApiResponse<PlatformUserProfile>>('/superadmin/auth/me');
      if (res.data?.data) {
        setUser(res.data.data);
        localStorage.setItem(SA_USER_KEY, JSON.stringify(res.data.data));
      }
    } catch {
      // handled by interceptor if 401
    }
  }, []);

  useEffect(() => {
    if (token && !user) {
      refreshProfile();
    }
  }, [token, user, refreshProfile]);

  const establishSession = useCallback((data: SuperAdminAuthResponse) => {
    if (data.token && data.user) {
      localStorage.setItem(SA_TOKEN_KEY, data.token);
      if (data.refreshToken) {
        localStorage.setItem(SA_REFRESH_KEY, data.refreshToken);
      }
      localStorage.setItem(SA_USER_KEY, JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    }
  }, []);

  const login = async (email: string, password: string, totpCode?: string): Promise<SuperAdminAuthResponse> => {
    setIsLoading(true);
    try {
      const res = await superAdminApi.post<PlatformApiResponse<SuperAdminAuthResponse>>('/superadmin/auth/login', {
        email,
        password,
        totpCode: totpCode || undefined,
      });
      const data = res.data.data;
      if (data.requiresTwoFactor) {
        return data;
      }
      establishSession(data);
      return data;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (localStorage.getItem(SA_TOKEN_KEY)) {
        await superAdminApi.post('/superadmin/auth/logout');
      }
    } catch {
      // ignore network failure during logout
    } finally {
      clearSuperAdminStorage();
      setToken(null);
      setUser(null);
    }
  };

  const hasPermission = (permission: PermissionCode): boolean => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return Array.isArray(user.permissions) && user.permissions.includes(permission);
  };

  const hasRole = (...roles: string[]): boolean => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return roles.includes(user.role);
  };

  return (
    <SuperAdminAuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        login,
        establishSession,
        logout,
        refreshProfile,
        hasPermission,
        hasRole,
      }}
    >
      {children}
    </SuperAdminAuthContext.Provider>
  );
};

export const useSuperAdminAuth = () => {
  const ctx = useContext(SuperAdminAuthContext);
  if (!ctx) {
    throw new Error('useSuperAdminAuth must be used inside SuperAdminAuthProvider');
  }
  return ctx;
};

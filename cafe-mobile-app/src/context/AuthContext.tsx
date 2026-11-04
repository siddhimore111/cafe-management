import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser } from '../types';
import { APP_STORAGE_KEYS } from '../config/api';
import { authService } from '../services/cafeApi';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  businessId: number;
  branchId: number;
  selectedBranchId: number | null; // null = all branches (Owner view)
  setSelectedBranchId: (id: number | null) => void;
  login: (u: string, p: string) => Promise<boolean>;
  setSession: (u: AuthUser, token: string) => Promise<void>;
  logout: () => Promise<void>;
  retryAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  businessId: 1,
  branchId: 1,
  selectedBranchId: null,
  setSelectedBranchId: () => {},
  login: async () => false,
  setSession: async () => {},
  logout: async () => {},
  retryAuth: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);

  const authenticateWithBackend = async () => {
    try {
      const storedToken = await AsyncStorage.getItem(APP_STORAGE_KEYS.TOKEN);
      const storedUser = await AsyncStorage.getItem(APP_STORAGE_KEYS.USER);

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        return;
      }

      // Auto-authenticate with seeded admin credentials
      const res = await authService.login('admin', 'admin');
      if (res?.token) {
        setToken(res.token);
        const resolvedRole = (res.user as any)?.role || (res.user as any)?.roles?.[0] || 'ADMIN';
        const userObj: AuthUser = {
          id: res.user.id || 1,
          username: res.user.username || 'admin',
          fullName: res.user.fullName || 'Admin User',
          role: resolvedRole,
          businessId: res.user.businessId || 1,
        };
        setUser(userObj);
        await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, res.token);
        await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(userObj));
      }
    } catch (e) {
      console.warn('Backend login attempt failed', e);
      // Fallback user state so UI renders
      setUser({
        id: 1,
        username: 'admin',
        fullName: 'Admin User',
        role: 'ADMIN',
        businessId: 1,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    authenticateWithBackend();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const data = await authService.login(username, password);
      setToken(data.token);
      const resolvedRole = (data.user as any)?.role || (data.user as any)?.roles?.[0] || 'ADMIN';
      const userObj: AuthUser = {
        id: data.user.id || 1,
        username: data.user.username || username,
        fullName: data.user.fullName || username,
        role: resolvedRole,
        businessId: data.user.businessId || 1,
      };
      setUser(userObj);
      await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, data.token);
      await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(userObj));
      return true;
    } catch (err) {
      console.error('Login error', err);
      return false;
    }
  };

  const setSession = async (userObj: AuthUser, authToken: string) => {
    setUser(userObj);
    setToken(authToken);
    await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, authToken);
    await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(userObj));
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem(APP_STORAGE_KEYS.TOKEN);
    await AsyncStorage.removeItem(APP_STORAGE_KEYS.USER);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        businessId: user?.businessId || 1,
        branchId: user?.branchId || 1,
        selectedBranchId,
        setSelectedBranchId,
        login,
        setSession,
        logout,
        retryAuth: authenticateWithBackend,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

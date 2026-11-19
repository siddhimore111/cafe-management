import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser, CafeBranch } from '../types';
import { APP_STORAGE_KEYS } from '../config/api';
import { authService, branchService } from '../services/cafeApi';
import { setCachedToken } from '../services/apiClient';
import { toast } from '../services/cafeToastService';
import { realTimeSyncService } from '../services/realTimeSyncService';

export const isOwnerUser = (user: AuthUser | null): boolean => {
  if (!user) return false;
  const username = String(user.username || '').toLowerCase().trim();
  const role = String(user.role || '').toUpperCase();

  // Branch accounts are strictly NOT owners
  if (role.includes('BRANCH') || (user.branchId && user.branchId > 0 && username !== 'admin' && username !== 'owner')) {
    return false;
  }

  if (username === 'admin' || username === 'owner') {
    return true;
  }

  return role === 'ADMIN' || role === 'OWNER';
};

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isOwner: boolean;
  businessId: number;
  branchId: number;
  selectedBranchId: number | null; // null = all branches (Owner view)
  setSelectedBranchId: (id: number | null) => void;
  branches: CafeBranch[];
  selectedBranchName: string;
  switchBranch: (branchId: number | null) => Promise<void>;
  refreshBranches: () => Promise<CafeBranch[]>;
  login: (u: string, p: string) => Promise<boolean>;
  setSession: (u: AuthUser, token: string) => Promise<void>;
  logout: () => Promise<void>;
  retryAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  isOwner: false,
  businessId: 1,
  branchId: 1,
  selectedBranchId: null,
  setSelectedBranchId: () => {},
  branches: [],
  selectedBranchName: 'Main Branch (HQ)',
  switchBranch: async () => {},
  refreshBranches: async () => [],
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
  const [branches, setBranches] = useState<CafeBranch[]>([]);

  const isOwner = useMemo(() => isOwnerUser(user), [user]);

  const effectiveBranchId = user?.branchId || selectedBranchId || 1;
  const selectedBranchName = useMemo(() => {
    const found = branches.find((b) => b.id === effectiveBranchId);
    if (found) return found.branchName;
    if (effectiveBranchId === 1) return 'Main Branch (HQ)';
    return `Branch #${effectiveBranchId}`;
  }, [branches, effectiveBranchId]);

  const refreshBranches = async (): Promise<CafeBranch[]> => {
    try {
      const list = await branchService.getBranches(user?.businessId || 1);
      if (Array.isArray(list) && list.length > 0) {
        setBranches(list);
        await AsyncStorage.setItem('ajalkar_cafe_branches', JSON.stringify(list));
        return list;
      }
    } catch (e) {
      console.warn('Failed to fetch branches from backend:', e);
    }
    try {
      const raw = await AsyncStorage.getItem('ajalkar_cafe_branches');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBranches(parsed);
          return parsed;
        }
      }
    } catch {}
    return [];
  };

  const switchBranch = async (id: number | null) => {
    setSelectedBranchId(id);
    if (id != null) {
      await AsyncStorage.setItem('@cafe_selected_branch_id', String(id));
    } else {
      await AsyncStorage.removeItem('@cafe_selected_branch_id');
    }
    realTimeSyncService.updateBranch(id);
    realTimeSyncService.dispatchLocal({
      eventType: 'BRANCH_UPDATED',
      businessId: user?.businessId || 1,
      branchId: id,
      action: 'UPDATE',
      timestamp: Date.now(),
    });
    const targetName = branches.find((b) => b.id === id)?.branchName || (id === 1 ? 'Main Branch (HQ)' : `Branch #${id}`);
    toast.success(`Active outlet: ${targetName}`);
  };

  const authenticateWithBackend = async () => {
    try {
      const storedToken = await AsyncStorage.getItem(APP_STORAGE_KEYS.TOKEN);
      const storedUser = await AsyncStorage.getItem(APP_STORAGE_KEYS.USER);

      if (storedToken && storedUser) {
        const parsed = JSON.parse(storedUser);
        setToken(storedToken);
        setCachedToken(storedToken);
        setUser(parsed);
        if (parsed.branchId) {
          setSelectedBranchId(parsed.branchId);
        } else {
          const savedBranchId = await AsyncStorage.getItem('@cafe_selected_branch_id');
          if (savedBranchId) {
            setSelectedBranchId(Number(savedBranchId));
          }
        }
        return;
      }

      // Check if user has explicitly logged out
      const hasLoggedOut = await AsyncStorage.getItem('ajalkar_logged_out');
      if (hasLoggedOut === 'true') {
        setUser(null);
        setToken(null);
        return;
      }

      // Initial auto-authenticate with seeded central admin credentials
      try {
        const res = await authService.login('admin', 'admin');
        if (res?.token) {
          setToken(res.token);
          setCachedToken(res.token);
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
          return;
        }
      } catch {
        // Backend not available during startup; fallback to local admin preview
        const defaultAdmin: AuthUser = {
          id: 1,
          username: 'admin',
          fullName: 'Admin User',
          role: 'ADMIN',
          businessId: 1,
        };
        setUser(defaultAdmin);
        setToken('dev_admin_offline_token');
      }
    } catch (e) {
      console.warn('Session restoration failed', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    authenticateWithBackend();
  }, []);

  // Live session revocation watcher for active branch users
  // If the branch is deactivated by Central Admin, instantly log the branch user out and show login page
  useEffect(() => {
    if (!user?.branchId || isOwner) return;

    let isMounted = true;
    const checkBranchStatus = async () => {
      try {
        const res = await branchService.getBranchStatus(user.branchId!);
        if (res && res.status === 'INACTIVE') {
          if (isMounted) {
            await logout();
            toast.error('Branch outlet deactivated by Admin. Session terminated.');
          }
          return;
        }
      } catch (err: any) {
        const msg = err?.response?.data?.message || err?.message || '';
        if (/deactivated|inactive/i.test(msg)) {
          if (isMounted) {
            await logout();
            toast.error('Branch outlet deactivated by Admin. Session terminated.');
          }
          return;
        }
      }

      // Fallback check against local branch storage
      try {
        const raw = await AsyncStorage.getItem('ajalkar_cafe_branches');
        if (raw) {
          const branches = JSON.parse(raw);
          if (Array.isArray(branches)) {
            const found = branches.find((b: any) => Number(b.id) === Number(user.branchId));
            if (found && found.status === 'INACTIVE') {
              if (isMounted) {
                await logout();
                toast.error('Branch outlet deactivated by Admin. Session terminated.');
              }
            }
          }
        }
      } catch {}
    };

    const interval = setInterval(checkBranchStatus, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [user, isOwner]);

  const login = async (username: string, password: string): Promise<boolean> => {
    const lower = username.trim().toLowerCase();

    try {
      const data = await authService.login(username.trim(), password);
      setToken(data.token);
      setCachedToken(data.token);
      const resolvedRole = (data.user as any)?.role || (data.user as any)?.roles?.[0] || 'ADMIN';
      const branchId = (data.user as any)?.branchId;
      const userObj: AuthUser = {
        id: data.user.id || 1,
        username: data.user.username || username.trim(),
        fullName: data.user.fullName || username.trim(),
        role: resolvedRole as any,
        businessId: data.user.businessId || 1,
        branchId: branchId,
      };
      setUser(userObj);
      if (branchId) {
        setSelectedBranchId(branchId);
      } else if (userObj.username === 'admin' || userObj.username === 'owner') {
        setSelectedBranchId(null);
      }

      await AsyncStorage.removeItem('ajalkar_logged_out');
      await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, data.token);
      await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(userObj));
      return true;
    } catch (err: any) {
      const backendErrMsg = err?.response?.data?.message || err?.message || '';
      if (/deactivated|inactive/i.test(backendErrMsg)) {
        throw new Error(backendErrMsg);
      }

      console.warn('Backend login failed, checking local branch credentials fallback...', err);

      // Check local branch accounts from AsyncStorage (created via Branch Management)
      try {
        const rawBranches = await AsyncStorage.getItem('ajalkar_cafe_branches');
        if (rawBranches) {
          const branches = JSON.parse(rawBranches);
          if (Array.isArray(branches)) {
            const matched = branches.find(
              (b: any) =>
                b.adminUsername &&
                b.adminUsername.toLowerCase().trim() === lower &&
                b.adminPassword === password
            );

            if (matched) {
              if (matched.status === 'INACTIVE') {
                throw new Error(
                  `Branch outlet "${matched.branchName}" has been deactivated by administration. Login is not permitted.`
                );
              }

              const mockToken = `local_branch_jwt_${matched.id}_${Date.now()}`;
              const branchUser: AuthUser = {
                id: 1000 + matched.id,
                username: matched.adminUsername,
                fullName: matched.managerName || `${matched.branchName} Manager`,
                role: 'BRANCH_ADMIN',
                businessId: matched.businessId || 1,
                branchId: matched.id,
              };

              setUser(branchUser);
              setToken(mockToken);
              setCachedToken(mockToken);
              setSelectedBranchId(matched.id);
              await AsyncStorage.removeItem('ajalkar_logged_out');
              await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, mockToken);
              await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(branchUser));
              return true;
            }
          }
        }
      } catch (localErr: any) {
        if (localErr?.message && /deactivated/i.test(localErr.message)) {
          throw localErr;
        }
        console.warn('Error verifying local branch credentials', localErr);
      }

      // Check central admin login fallback in offline/dev
      if (lower === 'admin' && (password === 'admin' || password === 'admin123')) {
        const adminUser: AuthUser = {
          id: 1,
          username: 'admin',
          fullName: 'Central Admin (Owner)',
          role: 'ADMIN',
          businessId: 1,
        };
        const mockToken = `admin_dev_token_${Date.now()}`;
        setUser(adminUser);
        setToken(mockToken);
        setCachedToken(mockToken);
        setSelectedBranchId(null);
        await AsyncStorage.removeItem('ajalkar_logged_out');
        await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, mockToken);
        await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(adminUser));
        return true;
      }

      return false;
    }
  };

  const setSession = async (userObj: AuthUser, authToken: string) => {
    setUser(userObj);
    setToken(authToken);
    setCachedToken(authToken);
    if (userObj.branchId) {
      setSelectedBranchId(userObj.branchId);
    }
    await AsyncStorage.removeItem('ajalkar_logged_out');
    await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, authToken);
    await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(userObj));
  };

  const logout = async () => {
    realTimeSyncService.disconnect();
    setUser(null);
    setToken(null);
    setCachedToken(null);
    setSelectedBranchId(null);
    await AsyncStorage.setItem('ajalkar_logged_out', 'true');
    await AsyncStorage.removeItem(APP_STORAGE_KEYS.TOKEN);
    await AsyncStorage.removeItem(APP_STORAGE_KEYS.USER);
    await AsyncStorage.removeItem('@cafe_selected_branch_id');
  };

  useEffect(() => {
    if (token) {
      refreshBranches();
      realTimeSyncService.connect(token, user?.businessId || 1, selectedBranchId);
    } else {
      realTimeSyncService.disconnect();
    }
  }, [token, user?.businessId, selectedBranchId]);

  useEffect(() => {
    const unsub = realTimeSyncService.subscribe(['BRANCH_UPDATED', 'BRANCH_STATUS_CHANGED'], () => {
      refreshBranches();
    });
    return unsub;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isOwner,
        businessId: user?.businessId || 1,
        branchId: user?.branchId || 1,
        selectedBranchId,
        setSelectedBranchId,
        branches,
        selectedBranchName,
        switchBranch,
        refreshBranches,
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

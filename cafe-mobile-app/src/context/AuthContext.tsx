import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser, CafeBranch } from '../types';
import { APP_STORAGE_KEYS } from '../config/api';
import { authService, branchService } from '../services/cafeApi';
import { setCachedToken, isTokenValid, ensureAuthToken } from '../services/apiClient';
import { toast } from '../services/cafeToastService';
import { realTimeSyncService } from '../services/realTimeSyncService';

export const isBranchUserRole = (user: AuthUser | null): boolean => {
  if (!user) return false;
  const role = String(user.role || '').toUpperCase().trim();
  const userRole = String((user as any).userRole || '').toUpperCase().trim();
  const rolesArr = Array.isArray((user as any).roles)
    ? (user as any).roles.map((r: any) => String(r).toUpperCase().trim())
    : [];
  const allRoles = [role, userRole, ...rolesArr].filter(Boolean);
  return allRoles.some(
    (r) =>
      r.includes('BRANCH') ||
      r.includes('CASHIER') ||
      r.includes('WAITER') ||
      r.includes('KITCHEN') ||
      r.includes('STAFF')
  );
};

export const isSingleUserRole = (user: AuthUser | null): boolean => {
  if (!user) return false;
  if (isBranchUserRole(user)) return false;

  const role = String(user.role || '').toUpperCase().trim();
  const userRole = String((user as any).userRole || '').toUpperCase().trim();
  const rolesArr = Array.isArray((user as any).roles)
    ? (user as any).roles.map((r: any) => String(r).toUpperCase().trim())
    : [];
  const allRoles = [role, userRole, ...rolesArr].filter(Boolean);
  const businessType = String((user as any).businessType || '').toUpperCase().trim();

  return (
    allRoles.some(
      (r) =>
        r.includes('SINGLE_USER') ||
        r === 'SINGLE' ||
        r.includes('ROLE_SINGLE_USER')
    ) || businessType === 'SINGLE'
  );
};

export const isOwnerUser = (user: AuthUser | null): boolean => {
  if (!user) return false;
  const username = String(user.username || '').toLowerCase().trim();
  const role = String(user.role || '').toUpperCase().trim();
  const userRole = String((user as any).userRole || '').toUpperCase().trim();
  const rolesArr = Array.isArray((user as any).roles)
    ? (user as any).roles.map((r: any) => String(r).toUpperCase().trim())
    : [];
  const allRoles = [role, userRole, ...rolesArr].filter(Boolean);

  if (
    allRoles.some(
      (r) =>
        r.includes('BRANCH') ||
        r.includes('SINGLE_USER') ||
        r === 'USER' ||
        r === 'ROLE_USER' ||
        r.includes('CASHIER') ||
        r.includes('WAITER') ||
        r.includes('KITCHEN') ||
        r.includes('STAFF') ||
        r.includes('CAFE_ADMIN')
    )
  ) {
    return false;
  }

  if (
    allRoles.some((r) =>
      ['ADMIN', 'ROLE_ADMIN', 'OWNER', 'ROLE_OWNER', 'ADMIN_OWNER', 'ROLE_ADMIN_OWNER', 'SUPER_ADMIN', 'ROLE_SUPER_ADMIN'].includes(r)
    )
  ) {
    return true;
  }

  return username === 'admin' || username === 'owner';
};

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isOwner: boolean;
  isSingleUser: boolean;
  isBranchUser: boolean;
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
  isSingleUser: false,
  isBranchUser: false,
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
  const isSingleUser = useMemo(() => isSingleUserRole(user), [user]);
  const isBranchUser = useMemo(() => isBranchUserRole(user), [user]);

  const effectiveBranchId = isOwner
    ? (selectedBranchId ?? user?.branchId ?? branches?.[0]?.id ?? 1)
    : (user?.branchId ?? selectedBranchId ?? branches?.[0]?.id ?? 1);
  const selectedBranchName = useMemo(() => {
    const found = branches.find((b) => b.id === effectiveBranchId);
    if (found) return found.branchName;
    if (branches?.[0]?.branchName) return branches[0].branchName;
    return effectiveBranchId === 1 ? 'Main Branch (HQ)' : `Branch #${effectiveBranchId}`;
  }, [branches, effectiveBranchId]);

  const refreshBranches = async (): Promise<CafeBranch[]> => {
    const bizId = user?.businessId || 1;
    const tenantKey = `@cafe_branches_biz_${bizId}`;
<<<<<<< Updated upstream
    try {
      const list = await branchService.getBranches(bizId);
      if (Array.isArray(list) && list.length > 0) {
        setBranches(list);
        await AsyncStorage.setItem(tenantKey, JSON.stringify(list));
        await AsyncStorage.removeItem('ajalkar_cafe_branches').catch(() => {});
=======
    let cachedList: CafeBranch[] = [];
    try {
      const raw = await AsyncStorage.getItem(tenantKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          cachedList = parsed;
          setBranches(parsed);
        }
      }
    } catch {}
    try {
      const list = await branchService.getBranches(bizId);
      if (Array.isArray(list) && list.length > 0) {
        setBranches(list);
        AsyncStorage.setItem(tenantKey, JSON.stringify(list)).catch(() => {});
        AsyncStorage.removeItem('ajalkar_cafe_branches').catch(() => {});
>>>>>>> Stashed changes
        return list;
      }
    } catch (e) {
      console.warn('Failed to fetch branches from backend:', e);
    }
<<<<<<< Updated upstream
    try {
      const raw = await AsyncStorage.getItem(tenantKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBranches(parsed);
          return parsed;
        }
      }
    } catch {}
    return [];
=======
    return cachedList;
>>>>>>> Stashed changes
  };

  const switchBranch = async (id: number | null) => {
    const targetId = !isOwner && user?.branchId ? user.branchId : id;
    setSelectedBranchId(targetId);
    if (targetId != null) {
      await AsyncStorage.setItem('@cafe_selected_branch_id', String(targetId));
    } else {
      await AsyncStorage.removeItem('@cafe_selected_branch_id');
    }
    realTimeSyncService.updateBranch(isOwner ? null : targetId);
    realTimeSyncService.dispatchLocal({
      eventType: 'BRANCH_UPDATED',
      businessId: user?.businessId || 1,
      branchId: targetId,
      action: 'UPDATE',
      timestamp: Date.now(),
    });
    const targetName = branches.find((b) => b.id === targetId)?.branchName || (targetId === 1 ? 'Main Branch (HQ)' : `Branch #${targetId}`);
    toast.success(`Active outlet: ${targetName}`);
  };

  const authenticateWithBackend = async () => {
    try {
      const entries = await AsyncStorage.multiGet([
        APP_STORAGE_KEYS.TOKEN,
        APP_STORAGE_KEYS.USER,
        '@cafe_selected_branch_id',
        'ajalkar_logged_out',
      ]);
      const storageMap: Record<string, string | null> = Object.fromEntries(entries);
      const storedToken = storageMap[APP_STORAGE_KEYS.TOKEN];
      const storedUser = storageMap[APP_STORAGE_KEYS.USER];
      const savedBranchId = storageMap['@cafe_selected_branch_id'];
      const hasLoggedOut = storageMap['ajalkar_logged_out'];

<<<<<<< Updated upstream
      if (storedToken && storedUser && isTokenValid(storedToken)) {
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
=======
      // Respect explicit logout immediately
>>>>>>> Stashed changes
      if (hasLoggedOut === 'true') {
        setUser(null);
        setToken(null);
        return;
      }

      if (storedUser) {
        try {
          const parsed: AuthUser = JSON.parse(storedUser);
          setUser(parsed);
          if (parsed.branchId) {
            setSelectedBranchId(parsed.branchId);
          } else if (savedBranchId) {
            setSelectedBranchId(Number(savedBranchId));
          }

          if (storedToken && isTokenValid(storedToken)) {
            setToken(storedToken);
            setCachedToken(storedToken);
            return;
          }

          // Expired or offline token: render app immediately and let background auth upgrade if admin
          const fallbackToken =
            !parsed.username || parsed.username.toLowerCase() === 'admin'
              ? 'dev_admin_offline_token'
              : `local_branch_jwt_${parsed.username}`;
          setCachedToken(fallbackToken);
          setToken(fallbackToken);
          return;
        } catch {
          // Corrupt cached user JSON falls through to default admin bootstrap
        }
<<<<<<< Updated upstream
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
        setCachedToken('dev_admin_offline_token');
        setToken('dev_admin_offline_token');
=======
>>>>>>> Stashed changes
      }

      // First launch without cached session: render default admin immediately and auto-login in background
      const defaultAdmin: AuthUser = {
        id: 1,
        username: 'admin',
        fullName: 'Admin User',
        role: 'ADMIN',
        businessId: 1,
      };
      setUser(defaultAdmin);
      setCachedToken('dev_admin_offline_token');
      setToken('dev_admin_offline_token');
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
      const resolvedRole = (data.user as any)?.userRole || (data.user as any)?.role || (data.user as any)?.roles?.[0] || 'ADMIN';
      const branchId = (data.user as any)?.branchId;
      const userObj: AuthUser = {
        id: data.user.id || 1,
        username: data.user.username || username.trim(),
        fullName: data.user.fullName || username.trim(),
        role: resolvedRole as any,
        userRole: (data.user as any)?.userRole,
        roles: (data.user as any)?.roles,
        businessId: data.user.businessId || 1,
        branchId: branchId,
        businessType: (data as any)?.business?.businessType,
      } as any;
      setUser(userObj);
      if (!isOwnerUser(userObj) && branchId) {
        setSelectedBranchId(branchId);
      } else if (isOwnerUser(userObj)) {
        setSelectedBranchId(branchId ?? null);
      }

      await AsyncStorage.removeItem('ajalkar_logged_out');
      await AsyncStorage.removeItem('ajalkar_cafe_branches').catch(() => {});
      setBranches([]);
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
    setBranches([]);
    if (userObj.branchId) {
      setSelectedBranchId(userObj.branchId);
    }
    await AsyncStorage.removeItem('ajalkar_logged_out');
    await AsyncStorage.removeItem('ajalkar_cafe_branches').catch(() => {});
    await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, authToken);
    await AsyncStorage.setItem(APP_STORAGE_KEYS.USER, JSON.stringify(userObj));
    try {
      const fresh = await branchService.getBranches(userObj.businessId || 1);
      if (Array.isArray(fresh)) setBranches(fresh);
    } catch {}
  };

  const logout = async () => {
    realTimeSyncService.disconnect();
    const prevBizId = user?.businessId;
    setUser(null);
    setToken(null);
    setCachedToken(null);
    setSelectedBranchId(null);
    setBranches([]);
    await AsyncStorage.setItem('ajalkar_logged_out', 'true');
    await AsyncStorage.removeItem(APP_STORAGE_KEYS.TOKEN);
    await AsyncStorage.removeItem(APP_STORAGE_KEYS.USER);
    await AsyncStorage.removeItem('@cafe_selected_branch_id');
    await AsyncStorage.removeItem('ajalkar_cafe_branches').catch(() => {});
    if (prevBizId) {
      await AsyncStorage.removeItem(`@cafe_branches_biz_${prevBizId}`).catch(() => {});
    }
  };

  useEffect(() => {
    if (token) {
      refreshBranches();
      // Only connect with a real JWT — offline/mock tokens are rejected by backend SSE endpoint
      const isRealToken = token && !token.startsWith('dev_') && !token.startsWith('admin_dev_') && !token.startsWith('local_branch_');
      if (isRealToken) {
        // Multi-branch owners subscribe at business scope (branchId=null) so they receive real-time events from ALL branches
        realTimeSyncService.connect(token, user?.businessId || 1, isOwner ? null : (user?.branchId ?? selectedBranchId));
      } else {
        // For offline tokens, still start polling (backend /realtime/poll doesn't require auth)
        realTimeSyncService.connect(undefined, user?.businessId || 1, isOwner ? null : (user?.branchId ?? selectedBranchId));
      }
    } else {
      realTimeSyncService.disconnect();
    }
  }, [token, user?.businessId, user?.branchId, selectedBranchId, isOwner]);

  // Auto-upgrade offline dev/admin token to a live backend JWT once server becomes reachable
  useEffect(() => {
    if (!token || (!token.startsWith('dev_') && !token.startsWith('admin_dev_'))) {
      return;
    }

    let cancelled = false;
    const upgradeToken = async () => {
      try {
        const liveToken = await ensureAuthToken(undefined, true);
        if (!cancelled && liveToken && isTokenValid(liveToken)) {
          setCachedToken(liveToken);
          setToken(liveToken);
          await AsyncStorage.setItem(APP_STORAGE_KEYS.TOKEN, liveToken);
          realTimeSyncService.dispatchReconnectSync();
        }
      } catch {}
    };

    upgradeToken();
    const timer = setInterval(upgradeToken, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [token]);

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
        isSingleUser,
        isBranchUser,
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

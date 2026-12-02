import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Business, AuthResponse } from '../types';
import { authService, RegisterPayload } from '../services/authService';
import { branchService } from '../services/branchService';
import { cafeService, getActiveBusinessId } from '../services/cafeService';
import { realTimeSyncService } from '../services/realTimeSyncService';
<<<<<<< Updated upstream
import { fetchServerEntitlements, clearCachedServerEntitlement } from '../utils/trialUtils';
=======
>>>>>>> Stashed changes

interface AuthContextType {
  user: User | null;
  business: Business | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (usernameOrEmailOrPhone: string, password: string, rememberMe?: boolean, totpCode?: string) => Promise<AuthResponse>;
  register: (payload: RegisterPayload) => Promise<AuthResponse>;
  setSession: (user: User, business: Business, token: string) => void;
  logout: (clearIndustry?: boolean) => void;
  selectedBranchId: number | null;
  setSelectedBranchId: (id: number | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ajalkar_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [business, setBusiness] = useState<Business | null>(() => {
    const saved = localStorage.getItem('ajalkar_business');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('ajalkar_token'));
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(() => {
    const saved = localStorage.getItem('ajalkar_selected_branch_id');
    return saved ? parseInt(saved, 10) : null;
  });

  useEffect(() => {
    if (selectedBranchId !== null) {
      localStorage.setItem('ajalkar_selected_branch_id', String(selectedBranchId));
    } else {
      localStorage.removeItem('ajalkar_selected_branch_id');
    }
    if (user) {
      localStorage.setItem('ajalkar_user', JSON.stringify(user));
    }
    if (business) {
      localStorage.setItem('ajalkar_business', JSON.stringify(business));
    }
    if (token) {
      localStorage.setItem('ajalkar_token', token);
      if (user?.businessId) {
        fetchServerEntitlements(Number(user.businessId), selectedBranchId || user.branchId || null);
      }
    } else {
      clearCachedServerEntitlement();
    }
  }, [user, business, token, selectedBranchId]);

  // Live session watcher for branch users and branch windows:
  // If the branch is deactivated by Central Admin, immediately terminate branch session and redirect to login
  useEffect(() => {
    // Determine the active branch for this window
    const effectiveBranchId = user?.branchId || selectedBranchId;
    if (!effectiveBranchId) return;

    // The owner/central admin should never be kicked out while switching/managing branches
    const isOwner =
      user?.username?.toLowerCase() === 'admin' ||
      user?.username?.toLowerCase() === 'owner' ||
      user?.roles?.some((r) => ['ROLE_OWNER', 'OWNER', 'ROLE_SUPER_ADMIN', 'ADMIN', 'ROLE_ADMIN'].includes(r));

    if (isOwner) return;

    let isMounted = true;

    const terminateBranchSession = (branchName?: string) => {
      if (!isMounted) return;
      console.warn(`[Branch Deactivation] Branch #${effectiveBranchId} was deactivated. Immediately redirecting to login.`);
      logout();
      const bParam = branchName ? `&branch=${encodeURIComponent(branchName)}` : '';
      window.location.href = `/login?deactivated=true${bParam}`;
    };

    // 1. Instant cross-tab messaging via BroadcastChannel
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('ajalkar_branch_events');
      bc.onmessage = (event) => {
        if (event.data?.type === 'BRANCH_DEACTIVATED') {
          const deactivatedId = Number(event.data.branchId);
          if (deactivatedId === Number(effectiveBranchId)) {
            terminateBranchSession(event.data.branchName);
          }
        }
      };
    } catch {}

    // 2. Storage event listener for cross-tab sync
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'ajalkar_branch_deactivated' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Number(parsed?.branchId) === Number(effectiveBranchId)) {
            terminateBranchSession(parsed?.branchName);
          }
        } catch {}
      }
      if (e.key === 'ajalkar_cafe_branches' && e.newValue) {
        try {
          const branches = JSON.parse(e.newValue);
          if (Array.isArray(branches)) {
            const found = branches.find((b: any) => Number(b.id) === Number(effectiveBranchId));
            if (found && found.status === 'INACTIVE') {
              terminateBranchSession(found.branchName);
            }
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    // 3. Background Heartbeat Poller with exponential backoff on connection failure
    let isChecking = false;
    let consecutiveFailures = 0;

    const checkBranchActive = async () => {
      if (!isMounted || isChecking) return;
      // If backend was offline, throttle polling to prevent terminal spam
      if (consecutiveFailures >= 2 && consecutiveFailures % 5 !== 0) {
        consecutiveFailures++;
        return;
      }
      isChecking = true;
      try {
        const res = await branchService.getBranchStatus(Number(effectiveBranchId));
        consecutiveFailures = 0;
        if (res && res.data) {
          if (res.data.status === 'INACTIVE') {
            terminateBranchSession(res.data.branchName);
            return;
          }
          if (res.data.branchName) {
            localStorage.setItem('ajalkar_branch_name', res.data.branchName);
            setUser((prev) => {
              if (prev && !prev.branchName) {
                const updated = { ...prev, branchName: res.data.branchName };
                localStorage.setItem('ajalkar_user', JSON.stringify(updated));
                return updated;
              }
              return prev;
            });
          }
        }
      } catch (err: any) {
        consecutiveFailures++;
        const backendMsg = err?.response?.data?.message || err?.message || '';
        if (/deactivated|inactive/i.test(backendMsg)) {
          terminateBranchSession();
          return;
        }
      } finally {
        isChecking = false;
      }

      // Check local branches fallback
      const rawBranches = localStorage.getItem('ajalkar_cafe_branches');
      if (rawBranches) {
        try {
          const branches = JSON.parse(rawBranches);
          if (Array.isArray(branches)) {
            const found = branches.find((b: any) => Number(b.id) === Number(effectiveBranchId));
            if (found && found.status === 'INACTIVE') {
              terminateBranchSession(found.branchName);
            }
          }
        } catch {}
      }
    };

    // Initial check on mount & on window focus (no background interval polling)
    checkBranchActive();
    window.addEventListener('focus', checkBranchActive);

    return () => {
      isMounted = false;
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', checkBranchActive);
    };
  }, [user, selectedBranchId]);

  const checkAndClearStaleAccountCache = (nextUserId?: number, nextBizId?: number) => {
    try {
      const lastUser = localStorage.getItem('ajalkar_last_known_user_id');
      const lastBiz = localStorage.getItem('ajalkar_last_known_biz_id');
      const prevUserId = lastUser ? Number(lastUser) : null;
      const prevBizId = lastBiz ? Number(lastBiz) : null;

      const isAccountSwitch =
        (prevUserId != null && nextUserId != null && prevUserId !== nextUserId) ||
        (prevBizId != null && nextBizId != null && prevBizId !== nextBizId) ||
        (!prevUserId && nextUserId && nextUserId > 1) ||
        (!prevBizId && nextBizId && nextBizId > 1);

      if (isAccountSwitch) {
        localStorage.removeItem('AJALKAR_CAFE_SYSTEM_V4');
        localStorage.removeItem('ajalkar_cafe_branches');
        localStorage.removeItem('ajalkar_cafe_deleted_branch_ids');
        localStorage.removeItem('ajalkar_owner_profile');
        localStorage.removeItem('ajalkar_selected_branch_id');
        localStorage.removeItem('ajalkar_branch_name');
        if (prevBizId) {
          localStorage.removeItem(`ajalkar_cafe_branches_biz_${prevBizId}`);
          localStorage.removeItem(`ajalkar_cafe_deleted_branch_ids_biz_${prevBizId}`);
        }
        cafeService.clearCache(nextBizId);
      }

      if (nextUserId) localStorage.setItem('ajalkar_last_known_user_id', String(nextUserId));
      if (nextBizId) localStorage.setItem('ajalkar_last_known_biz_id', String(nextBizId));
    } catch {}
  };

  const setSession = (newUser: User, newBusiness: Business, newToken: string) => {
    const storedRole = localStorage.getItem('ajalkar_user_role');
    const storedBizType = localStorage.getItem('ajalkar_business_type');
    const isOwnerRole =
      newUser?.username?.toLowerCase() === 'admin' ||
      newUser?.username?.toLowerCase() === 'owner' ||
      newUser?.roles?.some((r) => ['ROLE_OWNER', 'OWNER', 'ROLE_SUPER_ADMIN', 'ADMIN', 'ROLE_ADMIN'].includes(r));
    if (isOwnerRole) {
      localStorage.removeItem('ajalkar_branch_name');
    }

    const enrichedUser: User = {
      ...newUser,
      userRole: newUser.userRole || (storedRole as any) || undefined,
      branchName: isOwnerRole ? undefined : newUser.branchName,
    };
    const enrichedBusiness: Business = {
      ...newBusiness,
      businessType: newBusiness.businessType || storedBizType || undefined,
    };
    const effBizId = (enrichedBusiness?.id != null ? Number(enrichedBusiness.id) : undefined) || (enrichedUser.businessId != null ? Number(enrichedUser.businessId) : undefined);
    checkAndClearStaleAccountCache(
      enrichedUser.id != null ? Number(enrichedUser.id) : undefined,
      effBizId
    );
    setUser(enrichedUser);
    setBusiness(enrichedBusiness);
    setToken(newToken);
    localStorage.setItem('ajalkar_user', JSON.stringify(enrichedUser));
    localStorage.setItem('ajalkar_business', JSON.stringify(enrichedBusiness));
    localStorage.setItem('ajalkar_token', newToken);
    if (enrichedBusiness?.industryType) {
      localStorage.setItem('ajalkar_industry', enrichedBusiness.industryType);
    }
    if (effBizId) {
      cafeService.loadTenantWorkspace(effBizId);
    }
  };

  const login = async (usernameOrEmailOrPhone: string, password: string, rememberMe = false, totpCode?: string): Promise<AuthResponse> => {
    try {
<<<<<<< Updated upstream
      const res = await authService.login(usernameOrEmailOrPhone, password, totpCode);
      if (res.requiresTwoFactor || res.user?.userScope === 'PLATFORM') {
        if (rememberMe) {
          localStorage.setItem('ajalkar_remember_identifier', usernameOrEmailOrPhone);
        } else {
          localStorage.removeItem('ajalkar_remember_identifier');
        }
        return res;
      }
=======
      const res = await authService.login(usernameOrEmailOrPhone, password);
>>>>>>> Stashed changes
      const storedRole = localStorage.getItem('ajalkar_user_role');
      const storedBizType = localStorage.getItem('ajalkar_business_type');
      const enrichedUser: User = {
        ...res.user,
        userRole: res.user?.userRole || (storedRole as any) || undefined,
      };
      const enrichedBusiness: Business = res.business
        ? {
            ...res.business,
            businessType: res.business.businessType || storedBizType || undefined,
          }
        : {
            id: res.user?.businessId || getActiveBusinessId(),
            name: res.user?.businessName || 'Business',
            code: `AJ-${res.user?.businessId || getActiveBusinessId()}`,
            businessType: storedBizType || 'SINGLE',
            active: true,
          };
      const effBizId = (enrichedBusiness?.id != null ? Number(enrichedBusiness.id) : undefined) || (enrichedUser.businessId != null ? Number(enrichedUser.businessId) : undefined);
      checkAndClearStaleAccountCache(
        enrichedUser.id != null ? Number(enrichedUser.id) : undefined,
        effBizId
      );
      setUser(enrichedUser);
      setBusiness(enrichedBusiness);
      setToken(res.token);
      localStorage.setItem('ajalkar_token', res.token);
      localStorage.setItem('ajalkar_user', JSON.stringify(enrichedUser));
      if (enrichedBusiness) {
        localStorage.setItem('ajalkar_business', JSON.stringify(enrichedBusiness));
        if (enrichedBusiness.industryType) {
          localStorage.setItem('ajalkar_industry', enrichedBusiness.industryType);
        }
      }
      if (effBizId) {
        cafeService.loadTenantWorkspace(effBizId);
      }

      // If user is a branch account, lock selected branch
      const isBranchAcc =
        res.user?.roles?.some((r) => r.toUpperCase().includes('BRANCH')) || Boolean(res.user?.branchId);
      if (isBranchAcc && res.user?.branchId) {
        setSelectedBranchId(res.user.branchId);
        localStorage.setItem('ajalkar_selected_branch_id', String(res.user.branchId));
      }

      if (rememberMe) {
        localStorage.setItem('ajalkar_remember_identifier', usernameOrEmailOrPhone);
      } else {
        localStorage.removeItem('ajalkar_remember_identifier');
      }
      return res;
    } catch (e: any) {
      const backendErrMsg = e?.response?.data?.message || e?.message || '';
      if (/deactivated|inactive/i.test(backendErrMsg)) {
        throw new Error(backendErrMsg);
      }

      const lower = usernameOrEmailOrPhone.toLowerCase().trim();

      // 1. Check local branch database (ajalkar_cafe_branches) for newly created outlet credentials
      const rawBranches = localStorage.getItem('ajalkar_cafe_branches');
      if (rawBranches) {
        try {
          const branches = JSON.parse(rawBranches);
          if (Array.isArray(branches)) {
            const matchedBranch = branches.find(
              (b: any) =>
                b.adminPassword === password &&
                ((b.adminUsername && b.adminUsername.toLowerCase().trim() === lower) ||
                 (b.phone && b.phone.replace(/\D/g, '') === lower.replace(/\D/g, '')))
            );

            if (matchedBranch) {
              if (matchedBranch.status === 'INACTIVE') {
                throw new Error(
                  `Branch outlet "${matchedBranch.branchName}" has been deactivated by administration. Login is not permitted.`
                );
              }

              const branchUser: User = {
                id: 1000 + matchedBranch.id,
                businessId: matchedBranch.businessId || 1,
                businessName: 'AJALKAR Specialty Cafe & Roastery',
                username: matchedBranch.adminUsername,
                email: `${matchedBranch.adminUsername}@ajalkarcafe.com`,
                fullName: matchedBranch.managerName || `${matchedBranch.branchName} Manager`,
                phone: matchedBranch.phone || '+91 98765 43210',
                active: true,
                roles: ['BRANCH_ADMIN'],
                branchId: matchedBranch.id,
                branchName: matchedBranch.branchName,
              };

              const branchBusiness: Business = {
                id: matchedBranch.businessId || 1,
                name: matchedBranch.branchName,
                code: matchedBranch.branchCode || `CAFE-BR-${matchedBranch.id}`,
                industryType: 'CAFE',
                planId: 'cafe_pro',
                status: 'ACTIVE',
                ownerName: matchedBranch.managerName || 'Branch Manager',
                active: true,
              };

              const mockToken = `branch_token_${matchedBranch.id}_${Date.now()}`;
              const branchResponse: AuthResponse = {
                token: mockToken,
                tokenType: 'Bearer',
                user: branchUser,
                business: branchBusiness,
              };

              setUser(branchUser);
              setBusiness(branchBusiness);
              setToken(mockToken);
              setSelectedBranchId(matchedBranch.id);
              localStorage.setItem('ajalkar_token', mockToken);
              localStorage.setItem('ajalkar_user', JSON.stringify(branchUser));
              localStorage.setItem('ajalkar_business', JSON.stringify(branchBusiness));
              localStorage.setItem('ajalkar_industry', 'CAFE');
              localStorage.setItem('ajalkar_selected_branch_id', String(matchedBranch.id));

              if (rememberMe) {
                localStorage.setItem('ajalkar_remember_identifier', usernameOrEmailOrPhone);
              } else {
                localStorage.removeItem('ajalkar_remember_identifier');
              }
              return branchResponse;
            }
          }
        } catch (parseErr: any) {
          if (parseErr?.message && /deactivated/i.test(parseErr.message)) {
            throw parseErr;
          }
          console.warn('Error reading local branches during fallback authentication', parseErr);
        }
      }

      // 2. Restricted to development or demo configuration
      const isDevOrDemo = import.meta.env.DEV || (import.meta.env.VITE_ENABLE_DEMO_MODE as string) === 'true';
      if (!isDevOrDemo) {
        throw e;
      }

      if (lower === 'admin' || lower === 'cafe_admin' || lower === 'demo') {
        console.warn('[DEV DEMO] Backend unreachable or dev-demo account invoked in development mode.');
        const currentInd = 'CAFE' as const;

        const demoUser: User = {
          id: 3,
          businessId: 1,
          businessName: 'AJALKAR Cafe & Bistro',
          username: lower,
          email: `${lower}@ajalkar.com`,
          fullName: 'Cafe Administrator',
          phone: '+91 98230 00001',
          active: true,
          roles: ['ROLE_ADMIN', 'ROLE_OWNER'],
        };
        const demoBusiness: Business = {
          id: 1,
          name: 'AJALKAR Cafe & Bistro',
          code: 'AJALKAR_CAFE',
          industryType: currentInd,
          planId: 'cafe_pro',
          status: 'ACTIVE',
          ownerName: demoUser.fullName,
          active: true,
        };
        const demoResponse: AuthResponse = {
          token: 'demo_token_authenticated',
          tokenType: 'Bearer',
          user: demoUser,
          business: demoBusiness,
        };
        setUser(demoUser);
        setBusiness(demoBusiness);
        setToken('demo_token_authenticated');
        localStorage.setItem('ajalkar_token', 'demo_token_authenticated');
        localStorage.setItem('ajalkar_user', JSON.stringify(demoUser));
        localStorage.setItem('ajalkar_business', JSON.stringify(demoBusiness));
        localStorage.setItem('ajalkar_industry', currentInd);
        return demoResponse;
      } else {
        throw e;
      }
    }
  };

  const register = async (payload: RegisterPayload) => {
    if (payload.industryType) {
      localStorage.setItem('ajalkar_industry', payload.industryType);
    }
    const res = await authService.register(payload);
    if (res && res.token && res.user) {
      const nextBizId = res.business?.id != null ? Number(res.business.id) : (res.user.businessId != null ? Number(res.user.businessId) : undefined);
      checkAndClearStaleAccountCache(res.user.id != null ? Number(res.user.id) : undefined, nextBizId);
      cafeService.clearCache(nextBizId);
      setUser(res.user);
      setBusiness(res.business);
      setToken(res.token);
      localStorage.setItem('ajalkar_token', res.token);
      localStorage.setItem('ajalkar_user', JSON.stringify(res.user));
      if (res.business) {
        localStorage.setItem('ajalkar_business', JSON.stringify(res.business));
        if (res.business.industryType) {
          localStorage.setItem('ajalkar_industry', res.business.industryType);
        } else if (payload.industryType) {
          localStorage.setItem('ajalkar_industry', payload.industryType);
        }
      }
    }
    return res;
  };

  const handleSetSelectedBranchId = (id: number | null) => {
    setSelectedBranchId(id);
    if (id !== null) {
      localStorage.setItem('ajalkar_selected_branch_id', String(id));
    } else {
      localStorage.removeItem('ajalkar_selected_branch_id');
    }
    // Update SSE subscription when branch changes
    realTimeSyncService.reconnect();
  };

  const logout = (clearIndustry: boolean = false) => {
    realTimeSyncService.disconnect();
    setUser(null);
    setBusiness(null);
    setToken(null);
    setSelectedBranchId(null);
    cafeService.clearCache();
    localStorage.removeItem('ajalkar_token');
    localStorage.removeItem('ajalkar_user');
    localStorage.removeItem('ajalkar_business');
    localStorage.removeItem('ajalkar_selected_branch_id');
    localStorage.removeItem('ajalkar_branch_name');
    localStorage.removeItem('ajalkar_user_role');
    localStorage.removeItem('ajalkar_business_type');
    localStorage.removeItem('AJALKAR_CAFE_SYSTEM_V4');
    localStorage.removeItem('ajalkar_cafe_branches');
    localStorage.removeItem('ajalkar_cafe_deleted_branch_ids');
    if (business?.id || user?.businessId) {
      const bId = business?.id || user?.businessId;
      localStorage.removeItem(`ajalkar_cafe_branches_biz_${bId}`);
      localStorage.removeItem(`ajalkar_cafe_deleted_branch_ids_biz_${bId}`);
    }
    localStorage.removeItem('ajalkar_owner_profile');
    if (clearIndustry) {
      localStorage.removeItem('ajalkar_industry');
    }
  };

  // ─── Real-Time SSE Sync: Connect/disconnect when auth state changes ───────
  useEffect(() => {
    if (token && user) {
      const isOwner =
        user?.username?.toLowerCase() === 'admin' ||
        user?.username?.toLowerCase() === 'owner' ||
        user?.roles?.some((r) =>
          ['ROLE_OWNER', 'OWNER', 'ROLE_SUPER_ADMIN', 'ADMIN', 'ROLE_ADMIN'].includes(r)
        );
      // Owners subscribe at business scope (branchId=null) → receive events from ALL branches
      const effBranchId = isOwner ? null : (user?.branchId ?? selectedBranchId);
      realTimeSyncService.connect(token, user?.businessId || 1, effBranchId);
    } else {
      realTimeSyncService.disconnect();
    }
    return () => {
      // Don't disconnect on dependency change, only on logout (token=null)
    };
  }, [token, user?.businessId, user?.branchId, selectedBranchId]);

  return (
    <AuthContext.Provider value={{ user, business, token, isAuthenticated: !!user, login, register, setSession, logout, selectedBranchId, setSelectedBranchId: handleSetSelectedBranchId }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

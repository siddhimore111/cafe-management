import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Business, AuthResponse } from '../types';
import { authService, RegisterPayload } from '../services/authService';
import { branchService } from '../services/branchService';

interface AuthContextType {
  user: User | null;
  business: Business | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (usernameOrEmailOrPhone: string, password: string, rememberMe?: boolean) => Promise<AuthResponse>;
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

    // 3. Fast Heartbeat Poller (every 2 seconds) for separate devices / browsers
    const checkBranchActive = async () => {
      try {
        const res = await branchService.getBranchStatus(Number(effectiveBranchId));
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
        const backendMsg = err?.response?.data?.message || err?.message || '';
        if (/deactivated|inactive/i.test(backendMsg)) {
          terminateBranchSession();
          return;
        }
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

    // Immediate check on mount
    checkBranchActive();

    const interval = setInterval(checkBranchActive, 2000);
    return () => {
      isMounted = false;
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, [user, selectedBranchId]);

  const setSession = (newUser: User, newBusiness: Business, newToken: string) => {
    setUser(newUser);
    setBusiness(newBusiness);
    setToken(newToken);
    localStorage.setItem('ajalkar_user', JSON.stringify(newUser));
    localStorage.setItem('ajalkar_business', JSON.stringify(newBusiness));
    localStorage.setItem('ajalkar_token', newToken);
    if (newBusiness?.industryType) {
      localStorage.setItem('ajalkar_industry', newBusiness.industryType);
    }
  };

  const login = async (usernameOrEmailOrPhone: string, password: string, rememberMe = false): Promise<AuthResponse> => {
    try {
      const res = await authService.login(usernameOrEmailOrPhone, password);
      setUser(res.user);
      setBusiness(res.business);
      setToken(res.token);
      localStorage.setItem('ajalkar_token', res.token);
      localStorage.setItem('ajalkar_user', JSON.stringify(res.user));
      if (res.business) {
        localStorage.setItem('ajalkar_business', JSON.stringify(res.business));
        if (res.business.industryType) {
          localStorage.setItem('ajalkar_industry', res.business.industryType);
        }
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
                b.adminUsername &&
                b.adminUsername.toLowerCase().trim() === lower &&
                b.adminPassword === password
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

      if (lower === 'admin' || lower === 'mess_admin' || lower === 'cafe_admin' || lower === 'demo' || lower === 'hotel_admin') {
        console.warn('[DEV DEMO] Backend unreachable or dev-demo account invoked in development mode.');
        const currentInd: 'HOTEL' | 'MESS' | 'CAFE' =
          lower === 'mess_admin' ? 'MESS' : lower === 'hotel_admin' ? 'HOTEL' : 'CAFE';

        const demoUser: User = {
          id: lower === 'mess_admin' ? 2 : lower === 'hotel_admin' ? 1 : 3,
          businessId: lower === 'mess_admin' ? 2 : lower === 'hotel_admin' ? 1 : 1,
          businessName:
            currentInd === 'HOTEL'
              ? 'Ajalkar Grand Hotel & Restro'
              : currentInd === 'MESS'
              ? 'Annapurna Dining Mess & Tiffin'
              : 'AJALKAR Cafe & Bistro',
          username: lower,
          email: `${lower}@ajalkar.com`,
          fullName:
            currentInd === 'HOTEL' ? 'Hotel Administrator' : currentInd === 'MESS' ? 'Mess Manager' : 'Cafe Administrator',
          phone: '+91 98230 00001',
          active: true,
          roles: ['ROLE_ADMIN', 'ROLE_OWNER'],
        };
        const demoBusiness: Business = {
          id: lower === 'mess_admin' ? 2 : lower === 'hotel_admin' ? 1 : 1,
          name:
            currentInd === 'HOTEL'
              ? 'Ajalkar Grand Hotel & Restro'
              : currentInd === 'MESS'
              ? 'Annapurna Dining Mess & Tiffin'
              : 'AJALKAR Cafe & Bistro',
          code: `AJALKAR_${currentInd}`,
          industryType: currentInd,
          planId: `${currentInd.toLowerCase()}_pro`,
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
  };

  const logout = (clearIndustry: boolean = false) => {
    setUser(null);
    setBusiness(null);
    setToken(null);
    setSelectedBranchId(null);
    localStorage.removeItem('ajalkar_token');
    localStorage.removeItem('ajalkar_user');
    localStorage.removeItem('ajalkar_business');
    localStorage.removeItem('ajalkar_selected_branch_id');
    if (clearIndustry) {
      localStorage.removeItem('ajalkar_industry');
    }
  };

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

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Business, AuthResponse } from '../types';
import { authService, RegisterPayload } from '../services/authService';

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
  }, [user, business, token]);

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
      if (rememberMe) {
        localStorage.setItem('ajalkar_remember_identifier', usernameOrEmailOrPhone);
      } else {
        localStorage.removeItem('ajalkar_remember_identifier');
      }
      return res;
    } catch (e: any) {
      // In production, never authenticate dummy accounts on API failure
      const isDevOrDemo = import.meta.env.DEV || (import.meta.env.VITE_ENABLE_DEMO_MODE as string) === 'true';
      if (!isDevOrDemo) {
        throw e;
      }

      // Explicitly restricted to development or demo configuration
      const lower = usernameOrEmailOrPhone.toLowerCase();
      if (lower === 'admin' || lower === 'mess_admin' || lower === 'cafe_admin' || lower === 'demo') {
        console.warn('[DEV DEMO] Backend unreachable or dev-demo account invoked in development mode.');
        const currentInd: 'HOTEL' | 'MESS' | 'CAFE' =
          lower === 'mess_admin' ? 'MESS' : lower === 'cafe_admin' ? 'CAFE' : 'HOTEL';

        const demoUser: User = {
          id: lower === 'mess_admin' ? 2 : lower === 'cafe_admin' ? 3 : 1,
          businessId: lower === 'mess_admin' ? 2 : lower === 'cafe_admin' ? 3 : 1,
          businessName:
            currentInd === 'HOTEL'
              ? 'Ajalkar Grand Hotel & Restro'
              : currentInd === 'MESS'
              ? 'Annapurna Dining Mess & Tiffin'
              : 'Brew & Roast Bistro Cafe',
          username: lower,
          email: `${lower}@ajalkar.com`,
          fullName:
            currentInd === 'HOTEL' ? 'Hotel Administrator' : currentInd === 'MESS' ? 'Mess Manager' : 'Cafe Manager',
          phone: '+91 98230 00001',
          active: true,
          roles: ['ROLE_ADMIN', 'ROLE_OWNER'],
        };
        const demoBusiness: Business = {
          id: lower === 'mess_admin' ? 2 : lower === 'cafe_admin' ? 3 : 1,
          name:
            currentInd === 'HOTEL'
              ? 'Ajalkar Grand Hotel & Restro'
              : currentInd === 'MESS'
              ? 'Annapurna Dining Mess & Tiffin'
              : 'Brew & Roast Bistro Cafe',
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

  const logout = (clearIndustry: boolean = false) => {
    setUser(null);
    setBusiness(null);
    setToken(null);
    localStorage.removeItem('ajalkar_token');
    localStorage.removeItem('ajalkar_user');
    localStorage.removeItem('ajalkar_business');
    if (clearIndustry) {
      localStorage.removeItem('ajalkar_industry');
    }
  };

  return (
    <AuthContext.Provider value={{ user, business, token, isAuthenticated: !!user, login, register, setSession, logout, selectedBranchId, setSelectedBranchId }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};


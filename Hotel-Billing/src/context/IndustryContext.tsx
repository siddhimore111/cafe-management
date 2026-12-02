import React, { createContext, useContext, useState, useEffect } from 'react';
import { Industry } from '../types';
import { industryService } from '../services/industryService';
import api from '../services/api';

export type IndustryCode = 'CAFE';

interface IndustryContextType {
  selectedIndustry: Industry | null;
  activeIndustryCode: IndustryCode | null;
  isConfigured: boolean;
  industries: Industry[];
  availableModules: string[];
  selectAndLockIndustry: (code: IndustryCode) => Promise<string>;
  setIndustryContext: (industry: Industry, modules?: string[]) => void;
  setIndustryCode: (code: IndustryCode) => void;
  switchIndustry: (code: string) => Promise<string>;
  loading: boolean;
}

const DEFAULT_INDUSTRIES: Industry[] = [
  {
    id: 3,
    code: 'CAFE',
    name: 'Cafe & Bistro',
    description: 'Cafe, table-order & POS management',
    icon: 'coffee',
    active: true,
  },
];

const IndustryContext = createContext<IndustryContextType | undefined>(undefined);

export const IndustryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [industries, setIndustries] = useState<Industry[]>(DEFAULT_INDUSTRIES);
  
  // Hydrate persistent selection strictly to CAFE
  const [selectedIndustry, setSelectedIndustry] = useState<Industry | null>(() => {
    localStorage.setItem('ajalkar_industry', 'CAFE');
    return DEFAULT_INDUSTRIES[0];
  });

  const [availableModules, setAvailableModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const activeIndustryCode = (selectedIndustry?.code as IndustryCode) || null;
  const isConfigured = !!selectedIndustry;

  useEffect(() => {
    if (activeIndustryCode) {
      // api.defaults.headers.common['X-Industry-Id'] = activeIndustryCode;
      localStorage.setItem('ajalkar_industry', activeIndustryCode);
    }
  }, [activeIndustryCode]);

  useEffect(() => {
    industryService
      .getIndustries()
      .then((data) => {
        if (data && data.length > 0) {
          setIndustries(data);
          const savedCode = localStorage.getItem('ajalkar_industry') as IndustryCode;
          if (savedCode) {
            const found = data.find((i) => i.code === savedCode);
            if (found) setSelectedIndustry(found);
          }
        }
      })
      .catch(() => {
        setIndustries(DEFAULT_INDUSTRIES);
      });
  }, []);

  const setIndustryContext = (ind: Industry, modules: string[] = []) => {
    setSelectedIndustry(ind);
    setAvailableModules(modules);
    localStorage.setItem('ajalkar_industry', ind.code);
    // api.defaults.headers.common['X-Industry-Id'] = ind.code;
  };

  const setIndustryCode = (code: IndustryCode) => {
    const upper = code.toUpperCase() as IndustryCode;
    const ind = industries.find((i) => i.code === upper) || DEFAULT_INDUSTRIES.find((i) => i.code === upper) || DEFAULT_INDUSTRIES[0];
    setSelectedIndustry(ind);
    localStorage.setItem('ajalkar_industry', upper);
    // api.defaults.headers.common['X-Industry-Id'] = upper;
  };

  const selectAndLockIndustry = async (_code?: string): Promise<string> => {
    setLoading(true);
    try {
      const ind = DEFAULT_INDUSTRIES[0];
      setSelectedIndustry(ind);
      localStorage.setItem('ajalkar_industry', 'CAFE');
      return '/cafe/dashboard';
    } finally {
      setLoading(false);
    }
  };

  return (
    <IndustryContext.Provider
      value={{
        selectedIndustry,
        activeIndustryCode,
        isConfigured,
        industries,
        availableModules,
        selectAndLockIndustry,
        setIndustryContext,
        setIndustryCode,
        switchIndustry: selectAndLockIndustry,
        loading,
      }}
    >
      {children}
    </IndustryContext.Provider>
  );
};

export const useIndustry = () => {
  const context = useContext(IndustryContext);
  if (!context) throw new Error('useIndustry must be used within an IndustryProvider');
  return context;
};


import { delay } from './api';
import { ApiResponse, Industry, IndustryContext, Business } from '../types';

export const industryService = {
  getIndustries: async (): Promise<Industry[]> => {
    await delay(300);
    return [] as Industry[];
  },

  getIndustryByCode: async (code: string): Promise<Industry> => {
    await delay(300);
    return {} as Industry;
  },

  selectIndustry: async (industry: string, businessId?: number): Promise<IndustryContext> => {
    await delay(300);
    return {} as IndustryContext;
  },

  getBusinesses: async (): Promise<Business[]> => {
    await delay(300);
    return [] as Business[];
  }
};

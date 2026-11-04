import api from './api';
import { ApiResponse, CafeBranch, CreateBranchRequest } from '../types';

export const branchService = {
  getBranches: async (businessId = 1): Promise<ApiResponse<CafeBranch[]>> => {
    const res = await api.get('/owner/branches', { params: { businessId } });
    return res.data;
  },

  createBranch: async (businessId = 1, data: CreateBranchRequest): Promise<ApiResponse<CafeBranch>> => {
    const res = await api.post('/owner/branches', data, { params: { businessId } });
    return res.data;
  },

  toggleBranchStatus: async (branchId: number, status: string, businessId = 1): Promise<ApiResponse<CafeBranch>> => {
    const res = await api.patch(`/owner/branches/${branchId}/status`, null, {
      params: { businessId, status },
    });
    return res.data;
  },
};

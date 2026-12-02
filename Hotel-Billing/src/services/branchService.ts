import api from './api';
import { ApiResponse, CafeBranch, CreateBranchRequest } from '../types';
import { getActiveBusinessId } from './cafeService';

export const branchService = {
  getBranches: async (businessId?: number): Promise<ApiResponse<CafeBranch[]>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.get('/owner/branches', { params: { businessId: effId } });
    return res.data;
  },

  createBranch: async (businessId?: number, data?: CreateBranchRequest): Promise<ApiResponse<CafeBranch>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.post('/owner/branches', data, { params: { businessId: effId } });
    return res.data;
  },

  toggleBranchStatus: async (branchId: number, status: string, businessId?: number): Promise<ApiResponse<CafeBranch>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.patch(`/owner/branches/${branchId}/status`, null, {
      params: { businessId: effId, status },
    });
    return res.data;
  },

  updateBranch: async (branchId: number, data: Partial<CreateBranchRequest>, businessId?: number): Promise<ApiResponse<CafeBranch>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.put(`/owner/branches/${branchId}`, data, { params: { businessId: effId } });
    return res.data;
  },

  getBranchStatus: async (branchId: number, businessId?: number): Promise<ApiResponse<CafeBranch>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.get(`/cafe/branches/status/${branchId}`, { params: { businessId: effId } });
    return res.data;
  },

  deleteBranch: async (branchId: number, businessId?: number): Promise<ApiResponse<void>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.delete(`/owner/branches/${branchId}`, { params: { businessId: effId } });
    return res.data;
  },
};

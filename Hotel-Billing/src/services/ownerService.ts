import api from './api';
import { ApiResponse } from '../types';

export interface DashboardOverview {
  totalBranches: number;
  activeBranches: number;
  todayTotalSales: number;
  todayTotalOrders: number;
  monthlyTotalSales: number;
  collectedPayments: number;
  totalPurchases: number;
  estimatedGrossProfit: number;
  branchRankings: BranchSalesSummary[];
}

export interface BranchSalesSummary {
  branchId: number;
  branchName: string;
  city: string;
  status: string;
  totalSales: number;
  totalOrders: number;
  salesSharePercent: number;
}

export interface ProfitAnalysisResponse {
  totalRevenue: number;
  totalPurchases: number;
  estimatedGrossProfit: number;
  grossMarginPercent: number;
  branchBreakdown: {
    branchId: number;
    branchName: string;
    sales: number;
    purchaseCost: number;
    estimatedProfit: number;
  }[];
}

export interface StaffMemberResponse {
  id: number;
  username: string;
  fullName: string;
  role: string;
  active: boolean;
  branchId: number;
  branchName: string;
  phone?: string;
  email?: string;
}

export interface PerformanceMetrics {
  avgBillValue: number;
  completedOrders: number;
  totalBills: number;
  activeTables: number;
  branchPerformance: {
    branchId: number;
    branchName: string;
    ordersCount: number;
    revenue: number;
    avgTicketSize: number;
  }[];
}

export const ownerService = {
  getDashboard: async (businessId = 1): Promise<ApiResponse<DashboardOverview>> => {
    const res = await api.get('/owner/dashboard', { params: { businessId } });
    return res.data;
  },

  getSales: async (businessId = 1): Promise<ApiResponse<BranchSalesSummary[]>> => {
    const res = await api.get('/owner/sales', { params: { businessId } });
    return res.data;
  },

  getProfitAnalysis: async (businessId = 1): Promise<ApiResponse<ProfitAnalysisResponse>> => {
    const res = await api.get('/owner/profit-analysis', { params: { businessId } });
    return res.data;
  },

  getStaff: async (businessId = 1): Promise<ApiResponse<StaffMemberResponse[]>> => {
    const res = await api.get('/owner/staff', { params: { businessId } });
    return res.data;
  },

  getBillingPerformance: async (businessId = 1): Promise<ApiResponse<PerformanceMetrics>> => {
    const res = await api.get('/owner/billing-performance', { params: { businessId } });
    return res.data;
  },
};
